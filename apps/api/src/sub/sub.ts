import { Body, ConflictException, Controller, Get, HttpCode, Inject, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Req, UnprocessableEntityException, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlanRequestSchema, SubscribeRequestSchema, SubscriptionChangeSchema } from '@uddoyktahub/contracts';
import { and, asc, desc, eq, gt, inArray, or } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { approvalRequests, paymentIntents, plans, subscriptions } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';
import { MarketModule } from '../market/market.module.js';
import { PaymentsService } from '../market/payments.js';

type Plan = typeof plans.$inferSelect;
type Sub = typeof subscriptions.$inferSelect;
const num = (v: string | null) => (v === null ? null : Number(v));

/**
 * Plans and subscriptions (SRS §4.9, FR-SUB-001..005). Prices and limits are SAMPLE values (TBD-06). A paid
 * subscription becomes active ONLY from a verified gateway callback (handled in PaymentsService), like an order.
 * A plan price change is never applied directly: it waits for a second admin (BR-014 maker-checker).
 */
@Injectable()
export class SubService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly payments: PaymentsService,
  ) {}

  private log(auth: AuthContext, action: string, subjectType: string, subjectId: string | null, after: unknown, ip?: string) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: auth.activeOrgId, action, subjectType, subjectId, outcome: 'success', after, ip });
  }

  planView(p: Plan) {
    return { code: p.code, audience: p.audience, nameEn: p.nameEn, nameBn: p.nameBn, priceBdtMonth: num(p.priceBdtMonth), features: p.features ?? [], limits: p.limits ?? {}, isActive: !!p.isActive, sample: 'SAMPLE price and limits (TBD-06)' };
  }

  /** EP-112 (FR-SUB-001): public plan list. */
  async list(audience?: string) {
    const rows = await this.db.select().from(plans).where(and(eq(plans.isActive, true), audience ? eq(plans.audience, audience) : undefined)).orderBy(asc(plans.priceBdtMonth));
    return { items: rows.map((p) => this.planView(p)) };
  }

  private async plan(code: string, activeOnly = true) {
    const [p] = await this.db.select().from(plans).where(eq(plans.code, code));
    if (!p || (activeOnly && !p.isActive)) throw new NotFoundException('Plan not found');
    return p;
  }

  /** EP-113 (FR-SUB-002): create or edit a plan. A new price on an existing plan waits for a checker. */
  async upsertPlan(auth: AuthContext, code: string, body: z.infer<typeof PlanRequestSchema>, ip?: string) {
    const [existing] = await this.db.select().from(plans).where(eq(plans.code, code));
    const fields = { audience: body.audience, nameEn: body.nameEn, nameBn: body.nameBn, features: body.features, limits: body.limits, isActive: body.isActive };
    if (!existing) {
      const [row] = await this.db.insert(plans).values({ code, ...fields, priceBdtMonth: String(body.priceBdtMonth) }).returning();
      await this.log(auth, 'plan.created', 'plan', row.id, this.planView(row), ip);
      return { plan: this.planView(row), priceChange: null };
    }
    const [row] = await this.db.update(plans).set(fields).where(eq(plans.id, existing.id)).returning();
    let priceChange = null;
    if (Number(existing.priceBdtMonth) !== body.priceBdtMonth) {
      const [ar] = await this.db
        .insert(approvalRequests)
        .values({ action: 'parameter_change', payload: { kind: 'plan_price', planCode: code, from: num(existing.priceBdtMonth), to: body.priceBdtMonth }, makerId: auth.userId, status: 'pending' })
        .returning();
      priceChange = { approvalRequestId: ar.id, status: 'pending', note: 'A second admin must approve the new price before it applies (BR-014).' };
    }
    await this.log(auth, 'plan.updated', 'plan', row.id, { ...this.planView(row), priceChange }, ip);
    return { plan: this.planView(row), priceChange };
  }

  /** Called by the approvals desk when a checker approves a plan price change. */
  async applyPlanPrice(planCode: string, price: number) {
    await this.db.update(plans).set({ priceBdtMonth: String(price) }).where(eq(plans.code, planCode));
  }

  private async view(s: Sub) {
    const [p] = s.planId ? await this.db.select().from(plans).where(eq(plans.id, s.planId)) : [];
    const [intent] = s.status === 'pending_payment' ? await this.db.select().from(paymentIntents).where(and(eq(paymentIntents.purpose, 'subscription'), eq(paymentIntents.purposeId, s.id))).orderBy(desc(paymentIntents.createdAt)).limit(1) : [];
    return { id: s.id, status: s.status, plan: p ? this.planView(p) : null, currentPeriodEnd: s.currentPeriodEnd, cancelAt: s.cancelAt, createdAt: s.createdAt, payment: intent ? this.payments.intentView(intent) : null };
  }

  /** Subscriptions that still give access: active, in grace, or cancelled but paid until a future date. */
  private async live(userId: string) {
    const now = new Date();
    return this.db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.subscriberUserId, userId), or(inArray(subscriptions.status, ['active', 'grace']), and(eq(subscriptions.status, 'cancelled'), gt(subscriptions.cancelAt, now)))));
  }

  private async start(auth: AuthContext, p: Plan, ip?: string) {
    const free = Number(p.priceBdtMonth) === 0;
    const [s] = await this.db
      .insert(subscriptions)
      .values({ orgId: auth.activeOrgId, planId: p.id, subscriberUserId: auth.userId, status: free ? 'active' : 'pending_payment' })
      .returning();
    if (free) {
      // Moving to the free plan ends paid plans at the end of the period already paid for.
      const others = (await this.live(auth.userId)).filter((o) => o.id !== s.id && o.status !== 'cancelled');
      for (const o of others) await this.db.update(subscriptions).set({ status: 'cancelled', cancelAt: o.currentPeriodEnd ?? new Date() }).where(eq(subscriptions.id, o.id));
    }
    const payment = free ? null : await this.payments.subscriptionIntent(s, p.priceBdtMonth!, auth.userId);
    await this.log(auth, 'subscription.started', 'subscription', s.id, { plan: p.code, status: s.status }, ip);
    return { ...(await this.view(s)), payment };
  }

  /** EP-115 (FR-SUB-003): free plans start at once; paid plans wait for the gateway. */
  async subscribe(auth: AuthContext, body: z.infer<typeof SubscribeRequestSchema>, ip?: string) {
    const p = await this.plan(body.planCode);
    const current = await this.live(auth.userId);
    if (current.some((s) => s.planId === p.id && s.status !== 'cancelled')) throw new ConflictException('You are already on this plan');
    if (current.some((s) => s.status !== 'cancelled')) throw new ConflictException('You already have a plan: use upgrade or downgrade');
    return this.start(auth, p, ip);
  }

  /** EP-116 (FR-SUB-005): upgrade/downgrade start a new subscription; the old one ends when the new one is paid. */
  async change(auth: AuthContext, id: string, body: z.infer<typeof SubscriptionChangeSchema>, ip?: string) {
    const [s] = await this.db.select().from(subscriptions).where(eq(subscriptions.id, id));
    if (!s || s.subscriberUserId !== auth.userId) throw new NotFoundException('Subscription not found');
    if (body.action === 'cancel') {
      if (s.status === 'cancelled' || s.status === 'expired') throw new UnprocessableEntityException('This subscription has already ended');
      const cancelAt = s.status === 'active' && s.currentPeriodEnd ? s.currentPeriodEnd : new Date();
      const [row] = await this.db.update(subscriptions).set({ status: 'cancelled', cancelAt }).where(eq(subscriptions.id, s.id)).returning();
      await this.log(auth, 'subscription.cancelled', 'subscription', s.id, { cancelAt }, ip);
      return this.view(row);
    }
    if (!['active', 'grace'].includes(s.status ?? '')) throw new UnprocessableEntityException('Only an active plan can be changed');
    const [cur] = await this.db.select().from(plans).where(eq(plans.id, s.planId!));
    const next = await this.plan(body.planCode!);
    if (next.id === cur?.id) throw new UnprocessableEntityException('You are already on this plan');
    const up = Number(next.priceBdtMonth) > Number(cur?.priceBdtMonth ?? 0);
    if ((body.action === 'upgrade') !== up) throw new UnprocessableEntityException(up ? 'That plan costs more: choose upgrade' : 'That plan costs less: choose downgrade');
    return this.start(auth, next, ip);
  }

  async mine(auth: AuthContext) {
    const rows = await this.db.select().from(subscriptions).where(eq(subscriptions.subscriberUserId, auth.userId)).orderBy(desc(subscriptions.createdAt));
    return { items: await Promise.all(rows.map((s) => this.view(s))) };
  }

  /** EP-117 (FR-SUB-004): what the person can use now = the best plan they still have access to, else Free. */
  async entitlements(userId: string) {
    const live = await this.live(userId);
    const ids = live.map((s) => s.planId!).filter(Boolean);
    const owned = ids.length ? await this.db.select().from(plans).where(inArray(plans.id, ids)) : [];
    const best = owned.sort((a, b) => Number(b.priceBdtMonth) - Number(a.priceBdtMonth))[0];
    const p = best ?? (await this.db.select().from(plans).where(eq(plans.code, 'free')))[0];
    const sub = best ? live.find((s) => s.planId === best.id) : undefined;
    return { plan: p ? this.planView(p) : null, subscriptionId: sub?.id ?? null, until: sub?.cancelAt ?? sub?.currentPeriodEnd ?? null, limits: (p?.limits ?? {}) as Record<string, number> };
  }

  async adminList() {
    const rows = await this.db.select().from(plans).orderBy(asc(plans.audience), asc(plans.priceBdtMonth));
    return { items: rows.map((p) => this.planView(p)) };
  }
}

@ApiTags('subscriptions')
@Controller()
export class SubController {
  constructor(private readonly svc: SubService) {}

  @Get('plans')
  @ApiOperation({ summary: 'Active plans, SAMPLE prices (EP-112, FR-SUB-001)' })
  list() {
    return this.svc.list();
  }

  @Get('admin/plans')
  @UseGuards(AuthGuard)
  @RequireRoles('ADM', 'FIN', 'AUD')
  @ApiOperation({ summary: 'All plans incl. inactive (FR-SUB-002)' })
  adminList() {
    return this.svc.adminList();
  }

  @Put('admin/plans/:code')
  @UseGuards(AuthGuard)
  @RequireRoles('ADM')
  @ApiOperation({ summary: 'Create or edit a plan; a price change waits for a second admin (EP-113, FR-SUB-002, BR-014)' })
  @ApiBody({ schema: openapi(PlanRequestSchema) })
  upsert(@Req() req: AuthedRequest, @Param('code') code: string, @Body(new ZodPipe(PlanRequestSchema)) body: z.infer<typeof PlanRequestSchema>) {
    if (!/^[a-z0-9-]{2,40}$/.test(code)) throw new UnprocessableEntityException('Plan code: 2-40 lowercase letters, digits or -');
    return this.svc.upsertPlan(req.auth, code, body, req.ip);
  }

  @Post('subscriptions')
  @UseGuards(AuthGuard)
  @RequireRoles('ENT', 'SEL', 'SME', 'INS')
  @ApiOperation({ summary: 'Choose a plan; paid plans return a payment (EP-115, FR-SUB-003)' })
  @ApiBody({ schema: openapi(SubscribeRequestSchema) })
  subscribe(@Req() req: AuthedRequest, @Body(new ZodPipe(SubscribeRequestSchema)) body: z.infer<typeof SubscribeRequestSchema>) {
    return this.svc.subscribe(req.auth, body, req.ip);
  }

  @Post('subscriptions/:id/change')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('ENT', 'SEL', 'SME', 'INS')
  @ApiOperation({ summary: 'Upgrade, downgrade or cancel (EP-116, FR-SUB-005)' })
  @ApiBody({ schema: openapi(SubscriptionChangeSchema) })
  change(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(SubscriptionChangeSchema)) body: z.infer<typeof SubscriptionChangeSchema>) {
    return this.svc.change(req.auth, id, body, req.ip);
  }

  @Get('me/subscriptions')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'My subscriptions and any pending payment' })
  mine(@Req() req: AuthedRequest) {
    return this.svc.mine(req.auth);
  }

  @Get('me/entitlements')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'What my current plan allows (EP-117, FR-SUB-004)' })
  entitlements(@Req() req: AuthedRequest) {
    return this.svc.entitlements(req.auth.userId);
  }
}

@Module({ imports: [IamModule, MarketModule], controllers: [SubController], providers: [SubService], exports: [SubService] })
export class SubModule {}

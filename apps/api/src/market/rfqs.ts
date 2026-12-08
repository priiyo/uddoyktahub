import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateRfqRequestSchema, QuoteRequestSchema, RfqDistributionSchema } from '@uddoyktahub/contracts';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { orderStatusHistory, orders, quotes, rfqInvitations, rfqs, users } from '../db/schema/index.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { MarketPolicy, money, toNum } from './policy.js';

const today = () => new Date().toISOString().slice(0, 10);
const QUOTABLE = ['open', 'distributed', 'quoted'];

/** Requests for quotation and quotes (FR-ORD-001..004; EP-082..086). Pilot scope is AP-15 (not yet approved). */
@Injectable()
export class RfqsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly policy: MarketPolicy,
  ) {}

  /** EP-082 */
  async create(auth: AuthContext, body: z.infer<typeof CreateRfqRequestSchema>, ip?: string) {
    if (body.deadline <= today()) throw new UnprocessableEntityException('The deadline must be in the future');
    const [row] = await this.db
      .insert(rfqs)
      .values({
        orgId: auth.activeOrgId,
        buyerUserId: auth.userId,
        categoryId: body.categoryId ?? null,
        title: body.title,
        scope: body.scope,
        budgetMinBdt: body.budgetMinBdt?.toFixed(2) ?? null,
        budgetMaxBdt: body.budgetMaxBdt?.toFixed(2) ?? null,
        location: body.location,
        deadline: body.deadline,
        status: 'open',
      })
      .returning();
    await this.policy.log(auth, 'rfq.created', 'rfq', row.id, { title: body.title }, ip);
    return this.view(row);
  }

  private view(r: typeof rfqs.$inferSelect) {
    return { id: r.id, title: r.title, scope: r.scope, categoryId: r.categoryId, budgetMinBdt: toNum(r.budgetMinBdt), budgetMaxBdt: toNum(r.budgetMaxBdt), location: r.location, deadline: r.deadline, status: r.status, buyerUserId: r.buyerUserId, createdAt: r.createdAt };
  }

  /** Buyer sees their RFQs; operations see all open ones to distribute. */
  async list(auth: AuthContext) {
    const ops = ['OPS', 'ADM', 'AUD'].includes(auth.activeRole ?? '');
    const rows = await this.db.select().from(rfqs).where(ops ? undefined : eq(rfqs.buyerUserId, auth.userId)).orderBy(desc(rfqs.createdAt)).limit(200);
    return { items: rows.map((r) => this.view(r)) };
  }

  /** Buyer and operations see every quote; an invited seller sees the RFQ and only their own quote. */
  async detail(auth: AuthContext, id: string) {
    const [r] = await this.db.select().from(rfqs).where(eq(rfqs.id, id));
    if (!r) throw new NotFoundException('RFQ not found');
    const owner = r.buyerUserId === auth.userId || ['OPS', 'ADM', 'AUD'].includes(auth.activeRole ?? '');
    const [invited] = await this.db.select().from(rfqInvitations).where(and(eq(rfqInvitations.rfqId, id), eq(rfqInvitations.sellerUserId, auth.userId)));
    if (!owner && !invited) throw new ForbiddenException('You were not invited to this RFQ');
    const qs = await this.db
      .select({ q: quotes, seller: users.displayName })
      .from(quotes)
      .leftJoin(users, eq(users.id, quotes.sellerUserId))
      .where(and(eq(quotes.rfqId, id), owner ? undefined : eq(quotes.sellerUserId, auth.userId)))
      .orderBy(desc(quotes.createdAt));
    const invitations = owner ? await this.db.select({ sellerUserId: rfqInvitations.sellerUserId, at: rfqInvitations.createdAt }).from(rfqInvitations).where(eq(rfqInvitations.rfqId, id)) : [];
    return {
      ...this.view(r),
      invitations,
      quotes: qs.map(({ q, seller }) => ({ id: q.id, sellerUserId: q.sellerUserId, seller, priceBdt: toNum(q.priceBdt), scope: q.scope, assumptions: q.assumptions, timelineDays: q.timelineDays, validUntil: q.validUntil, status: q.validUntil && q.validUntil < today() && q.status === 'submitted' ? 'expired' : q.status })),
    };
  }

  /** EP-083: operations invite eligible (verified) sellers only (FR-ORD-002, BR-003). */
  async distribute(auth: AuthContext, id: string, body: z.infer<typeof RfqDistributionSchema>, ip?: string) {
    const [r] = await this.db.select().from(rfqs).where(eq(rfqs.id, id));
    if (!r) throw new NotFoundException('RFQ not found');
    if (!QUOTABLE.includes(r.status ?? '')) throw new UnprocessableEntityException(`This RFQ is ${r.status}`);
    const unverified: string[] = [];
    for (const s of body.sellerUserIds) if (s === r.buyerUserId || !(await this.policy.verifiedSellerOrg(s))) unverified.push(s);
    if (unverified.length) throw new UnprocessableEntityException(`Only verified sellers can be invited; not eligible: ${unverified.join(', ')}`);
    await this.db.transaction(async (tx) => {
      await tx.insert(rfqInvitations).values(body.sellerUserIds.map((s) => ({ orgId: r.orgId, rfqId: id, sellerUserId: s, distributedBy: auth.userId, rule: body.rule ?? 'manual by operations' }))).onConflictDoNothing();
      if (r.status === 'open') await tx.update(rfqs).set({ status: 'distributed' }).where(eq(rfqs.id, id));
    });
    await this.policy.log(auth, 'rfq.distributed', 'rfq', id, { sellers: body.sellerUserIds, rule: body.rule }, ip);
    return this.detail(auth, id);
  }

  /** EP-084 */
  async invitations(auth: AuthContext) {
    const rows = await this.db.select({ r: rfqs, at: rfqInvitations.createdAt }).from(rfqInvitations).innerJoin(rfqs, eq(rfqs.id, rfqInvitations.rfqId)).where(eq(rfqInvitations.sellerUserId, auth.userId)).orderBy(desc(rfqInvitations.createdAt));
    const mine = rows.length ? await this.db.select().from(quotes).where(and(inArray(quotes.rfqId, rows.map((x) => x.r.id)), eq(quotes.sellerUserId, auth.userId))) : [];
    return { items: rows.map(({ r, at }) => ({ ...this.view(r), invitedAt: at, myQuote: mine.find((q) => q.rfqId === r.id && q.status === 'submitted')?.id ?? null })) };
  }

  /** EP-085: invited, still verified, one active quote per seller (a new one withdraws the old), valid date not past. */
  async quote(auth: AuthContext, id: string, body: z.infer<typeof QuoteRequestSchema>, ip?: string) {
    const [r] = await this.db.select().from(rfqs).where(eq(rfqs.id, id));
    if (!r) throw new NotFoundException('RFQ not found');
    const [inv] = await this.db.select().from(rfqInvitations).where(and(eq(rfqInvitations.rfqId, id), eq(rfqInvitations.sellerUserId, auth.userId)));
    if (!inv) throw new ForbiddenException('You were not invited to quote on this RFQ');
    if (!QUOTABLE.includes(r.status ?? '')) throw new UnprocessableEntityException(`This RFQ is ${r.status}`);
    if (r.deadline && r.deadline < today()) throw new UnprocessableEntityException('The RFQ deadline has passed');
    if (body.validUntil < today()) throw new UnprocessableEntityException('The quote must be valid until today or later');
    const orgId = await this.policy.verifiedSellerOrg(auth.userId);
    if (!orgId) throw new ForbiddenException('Your seller business must be verified to quote (BR-003)');
    const row = await this.db.transaction(async (tx) => {
      await tx.update(quotes).set({ status: 'withdrawn' }).where(and(eq(quotes.rfqId, id), eq(quotes.sellerUserId, auth.userId), eq(quotes.status, 'submitted')));
      const [q] = await tx.insert(quotes).values({ orgId, rfqId: id, sellerUserId: auth.userId, priceBdt: body.priceBdt.toFixed(2), scope: body.scope, assumptions: body.assumptions ?? null, timelineDays: body.timelineDays, validUntil: body.validUntil, status: 'submitted' }).returning();
      await tx.update(rfqs).set({ status: 'quoted' }).where(eq(rfqs.id, id));
      return q;
    });
    await this.policy.log(auth, 'quote.submitted', 'rfq', id, { quoteId: row.id, priceBdt: body.priceBdt }, ip);
    return { id: row.id, status: row.status, priceBdt: body.priceBdt, validUntil: row.validUntil };
  }

  /** EP-086 (FR-ORD-004): the RFQ owner accepts a valid quote; the order is created from a frozen snapshot of it. */
  async accept(auth: AuthContext, quoteId: string, ip?: string) {
    const [q] = await this.db.select().from(quotes).where(eq(quotes.id, quoteId));
    if (!q) throw new NotFoundException('Quote not found');
    const [r] = await this.db.select().from(rfqs).where(eq(rfqs.id, q.rfqId!));
    if (r.buyerUserId !== auth.userId) throw new ForbiddenException('Only the buyer who made the RFQ can accept a quote');
    if (q.status !== 'submitted') throw new ConflictException(`This quote is ${q.status}`);
    if (q.validUntil && q.validUntil < today()) throw new UnprocessableEntityException('This quote has expired');
    if (!(await this.policy.verifiedSellerOrg(q.sellerUserId!))) throw new UnprocessableEntityException('The seller is not verified right now (BR-003)');
    const amount = Number(q.priceBdt);
    const fee = await this.policy.currentFee(r.categoryId);
    if (!fee) throw new UnprocessableEntityException('No fee schedule is in force; operations must set one first');
    const feeBdt = this.policy.feeFor(amount, fee);
    const order = await this.db.transaction(async (tx) => {
      await tx.update(quotes).set({ status: 'accepted' }).where(eq(quotes.id, quoteId));
      await tx.update(quotes).set({ status: 'declined' }).where(and(eq(quotes.rfqId, r.id), ne(quotes.id, quoteId), eq(quotes.status, 'submitted')));
      await tx.update(rfqs).set({ status: 'awarded' }).where(eq(rfqs.id, r.id));
      const snapshot = {
        source: 'quote',
        title: { en: r.title ?? '', bn: r.title ?? '' },
        rfqId: r.id,
        scope: q.scope,
        assumptions: q.assumptions,
        deliveryDays: q.timelineDays,
        quoteValidUntil: q.validUntil,
        fee: { basis: fee.basis, rate: fee.rate, feeBdt },
        termsAcceptedAt: new Date().toISOString(),
      };
      const [o] = await tx.insert(orders).values({ orgId: q.orgId, buyerUserId: auth.userId, sellerUserId: q.sellerUserId, quoteId, termsSnapshot: snapshot, amountBdt: money(amount), feeScheduleId: fee.id, status: 'pending_payment' }).returning();
      await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: o.id, fromStatus: null, toStatus: 'pending_payment', actorId: auth.userId, source: 'user' });
      return o;
    });
    await this.policy.log(auth, 'quote.accepted', 'rfq', r.id, { quoteId, orderId: order.id, amountBdt: amount, feeBdt }, ip);
    return { orderId: order.id, status: order.status, amountBdt: amount };
  }
}

@ApiTags('rfq')
@Controller()
@UseGuards(AuthGuard)
export class RfqsController {
  constructor(private readonly svc: RfqsService) {}

  @Post('rfqs')
  @RequireRoles('BUY', 'ENT', 'SME', 'INS')
  @ApiOperation({ summary: 'Create a request for quotation (EP-082, FR-ORD-001)' })
  @ApiBody({ schema: openapi(CreateRfqRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateRfqRequestSchema)) body: z.infer<typeof CreateRfqRequestSchema>) {
    return this.svc.create(req.auth, body, req.ip);
  }

  @Get('rfqs')
  @ApiOperation({ summary: 'My RFQs (buyer) or all RFQs (operations)' })
  list(@Req() req: AuthedRequest) {
    return this.svc.list(req.auth);
  }

  @Get('rfqs/:id')
  @ApiOperation({ summary: 'RFQ with quotes (buyer, operations) or with your own quote (invited seller)' })
  detail(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.detail(req.auth, id);
  }

  @Post('rfqs/:id/distribution')
  @HttpCode(200)
  @RequireRoles('OPS')
  @ApiOperation({ summary: 'Invite verified sellers to quote (EP-083, FR-ORD-002)' })
  @ApiBody({ schema: openapi(RfqDistributionSchema) })
  distribute(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(RfqDistributionSchema)) body: z.infer<typeof RfqDistributionSchema>) {
    return this.svc.distribute(req.auth, id, body, req.ip);
  }

  @Get('me/rfq-invitations')
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Seller RFQ inbox (EP-084)' })
  invitations(@Req() req: AuthedRequest) {
    return this.svc.invitations(req.auth);
  }

  @Post('rfqs/:id/quotes')
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Submit a quotation; one active quote per seller (EP-085, FR-ORD-003)' })
  @ApiBody({ schema: openapi(QuoteRequestSchema) })
  quote(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(QuoteRequestSchema)) body: z.infer<typeof QuoteRequestSchema>) {
    return this.svc.quote(req.auth, id, body, req.ip);
  }

  @Post('quotes/:id/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Accept a quote; creates the order from a frozen snapshot (EP-086, FR-ORD-004)' })
  accept(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.accept(req.auth, id, req.ip);
  }
}

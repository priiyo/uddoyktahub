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
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateOrderRequestSchema, DisputeRequestSchema, DisputeResolutionSchema, OrderQuerySchema, OrderTransitionSchema, ReviewRequestSchema } from '@uddoyktahub/contracts';
import { and, asc, desc, eq, inArray, lt, or } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { disputes, listingVersions, listings, orderStatusHistory, orders, paymentIntents, refunds, reviews, users } from '../db/schema/index.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { PaymentsService } from './payments.js';
import { DISPUTE_WINDOW_DAYS, disputeWindowEnd, MarketPolicy, money, SELLER_RESPONSE_HOURS, toNum } from './policy.js';

type Order = typeof orders.$inferSelect;
type Party = 'buyer' | 'seller';
type Action = z.infer<typeof OrderTransitionSchema>['action'];
type Snapshot = { title?: { en: string; bn: string }; fee?: { basis: string; rate: number; feeBdt: number }; deliveryDays?: number | null; [k: string]: unknown };

/** FR-ORD-006/007/009 order state machine: who may do what from which status. */
const MOVES: Record<Action, { by: Party; from: string[]; to: string }> = {
  cancel: { by: 'buyer', from: ['pending_payment', 'paid_confirmed'], to: 'cancelled' },
  accept: { by: 'seller', from: ['paid_confirmed'], to: 'accepted' },
  decline: { by: 'seller', from: ['paid_confirmed'], to: 'cancelled' },
  start: { by: 'seller', from: ['accepted'], to: 'in_progress' },
  deliver: { by: 'seller', from: ['in_progress'], to: 'delivered' },
  request_revision: { by: 'buyer', from: ['delivered'], to: 'in_progress' },
  confirm: { by: 'buyer', from: ['delivered'], to: 'completed' },
};
const STAFF_READ = ['OPS', 'SUP', 'FIN', 'AUD', 'ADM'];

/** Orders, disputes and reviews (FR-ORD-004..013; EP-087..090, EP-095..097). */
@Injectable()
export class OrdersService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly policy: MarketPolicy,
    private readonly payments: PaymentsService,
  ) {}

  /** EP-087: fixed-price or package checkout. The listing version and the fee are frozen into the order (FR-MKT-010, BR-010). */
  async create(auth: AuthContext, body: z.infer<typeof CreateOrderRequestSchema>, ip?: string) {
    const [r] = await this.db.select({ l: listings, v: listingVersions }).from(listings).innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId)).where(eq(listings.id, body.listingId));
    if (!r || r.l.status !== 'published') throw new NotFoundException('Listing not found');
    if (r.l.sellerUserId === auth.userId) throw new UnprocessableEntityException('You cannot order your own listing');
    if (r.l.priceModel === 'quote_required') throw new UnprocessableEntityException('This listing needs a quote: send a request for quotation instead');
    if (!(await this.policy.verifiedSellerOrg(r.l.sellerUserId!, r.l.orgId))) throw new UnprocessableEntityException('The seller is not verified right now (BR-003)');
    const pkgs = (r.v.packages as { name: string; priceBdt: number; deliveryDays: number; includes: string[] }[] | null) ?? [];
    let amount = toNum(r.v.priceBdt);
    let pkg: (typeof pkgs)[number] | undefined;
    if (r.l.priceModel === 'package' || body.packageName) {
      pkg = pkgs.find((p) => p.name === body.packageName);
      if (!pkg) throw new UnprocessableEntityException(`Choose one of the packages: ${pkgs.map((p) => p.name).join(', ')}`);
      amount = pkg.priceBdt;
    }
    if (!amount || amount <= 0) throw new UnprocessableEntityException('This listing has no price to order at');
    const fee = await this.policy.currentFee(r.l.categoryId);
    if (!fee) throw new UnprocessableEntityException('No fee schedule is in force; operations must set one first');
    const feeBdt = this.policy.feeFor(amount, fee);
    const snapshot: Snapshot = {
      source: 'listing',
      title: { en: r.v.titleEn ?? '', bn: r.v.titleBn ?? '' },
      listingVersion: r.v.version,
      description: r.v.description,
      package: pkg ?? null,
      deliveryTerms: r.v.deliveryTerms,
      deliveryDays: pkg?.deliveryDays ?? null,
      requirements: body.requirements ?? null,
      fee: { basis: fee.basis, rate: fee.rate, feeBdt },
      termsAcceptedAt: new Date().toISOString(),
    };
    const row = await this.db.transaction(async (tx) => {
      const [o] = await tx
        .insert(orders)
        .values({ orgId: r.l.orgId, buyerUserId: auth.userId, sellerUserId: r.l.sellerUserId, listingId: r.l.id, listingVersionId: r.v.id, termsSnapshot: snapshot, amountBdt: money(amount), feeScheduleId: fee.id, status: 'pending_payment' })
        .returning();
      await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: o.id, fromStatus: null, toStatus: 'pending_payment', actorId: auth.userId, source: 'user' });
      return o;
    });
    await this.policy.log(auth, 'order.created', 'order', row.id, { listingId: r.l.id, version: r.v.version, amountBdt: amount, feeBdt }, ip);
    return this.detail(auth, row.id);
  }

  /**
   * FR-ORD-007: a paid order the seller has not accepted or declined within 48 hours expires, and a refund request
   * goes to Finance. Runs before reads and actions, so no background job is needed.
   */
  async expireOverdue(only?: string) {
    const due = await this.db.select().from(orders).where(and(eq(orders.status, 'paid_confirmed'), lt(orders.responseDueAt, new Date()), only ? eq(orders.id, only) : undefined));
    for (const o of due) {
      await this.db.transaction(async (tx) => {
        await tx.update(orders).set({ status: 'cancelled' }).where(eq(orders.id, o.id));
        await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: o.id, fromStatus: o.status, toStatus: 'cancelled', actorId: null, source: 'system' });
        await this.payments.refundOrder(tx, o, null, `Expired: seller did not accept or decline within ${SELLER_RESPONSE_HOURS} hours (FR-ORD-007)`, null);
      });
      await this.policy.log(null, 'order.expired', 'order', o.id, { hours: SELLER_RESPONSE_HOURS });
    }
  }

  private partyOf(auth: AuthContext, o: Order): Party | null {
    return o.buyerUserId === auth.userId ? 'buyer' : o.sellerUserId === auth.userId ? 'seller' : null;
  }

  private async load(auth: AuthContext, id: string) {
    await this.expireOverdue(id);
    const [o] = await this.db.select().from(orders).where(eq(orders.id, id));
    if (!o) throw new NotFoundException('Order not found');
    const party = this.partyOf(auth, o);
    if (!party && !STAFF_READ.includes(auth.activeRole ?? '')) throw new ForbiddenException('Not your order');
    return { o, party };
  }

  /** EP-088: my orders as buyer and/or seller; operations, support, finance and auditors see all. */
  async list(auth: AuthContext, q: z.infer<typeof OrderQuerySchema>) {
    await this.expireOverdue();
    const staff = STAFF_READ.includes(auth.activeRole ?? '');
    const mine = q.as === 'buyer' ? eq(orders.buyerUserId, auth.userId) : q.as === 'seller' ? eq(orders.sellerUserId, auth.userId) : or(eq(orders.buyerUserId, auth.userId), eq(orders.sellerUserId, auth.userId));
    const rows = await this.db
      .select()
      .from(orders)
      .where(and(staff && q.as === 'all' ? undefined : mine, q.status ? eq(orders.status, q.status) : undefined))
      .orderBy(desc(orders.createdAt))
      .limit(200);
    return { items: rows.map((o) => this.summary(o, this.partyOf(auth, o))) };
  }

  private summary(o: Order, party: Party | null) {
    const s = o.termsSnapshot as Snapshot;
    return { id: o.id, status: o.status, as: party, title: s.title ?? null, amountBdt: toNum(o.amountBdt), feeBdt: s.fee?.feeBdt ?? null, listingId: o.listingId, quoteId: o.quoteId, createdAt: o.createdAt, responseDueAt: o.responseDueAt };
  }

  /** EP-089: order with terms snapshot, timeline, payment, dispute, reviews and the actions open to the caller. */
  async detail(auth: AuthContext, id: string) {
    const { o, party } = await this.load(auth, id);
    const history = await this.db.select({ from: orderStatusHistory.fromStatus, to: orderStatusHistory.toStatus, by: orderStatusHistory.actorId, source: orderStatusHistory.source, at: orderStatusHistory.createdAt }).from(orderStatusHistory).where(eq(orderStatusHistory.orderId, id)).orderBy(asc(orderStatusHistory.createdAt));
    const pays = await this.db.select().from(paymentIntents).where(and(eq(paymentIntents.purpose, 'order'), eq(paymentIntents.purposeId, id))).orderBy(desc(paymentIntents.createdAt));
    const refundRows = pays.length ? await this.db.select().from(refunds).where(inArray(refunds.paymentIntentId, pays.map((p) => p.id))) : [];
    const [dispute] = await this.db.select().from(disputes).where(eq(disputes.orderId, id)).orderBy(desc(disputes.createdAt)).limit(1);
    const revs = await this.db.select({ authorId: reviews.authorId, rating: reviews.rating, body: reviews.body, at: reviews.createdAt }).from(reviews).where(eq(reviews.orderId, id));
    const names = await this.db.select({ id: users.id, name: users.displayName }).from(users).where(inArray(users.id, [o.buyerUserId!, o.sellerUserId!]));
    const name = (uid: string | null) => names.find((n) => n.id === uid)?.name ?? null;
    const deliveredAt = [...history].reverse().find((h) => h.to === 'delivered')?.at;
    const windowEnd = deliveredAt ? disputeWindowEnd(deliveredAt) : null;
    return {
      ...this.summary(o, party),
      buyer: { userId: o.buyerUserId, displayName: name(o.buyerUserId) },
      seller: { userId: o.sellerUserId, displayName: name(o.sellerUserId) },
      terms: o.termsSnapshot,
      timeline: history,
      payment: pays[0] ? this.payments.intentView(pays[0]) : null,
      refunds: refundRows.map((r) => ({ id: r.id, amountBdt: toNum(r.amountBdt), status: r.status, reason: r.reason })),
      dispute: dispute ? { id: dispute.id, status: dispute.status, reasonCode: dispute.reasonCode, details: dispute.details, outcome: dispute.outcome, resolutionNote: dispute.resolutionNote } : null,
      reviews: revs,
      windows: { sellerResponseHours: SELLER_RESPONSE_HOURS, disputeWindowDays: DISPUTE_WINDOW_DAYS, disputeOpenUntil: windowEnd },
      actions: party ? (Object.keys(MOVES) as Action[]).filter((a) => MOVES[a].by === party && MOVES[a].from.includes(o.status ?? '')) : [],
    };
  }

  /** EP-090: the state machine. Every move is recorded in the status history and the audit log. */
  async transition(auth: AuthContext, id: string, body: z.infer<typeof OrderTransitionSchema>, ip?: string) {
    const { o, party } = await this.load(auth, id);
    const move = MOVES[body.action];
    if (party !== move.by) {
      await this.policy.log(auth, 'order.action_denied', 'order', id, { action: body.action, party }, ip, 'denied');
      throw new ForbiddenException(`Only the ${move.by} can ${body.action.replace('_', ' ')} this order`);
    }
    if (!move.from.includes(o.status ?? '')) throw new ConflictException(`Cannot ${body.action.replace('_', ' ')} an order that is ${o.status?.replace('_', ' ')}`);
    await this.db.transaction(async (tx) => {
      await tx.update(orders).set({ status: move.to, acceptanceDueAt: body.action === 'deliver' ? disputeWindowEnd(new Date()) : o.acceptanceDueAt }).where(and(eq(orders.id, id), eq(orders.status, o.status!)));
      await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: id, fromStatus: o.status, toStatus: move.to, actorId: auth.userId, source: 'user' });
      if (move.to === 'cancelled' && o.status === 'paid_confirmed') {
        const reason = body.action === 'decline' ? `Seller declined: ${body.note}` : `Buyer cancelled before the seller accepted: ${body.note}`;
        await this.payments.refundOrder(tx, o, null, reason, null);
      }
    });
    await this.policy.log(auth, `order.${body.action}`, 'order', id, { from: o.status, to: move.to, note: body.note }, ip);
    return this.detail(auth, id);
  }

  /** EP-095: either party, until 7 days after delivery (Boss decision 08 Dec 2026). The order is held as disputed. */
  async openDispute(auth: AuthContext, id: string, body: z.infer<typeof DisputeRequestSchema>, ip?: string) {
    const { o, party } = await this.load(auth, id);
    if (!party) throw new ForbiddenException('Only the buyer or seller can open a dispute');
    if (!['paid_confirmed', 'accepted', 'in_progress', 'delivered', 'completed'].includes(o.status ?? '')) throw new UnprocessableEntityException(`A dispute cannot be opened on an order that is ${o.status}`);
    const [delivered] = await this.db.select({ at: orderStatusHistory.createdAt }).from(orderStatusHistory).where(and(eq(orderStatusHistory.orderId, id), eq(orderStatusHistory.toStatus, 'delivered'))).orderBy(desc(orderStatusHistory.createdAt)).limit(1);
    if (delivered && Date.now() > disputeWindowEnd(delivered.at).getTime()) {
      await this.policy.log(auth, 'dispute.open_refused', 'order', id, { reason: 'window closed' }, ip, 'denied');
      throw new UnprocessableEntityException(`Disputes can be opened up to ${DISPUTE_WINDOW_DAYS} days after delivery`);
    }
    const row = await this.db.transaction(async (tx) => {
      const [d] = await tx.insert(disputes).values({ orgId: o.orgId, orderId: id, raisedBy: auth.userId, reasonCode: body.reasonCode, details: body.details, status: 'open', legalHold: false }).returning();
      await tx.update(orders).set({ status: 'disputed' }).where(eq(orders.id, id));
      await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: id, fromStatus: o.status, toStatus: 'disputed', actorId: auth.userId, source: 'user' });
      return d;
    });
    await this.policy.log(auth, 'dispute.opened', 'order', id, { disputeId: row.id, reasonCode: body.reasonCode, party }, ip);
    return { id: row.id, status: row.status, orderStatus: 'disputed' };
  }

  async disputeQueue(status?: string) {
    const rows = await this.db
      .select({ d: disputes, o: orders })
      .from(disputes)
      .innerJoin(orders, eq(orders.id, disputes.orderId))
      .where(status ? eq(disputes.status, status) : inArray(disputes.status, ['open', 'under_review']))
      .orderBy(asc(disputes.createdAt));
    return { items: rows.map(({ d, o }) => ({ id: d.id, status: d.status, reasonCode: d.reasonCode, details: d.details, raisedBy: d.raisedBy, orderId: o.id, orderStatus: o.status, amountBdt: toNum(o.amountBdt), createdAt: d.createdAt })) };
  }

  /**
   * EP-096 (BR-011): operations decide with a note; never a party to the order. "release" completes the order;
   * a refund outcome sends a refund request to Finance (another person approves it).
   */
  async resolveDispute(auth: AuthContext, id: string, body: z.infer<typeof DisputeResolutionSchema>, ip?: string) {
    const [d] = await this.db.select().from(disputes).where(eq(disputes.id, id));
    if (!d) throw new NotFoundException('Dispute not found');
    if (!['open', 'under_review'].includes(d.status ?? '')) throw new UnprocessableEntityException('This dispute is already resolved');
    const [o] = await this.db.select().from(orders).where(eq(orders.id, d.orderId!));
    if (o.buyerUserId === auth.userId || o.sellerUserId === auth.userId) throw new ForbiddenException('You are a party to this order');
    const amount = Number(o.amountBdt);
    if (body.outcome === 'refund_partial' && (body.refundBdt ?? 0) >= amount) throw new UnprocessableEntityException('A partial refund must be less than the order amount');
    let refundId: string | null = null;
    await this.db.transaction(async (tx) => {
      await tx.update(disputes).set({ status: 'resolved', reviewerId: auth.userId, outcome: body.outcome, resolutionNote: body.note, resolvedAt: new Date() }).where(eq(disputes.id, id));
      if (body.outcome === 'release') {
        await tx.update(orders).set({ status: 'completed' }).where(eq(orders.id, o.id));
        await tx.insert(orderStatusHistory).values({ orgId: o.orgId, orderId: o.id, fromStatus: o.status, toStatus: 'completed', actorId: auth.userId, source: 'ops' });
      } else {
        refundId = await this.payments.refundOrder(tx, o, body.outcome === 'refund_full' ? amount : body.refundBdt!, `Dispute ${id}: ${body.note}`, auth.userId);
        if (!refundId) throw new UnprocessableEntityException('Nothing was paid on this order, so there is nothing to refund');
      }
    });
    await this.policy.log(auth, 'dispute.resolved', 'order', o.id, { disputeId: id, outcome: body.outcome, refundBdt: body.refundBdt, refundId, note: body.note }, ip);
    return { id, status: 'resolved', outcome: body.outcome, refundId };
  }

  /** EP-097: completed orders only, once per party; the review is about the other party. */
  async review(auth: AuthContext, id: string, body: z.infer<typeof ReviewRequestSchema>, ip?: string) {
    const { o, party } = await this.load(auth, id);
    if (!party) throw new ForbiddenException('Only the buyer or seller can review this order');
    if (o.status !== 'completed') throw new UnprocessableEntityException('Reviews open when the order is completed');
    const subject = party === 'buyer' ? o.sellerUserId : o.buyerUserId;
    const [row] = await this.db.insert(reviews).values({ orgId: o.orgId, orderId: id, authorId: auth.userId, subjectUserId: subject, rating: body.rating, body: body.body ?? null, moderationStatus: 'published' }).onConflictDoNothing().returning();
    if (!row) throw new ConflictException('You already reviewed this order');
    await this.policy.log(auth, 'review.created', 'order', id, { rating: body.rating, party }, ip);
    return { id: row.id, rating: row.rating, subjectUserId: subject };
  }
}

@ApiTags('orders')
@Controller()
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  @Post('orders')
  @RequireRoles('BUY', 'ENT', 'SME', 'INS')
  @ApiOperation({ summary: 'Order a fixed-price or package listing; terms and fee frozen (EP-087, FR-ORD-005, BR-010)' })
  @ApiBody({ schema: openapi(CreateOrderRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateOrderRequestSchema)) body: z.infer<typeof CreateOrderRequestSchema>) {
    return this.svc.create(req.auth, body, req.ip);
  }

  @Get('orders')
  @ApiOperation({ summary: 'My orders (buying / selling); staff roles see all (EP-088, FR-ORD-006)' })
  list(@Req() req: AuthedRequest, @Query(new ZodPipe(OrderQuerySchema)) q: z.infer<typeof OrderQuerySchema>) {
    return this.svc.list(req.auth, q);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Order with terms snapshot, timeline, payment, dispute and allowed actions (EP-089)' })
  detail(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.detail(req.auth, id);
  }

  @Post('orders/:id/transition')
  @HttpCode(200)
  @ApiOperation({ summary: 'Accept / decline / start / deliver / request revision / confirm / cancel (EP-090, FR-ORD-006/007/009)' })
  @ApiBody({ schema: openapi(OrderTransitionSchema) })
  transition(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(OrderTransitionSchema)) body: z.infer<typeof OrderTransitionSchema>) {
    return this.svc.transition(req.auth, id, body, req.ip);
  }

  @Post('orders/:id/disputes')
  @ApiOperation({ summary: 'Open a dispute, up to 7 days after delivery (EP-095, FR-ORD-012)' })
  @ApiBody({ schema: openapi(DisputeRequestSchema) })
  dispute(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(DisputeRequestSchema)) body: z.infer<typeof DisputeRequestSchema>) {
    return this.svc.openDispute(req.auth, id, body, req.ip);
  }

  @Post('orders/:id/reviews')
  @ApiOperation({ summary: 'Rate the other party of a completed order, once (EP-097, FR-ORD-013)' })
  @ApiBody({ schema: openapi(ReviewRequestSchema) })
  review(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ReviewRequestSchema)) body: z.infer<typeof ReviewRequestSchema>) {
    return this.svc.review(req.auth, id, body, req.ip);
  }

  @Get('ops/disputes')
  @RequireRoles('OPS', 'SUP', 'AUD', 'ADM')
  @ApiOperation({ summary: 'Dispute queue (FR-ORD-012)' })
  disputes(@Query('status') status?: string) {
    return this.svc.disputeQueue(status);
  }

  @Post('ops/disputes/:id/resolution')
  @HttpCode(200)
  @RequireRoles('OPS')
  @ApiOperation({ summary: 'Resolve a dispute: release, or full / partial refund request to Finance (EP-096, BR-011)' })
  @ApiBody({ schema: openapi(DisputeResolutionSchema) })
  resolve(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(DisputeResolutionSchema)) body: z.infer<typeof DisputeResolutionSchema>) {
    return this.svc.resolveDispute(req.auth, id, body, req.ip);
  }
}

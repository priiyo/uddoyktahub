import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentIntentRequestSchema, PspCallbackSchema, RefundDecisionSchema, SimulatePaymentSchema } from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, inArray, ne } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { loadEnv } from '../config/env.js';
import { DB, type Database } from '../db/database.module.js';
import { cohorts, disputes, enrolments, entrepreneurProfiles, feeSchedules, ledgerEntries, milestoneEvents, orderStatusHistory, orders, paymentIntents, pspCallbackEvents, refunds, subscriptions } from '../db/schema/index.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { MarketPolicy, money, responseDue, toNum } from './policy.js';

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
type Order = typeof orders.$inferSelect;
type Snapshot = { fee?: { basis: string; rate: number; feeBdt: number } };

/**
 * Payments (SRS §4.8). An order becomes paid ONLY from a verified gateway callback (FR-PAY-003, BR-008), never from a
 * browser redirect. The gateway is a DEMO simulator until a PSP is chosen (TBD-03); its callbacks are HMAC-signed and
 * go through exactly the same verification and idempotency path a real gateway's would.
 * Money records are append-only ledger entries; there is no wallet, balance or payout instruction (BR-012).
 */
@Injectable()
export class PaymentsService {
  private readonly env = loadEnv();
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly policy: MarketPolicy,
  ) {}

  private simSecret() {
    return createHash('sha256').update(`psp-sim:${this.env.BETTER_AUTH_SECRET}`).digest();
  }
  sign(raw: string) {
    return createHmac('sha256', this.simSecret()).update(raw).digest('hex');
  }

  /** EP-099: the amount always comes from the order on the server. Same Idempotency-Key = same intent. */
  async createIntent(auth: AuthContext, body: z.infer<typeof PaymentIntentRequestSchema>, key: string | undefined, ip?: string) {
    if (!key || key.length < 8 || key.length > 120) throw new BadRequestException('Send an Idempotency-Key header (8-120 characters)');
    const [existing] = await this.db.select().from(paymentIntents).where(eq(paymentIntents.idempotencyKey, key));
    if (existing) {
      if (existing.payerUserId !== auth.userId || existing.purposeId !== body.orderId) throw new ConflictException('This Idempotency-Key was used for another payment');
      return this.intentView(existing);
    }
    const [order] = await this.db.select().from(orders).where(eq(orders.id, body.orderId));
    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerUserId !== auth.userId) throw new ForbiddenException('Only the buyer can pay for this order');
    if (order.status !== 'pending_payment') throw new UnprocessableEntityException('This order is not waiting for payment');
    const [row] = await this.db
      .insert(paymentIntents)
      .values({ orgId: order.orgId, payerUserId: auth.userId, purpose: 'order', purposeId: order.id, amountBdt: order.amountBdt, psp: this.env.PSP_PROVIDER, status: 'pending', idempotencyKey: key })
      .returning();
    await this.policy.log(auth, 'payment.intent_created', 'order', order.id, { intentId: row.id, amountBdt: toNum(order.amountBdt), psp: row.psp }, ip);
    return this.intentView(row);
  }

  /** Payment intent for a subscription (FR-SUB-003); the amount comes from the plan on the server. */
  async subscriptionIntent(sub: typeof subscriptions.$inferSelect, amountBdt: string, payerUserId: string) {
    const [row] = await this.db
      .insert(paymentIntents)
      .values({ orgId: sub.orgId, payerUserId, purpose: 'subscription', purposeId: sub.id, amountBdt, psp: this.env.PSP_PROVIDER, status: 'pending', idempotencyKey: `sub_${sub.id}_${randomUUID()}` })
      .returning();
    return this.intentView(row);
  }

  /** Payment intent for a paid open batch (FR-LMS-006); the amount is the cohort's fee, read on the server. */
  async cohortIntent(enrolment: typeof enrolments.$inferSelect, cohort: typeof cohorts.$inferSelect, feeBdt: number) {
    const [row] = await this.db
      .insert(paymentIntents)
      .values({ orgId: cohort.orgId, payerUserId: enrolment.userId, purpose: 'cohort', purposeId: enrolment.id, amountBdt: money(feeBdt), psp: this.env.PSP_PROVIDER, status: 'pending', idempotencyKey: `coh_${enrolment.id}_${randomUUID()}` })
      .returning();
    return this.intentView(row);
  }

  intentView(p: typeof paymentIntents.$inferSelect) {
    return {
      id: p.id,
      purpose: p.purpose,
      orderId: p.purpose === 'order' ? p.purposeId : undefined,
      subscriptionId: p.purpose === 'subscription' ? p.purposeId : undefined,
      enrolmentId: p.purpose === 'cohort' ? p.purposeId : undefined,
      amountBdt: toNum(p.amountBdt),
      currency: p.currency,
      psp: p.psp,
      status: p.status,
      pspReference: p.pspReference,
      demo: p.psp === 'sim' ? 'DEMO gateway: no real money moves. Use POST /payments/intents/{id}/simulate to act as the gateway.' : undefined,
    };
  }

  /** EP-100: status is whatever verified callbacks have recorded; a return from the gateway page changes nothing. */
  async getIntent(auth: AuthContext, id: string) {
    const [p] = await this.db.select().from(paymentIntents).where(eq(paymentIntents.id, id));
    if (!p) throw new NotFoundException('Payment not found');
    if (p.payerUserId !== auth.userId && !['FIN', 'AUD'].includes(auth.activeRole ?? '')) throw new ForbiddenException('Not your payment');
    return this.intentView(p);
  }

  /** DEMO: act as the gateway. Builds a signed callback and sends it through the real callback handler. */
  async simulate(auth: AuthContext, id: string, body: z.infer<typeof SimulatePaymentSchema>) {
    if (this.env.PSP_PROVIDER !== 'sim') throw new NotFoundException();
    const [p] = await this.db.select().from(paymentIntents).where(eq(paymentIntents.id, id));
    if (!p || p.payerUserId !== auth.userId) throw new NotFoundException('Payment not found');
    const raw = JSON.stringify({ eventId: `sim_${p.id}_${body.outcome}`, intentId: p.id, status: body.outcome, amountBdt: Number(p.amountBdt), pspReference: `SIM-${p.id.slice(0, 8).toUpperCase()}` });
    return this.callback('sim', raw, this.sign(raw));
  }

  /**
   * EP-101: verify the signature, store the event once (duplicates are acknowledged, not re-applied), check the
   * amount, then move the intent and the order. FR-PAY-003/004, BR-008.
   */
  async callback(psp: string, raw: string, signature: string | undefined) {
    if (psp !== this.env.PSP_PROVIDER) throw new NotFoundException('Unknown gateway');
    const expected = Buffer.from(this.sign(raw));
    const valid = !!signature && signature.length === expected.length && timingSafeEqual(Buffer.from(signature), expected);
    let parsed: z.infer<typeof PspCallbackSchema> | null = null;
    try {
      parsed = PspCallbackSchema.parse(JSON.parse(raw));
    } catch {
      parsed = null;
    }
    const payloadHash = createHash('sha256').update(raw).digest('hex');
    // Only a correctly signed event may claim its event id; anything else is stored under its own unique id, so a
    // forged request can neither be mistaken for a duplicate nor block the real event later.
    const eventId = valid && parsed ? parsed.eventId : `rejected_${payloadHash.slice(0, 16)}_${randomUUID()}`;
    const [stored] = await this.db
      .insert(pspCallbackEvents)
      .values({ psp, eventId, payloadHash, signatureValid: valid, receivedAt: new Date() })
      .onConflictDoNothing()
      .returning();
    if (!stored) return { received: true, result: 'duplicate' };
    const finish = async (result: string) => {
      await this.db.update(pspCallbackEvents).set({ processedAt: new Date(), result }).where(eq(pspCallbackEvents.id, stored.id));
      await this.policy.log(null, 'payment.callback', 'payment', parsed?.intentId ?? null, { psp, eventId, result, signatureValid: valid });
      return { received: true, result };
    };
    if (!valid) {
      await finish('rejected_signature');
      throw new UnauthorizedException('Invalid gateway signature');
    }
    if (!parsed) return finish('rejected_payload');
    const [p] = await this.db.select().from(paymentIntents).where(eq(paymentIntents.id, parsed.intentId));
    if (!p) return finish('unknown_intent');
    if (Number(p.amountBdt) !== parsed.amountBdt) {
      await this.db.update(paymentIntents).set({ status: 'unknown' }).where(eq(paymentIntents.id, p.id));
      return finish('amount_mismatch');
    }
    if (p.status === 'paid' || p.status === 'refunded') return finish('already_final');
    if (parsed.status !== 'paid') {
      await this.db.update(paymentIntents).set({ status: parsed.status, pspReference: parsed.pspReference }).where(eq(paymentIntents.id, p.id));
      return finish(parsed.status);
    }
    const result = await this.db.transaction(async (tx) => {
      await tx.update(paymentIntents).set({ status: 'paid', pspReference: parsed.pspReference }).where(eq(paymentIntents.id, p.id));
      if (p.purpose === 'subscription') return this.activateSubscription(tx, p, parsed.pspReference);
      if (p.purpose === 'cohort') return this.confirmBatchSeat(tx, p, parsed.pspReference);
      const [order] = await tx.select().from(orders).where(eq(orders.id, p.purposeId!));
      if (!order || order.status !== 'pending_payment') {
        // Paid after the order was cancelled: money came in but the order cannot go ahead, so Finance gets a refund request.
        await tx.insert(ledgerEntries).values({ orgId: p.orgId, entryType: 'payment_captured', orderId: order?.id, paymentIntentId: p.id, amountBdt: p.amountBdt, direction: 'debit', reference: parsed.pspReference });
        await this.requestRefund(tx, p, Number(p.amountBdt), 'Payment arrived after the order was closed', null);
        return 'paid_order_closed_refund_requested';
      }
      const amount = Number(order.amountBdt);
      const fee = (order.termsSnapshot as Snapshot).fee?.feeBdt ?? 0;
      await tx.update(orders).set({ status: 'paid_confirmed', responseDueAt: responseDue() }).where(eq(orders.id, order.id));
      await tx.insert(orderStatusHistory).values({ orgId: order.orgId, orderId: order.id, fromStatus: 'pending_payment', toStatus: 'paid_confirmed', actorId: null, source: 'psp_callback' });
      await tx.insert(ledgerEntries).values([
        { orgId: order.orgId, entryType: 'payment_captured', orderId: order.id, paymentIntentId: p.id, amountBdt: money(amount), direction: 'debit', reference: parsed.pspReference },
        { orgId: order.orgId, entryType: 'platform_fee', orderId: order.id, paymentIntentId: p.id, amountBdt: money(fee), direction: 'credit', reference: 'fee snapshot at order time (BR-010)' },
        { orgId: order.orgId, entryType: 'seller_payable', orderId: order.id, paymentIntentId: p.id, amountBdt: money(amount - fee), direction: 'credit', reference: 'record only: no wallet or payout (BR-012)' },
      ]);
      await this.revenueMilestone(tx, order);
      return 'paid';
    });
    return finish(result);
  }

  /**
   * Subscription paid (FR-SUB-003): the subscription becomes active for 30 days from now (or from the end of the
   * current period when renewing). The whole amount is platform revenue, recorded once in the ledger.
   */
  private async activateSubscription(tx: Tx, p: typeof paymentIntents.$inferSelect, ref: string) {
    const [sub] = await tx.select().from(subscriptions).where(eq(subscriptions.id, p.purposeId!));
    await tx.insert(ledgerEntries).values([
      { orgId: p.orgId, entryType: 'payment_captured', paymentIntentId: p.id, amountBdt: p.amountBdt, direction: 'debit', reference: ref },
      { orgId: p.orgId, entryType: 'platform_fee', paymentIntentId: p.id, amountBdt: p.amountBdt, direction: 'credit', reference: 'subscription revenue' },
    ]);
    if (!sub || sub.status === 'cancelled' || sub.status === 'expired') {
      await this.requestRefund(tx, p, Number(p.amountBdt), 'Payment arrived after the subscription was closed', null);
      return 'paid_subscription_closed_refund_requested';
    }
    const base = sub.currentPeriodEnd && sub.currentPeriodEnd > new Date() ? sub.currentPeriodEnd : new Date();
    await tx.update(subscriptions).set({ status: 'active', currentPeriodEnd: new Date(base.getTime() + 30 * 86_400_000) }).where(eq(subscriptions.id, sub.id));
    // An upgrade or downgrade replaces the plan the person had: that one ends now.
    await tx
      .update(subscriptions)
      .set({ status: 'cancelled', cancelAt: new Date() })
      .where(and(eq(subscriptions.subscriberUserId, sub.subscriberUserId!), ne(subscriptions.id, sub.id), inArray(subscriptions.status, ['active', 'grace'])));
    return 'paid';
  }

  /**
   * Batch fee paid (FR-LMS-006/007, BR-008): the seat is confirmed only now. Capacity is checked again under a row
   * lock; if the batch filled up or closed meanwhile, the learner is not enrolled and Finance gets a refund request.
   * Who keeps the fee (platform vs venue partner) is not decided, so it is recorded as one platform line (SAMPLE).
   */
  private async confirmBatchSeat(tx: Tx, p: typeof paymentIntents.$inferSelect, ref: string) {
    await tx.insert(ledgerEntries).values([
      { orgId: p.orgId, entryType: 'payment_captured', paymentIntentId: p.id, amountBdt: p.amountBdt, direction: 'debit', reference: ref },
      { orgId: p.orgId, entryType: 'platform_fee', paymentIntentId: p.id, amountBdt: p.amountBdt, direction: 'credit', reference: 'batch fee (split with venue partner not decided)' },
    ]);
    const [enr] = await tx.select().from(enrolments).where(eq(enrolments.id, p.purposeId!));
    const [cohort] = enr?.cohortId ? await tx.select().from(cohorts).where(eq(cohorts.id, enr.cohortId)).for('update') : [];
    const refund = async (why: string, result: string) => {
      await this.requestRefund(tx, p, Number(p.amountBdt), why, null);
      return result;
    };
    if (!enr || !cohort || enr.status !== 'pending_payment') return refund('Payment arrived for an enrolment that is no longer waiting for payment', 'paid_enrolment_closed_refund_requested');
    const [{ taken }] = await tx
      .select({ taken: count() })
      .from(enrolments)
      .where(and(eq(enrolments.cohortId, cohort.id), inArray(enrolments.status, ['invited', 'enrolled', 'completed'])));
    const closed = !['open', 'running'].includes(cohort.status ?? '') || (cohort.enrolClosesAt && new Date() > cohort.enrolClosesAt);
    if (closed || taken >= (cohort.seats ?? 0)) {
      await tx.update(enrolments).set({ status: 'withdrawn', updatedAt: new Date() }).where(eq(enrolments.id, enr.id));
      return refund('The batch filled up or closed before the payment arrived', 'paid_batch_full_refund_requested');
    }
    await tx.update(enrolments).set({ status: 'enrolled', updatedAt: new Date() }).where(eq(enrolments.id, enr.id));
    return 'paid';
  }

  /** FR-ENT-007: the seller's first verified revenue is recorded only here, from a verified gateway callback. */
  private async revenueMilestone(tx: Tx, order: Order) {
    const [profile] = await tx.select({ id: entrepreneurProfiles.id }).from(entrepreneurProfiles).where(eq(entrepreneurProfiles.userId, order.sellerUserId!));
    if (!profile) return;
    const existing = await tx.select({ kind: milestoneEvents.kind }).from(milestoneEvents).where(and(eq(milestoneEvents.profileId, profile.id), inArray(milestoneEvents.kind, ['first_order', 'first_verified_revenue'])));
    const have = new Set(existing.map((e) => e.kind));
    const add = (['first_order', 'first_verified_revenue'] as const).filter((k) => !have.has(k));
    if (add.length) await tx.insert(milestoneEvents).values(add.map((kind) => ({ profileId: profile.id, kind, evidenceRef: `order ${order.id}`, orderId: order.id, verifiedAt: new Date() })));
  }

  /** A refund request waits for a Finance checker (FR-PAY-008, BR-011). requestedBy null = the system. */
  async requestRefund(tx: Tx | Database, p: typeof paymentIntents.$inferSelect, amount: number, reason: string, requestedBy: string | null) {
    const open = await tx.select({ id: refunds.id }).from(refunds).where(and(eq(refunds.paymentIntentId, p.id), inArray(refunds.status, ['requested', 'approved', 'submitted'])));
    if (open.length) return open[0].id;
    const [r] = await tx.insert(refunds).values({ orgId: p.orgId, paymentIntentId: p.id, amountBdt: money(amount), reason, requestedBy, status: 'requested' }).returning();
    return r.id;
  }

  /** Refund for an order, if it was paid. Returns null when nothing was captured. */
  async refundOrder(tx: Tx | Database, order: Order, amount: number | null, reason: string, requestedBy: string | null) {
    const [p] = await tx.select().from(paymentIntents).where(and(eq(paymentIntents.purpose, 'order'), eq(paymentIntents.purposeId, order.id), eq(paymentIntents.status, 'paid')));
    if (!p) return null;
    return this.requestRefund(tx, p, amount ?? Number(p.amountBdt), reason, requestedBy);
  }

  async refundQueue(status = 'requested') {
    const rows = await this.db
      .select({ r: refunds, orderId: paymentIntents.purposeId, paid: paymentIntents.amountBdt })
      .from(refunds)
      .innerJoin(paymentIntents, eq(paymentIntents.id, refunds.paymentIntentId))
      .where(eq(refunds.status, status))
      .orderBy(asc(refunds.createdAt));
    return { items: rows.map(({ r, orderId, paid }) => ({ id: r.id, orderId, amountBdt: toNum(r.amountBdt), paidBdt: toNum(paid), reason: r.reason, requestedBy: r.requestedBy, status: r.status, createdAt: r.createdAt })) };
  }

  /**
   * EP-108 (checker step): Finance approves or rejects. The checker can never be the requester. Approval sends the
   * refund to the (DEMO) gateway and records reversing ledger entries; the original entries are never edited.
   */
  async decideRefund(auth: AuthContext, id: string, body: z.infer<typeof RefundDecisionSchema>, ip?: string) {
    const [r] = await this.db.select().from(refunds).where(eq(refunds.id, id));
    if (!r) throw new NotFoundException('Refund not found');
    if (r.status !== 'requested') throw new UnprocessableEntityException('This refund is already decided');
    if (r.requestedBy === auth.userId) {
      await this.policy.log(auth, 'refund.decision_refused', 'refund', id, { reason: 'maker cannot be checker' }, ip, 'denied');
      throw new ForbiddenException('You requested this refund, so another person must decide it');
    }
    const [p] = await this.db.select().from(paymentIntents).where(eq(paymentIntents.id, r.paymentIntentId!));
    const [order] = p?.purposeId ? await this.db.select().from(orders).where(eq(orders.id, p.purposeId)) : [];
    if (body.decision === 'reject') {
      await this.db.transaction(async (tx) => {
        await tx.update(refunds).set({ status: 'rejected', decidedBy: auth.userId }).where(eq(refunds.id, id));
        // A refund that came from a dispute decision goes back to operations to decide again.
        if (order?.status === 'disputed') await tx.update(disputes).set({ status: 'under_review' }).where(and(eq(disputes.orderId, order.id), eq(disputes.status, 'resolved')));
      });
      await this.policy.log(auth, 'refund.rejected', 'refund', id, { note: body.note, orderId: order?.id }, ip);
      return { id, status: 'rejected' };
    }
    const amount = Number(r.amountBdt);
    const full = amount >= Number(p.amountBdt);
    await this.db.transaction(async (tx) => {
      await tx.update(refunds).set({ status: 'completed', decidedBy: auth.userId, pspReference: `SIM-RF-${id.slice(0, 8).toUpperCase()}` }).where(eq(refunds.id, id));
      const original = await tx.select().from(ledgerEntries).where(and(eq(ledgerEntries.paymentIntentId, p.id), inArray(ledgerEntries.entryType, ['platform_fee', 'seller_payable'])));
      const share = amount / Number(p.amountBdt);
      await tx.insert(ledgerEntries).values([
        { orgId: p.orgId, entryType: 'refund' as const, orderId: order?.id, paymentIntentId: p.id, amountBdt: money(amount), direction: 'credit' as const, reference: `refund ${id}` },
        ...original.map((e) => ({ orgId: e.orgId, entryType: e.entryType as 'platform_fee' | 'seller_payable', orderId: e.orderId, paymentIntentId: p.id, amountBdt: money(Number(e.amountBdt) * share), direction: 'debit' as const, reference: `reversal for refund ${id}`, reversesEntryId: e.id })),
      ]);
      if (full) await tx.update(paymentIntents).set({ status: 'refunded' }).where(eq(paymentIntents.id, p.id));
      if (order && ['cancelled', 'disputed'].includes(order.status ?? '')) {
        const to = full ? 'refunded' : 'completed';
        await tx.update(orders).set({ status: to }).where(eq(orders.id, order.id));
        await tx.insert(orderStatusHistory).values({ orgId: order.orgId, orderId: order.id, fromStatus: order.status, toStatus: to, actorId: auth.userId, source: 'ops' });
      }
    });
    await this.policy.log(auth, 'refund.completed', 'refund', id, { amountBdt: amount, full, orderId: order?.id, note: body.note }, ip);
    return { id, status: 'completed', amountBdt: amount };
  }

  /** EP-104 */
  async feeSchedules() {
    const rows = await this.db.select().from(feeSchedules).orderBy(desc(feeSchedules.effectiveFrom));
    return { items: rows.map((f) => ({ id: f.id, categoryId: f.categoryId, basis: f.basis, rate: toNum(f.rate), effectiveFrom: f.effectiveFrom, effectiveTo: f.effectiveTo })), note: 'Sample rate (working assumption, TBD-06); not an approved commercial term.' };
  }

  /** EP-106: append-only ledger. GMV (payments captured) is reported apart from fee revenue (FR-PAY-010). */
  async ledger(orderId?: string) {
    const rows = await this.db.select().from(ledgerEntries).where(orderId ? eq(ledgerEntries.orderId, orderId) : undefined).orderBy(desc(ledgerEntries.createdAt)).limit(500);
    const sum = (type: string, dir: string) => rows.filter((e) => e.entryType === type && e.direction === dir).reduce((a, e) => a + Number(e.amountBdt), 0);
    return {
      items: rows.map((e) => ({ id: e.id, at: e.createdAt, type: e.entryType, direction: e.direction, amountBdt: toNum(e.amountBdt), orderId: e.orderId, paymentIntentId: e.paymentIntentId, reference: e.reference, reversesEntryId: e.reversesEntryId })),
      totals: {
        gmvCapturedBdt: money(sum('payment_captured', 'debit')),
        feeRevenueBdt: money(sum('platform_fee', 'credit') - sum('platform_fee', 'debit')),
        refundedBdt: money(sum('refund', 'credit')),
      },
    };
  }

  /**
   * EP-107: the seller's fee and settlement RECORDS per order (FR-PAY-007, BR-012). "Payable" is what the platform owes
   * the seller outside this system; nothing here is a balance the seller can withdraw.
   */
  async settlements(auth: AuthContext) {
    const rows = await this.db
      .select({ e: ledgerEntries, status: orders.status })
      .from(ledgerEntries)
      .innerJoin(orders, eq(orders.id, ledgerEntries.orderId))
      .where(and(eq(orders.sellerUserId, auth.userId), inArray(ledgerEntries.entryType, ['payment_captured', 'platform_fee', 'seller_payable'])));
    const byOrder = new Map<string, { orderId: string; orderStatus: string; grossBdt: number; feeBdt: number; payableBdt: number }>();
    for (const { e, status } of rows) {
      const o = byOrder.get(e.orderId!) ?? { orderId: e.orderId!, orderStatus: status ?? '', grossBdt: 0, feeBdt: 0, payableBdt: 0 };
      const v = Number(e.amountBdt) * (e.reversesEntryId ? -1 : 1);
      if (e.entryType === 'payment_captured') o.grossBdt += v;
      if (e.entryType === 'platform_fee') o.feeBdt += v;
      if (e.entryType === 'seller_payable') o.payableBdt += v;
      byOrder.set(e.orderId!, o);
    }
    const items = [...byOrder.values()].map((o) => ({ ...o, state: o.orderStatus === 'completed' ? 'calculated' : ['refunded', 'cancelled'].includes(o.orderStatus) ? 'reversed' : 'on_hold' }));
    const t = (k: 'grossBdt' | 'feeBdt' | 'payableBdt', state?: string) => money(items.filter((i) => !state || i.state === state).reduce((a, i) => a + i[k], 0));
    return {
      items,
      totals: { grossBdt: t('grossBdt'), feeBdt: t('feeBdt'), payableCalculatedBdt: t('payableBdt', 'calculated'), payableOnHoldBdt: t('payableBdt', 'on_hold') },
      note: 'Records only. UddoyktaHub holds no wallet or balance and sends no payouts (BR-012); payment to the seller happens outside the platform.',
    };
  }
}

@ApiTags('payments')
@Controller()
export class PaymentsController {
  constructor(private readonly svc: PaymentsService) {}

  @Post('payments/intents')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Start paying for an order; amount from the server (EP-099, FR-PAY-002)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBody({ schema: openapi(PaymentIntentRequestSchema) })
  create(@Req() req: AuthedRequest, @Headers('idempotency-key') key: string | undefined, @Body(new ZodPipe(PaymentIntentRequestSchema)) body: z.infer<typeof PaymentIntentRequestSchema>) {
    return this.svc.createIntent(req.auth, body, key, req.ip);
  }

  @Get('payments/intents/:id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Payment status from verified callbacks only (EP-100, BR-008)' })
  get(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.getIntent(req.auth, id);
  }

  @Post('payments/intents/:id/simulate')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'DEMO gateway: pay or fail this intent through a signed callback (no real money)' })
  @ApiBody({ schema: openapi(SimulatePaymentSchema) })
  simulate(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(SimulatePaymentSchema)) body: z.infer<typeof SimulatePaymentSchema>) {
    return this.svc.simulate(req.auth, id, body);
  }

  @Post('psp/:psp/callbacks')
  @HttpCode(200)
  @ApiOperation({ summary: 'Gateway server-to-server callback: signature checked, idempotent on event id (EP-101, FR-PAY-003/004)' })
  @ApiHeader({ name: 'X-PSP-Signature', required: true })
  callback(@Param('psp') psp: string, @Headers('x-psp-signature') sig: string | undefined, @Body() body: unknown) {
    return this.svc.callback(psp, JSON.stringify(body ?? {}), sig);
  }

  @Get('finance/refunds')
  @UseGuards(AuthGuard)
  @RequireRoles('FIN', 'AUD')
  @ApiOperation({ summary: 'Refund requests waiting for a Finance decision (FR-PAY-008)' })
  refunds(@Query('status') status?: string) {
    return this.svc.refundQueue(status);
  }

  @Post('finance/refunds/:id/decision')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('FIN')
  @ApiOperation({ summary: 'Approve or reject a refund; checker is never the requester (EP-108, FR-PAY-008, BR-011)' })
  @ApiBody({ schema: openapi(RefundDecisionSchema) })
  decideRefund(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(RefundDecisionSchema)) body: z.infer<typeof RefundDecisionSchema>) {
    return this.svc.decideRefund(req.auth, id, body, req.ip);
  }

  @Get('finance/fee-schedules')
  @UseGuards(AuthGuard)
  @RequireRoles('FIN', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Fee schedules (EP-104, FR-PAY-006)' })
  fees() {
    return this.svc.feeSchedules();
  }

  @Get('finance/ledger')
  @UseGuards(AuthGuard)
  @RequireRoles('FIN', 'AUD')
  @ApiOperation({ summary: 'Append-only ledger with GMV separate from fee revenue (EP-106, FR-PAY-007/010/012)' })
  ledger(@Query('orderId') orderId?: string) {
    return this.svc.ledger(orderId);
  }

  @Get('me/settlements')
  @UseGuards(AuthGuard)
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Seller fee and settlement records; no wallet or payouts (EP-107, BR-012)' })
  settlements(@Req() req: AuthedRequest) {
    return this.svc.settlements(req.auth);
  }
}

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ListingListSchema } from '@uddoyktahub/contracts';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { orderStatusHistory, orders, organizations, verificationCases } from '../src/db/schema/index.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
const DAY = 86_400_000;
const day = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);
type Session = { cookie: string[]; userId: string; roles: { role: string; orgId: string | null; orgName: string | null }[] };

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)('Marketplace: verification, listings, RFQ, orders, payments, disputes (e2e)', () => {
  let app: INestApplication;
  let db: Database;
  let sms: DevSmsSender;
  const http = () => request(app.getHttpServer());

  async function signIn(local: string): Promise<Session> {
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: local }).expect(200);
    const code = sms.lastTo(`+88${local}`)?.text.match(/\d{6}/)?.[0] ?? '';
    const res = await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: local, code }).expect(200);
    return { cookie: res.headers['set-cookie'] as unknown as string[], userId: res.body.me.user.id, roles: res.body.me.roles };
  }
  async function use(s: Session, role: string) {
    const r = s.roles.find((x) => x.role === role);
    await http().post('/api/v1/me/context').set('Cookie', s.cookie).send({ role, orgId: r?.orgId ?? null }).expect(200);
    return r?.orgId ?? null;
  }
  const as = (s: Session) => ({
    get: (p: string) => http().get(`/api/v1${p}`).set('Cookie', s.cookie),
    post: (p: string, body: object = {}) => http().post(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
  });

  let rahima: Session; // SEL at Rahima's Nakshi Studio (not verified at start)
  let farhan: Session; // SEL at Farhan Design Lab (verified)
  let sadia: Session; // BUY at Meghna Textiles
  let karim: Session; // SME / BUY at Karim Agro
  let arif: Session; // OPS
  let shirin: Session; // FIN
  let logoId: string; // Farhan's fixed-price DEMO listing
  let packageId: string;

  async function paidOrder(listingId: string, extra: object = {}) {
    const o = await as(sadia).post('/orders', { listingId, acceptTerms: true, ...extra }).expect(201);
    const key = `test-${o.body.id}`;
    const intent = await as(sadia).post('/payments/intents', { orderId: o.body.id }).set('Idempotency-Key', key).expect(201);
    await as(sadia).post(`/payments/intents/${intent.body.id}/simulate`, { outcome: 'paid' }).expect(200);
    return { orderId: o.body.id as string, intentId: intent.body.id as string };
  }
  const move = (s: Session, id: string, action: string, note?: string) => as(s).post(`/orders/${id}/transition`, { action, note });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, env);
    await app.init();
    db = app.get(DB);
    sms = app.get(SMS_SENDER);
    await runMigrations(db);
    await seedReference(db);
    await seedDemo(db);
    // Start every run from an unverified Rahima with one pending case (the DB is shared between runs).
    const [org] = await db.select().from(organizations).where(eq(organizations.legalName, "Rahima's Nakshi Studio"));
    await db.update(organizations).set({ status: 'submitted', verifiedAt: null }).where(eq(organizations.id, org.id));
    await db.update(verificationCases).set({ status: 'approved' }).where(and(eq(verificationCases.subjectId, org.id), eq(verificationCases.status, 'pending')));
    await db.insert(verificationCases).values({ orgId: org.id, subjectType: 'seller', subjectId: org.id, level: 'basic', status: 'pending' });

    [rahima, farhan, sadia, karim, arif, shirin] = await Promise.all(['01710000101', '01510000505', '01310000606', '01610000404', '01710000707', '01810000808'].map((p) => signIn(p)));
    await use(rahima, 'SEL');
    await use(karim, 'BUY');

    const list = ListingListSchema.parse((await http().get('/api/v1/listings?q=DEMO').expect(200)).body);
    logoId = list.items.find((l) => l.titleEn.startsWith('Logo and brand'))!.id;
    packageId = list.items.find((l) => l.titleEn.startsWith('Facebook page'))!.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('public catalogue: categories, search filters and the fee notice (EP-070/072/073)', async () => {
    const cats = await http().get('/api/v1/categories').expect(200);
    expect(cats.body.items.map((c: { slug: string }) => c.slug)).toContain('design');
    expect(cats.body.items.map((c: { slug: string }) => c.slug)).not.toContain('events');
    const ctg = await http().get('/api/v1/listings?location=Chattogram').expect(200);
    expect(ctg.body.items.map((l: { id: string }) => l.id)).toContain(logoId);
    const cheap = await http().get('/api/v1/listings?maxPrice=3500&q=DEMO').expect(200);
    expect(cheap.body.items.map((l: { id: string }) => l.id)).toEqual([packageId]);
    const detail = await http().get(`/api/v1/listings/${logoId}`).expect(200);
    expect(detail.body).toMatchObject({ priceBdt: 4500, seller: { verified: true }, feeNotice: { basis: 'percent', rate: 10 } });
  });

  it('BR-003: an unverified seller cannot list; operations verify with segregation of duties (EP-023/027/028/074)', async () => {
    const content = { titleEn: 'Nakshi kantha cushion covers', titleBn: 'নকশি কাঁথার কুশন কভার', description: 'Hand stitched', priceModel: 'fixed', priceBdt: 1200, deliveryTerms: 'Ships in 5 days', coverage: ['Rajshahi', 'Online'] };
    const cats = (await http().get('/api/v1/categories')).body.items as { id: string; slug: string }[];
    const craft = cats.find((c) => c.slug === 'craft')!.id;
    await as(rahima).post('/listings', { categoryId: craft, kind: 'product', content }).expect(403);
    await as(sadia).get('/ops/verification-cases').expect(403);

    const queue = await as(arif).get('/ops/verification-cases').expect(200);
    const c = queue.body.items.find((x: { orgName: string }) => x.orgName === "Rahima's Nakshi Studio");
    await as(arif).post(`/ops/verification-cases/${c.id}/decision`, { decision: 'reject' }).expect(400); // reason required
    await as(arif).post(`/ops/verification-cases/${c.id}/decision`, { decision: 'approve' }).expect(200);

    const created = await as(rahima).post('/listings', { categoryId: craft, kind: 'product', content }).expect(201);
    expect(created.body).toMatchObject({ status: 'draft', version: 1 });
    await http().get(`/api/v1/listings/${created.body.id}`).expect(404); // drafts are not public
    await as(rahima).post(`/listings/${created.body.id}/submit`).expect(200);
    await as(arif).post(`/ops/moderation/listing/${created.body.id}`, { action: 'request_revision' }).expect(400);
    const published = await as(arif).post(`/ops/moderation/listing/${created.body.id}`, { action: 'approve' }).expect(200);
    expect(published.body.status).toBe('published');
    await http().get(`/api/v1/listings/${created.body.id}`).expect(200);
  });

  it('happy path: order, signed payment callback, fee snapshot, state machine, review, settlement records (EP-087..090, 097, 099..101, 106, 107)', async () => {
    await use(sadia, 'BUY');
    await as(farhan).post('/orders', { listingId: logoId, acceptTerms: true }).expect(403); // seller role cannot buy
    const order = await as(sadia).post('/orders', { listingId: logoId, acceptTerms: true }).expect(201);
    expect(order.body).toMatchObject({ status: 'pending_payment', amountBdt: 4500, feeBdt: 450, actions: ['cancel'] });

    await as(sadia).post('/payments/intents', { orderId: order.body.id }).expect(400); // no Idempotency-Key
    const key = `test-${order.body.id}`;
    const i1 = await as(sadia).post('/payments/intents', { orderId: order.body.id }).set('Idempotency-Key', key).expect(201);
    const i2 = await as(sadia).post('/payments/intents', { orderId: order.body.id }).set('Idempotency-Key', key).expect(201);
    expect(i2.body.id).toBe(i1.body.id);
    expect(i1.body).toMatchObject({ status: 'pending', amountBdt: 4500 });

    // A forged callback is refused and changes nothing (BR-008).
    const forged = { eventId: 'forged-1', intentId: i1.body.id, status: 'paid', amountBdt: 4500, pspReference: 'X' };
    await http().post('/api/v1/psp/sim/callbacks').set('X-PSP-Signature', 'deadbeef').send(forged).expect(401);
    expect((await as(sadia).get(`/payments/intents/${i1.body.id}`)).body.status).toBe('pending');

    const paid = await as(sadia).post(`/payments/intents/${i1.body.id}/simulate`, { outcome: 'paid' }).expect(200);
    expect(paid.body.result).toBe('paid');
    const again = await as(sadia).post(`/payments/intents/${i1.body.id}/simulate`, { outcome: 'paid' }).expect(200);
    expect(again.body.result).toBe('duplicate');

    const seen = await as(farhan).get(`/orders/${order.body.id}`).expect(200);
    expect(seen.body).toMatchObject({ status: 'paid_confirmed', as: 'seller', actions: ['accept', 'decline'] });
    expect(new Date(seen.body.responseDueAt).getTime() - Date.now()).toBeGreaterThan(47 * 3600_000);

    // Material terms are locked while the order is active (FR-MKT-010).
    const manage = await as(farhan).get(`/listings/${logoId}/manage`).expect(200);
    const content = { titleEn: manage.body.titleEn, titleBn: manage.body.titleBn, description: manage.body.description, priceModel: 'fixed', priceBdt: 5000, deliveryTerms: manage.body.deliveryTerms, coverage: manage.body.coverage };
    await as(farhan).post(`/listings/${logoId}/versions`, { content, changeNote: 'New price' }).expect(409);

    await move(sadia, order.body.id, 'accept').expect(403);
    await move(farhan, order.body.id, 'deliver').expect(409);
    for (const a of ['accept', 'start', 'deliver']) await move(farhan, order.body.id, a).expect(200);
    await as(sadia).post(`/orders/${order.body.id}/reviews`, { rating: 5 }).expect(422); // not completed yet
    const done = await move(sadia, order.body.id, 'confirm').expect(200);
    expect(done.body.status).toBe('completed');
    expect(done.body.timeline.map((t: { to: string }) => t.to)).toEqual(['pending_payment', 'paid_confirmed', 'accepted', 'in_progress', 'delivered', 'completed']);
    expect(done.body.timeline[1].source).toBe('psp_callback');

    await as(sadia).post(`/orders/${order.body.id}/reviews`, { rating: 5, body: 'Clear and on time' }).expect(201);
    await as(sadia).post(`/orders/${order.body.id}/reviews`, { rating: 4 }).expect(409);
    const detail = await http().get(`/api/v1/listings/${logoId}`).expect(200);
    expect(detail.body.rating.count).toBeGreaterThanOrEqual(1);

    const ledger = await as(shirin).get(`/finance/ledger?orderId=${order.body.id}`).expect(200);
    expect(ledger.body.items.map((e: { type: string }) => e.type).sort()).toEqual(['payment_captured', 'platform_fee', 'seller_payable']);
    expect(ledger.body.totals).toMatchObject({ gmvCapturedBdt: '4500.00', feeRevenueBdt: '450.00' });
    await as(sadia).get('/finance/ledger').expect(403);

    const s = await as(farhan).get('/me/settlements').expect(200);
    expect(s.body.items.find((x: { orderId: string }) => x.orderId === order.body.id)).toMatchObject({ state: 'calculated', grossBdt: 4500, feeBdt: 450, payableBdt: 4050 });
    expect(s.body.note).toContain('no wallet');
  });

  it('48-hour response window: an unanswered paid order expires and Finance (checker) completes the refund (FR-ORD-007, FR-PAY-008)', async () => {
    const { orderId } = await paidOrder(packageId, { packageName: 'Basic' });
    await db.update(orders).set({ responseDueAt: new Date(Date.now() - 60_000) }).where(eq(orders.id, orderId));
    const expired = await as(sadia).get(`/orders/${orderId}`).expect(200);
    expect(expired.body.status).toBe('cancelled');
    expect(expired.body.refunds[0]).toMatchObject({ amountBdt: 3000, status: 'requested' });
    await move(farhan, orderId, 'accept').expect(409);

    await as(arif).post(`/finance/refunds/${expired.body.refunds[0].id}/decision`, { decision: 'approve', note: 'x' }).expect(403); // OPS is not Finance
    await as(shirin).post(`/finance/refunds/${expired.body.refunds[0].id}/decision`, { decision: 'approve', note: 'Seller did not respond' }).expect(200);
    const after = await as(sadia).get(`/orders/${orderId}`).expect(200);
    expect(after.body).toMatchObject({ status: 'refunded', payment: { status: 'refunded' } });
    const ledger = await as(shirin).get(`/finance/ledger?orderId=${orderId}`).expect(200);
    expect(ledger.body.items.filter((e: { reversesEntryId: string | null }) => e.reversesEntryId)).toHaveLength(2);
  });

  it('disputes: 7-day window after delivery, operations decide, refund needs a different Finance person (FR-ORD-012, BR-011)', async () => {
    const { orderId } = await paidOrder(logoId);
    for (const a of ['accept', 'start', 'deliver']) await move(farhan, orderId, a).expect(200);
    const opened = await as(sadia).post(`/orders/${orderId}/disputes`, { reasonCode: 'not_as_described', details: 'Colours differ from the brief' }).expect(201);
    expect(opened.body.orderStatus).toBe('disputed');
    await move(sadia, orderId, 'confirm').expect(409);

    const queue = await as(arif).get('/ops/disputes').expect(200);
    expect(queue.body.items.map((d: { id: string }) => d.id)).toContain(opened.body.id);
    await as(arif).post(`/ops/disputes/${opened.body.id}/resolution`, { outcome: 'refund_partial', note: 'Half the work redone' }).expect(400);
    const res = await as(arif).post(`/ops/disputes/${opened.body.id}/resolution`, { outcome: 'refund_partial', refundBdt: 1000, note: 'Partial refund for colour changes' }).expect(200);
    await as(shirin).post(`/finance/refunds/${res.body.refundId}/decision`, { decision: 'approve', note: 'As decided by operations' }).expect(200);
    const after = await as(sadia).get(`/orders/${orderId}`).expect(200);
    expect(after.body).toMatchObject({ status: 'completed', dispute: { status: 'resolved', outcome: 'refund_partial' } });

    // Outside the window: delivered more than 7 days ago.
    const late = await paidOrder(logoId);
    for (const a of ['accept', 'start', 'deliver']) await move(farhan, late.orderId, a).expect(200);
    await db.update(orderStatusHistory).set({ createdAt: new Date(Date.now() - 8 * DAY) }).where(and(eq(orderStatusHistory.orderId, late.orderId), eq(orderStatusHistory.toStatus, 'delivered')));
    await as(sadia).post(`/orders/${late.orderId}/disputes`, { reasonCode: 'quality', details: 'Too late' }).expect(422);
  });

  it('RFQ: buyer asks, operations invite verified sellers, one quote accepted becomes an order (FR-ORD-001..004)', async () => {
    await as(karim).post('/rfqs', { title: 'Label design', scope: 'Labels for 3 products', budgetMinBdt: 9000, budgetMaxBdt: 5000, location: 'Bogura', deadline: day(10) }).expect(400);
    await as(karim).post('/rfqs', { title: 'Label design', scope: 'Labels for 3 products', location: 'Bogura', deadline: day(-1) }).expect(422);
    const rfq = await as(karim).post('/rfqs', { title: 'Label design (test)', scope: 'Labels for 3 products', budgetMinBdt: 5000, budgetMaxBdt: 9000, location: 'Bogura', deadline: day(10) }).expect(201);

    await as(arif).post(`/rfqs/${rfq.body.id}/distribution`, { sellerUserIds: [karim.userId] }).expect(422); // not a seller
    await as(arif).post(`/rfqs/${rfq.body.id}/distribution`, { sellerUserIds: [farhan.userId] }).expect(200);
    const inbox = await as(farhan).get('/me/rfq-invitations').expect(200);
    expect(inbox.body.items.map((r: { id: string }) => r.id)).toContain(rfq.body.id);

    await as(rahima).post(`/rfqs/${rfq.body.id}/quotes`, { priceBdt: 6000, scope: 'x', timelineDays: 5, validUntil: day(5) }).expect(403); // not invited
    await as(farhan).post(`/rfqs/${rfq.body.id}/quotes`, { priceBdt: 8000, scope: 'Three labels', timelineDays: 6, validUntil: day(5) }).expect(201);
    const q = await as(farhan).post(`/rfqs/${rfq.body.id}/quotes`, { priceBdt: 7000, scope: 'Three labels, print-ready', timelineDays: 6, validUntil: day(5) }).expect(201);
    const view = await as(karim).get(`/rfqs/${rfq.body.id}`).expect(200);
    expect(view.body.quotes.map((x: { status: string }) => x.status).sort()).toEqual(['submitted', 'withdrawn']);

    await as(sadia).post(`/quotes/${q.body.id}/accept`).expect(403);
    const accepted = await as(karim).post(`/quotes/${q.body.id}/accept`).expect(200);
    expect(accepted.body).toMatchObject({ status: 'pending_payment', amountBdt: 7000 });
    const order = await as(karim).get(`/orders/${accepted.body.orderId}`).expect(200);
    expect(order.body.terms).toMatchObject({ source: 'quote', scope: 'Three labels, print-ready', fee: { feeBdt: 700 } });
    expect((await as(karim).get(`/rfqs/${rfq.body.id}`)).body.status).toBe('awarded');
  });

  it('reports: one open report per person, operations close it with a note (FR-MKT-009)', async () => {
    await as(karim).post(`/listings/${packageId}/reports`, { reason: 'policy', details: 'Test report' }).expect(201);
    await as(karim).post(`/listings/${packageId}/reports`, { reason: 'other' }).expect(409);
    const reports = await as(arif).get('/ops/reports').expect(200);
    const mine = reports.body.items.find((r: { listingId: string; details: string }) => r.listingId === packageId && r.details === 'Test report');
    await as(arif).post(`/ops/reports/${mine.id}`, { status: 'dismissed', note: 'Within policy' }).expect(200);
  });
});

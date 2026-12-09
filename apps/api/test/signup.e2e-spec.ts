import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
type Session = { cookie: string[]; userId: string; roles: { role: string; orgId: string | null; orgName: string | null }[] };
/** A fresh number each run (the DB is shared between runs). */
const freshPhone = () => `019${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)('Self sign-up: new buyer and new seller business (EP-002, EP-020/021/023) (e2e)', () => {
  let app: INestApplication;
  let db: Database;
  let sms: DevSmsSender;
  const http = () => request(app.getHttpServer());
  const as = (s: Session) => ({
    get: (p: string) => http().get(`/api/v1${p}`).set('Cookie', s.cookie),
    post: (p: string, body: object = {}) => http().post(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
  });

  async function signIn(local: string, extra: object = {}): Promise<Session> {
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: local }).expect(200);
    const code = sms.lastTo(`+88${local}`)?.text.match(/\d{6}/)?.[0] ?? '';
    const res = await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: local, code, ...extra }).expect(200);
    return { cookie: res.headers['set-cookie'] as unknown as string[], userId: res.body.me.user.id, roles: res.body.me.roles };
  }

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
  });
  afterAll(async () => {
    await app?.close();
  });

  it('a new seller signs up, creates a seller business, gets verified and lists a service a new buyer can order', async () => {
    const consent = { acceptTerms: true, acceptPrivacy: true, preferredLocale: 'bn' };
    const seller = await signIn(freshPhone(), { ...consent, intent: 'SEL', displayName: 'Test Seller' });
    expect(seller.roles).toEqual([expect.objectContaining({ role: 'SEL', orgId: null })]);

    const org = await as(seller).post('/organizations', { type: 'seller_business', legalName: 'Test Seller Studio', district: 'Dhaka' }).expect(201);
    expect(org.body).toMatchObject({ type: 'seller_business', status: 'draft', verification: null });
    const me = await as(seller).get('/me').expect(200);
    expect(me.body.roles).toEqual([expect.objectContaining({ role: 'SEL', orgId: org.body.id, orgName: 'Test Seller Studio' })]);
    expect(me.body).toMatchObject({ activeRole: 'SEL', activeOrgId: org.body.id });
    await as(seller).post('/organizations', { type: 'seller_business', legalName: 'Second Shop' }).expect(409);

    const cats = await http().get('/api/v1/categories').expect(200);
    const content = { titleEn: 'Test logo design', titleBn: 'টেস্ট লোগো ডিজাইন', description: 'A simple logo for a small shop.', priceModel: 'fixed', priceBdt: 3000, deliveryTerms: 'Delivered in 5 days.', coverage: ['Online'] };
    const listing = { categoryId: cats.body.items[0].id, kind: 'service', content };
    await as(seller).post('/listings', listing).expect(403); // BR-003: not verified yet

    await as(seller).post(`/organizations/${org.body.id}/verification`, { level: 'basic', evidence: [{ evidenceType: 'nid', reference: 'nid.pdf (DEMO)' }] }).expect(201);
    const arif = await signIn('01710000707');
    await as(arif).post('/me/context', { role: 'OPS', orgId: arif.roles.find((r) => r.role === 'OPS')?.orgId ?? null }).expect(200);
    const queue = await as(arif).get('/ops/verification-cases').expect(200);
    const kase = queue.body.items.find((c: { orgId: string }) => c.orgId === org.body.id);
    expect(kase).toMatchObject({ orgName: 'Test Seller Studio', orgType: 'seller_business' });
    await as(arif).post(`/ops/verification-cases/${kase.id}/decision`, { decision: 'approve' }).expect(200);
    const after = await as(seller).get(`/organizations/${org.body.id}`).expect(200);
    expect(after.body).toMatchObject({ status: 'verified', verification: { status: 'approved', evidence: ['nid'] } });
    await as(arif).get(`/organizations/${org.body.id}`).expect(200); // OPS can read it

    const made = await as(seller).post('/listings', listing).expect(201);
    await as(seller).post(`/listings/${made.body.id}/submit`).expect(200);
    await as(arif).post(`/ops/moderation/listing/${made.body.id}`, { action: 'approve' }).expect(200);

    const buyer = await signIn(freshPhone(), { ...consent, intent: 'BUY', displayName: 'Test Buyer' });
    expect(buyer.roles).toEqual([expect.objectContaining({ role: 'BUY', orgId: null })]);
    await as(buyer).get(`/organizations/${org.body.id}`).expect(403);
    const order = await as(buyer).post('/orders', { listingId: made.body.id, acceptTerms: true }).expect(201);
    expect(order.body).toMatchObject({ status: 'pending_payment', amountBdt: 3000 });
  });

  it('only seller businesses, corporate buyers and SMEs can be self-created', async () => {
    const s = await signIn(freshPhone(), { acceptTerms: true, acceptPrivacy: true, intent: 'BUY' });
    await as(s).post('/organizations', { type: 'institution', legalName: 'Some College' }).expect(400);
    const corp = await as(s).post('/organizations', { type: 'corporate_buyer', legalName: 'Test Buyer Ltd' }).expect(201);
    const me = await as(s).get('/me').expect(200);
    expect(me.body.roles).toEqual([expect.objectContaining({ role: 'BUY', orgId: corp.body.id })]);
  });
});

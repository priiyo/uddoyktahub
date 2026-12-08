import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MeSchema } from '@uddoyktahub/contracts';
import { and, desc, eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { auditEvents, consentRecords, outboundMessages, users } from '../src/db/schema/index.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
const randomPhone = () => `019${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
const e164 = (local: string) => `+88${local}`;

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)('Phone OTP sign-in and roles (e2e)', () => {
  let app: INestApplication;
  let db: Database;
  let sms: DevSmsSender;

  const http = () => request(app.getHttpServer());
  const codeFor = (local: string) => sms.lastTo(e164(local))?.text.match(/\d{6}/)?.[0] ?? '';
  async function signIn(local: string, extra: Record<string, unknown> = {}) {
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: local }).expect(200);
    const res = await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: local, code: codeFor(local), ...extra }).expect(200);
    return { cookie: res.headers['set-cookie'] as unknown as string[], body: res.body };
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
    await app.close();
  });

  it('rejects a number that is not a Bangladesh mobile', async () => {
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: '0212345678' }).expect(400);
  });

  it('creates an account only with consent, as ENT by default, and records consents (FR-IAM-001/009)', async () => {
    const phone = randomPhone();
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(200);
    await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: phone, code: codeFor(phone) }).expect(422);
    const res = await http()
      .post('/api/v1/auth/otp/verify')
      .send({ phoneNumber: phone, code: codeFor(phone), acceptTerms: true, acceptPrivacy: true, displayName: 'Test Learner' })
      .expect(200);
    expect(res.body.isNewUser).toBe(true);
    const me = MeSchema.parse(res.body.me);
    expect(me.user).toMatchObject({ displayName: 'Test Learner', phoneNumber: e164(phone), status: 'active' });
    expect(me.activeRole).toBe('ENT');
    const consents = await http().get('/api/v1/me/consents').set('Cookie', res.headers['set-cookie']).expect(200);
    expect(consents.body.map((c: { document: string }) => c.document).sort()).toEqual(['privacy', 'terms']);
  });

  it('never stores the code in the outbound message log', async () => {
    const phone = randomPhone();
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(200);
    const [row] = await db.select().from(outboundMessages).where(eq(outboundMessages.recipientNormalized, e164(phone)));
    expect(row).toMatchObject({ channel: 'sms', templateCode: 'otp.sign_in', status: 'sent' });
    expect(JSON.stringify(row)).not.toContain(codeFor(phone));
  });

  it('a wrong code fails, and after 3 wrong tries the right code no longer works (FR-IAM-002)', async () => {
    const phone = randomPhone();
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(200);
    const consent = { acceptTerms: true, acceptPrivacy: true };
    for (let i = 0; i < 3; i++) {
      await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: phone, code: '000000', ...consent }).expect(400);
    }
    await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: phone, code: codeFor(phone), ...consent }).expect(400);
  });

  it('limits how often a code can be sent (SRS §5.4 abuse control)', async () => {
    const phone = randomPhone();
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(200);
    const res = await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(429);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('a user with several roles can switch only to roles they hold (FR-IAM-008)', async () => {
    const { cookie, body } = await signIn('01710000101'); // Rahima: ENT, SEL, BUY
    const sel = body.me.roles.find((r: { role: string; orgId: string | null }) => r.role === 'SEL');
    const switched = await http().post('/api/v1/me/context').set('Cookie', cookie).send({ role: 'SEL', orgId: sel.orgId }).expect(200);
    expect(switched.body.activeRole).toBe('SEL');
    expect(switched.body.activeOrgId).toBe(sel.orgId);
    await http().post('/api/v1/me/context').set('Cookie', cookie).send({ role: 'ADM' }).expect(403);
    const me = await http().get('/api/v1/me').set('Cookie', cookie).expect(200);
    expect(me.body.activeRole).toBe('SEL');
  });

  it('role-protected endpoints refuse other roles server-side and log it (FR-IAM-007)', async () => {
    const ent = await signIn(randomPhone(), { acceptTerms: true, acceptPrivacy: true }); // new ENT user
    await http().get('/api/v1/roles').set('Cookie', ent.cookie).expect(403);
    const [denied] = await db
      .select()
      .from(auditEvents)
      .where(and(eq(auditEvents.action, 'access.denied'), eq(auditEvents.actorId, ent.body.me.user.id)))
      .orderBy(desc(auditEvents.createdAt))
      .limit(1);
    expect(denied?.outcome).toBe('denied');

    const adm = await signIn('01710001010'); // Ayesha: ADM
    const matrix = await http().get('/api/v1/roles').set('Cookie', adm.cookie).expect(200);
    expect(matrix.body.roles).toHaveLength(12);
    expect(matrix.body.status).toContain('NOT APPROVED');
  });

  it('logout ends the session (FR-IAM-004)', async () => {
    const a = await signIn('01310000606'); // Sadia
    const listA = await http().get('/api/v1/me/sessions').set('Cookie', a.cookie).expect(200);
    expect(listA.body.some((s: { current: boolean }) => s.current)).toBe(true);
    await http().post('/api/v1/auth/logout').set('Cookie', a.cookie).expect(200);
    await http().get('/api/v1/me').set('Cookie', a.cookie).expect(401);
  });

  it('a suspended account cannot sign in (FR-IAM-011)', async () => {
    const phone = randomPhone();
    await signIn(phone, { acceptTerms: true, acceptPrivacy: true });
    await db.update(users).set({ status: 'suspended' }).where(eq(users.phoneNumber, e164(phone)));
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(429); // still within cooldown
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, e164(phone)));
    expect(row).toBeDefined();
    const res = await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: phone, code: '123456' }).expect(403);
    expect(res.body.detail).toMatch(/cannot sign in/);
  });

  it('consent rows are stored with their document version', async () => {
    const rows = await db.select().from(consentRecords).limit(1);
    expect(rows[0]?.documentVersion).toBeTruthy();
  });
});

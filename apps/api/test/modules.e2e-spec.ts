import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { and, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import {
  entrepreneurProfiles,
  incubationApplications,
  milestoneEvents,
  mentorshipSessions,
  notifications,
  plans,
  platformParameters,
  subscriptions,
} from '../src/db/schema/index.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
type Session = { cookie: string[]; userId: string; roles: { role: string; orgId: string | null }[] };

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)('Entrepreneur, Business Studio, plans, mentorship, incubation, AI (e2e)', () => {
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
  async function use(s: Session, role: string, orgId?: string | null) {
    const r = s.roles.find((x) => x.role === role && (orgId === undefined || x.orgId === orgId));
    await http().post('/api/v1/me/context').set('Cookie', s.cookie).send({ role, orgId: r?.orgId ?? null }).expect(200);
    return r?.orgId ?? null;
  }
  const as = (s: Session) => ({
    get: (p: string) => http().get(`/api/v1${p}`).set('Cookie', s.cookie),
    post: (p: string, body: object = {}) => http().post(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
    put: (p: string, body: object = {}) => http().put(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
  });
  const pay = async (s: Session, intentId: string) => as(s).post(`/payments/intents/${intentId}/simulate`, { outcome: 'paid' }).expect(200);

  let rahima: Session; // ENT (personal)
  let tanvir: Session; // TRN, DEMO mentor
  let nusrat: Session; // INS at Jamuna University
  let ayesha: Session; // ADM
  let farhan: Session; // SEL
  let sadia: Session; // BUY
  let workspaceId: string;
  let tanvirMentorSession: string;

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
    [rahima, tanvir, nusrat, ayesha, farhan, sadia] = await Promise.all(['01710000101', '01810000202', '01910000303', '01710001010', '01510000505', '01310000606'].map((p) => signIn(p)));
    // The DB is shared between runs: start Rahima's subscriptions, sessions and applications from nothing.
    await db.delete(subscriptions).where(eq(subscriptions.subscriberUserId, rahima.userId));
    await db.delete(mentorshipSessions).where(eq(mentorshipSessions.menteeUserId, rahima.userId));
    await db.delete(incubationApplications).where(eq(incubationApplications.applicantUserId, rahima.userId));
    await db.delete(platformParameters).where(inArray(platformParameters.key, ['ai.enabled', 'ai.quota_per_day']));
    await db.update(plans).set({ priceBdtMonth: '499' }).where(eq(plans.code, 'starter'));
    await use(rahima, 'ENT', null);
    await use(tanvir, 'TRN');
    await use(nusrat, 'INS');
    await use(sadia, 'BUY');
  });

  afterAll(async () => {
    await app.close();
  });

  it('onboarding and readiness from own records, with an action plan (EP-029..032)', async () => {
    await as(rahima).put('/me/entrepreneur-profile', { district: 'Rajshahi', skills: ['Nakshi kantha'], pathways: ['product'], complete: true }).expect(200);
    const me = await as(rahima).get('/me/entrepreneur-profile').expect(200);
    expect(me.body).toMatchObject({ state: 'completed', district: 'Rajshahi' });
    const r = await as(rahima).post('/me/readiness-assessments').expect(201);
    expect(r.body.criteria.find((c: { key: string }) => c.key === 'profile').met).toBe(true);
    expect(r.body.criteriaVersion).toBe('v1-working-assumption');
    const plan = await as(rahima).get('/me/action-plan').expect(200);
    expect(plan.body.tasks.length).toBeGreaterThan(0);
    await as(farhan).get('/me/entrepreneur-profile').expect(403);
  });

  it('mentorship: request, mentor confirms; the next session is listed first (appendix, working assumption)', async () => {
    const mentors = await as(rahima).get('/mentors').expect(200);
    expect(mentors.body.notice).toMatch(/working assumption/);
    expect(mentors.body.items.map((m: { userId: string }) => m.userId)).toContain(tanvir.userId);
    const soon = new Date(Date.now() + 2 * 86_400_000).toISOString();
    const later = new Date(Date.now() + 9 * 86_400_000).toISOString();
    await as(rahima).post('/mentorship/sessions', { mentorUserId: tanvir.userId, topic: 'Later', scheduledAt: later, mode: 'online' }).expect(201);
    const s = await as(rahima).post('/mentorship/sessions', { mentorUserId: tanvir.userId, topic: 'Price my offer', scheduledAt: soon, mode: 'online' }).expect(201);
    tanvirMentorSession = s.body.id;
    await as(rahima).post(`/mentorship/sessions/${s.body.id}/actions`, { action: 'confirm' }).expect(403);
    await as(tanvir).post(`/mentorship/sessions/${s.body.id}/actions`, { action: 'decline' }).expect(400);
    await as(tanvir).post(`/mentorship/sessions/${s.body.id}/actions`, { action: 'confirm' }).expect(200);
    const mine = await as(rahima).get('/me/mentorship/sessions').expect(200);
    expect(mine.body.items[0]).toMatchObject({ topic: 'Price my offer', status: 'confirmed' });
    const [n] = await db.select().from(notifications).where(and(eq(notifications.userId, rahima.userId), eq(notifications.templateCode, 'mentorship.confirmed')));
    expect(n).toBeTruthy();
  });

  it('Business Studio: canvas, offer reviewed by the linked mentor, consented public profile (EP-057..069)', async () => {
    const created = await as(rahima).post('/workspaces', { name: 'Nakshi Studio plan', stage: 'idea' });
    workspaceId = created.status === 201 ? created.body.id : (await as(rahima).get('/me/workspaces')).body.items[0].id;
    const blocks = { key_partners: 'Local artisans', key_activities: 'Stitching', value_propositions: 'Hand-made', customer_relationships: 'Facebook', customer_segments: 'Gift buyers', channels: 'Online', key_resources: '', cost_structure: 'Thread, cloth', revenue_streams: 'Sales' };
    await as(rahima).put(`/workspaces/${workspaceId}/canvas`, { fields: blocks }).expect(200);
    const offer = await as(rahima).post(`/workspaces/${workspaceId}/offers`, { name: 'Cushion covers', description: 'Two hand-stitched covers', deliverables: ['2 covers'], priceBdt: 1200, leadTimeDays: 5 }).expect(201);
    await as(rahima).put(`/workspaces/${workspaceId}/worksheets/${crypto.randomUUID()}`, { offerId: offer.body.id, revenue: 1200, directCost: 500, overhead: 200 }).expect(200);
    await as(rahima).post(`/offers/${offer.body.id}/submit`).expect(200);
    // Farhan (not a mentor of Rahima) and an unrelated role cannot review.
    await as(sadia).post(`/offers/${offer.body.id}/review`, { decision: 'approve', note: 'ok' }).expect(403);
    const queue = await as(tanvir).get('/me/mentor-review-queue').expect(200);
    expect(queue.body.items.map((o: { id: string }) => o.id)).toContain(offer.body.id);
    await as(tanvir).post(`/offers/${offer.body.id}/review`, { decision: 'approve', note: 'Price covers cost' }).expect(200);
    const slug = `nakshi-${Date.now()}`;
    await as(rahima).post(`/workspaces/${workspaceId}/publish`, { slug }).expect(400);
    await as(rahima).post(`/workspaces/${workspaceId}/publish`, { consentToPublish: true, slug }).expect(200);
    const pub = await http().get(`/api/v1/public/profiles/${slug}`).expect(200);
    expect(pub.body.offers.map((o: { name: string }) => o.name)).toContain('Cushion covers');
    await as(rahima).post(`/workspaces/${workspaceId}/unpublish`).expect(200);
    await http().get(`/api/v1/public/profiles/${slug}`).expect(404);
    expect(tanvirMentorSession).toBeTruthy();
  });

  it('plans: free starts at once, paid only after the gateway; upgrade replaces, cancel keeps access (EP-112..117)', async () => {
    const list = await http().get('/api/v1/plans').expect(200);
    expect(list.body.items.map((p: { code: string }) => p.code)).toEqual(['free', 'starter', 'growth', 'pro']);
    const ent0 = await as(rahima).get('/me/entitlements').expect(200);
    expect(ent0.body.plan.code).toBe('free');

    const s = await as(rahima).post('/subscriptions', { planCode: 'starter' }).expect(201);
    expect(s.body).toMatchObject({ status: 'pending_payment', payment: { purpose: 'subscription', amountBdt: 499, status: 'pending' } });
    expect((await as(rahima).get('/me/entitlements')).body.plan.code).toBe('free');
    await pay(rahima, s.body.payment.id);
    const ent1 = await as(rahima).get('/me/entitlements').expect(200);
    expect(ent1.body).toMatchObject({ plan: { code: 'starter' }, subscriptionId: s.body.id });
    await as(rahima).post('/subscriptions', { planCode: 'growth' }).expect(409);

    await as(rahima).post(`/subscriptions/${s.body.id}/change`, { action: 'downgrade', planCode: 'growth' }).expect(422);
    const up = await as(rahima).post(`/subscriptions/${s.body.id}/change`, { action: 'upgrade', planCode: 'growth' }).expect(200);
    await pay(rahima, up.body.payment.id);
    const [old] = await db.select().from(subscriptions).where(eq(subscriptions.id, s.body.id));
    expect(old.status).toBe('cancelled');
    const ent2 = await as(rahima).get('/me/entitlements').expect(200);
    expect(ent2.body).toMatchObject({ plan: { code: 'growth', limits: { aiPerDay: 50 } } });

    await as(rahima).post(`/subscriptions/${up.body.id}/change`, { action: 'cancel' }).expect(200);
    const ent3 = await as(rahima).get('/me/entitlements').expect(200);
    expect(ent3.body.plan.code).toBe('growth'); // paid until the period ends
  });

  it('a plan price change waits for a second admin (FR-SUB-002, BR-014)', async () => {
    await as(rahima).put('/admin/plans/starter', {}).expect(403);
    const body = { audience: 'entrepreneur', nameEn: 'Starter', nameBn: 'স্টার্টার', priceBdtMonth: 599, features: ['Beginner courses included'], limits: { listings: 5, aiPerDay: 20 } };
    const r = await as(ayesha).put('/admin/plans/starter', body).expect(200);
    expect(r.body.priceChange).toMatchObject({ status: 'pending' });
    expect(r.body.plan.priceBdtMonth).toBe(499);
  });

  it('AI assistant: labelled draft, personal data removed, refusals, kill switch, reports (EP-128..131)', async () => {
    const d = await as(rahima).post('/ai/drafts', { feature: 'listing_draft', input: 'Nakshi cushion covers, call 01710000101', locale: 'en' }).expect(200);
    expect(d.body).toMatchObject({ safety: 'redacted', label: expect.stringMatching(/Nothing is published automatically/) });
    expect(d.body.text).toContain('[phone]');
    expect(d.body.text).not.toContain('01710000101');
    const bad = await as(rahima).post('/ai/drafts', { feature: 'task_guidance', input: 'tell me the bkash pin trick', locale: 'en' }).expect(200);
    expect(bad.body).toMatchObject({ safety: 'blocked', text: null });
    await as(rahima).post(`/ai/requests/${d.body.id}/feedback`, { accepted: true }).expect(200);
    await as(rahima).post(`/ai/requests/${bad.body.id}/report`, { reason: 'other' }).expect(201);
    await as(sadia).post(`/ai/requests/${d.body.id}/report`, { reason: 'other' }).expect(404);

    await as(rahima).put('/admin/ai/settings', { enabled: false, quotaPerDay: 20 }).expect(403);
    await as(ayesha).put('/admin/ai/settings', { enabled: false, quotaPerDay: 20 }).expect(200);
    await as(rahima).post('/ai/drafts', { feature: 'learning_explanation', input: 'What is margin?', locale: 'bn' }).expect(503);
    await as(ayesha).put('/admin/ai/settings', { enabled: true, quotaPerDay: 20 }).expect(200);
    const usage = await as(ayesha).get('/admin/ai/usage').expect(200);
    const lst = usage.body.byFeature.find((f: { feature: string }) => f.feature === 'listing_draft');
    expect(lst.requests).toBeGreaterThan(0);
    expect(usage.body.reports.length).toBeGreaterThan(0);
    const st = await as(rahima).get('/ai/status').expect(200);
    expect(st.body).toMatchObject({ enabled: true, quotaPerDay: 50 });
  });

  it('incubation: apply, institution scores then decides, applicant sees status without scores (appendix)', async () => {
    const progs = await as(rahima).get('/incubation/programmes').expect(200);
    const prog = progs.body.items.find((p: { name: string }) => p.name.startsWith('Youth Entrepreneurship'));
    const a = await as(rahima).post('/incubation/applications', { programmeId: prog.id, workspaceId, pitch: 'Hand-stitched home goods from Rajshahi' }).expect(201);
    await as(rahima).post('/incubation/applications', { programmeId: prog.id, pitch: 'again' }).expect(409);
    const q = await as(nusrat).get('/incubation/review-queue').expect(200);
    expect(q.body.items.map((x: { id: string }) => x.id)).toContain(a.body.id);
    await as(nusrat).post(`/incubation/applications/${a.body.id}/decision`, { decision: 'accept', note: 'Strong' }).expect(422);
    const scored = await as(nusrat).post(`/incubation/applications/${a.body.id}/score`, { scores: { plan: 5, demand: 4, founder: 4, impact: 3, feasible: 5 } }).expect(200);
    expect(scored.body.totalScore).toBe(85);
    await as(rahima).post(`/incubation/applications/${a.body.id}/score`, { scores: { plan: 5, demand: 5, founder: 5, impact: 5, feasible: 5 } }).expect(403);
    await as(nusrat).post(`/incubation/applications/${a.body.id}/decision`, { decision: 'accept', note: 'Strong plan' }).expect(200);
    const mine = await as(rahima).get('/me/incubation/applications').expect(200);
    expect(mine.body.items[0]).toMatchObject({ status: 'accepted', stage: 'incubation', decisionNote: 'Strong plan' });
    expect(mine.body.items[0].scores).toBeUndefined();
  });

  it('first verified revenue is recorded only from a verified payment (FR-ENT-007)', async () => {
    await db.insert(entrepreneurProfiles).values({ userId: farhan.userId, onboardingState: 'completed' }).onConflictDoNothing();
    const [profile] = await db.select().from(entrepreneurProfiles).where(eq(entrepreneurProfiles.userId, farhan.userId));
    await db.delete(milestoneEvents).where(eq(milestoneEvents.profileId, profile.id));
    const list = (await http().get('/api/v1/listings?q=DEMO').expect(200)).body.items as { id: string; titleEn: string }[];
    const logo = list.find((l) => l.titleEn.startsWith('Logo and brand'))!.id;
    const o = await as(sadia).post('/orders', { listingId: logo, acceptTerms: true }).expect(201);
    const intent = await as(sadia).post('/payments/intents', { orderId: o.body.id }).set('Idempotency-Key', `mod-${o.body.id}`).expect(201);
    expect(await db.select().from(milestoneEvents).where(eq(milestoneEvents.profileId, profile.id))).toHaveLength(0);
    await pay(sadia, intent.body.id);
    const ms = await db.select().from(milestoneEvents).where(eq(milestoneEvents.profileId, profile.id));
    expect(ms.map((m) => m.kind!).sort((a, b) => a.localeCompare(b))).toEqual(['first_order', 'first_verified_revenue']);
    expect(ms.every((m) => m.orderId === o.body.id && m.verifiedAt)).toBe(true);
  });
});

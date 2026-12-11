import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CertificateVerificationSchema, CourseListSchema } from '@uddoyktahub/contracts';
import { and, desc, eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { auditEvents, enrolments } from '../src/db/schema/index.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
const randomPhone = () => `019${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();
const day = (offsetDays: number) => iso(offsetDays).slice(0, 10);

type Session = { cookie: string[]; userId: string; roles: { role: string; orgId: string | null; orgName: string | null }[] };

const STRUCTURE = {
  modules: [
    { title: 'Start', lessons: [{ kind: 'text', title: 'Welcome', body: 'Hello' }, { kind: 'link', title: 'Read this', url: 'https://example.org/read' }] },
    { title: 'Practise', lessons: [{ kind: 'activity', title: 'Try it', body: 'Do the task' }] },
  ],
  assessments: [
    {
      kind: 'quiz',
      title: 'Check',
      passMark: 100,
      questions: [
        { key: 'a', type: 'single', prompt: 'Pick B', options: ['A', 'B'], answer: 1 },
        { key: 'b', type: 'multi', prompt: 'Pick A and C', options: ['A', 'B', 'C'], answer: [0, 2] },
        { key: 'c', type: 'true_false', prompt: 'True?', answer: true },
      ],
    },
    { kind: 'capstone', title: 'Launch', passMark: 10, rubric: [{ criterion: 'Clarity', maxScore: 10 }, { criterion: 'Pricing', maxScore: 10 }] },
  ],
};

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)('Academy: courses, cohorts, enrolment, progress, certificates (e2e)', () => {
  let app: INestApplication;
  let db: Database;
  let sms: DevSmsSender;
  const http = () => request(app.getHttpServer());

  async function signIn(local: string, extra: Record<string, unknown> = {}): Promise<Session> {
    await http().post('/api/v1/auth/otp/send').send({ phoneNumber: local }).expect(200);
    const code = sms.lastTo(`+88${local}`)?.text.match(/\d{6}/)?.[0] ?? '';
    const res = await http().post('/api/v1/auth/otp/verify').send({ phoneNumber: local, code, ...extra }).expect(200);
    return { cookie: res.headers['set-cookie'] as unknown as string[], userId: res.body.me.user.id, roles: res.body.me.roles };
  }
  const newLearner = () => signIn(randomPhone(), { acceptTerms: true, acceptPrivacy: true, displayName: 'Test Learner' });
  async function use(s: Session, role: string, orgName?: string) {
    const r = s.roles.find((x) => x.role === role && (!orgName || x.orgName?.startsWith(orgName)));
    await http().post('/api/v1/me/context').set('Cookie', s.cookie).send({ role, orgId: r?.orgId ?? null }).expect(200);
    return r?.orgId ?? null;
  }

  let admin: Session; // Ayesha, ADM
  let tanvir: Session; // TRN at Padma and Jamuna
  let nusrat: Session; // INS at Jamuna and Sonar
  let courseId: string;
  let cohortId: string;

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
    admin = await signIn('01710001010');
    tanvir = await signIn('01810000202');
    nusrat = await signIn('01910000303');
  });

  afterAll(async () => {
    await app.close();
  });

  it('public catalogue lists the published DEMO course without lesson content or answer keys (EP-037)', async () => {
    const list = CourseListSchema.parse((await http().get('/api/v1/courses?level=beginner').expect(200)).body);
    const demo = list.items.find((c) => c.titleEn.includes('(DEMO)'));
    expect(demo?.publishedVersion).toBe(1);
    const page = await http().get(`/api/v1/courses/${demo!.id}`).expect(200);
    expect(page.body.outline.modules[0].lessons[0]).not.toHaveProperty('body');
    expect(JSON.stringify(page.body)).not.toContain('"answer"');
    await http().get('/api/v1/courses?level=expert').expect(400);
  });

  it('trainer drafts a course for their own organization; learners cannot (EP-038/039, FR-LMS-001/002)', async () => {
    const learner = await newLearner();
    const body = { titleBn: 'পরীক্ষা কোর্স', titleEn: 'Test course', description: 'For tests', language: 'bn', level: 'beginner', objectives: ['Learn'], format: 'cohort' };
    await http().post('/api/v1/courses').set('Cookie', learner.cookie).send(body).expect(403);

    const padma = await use(tanvir, 'TRN', 'Padma');
    const created = await http().post('/api/v1/courses').set('Cookie', tanvir.cookie).send(body).expect(201);
    expect(created.body).toMatchObject({ ownerOrgId: padma, status: 'draft', version: 1 });
    courseId = created.body.id;

    const bad = { ...STRUCTURE, assessments: [{ kind: 'quiz', title: 'Q', questions: [{ key: 'x', type: 'single', prompt: 'p', options: ['a'], answer: 3 }] }] };
    await http().put(`/api/v1/courses/${courseId}/versions/1/structure`).set('Cookie', tanvir.cookie).send(bad).expect(400);
    const saved = await http().put(`/api/v1/courses/${courseId}/versions/1/structure`).set('Cookie', tanvir.cookie).send(STRUCTURE).expect(200);
    expect(saved.body.modules).toHaveLength(2);

    // A trainer of another organization cannot edit it.
    await use(tanvir, 'TRN', 'Jamuna');
    await http().put(`/api/v1/courses/${courseId}/versions/1/structure`).set('Cookie', tanvir.cookie).send(STRUCTURE).expect(403);
    await use(tanvir, 'TRN', 'Padma');
  });

  it('review: submit, admin publishes, the submitter can never review, published versions are frozen, revise makes v2 (EP-040, FR-LMS-016)', async () => {
    await http().post(`/api/v1/courses/${courseId}/versions/1/transition`).set('Cookie', tanvir.cookie).send({ action: 'publish' }).expect(403);
    await http().post(`/api/v1/courses/${courseId}/versions/1/transition`).set('Cookie', tanvir.cookie).send({ action: 'submit' }).expect(200);
    const pub = await http().post(`/api/v1/courses/${courseId}/versions/1/transition`).set('Cookie', admin.cookie).send({ action: 'publish' }).expect(200);
    expect(pub.body.status).toBe('published');
    await http().put(`/api/v1/courses/${courseId}/versions/1/structure`).set('Cookie', tanvir.cookie).send(STRUCTURE).expect(409);
    const v2 = await http().post(`/api/v1/courses/${courseId}/versions/1/transition`).set('Cookie', tanvir.cookie).send({ action: 'revise' }).expect(200);
    expect(v2.body).toMatchObject({ version: 2, status: 'draft' });
    const staffView = await http().get(`/api/v1/courses/${courseId}/versions/2`).set('Cookie', tanvir.cookie).expect(200);
    expect(staffView.body.structure.assessments[0].questions[0].answer).toBe(1);

    // An admin who submits a version cannot publish it.
    const own = await http()
      .post('/api/v1/courses')
      .set('Cookie', admin.cookie)
      .send({ titleBn: 'অ্যাডমিন', titleEn: 'Admin course', description: 'x', language: 'en', level: 'beginner', objectives: ['x'], format: 'self_paced' })
      .expect(201);
    await http().put(`/api/v1/courses/${own.body.id}/versions/1/structure`).set('Cookie', admin.cookie).send(STRUCTURE).expect(200);
    await http().post(`/api/v1/courses/${own.body.id}/versions/1/transition`).set('Cookie', admin.cookie).send({ action: 'submit' }).expect(200);
    await http().post(`/api/v1/courses/${own.body.id}/versions/1/transition`).set('Cookie', admin.cookie).send({ action: 'publish' }).expect(403);
  });

  it('cohort needs an approved programme in the institution’s own organization (EP-041..043, FR-LMS-004)', async () => {
    await use(nusrat, 'INS', 'Jamuna');
    const prog = await http().post('/api/v1/programmes').set('Cookie', nusrat.cookie).send({ name: 'Test programme' }).expect(201);
    const cohort = { programmeId: prog.body.id, courseId, name: 'Test cohort', seats: 1, startsOn: day(1), endsOn: day(30), enrolOpensAt: iso(-1), enrolClosesAt: iso(10) };
    await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send(cohort).expect(422);
    await http().post(`/api/v1/programmes/${prog.body.id}/approve`).set('Cookie', nusrat.cookie).expect(403);
    await http().post(`/api/v1/programmes/${prog.body.id}/approve`).set('Cookie', admin.cookie).expect(200);
    await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send({ ...cohort, seats: 0 }).expect(400);
    await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send({ ...cohort, endsOn: day(0) }).expect(400);
    const created = await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send(cohort).expect(201);
    expect(created.body).toMatchObject({ status: 'open', seats: 1 });
    cohortId = created.body.id;
    const listed = await http().get('/api/v1/programmes').set('Cookie', nusrat.cookie).expect(200);
    expect(listed.body.some((p: { id: string }) => p.id === prog.body.id)).toBe(true);
  });

  it('staff must hold the trainer role; only assigned staff and the owning institution see the cohort (EP-044/045, FR-LMS-005)', async () => {
    const learner = await newLearner();
    await http().put(`/api/v1/cohorts/${cohortId}/staff`).set('Cookie', nusrat.cookie).send({ staff: [{ userId: learner.userId, role: 'trainer' }] }).expect(422);
    await use(tanvir, 'TRN', 'Jamuna');
    await http().get(`/api/v1/cohorts/${cohortId}`).set('Cookie', tanvir.cookie).expect(403);
    await http().put(`/api/v1/cohorts/${cohortId}/staff`).set('Cookie', nusrat.cookie).send({ staff: [{ userId: tanvir.userId, role: 'trainer' }] }).expect(200);
    await http().get(`/api/v1/cohorts/${cohortId}`).set('Cookie', tanvir.cookie).expect(200);

    await use(nusrat, 'INS', 'Sonar');
    await http().get(`/api/v1/cohorts/${cohortId}`).set('Cookie', nusrat.cookie).expect(403);
    await use(nusrat, 'INS', 'Jamuna');
  });

  let learnerA: Session;
  let enrolmentA: string;

  it('enrolment: duplicates blocked, capacity enforced, institution override needs a reason, self-enrol follows cohort policy (EP-046, FR-LMS-006/007)', async () => {
    learnerA = await newLearner();
    const learnerB = await newLearner();
    const a = await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', nusrat.cookie).send({ source: 'nomination', userId: learnerA.userId }).expect(201);
    expect(a.body.status).toBe('enrolled');
    enrolmentA = a.body.id;
    await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', nusrat.cookie).send({ source: 'nomination', userId: learnerA.userId }).expect(409);
    await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', nusrat.cookie).send({ source: 'invitation', userId: learnerB.userId }).expect(422); // full
    const b = await http()
      .post(`/api/v1/cohorts/${cohortId}/enrolments`)
      .set('Cookie', nusrat.cookie)
      .send({ source: 'invitation', userId: learnerB.userId, overrideReason: 'Sponsor added one seat' })
      .expect(201);
    expect(b.body).toMatchObject({ status: 'invited', overridden: ['capacity'] });
    // The invited learner accepts.
    const accepted = await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', learnerB.cookie).send({ source: 'self' }).expect(201);
    expect(accepted.body.status).toBe('enrolled');
    // Self-enrolment is off for this cohort, and a learner cannot override.
    const learnerC = await newLearner();
    await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', learnerC.cookie).send({ source: 'self' }).expect(422);
    await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', learnerC.cookie).send({ source: 'self', overrideReason: 'please let me in' }).expect(403);
    await http().post(`/api/v1/cohorts/${cohortId}/enrolments`).set('Cookie', learnerC.cookie).send({ source: 'nomination', userId: learnerC.userId }).expect(403);

    const [override] = await db
      .select()
      .from(auditEvents)
      .where(and(eq(auditEvents.action, 'enrolment.invitation'), eq(auditEvents.subjectId, cohortId)))
      .orderBy(desc(auditEvents.createdAt))
      .limit(1);
    expect(JSON.stringify(override.after)).toContain('Sponsor added one seat');
  });

  it('offline batch: venue required, public list shows it, seat confirmed only by the verified payment callback (FR-LMS-003/006/007, BR-008)', async () => {
    await use(nusrat, 'INS', 'Jamuna');
    const prog = await http().post('/api/v1/programmes').set('Cookie', nusrat.cookie).send({ name: 'Offline programme' }).expect(201);
    await http().post(`/api/v1/programmes/${prog.body.id}/approve`).set('Cookie', admin.cookie).expect(200);
    const base = { programmeId: prog.body.id, courseId, name: 'Test offline batch', seats: 1, startsOn: day(5), endsOn: day(30), enrolOpensAt: iso(-1), enrolClosesAt: iso(4), eligibility: { selfEnrol: true } };
    await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send({ ...base, deliveryMode: 'offline' }).expect(400); // no venue
    await http().post('/api/v1/cohorts').set('Cookie', nusrat.cookie).send({ ...base, eligibility: { selfEnrol: false }, feeBdt: 500 }).expect(400); // fee needs self-enrol
    const made = await http()
      .post('/api/v1/cohorts')
      .set('Cookie', nusrat.cookie)
      .send({ ...base, deliveryMode: 'offline', venue: 'Partner room, Dhanmondi', district: 'Dhaka', feeBdt: 1800 })
      .expect(201);
    expect(made.body).toMatchObject({ deliveryMode: 'offline', venue: 'Partner room, Dhanmondi', district: 'Dhaka', feeBdt: 1800 });
    const batchId = made.body.id;

    const open = await http().get(`/api/v1/batches?courseId=${courseId}&deliveryMode=offline`).expect(200);
    expect(open.body.items.find((b: { id: string }) => b.id === batchId)).toMatchObject({ seatsLeft: 1, feeBdt: 1800, district: 'Dhaka' });

    // Self-enrolment waits for payment; the seat is not taken yet.
    const l1 = await newLearner();
    const e1 = await http().post(`/api/v1/cohorts/${batchId}/enrolments`).set('Cookie', l1.cookie).send({ source: 'self' }).expect(201);
    expect(e1.body).toMatchObject({ status: 'pending_payment', payment: { purpose: 'cohort', amountBdt: 1800, enrolmentId: e1.body.id } });
    const l2 = await newLearner();
    const e2 = await http().post(`/api/v1/cohorts/${batchId}/enrolments`).set('Cookie', l2.cookie).send({ source: 'self' }).expect(201);

    // A failed payment does not enrol; a verified paid callback does.
    await http().post(`/api/v1/payments/intents/${e1.body.payment.id}/simulate`).set('Cookie', l1.cookie).send({ outcome: 'failed' }).expect(200);
    const [still] = await db.select().from(enrolments).where(eq(enrolments.id, e1.body.id));
    expect(still.status).toBe('pending_payment');
    const retry = await http().post(`/api/v1/cohorts/${batchId}/enrolments`).set('Cookie', l1.cookie).send({ source: 'self' }).expect(201);
    expect(retry.body.payment.id).not.toBe(e1.body.payment.id);
    const paid = await http().post(`/api/v1/payments/intents/${retry.body.payment.id}/simulate`).set('Cookie', l1.cookie).send({ outcome: 'paid' }).expect(200);
    expect(paid.body.result).toBe('paid');
    const [ok] = await db.select().from(enrolments).where(eq(enrolments.id, e1.body.id));
    expect(ok.status).toBe('enrolled');

    // The batch is now full: the second learner's late payment is refunded, not enrolled.
    const late = await http().post(`/api/v1/payments/intents/${e2.body.payment.id}/simulate`).set('Cookie', l2.cookie).send({ outcome: 'paid' }).expect(200);
    expect(late.body.result).toBe('paid_batch_full_refund_requested');
    const [out] = await db.select().from(enrolments).where(eq(enrolments.id, e2.body.id));
    expect(out.status).toBe('withdrawn');
    const after = await http().get(`/api/v1/batches?courseId=${courseId}`).expect(200);
    expect(after.body.items.find((b: { id: string }) => b.id === batchId).seatsLeft).toBe(0);
    await http().post(`/api/v1/cohorts/${batchId}/enrolments`).set('Cookie', (await newLearner()).cookie).send({ source: 'self' }).expect(422); // full
  });

  it('attendance: assigned trainer records; changing a record needs a reason and keeps the old value (EP-049, FR-LMS-008)', async () => {
    const date = day(0);
    const first = await http().put(`/api/v1/cohorts/${cohortId}/attendance`).set('Cookie', tanvir.cookie).send({ sessionDate: date, records: [{ enrolmentId: enrolmentA, status: 'absent' }] }).expect(200);
    expect(first.body.changed).toBe(1);
    await http().put(`/api/v1/cohorts/${cohortId}/attendance`).set('Cookie', tanvir.cookie).send({ sessionDate: date, records: [{ enrolmentId: enrolmentA, status: 'present' }] }).expect(422);
    await http()
      .put(`/api/v1/cohorts/${cohortId}/attendance`)
      .set('Cookie', tanvir.cookie)
      .send({ sessionDate: date, records: [{ enrolmentId: enrolmentA, status: 'present' }], reason: 'Arrived late, was present' })
      .expect(200);
    const [log] = await db
      .select()
      .from(auditEvents)
      .where(and(eq(auditEvents.action, 'cohort.attendance_recorded'), eq(auditEvents.subjectId, cohortId)))
      .orderBy(desc(auditEvents.createdAt))
      .limit(1);
    expect(log.after).toMatchObject({ reason: 'Arrived late, was present', changes: [{ enrolmentId: enrolmentA, from: 'absent', to: 'present' }] });
    await http().put(`/api/v1/cohorts/${cohortId}/attendance`).set('Cookie', learnerA.cookie).send({ sessionDate: date, records: [{ enrolmentId: enrolmentA, status: 'present' }] }).expect(403);
  });

  it('learner completes lessons and assessments; trainer marks within the rubric; certificate is issued and publicly verifiable (EP-050..054)', async () => {
    const mine = await http().get('/api/v1/me/enrolments').set('Cookie', learnerA.cookie).expect(200);
    expect(mine.body.find((e: { id: string }) => e.id === enrolmentA)).toMatchObject({ version: 1, progressPct: 0 });
    const detail = await http().get(`/api/v1/me/enrolments/${enrolmentA}`).set('Cookie', learnerA.cookie).expect(200);
    expect(JSON.stringify(detail.body.assessments)).not.toContain('"answer"');
    // Someone else's enrolment is invisible.
    await http().get(`/api/v1/me/enrolments/${enrolmentA}`).set('Cookie', nusrat.cookie).expect(404);

    // A lesson from version 2 is not part of the version taken.
    const v2 = await http().get(`/api/v1/courses/${courseId}/versions/2`).set('Cookie', admin.cookie).expect(200);
    await http().post(`/api/v1/me/enrolments/${enrolmentA}/progress`).set('Cookie', learnerA.cookie).send({ lessonId: v2.body.structure.modules[0].lessons[0].id }).expect(422);

    const lessons = detail.body.modules.flatMap((m: { lessons: { id: string }[] }) => m.lessons);
    for (const l of lessons) await http().post(`/api/v1/me/enrolments/${enrolmentA}/progress`).set('Cookie', learnerA.cookie).send({ lessonId: l.id }).expect(201);

    const [quiz, capstone] = detail.body.assessments;
    const wrong = await http().post(`/api/v1/assessments/${quiz.id}/attempts`).set('Cookie', learnerA.cookie).send({ enrolmentId: enrolmentA, answers: { a: 0, b: [0], c: true } }).expect(201);
    expect(wrong.body).toMatchObject({ status: 'marked', score: 33.33, certificate: null });
    const right = await http().post(`/api/v1/assessments/${quiz.id}/attempts`).set('Cookie', learnerA.cookie).send({ enrolmentId: enrolmentA, answers: { a: 1, b: [2, 0], c: true } }).expect(201);
    expect(right.body).toMatchObject({ score: 100, attempt: 2 });

    await http().post(`/api/v1/assessments/${capstone.id}/attempts`).set('Cookie', learnerA.cookie).send({ enrolmentId: enrolmentA, text: 'My offer' }).expect(422);
    const sub = await http()
      .post(`/api/v1/assessments/${capstone.id}/attempts`)
      .set('Cookie', learnerA.cookie)
      .send({ enrolmentId: enrolmentA, text: 'My offer', evidenceRef: 'offer:demo-123' })
      .expect(201);
    expect(sub.body.status).toBe('submitted');

    const marking = { rubricScores: [{ criterion: 'Clarity', score: 8 }, { criterion: 'Pricing', score: 7 }], feedback: 'Clear offer, good pricing' };
    await http().post(`/api/v1/attempts/${sub.body.id}/marking`).set('Cookie', tanvir.cookie).send({ ...marking, rubricScores: [{ criterion: 'Clarity', score: 11 }, { criterion: 'Pricing', score: 7 }] }).expect(422);
    await http().post(`/api/v1/attempts/${sub.body.id}/marking`).set('Cookie', admin.cookie).send(marking).expect(403);
    const marked = await http().post(`/api/v1/attempts/${sub.body.id}/marking`).set('Cookie', tanvir.cookie).send(marking).expect(201);
    expect(marked.body).toMatchObject({ score: 15, enrolmentStatus: 'completed' });
    const code = marked.body.certificate.verificationCode as string;
    expect(code).toMatch(/^[A-Z2-9]{12}$/);
    await http().post(`/api/v1/attempts/${sub.body.id}/marking`).set('Cookie', tanvir.cookie).send(marking).expect(409);

    const verified = CertificateVerificationSchema.parse((await http().get(`/api/v1/certificates/verify/${code}`).expect(200)).body);
    expect(verified).toMatchObject({ valid: true, holder: 'Test Learner', courseTitleEn: 'Test course', courseVersion: 1, cohort: 'Test cohort' });
    await http().get('/api/v1/certificates/verify/NOPENOPENOPE').expect(404);

    // Cohort dashboard totals reconcile with the records (FR-LMS-014).
    await use(nusrat, 'INS', 'Jamuna');
    const dash = await http().get(`/api/v1/cohorts/${cohortId}`).set('Cookie', nusrat.cookie).expect(200);
    expect(dash.body.totals).toMatchObject({ seats: 1, seatsTaken: 2, enrolled: 1, completed: 1, certificatesIssued: 1, attendanceRatePct: 100, lessons: 3 });
    const row = dash.body.learners.find((l: { enrolmentId: string }) => l.enrolmentId === enrolmentA);
    expect(row).toMatchObject({ status: 'completed', progressPct: 100 });
    expect(row.phone).toContain('•');
  });

  it('the public verify lookup is rate limited (EP-054)', async () => {
    let last = 0;
    for (let i = 0; i < 35; i++) last = (await http().get('/api/v1/certificates/verify/ZZZZZZZZZZZZ')).status;
    expect(last).toBe(429);
  });
});

import { and, eq } from 'drizzle-orm';
import type { Database } from '../database.module.js';
import { cohortStaff, cohorts, courseVersions, courses, enrolments, programmes, users } from '../schema/index.js';
import { writeStructure } from '../../lms/structure.js';

const DAY = 86_400_000;
const COURSE_TITLE_EN = 'Selling online: from first offer to first order (DEMO)';
const PROGRAMME_NAME = 'Youth Entrepreneurship Programme 2026 (DEMO)';

/**
 * DEMO Academy data: one published course (owned by Padma Skills Institute), an approved programme and an
 * open cohort at Jamuna University with Tanvir as trainer and Rahima enrolled. Idempotent (keyed on the title).
 */
export async function seedDemoAcademy(db: Database, orgIds: Map<string, string>) {
  const [found] = await db.select({ id: courses.id }).from(courses).where(eq(courses.titleEn, COURSE_TITLE_EN));
  if (found) return seedOfflineBatches(db, orgIds);
  const userId = async (phone: string) => (await db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, phone)))[0].id;
  const tanvir = await userId('+8801810000202');
  const ayesha = await userId('+8801710001010');
  const rahima = await userId('+8801710000101');
  const jamuna = orgIds.get('o_jamuna')!;

  await db.transaction(async (tx) => {
    const [course] = await tx
      .insert(courses)
      .values({
        titleEn: COURSE_TITLE_EN,
        titleBn: 'অনলাইনে বিক্রি: প্রথম অফার থেকে প্রথম অর্ডার (ডেমো)',
        description: 'DEMO sample course. Build a clear service offer, price it, and take your first order.',
        language: 'bn_en',
        level: 'beginner',
        objectives: ['Write a clear service offer', 'Price an offer from its costs', 'Handle a first order end to end'],
        prerequisites: 'None',
        format: 'cohort',
        ownerOrgId: orgIds.get('o_padma')!,
        status: 'published',
      })
      .returning();
    const [version] = await tx
      .insert(courseVersions)
      .values({ courseId: course.id, version: 1, status: 'published', submittedBy: tanvir, reviewerId: ayesha, publishedAt: new Date() })
      .returning();
    await writeStructure(tx, version.id, {
      modules: [
        {
          title: 'Your offer',
          lessons: [
            { kind: 'text', title: 'What a buyer needs to see', body: 'A good offer says what you deliver, by when, and for how much.' },
            { kind: 'video_embed', title: 'Walk-through: a sample offer', url: 'https://www.youtube.com/embed/demo-offer' },
          ],
        },
        {
          title: 'Price and first order',
          lessons: [
            { kind: 'activity', title: 'Work out your cost per order', body: 'List materials, time and delivery cost for one order.' },
            { kind: 'link', title: 'Marketplace seller guide', url: 'https://uddoyktahub.vercel.app/help' },
          ],
        },
      ],
      assessments: [
        {
          kind: 'quiz',
          title: 'Offer basics quiz',
          passMark: 50,
          questions: [
            { key: 'q1', type: 'single', prompt: 'Which belongs in an offer?', options: ['Delivery time', 'Your favourite colour'], answer: 0 },
            { key: 'q2', type: 'true_false', prompt: 'Price should cover your costs.', answer: true },
          ],
        },
        {
          kind: 'capstone',
          title: 'Capstone: publish your first offer',
          passMark: 12,
          rubric: [
            { criterion: 'Offer is clear', maxScore: 10 },
            { criterion: 'Price covers cost', maxScore: 10 },
          ],
        },
      ],
    });
    const [programme] = await tx
      .insert(programmes)
      .values({ orgId: jamuna, name: PROGRAMME_NAME, status: 'approved', budgetNote: 'DEMO sample' })
      .returning();
    const now = Date.now();
    const [cohort] = await tx
      .insert(cohorts)
      .values({
        orgId: jamuna,
        programmeId: programme.id,
        courseVersionId: version.id,
        name: 'Dhaka Cohort 1 (DEMO)',
        seats: 30,
        startsOn: new Date(now + 7 * DAY).toISOString().slice(0, 10),
        endsOn: new Date(now + 60 * DAY).toISOString().slice(0, 10),
        enrolOpensAt: new Date(now - 7 * DAY),
        enrolClosesAt: new Date(now + 30 * DAY),
        eligibility: { selfEnrol: true },
        status: 'open',
      })
      .returning();
    await tx.insert(cohortStaff).values({ orgId: jamuna, cohortId: cohort.id, userId: tanvir, role: 'trainer' });
    const [exists] = await tx.select({ id: enrolments.id }).from(enrolments).where(and(eq(enrolments.cohortId, cohort.id), eq(enrolments.userId, rahima)));
    if (!exists) await tx.insert(enrolments).values({ orgId: jamuna, cohortId: cohort.id, userId: rahima, source: 'nomination', status: 'enrolled' });
  });
  await seedOfflineBatches(db, orgIds);
}

/**
 * Open offline batches (FR-LMS-003/006/007): anyone books a seat at the batch fee. Venues, dates, seats and fees are
 * SAMPLE values; venues are partner rooms, not platform-owned centres (SRS 2.6). Runs on databases seeded before
 * batches existed too; each batch is added once (keyed on its name).
 */
async function seedOfflineBatches(db: Database, orgIds: Map<string, string>) {
  const jamuna = orgIds.get('o_jamuna')!;
  const [version] = await db
    .select({ id: courseVersions.id })
    .from(courseVersions)
    .innerJoin(courses, eq(courses.id, courseVersions.courseId))
    .where(and(eq(courses.titleEn, COURSE_TITLE_EN), eq(courseVersions.status, 'published')))
    .limit(1);
  const [programme] = await db.select({ id: programmes.id }).from(programmes).where(and(eq(programmes.orgId, jamuna), eq(programmes.name, PROGRAMME_NAME)));
  const [trainer] = await db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, '+8801810000202'));
  if (!version || !programme || !trainer) return;
  const now = Date.now();
  const offline = [
    { name: 'Dhaka Offline Batch 1 (DEMO)', venue: 'Partner training room, Dhanmondi', district: 'Dhaka', seats: 40, startIn: 18, fee: '1800.00' },
    { name: 'Chattogram Offline Batch 1 (DEMO)', venue: 'Partner training room, Agrabad', district: 'Chattogram', seats: 30, startIn: 25, fee: '1800.00' },
  ];
  for (const b of offline) {
    const [have] = await db.select({ id: cohorts.id }).from(cohorts).where(and(eq(cohorts.orgId, jamuna), eq(cohorts.name, b.name)));
    if (have) continue;
    await db.transaction(async (tx) => {
      const [batch] = await tx
        .insert(cohorts)
        .values({
          orgId: jamuna,
          programmeId: programme.id,
          courseVersionId: version.id,
          name: b.name,
          seats: b.seats,
          startsOn: new Date(now + b.startIn * DAY).toISOString().slice(0, 10),
          endsOn: new Date(now + (b.startIn + 45) * DAY).toISOString().slice(0, 10),
          enrolOpensAt: new Date(now - 7 * DAY),
          enrolClosesAt: new Date(now + (b.startIn - 1) * DAY),
          eligibility: { selfEnrol: true },
          deliveryMode: 'offline',
          venue: b.venue,
          district: b.district,
          feeBdt: b.fee,
          status: 'open',
        })
        .returning();
      await tx.insert(cohortStaff).values({ orgId: jamuna, cohortId: batch.id, userId: trainer.id, role: 'trainer' });
    });
  }
}

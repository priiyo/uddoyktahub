import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { Database } from '../database.module.js';
import { categories, feeSchedules, listingVersions, listings, users, verificationCases, verificationEvidence } from '../schema/index.js';

/** Same categories as the web prototype (apps/web/src/data/seed/commerce.ts). The SRS leaves the taxonomy open (TBD-02). */
const CATEGORIES = [
  { slug: 'design', en: 'Design & Branding', bn: 'ডিজাইন ও ব্র্যান্ডিং', active: true },
  { slug: 'marketing', en: 'Digital Marketing', bn: 'ডিজিটাল মার্কেটিং', active: true },
  { slug: 'tech', en: 'Web & Tech', bn: 'ওয়েব ও প্রযুক্তি', active: true },
  { slug: 'finance', en: 'Accounts & Compliance', bn: 'হিসাব ও কমপ্লায়েন্স', active: true },
  { slug: 'writing', en: 'Writing & Translation', bn: 'লেখা ও অনুবাদ', active: true },
  { slug: 'photo', en: 'Photo & Video', bn: 'ছবি ও ভিডিও', active: true },
  { slug: 'craft', en: 'Handicrafts & Textiles', bn: 'হস্তশিল্প ও বস্ত্র', active: true },
  { slug: 'food', en: 'Food & Agro', bn: 'খাদ্য ও কৃষি', active: true },
  { slug: 'training', en: 'Training & Coaching', bn: 'প্রশিক্ষণ ও কোচিং', active: true },
  { slug: 'events', en: 'Events & Catering', bn: 'ইভেন্ট ও ক্যাটারিং', active: false },
];

const LISTINGS = [
  {
    category: 'design',
    kind: 'service' as const,
    priceModel: 'fixed' as const,
    titleEn: 'Logo and brand starter kit (DEMO)',
    titleBn: 'লোগো ও ব্র্যান্ড স্টার্টার কিট (ডেমো)',
    description: 'DEMO sample listing. A simple logo in two colour versions, with a one-page guide for using it on packaging and social media.',
    priceBdt: '4500.00',
    packages: null,
    deliveryTerms: 'First drafts in 4 days, up to 2 rounds of changes, final files as PNG and SVG.',
    coverage: ['Online', 'Chattogram'],
  },
  {
    category: 'marketing',
    kind: 'package' as const,
    priceModel: 'package' as const,
    titleEn: 'Facebook page setup and first month of posts (DEMO)',
    titleBn: 'ফেসবুক পেজ সেটআপ ও প্রথম মাসের পোস্ট (ডেমো)',
    description: 'DEMO sample listing. Page set up with cover, about text and shop section, then a month of planned posts.',
    priceBdt: null,
    packages: [
      { name: 'Basic', priceBdt: 3000, deliveryDays: 5, includes: ['Page setup', '8 posts'] },
      { name: 'Standard', priceBdt: 5500, deliveryDays: 7, includes: ['Page setup', '16 posts', 'Simple post designs'] },
    ],
    deliveryTerms: 'Work starts after the order is accepted. Posts are shared for approval each week.',
    coverage: ['Online'],
  },
];

/**
 * DEMO marketplace data: categories, a SAMPLE platform fee (10%, working assumption, TBD-06), two published listings
 * from Farhan Design Lab (verified seller) and a pending verification case for Rahima's Nakshi Studio, so operations
 * have something to review. Idempotent.
 */
export async function seedDemoMarket(db: Database, orgIds: Map<string, string>) {
  for (const c of CATEGORIES) {
    await db
      .insert(categories)
      .values({ slug: c.slug, nameEn: c.en, nameBn: c.bn, isActive: c.active, isRestricted: false })
      .onConflictDoUpdate({ target: categories.slug, set: { nameEn: c.en, nameBn: c.bn, isActive: c.active } });
  }
  const catIds = new Map((await db.select({ id: categories.id, slug: categories.slug }).from(categories)).map((c) => [c.slug!, c.id]));

  const [fee] = await db.select({ id: feeSchedules.id }).from(feeSchedules).where(isNull(feeSchedules.categoryId));
  if (!fee) await db.insert(feeSchedules).values({ categoryId: null, basis: 'percent', rate: '10', effectiveFrom: new Date('2026-01-01T00:00:00+06:00') });

  const userId = async (phone: string) => (await db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, phone)))[0].id;
  const farhan = await userId('+8801510000505');
  const farhanOrg = orgIds.get('o_farhan')!;
  const existing = await db.select({ title: listingVersions.titleEn }).from(listingVersions).where(inArray(listingVersions.titleEn, LISTINGS.map((l) => l.titleEn)));
  for (const l of LISTINGS) {
    if (existing.some((e) => e.title === l.titleEn)) continue;
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(listings).values({ orgId: farhanOrg, sellerUserId: farhan, categoryId: catIds.get(l.category)!, kind: l.kind, priceModel: l.priceModel, status: 'published', publishedAt: new Date() }).returning();
      const [v] = await tx
        .insert(listingVersions)
        .values({ listingId: row.id, orgId: farhanOrg, version: 1, titleEn: l.titleEn, titleBn: l.titleBn, description: l.description, priceBdt: l.priceBdt, packages: l.packages, deliveryTerms: l.deliveryTerms, coverage: l.coverage, changeNote: 'DEMO seed' })
        .returning();
      await tx.update(listings).set({ currentVersionId: v.id }).where(eq(listings.id, row.id));
    });
  }

  const rahimaOrg = orgIds.get('o_rahima')!;
  const [anyCase] = await db.select({ id: verificationCases.id }).from(verificationCases).where(and(eq(verificationCases.subjectId, rahimaOrg)));
  if (!anyCase) {
    const [c] = await db.insert(verificationCases).values({ orgId: rahimaOrg, subjectType: 'seller', subjectId: rahimaOrg, level: 'basic', status: 'pending' }).returning();
    await db.insert(verificationEvidence).values({ orgId: rahimaOrg, caseId: c.id, evidenceType: 'nid', scanStatus: 'pending' });
  }
}

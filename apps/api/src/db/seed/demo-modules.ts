import { eq } from 'drizzle-orm';
import type { Database } from '../database.module.js';
import { mentorProfiles, plans, users } from '../schema/index.js';

/**
 * SAMPLE plans (same as the web prototype, apps/web/src/data/plans.ts). Prices sit in the Feasibility Study range;
 * features and limits are SAMPLE values until pricing is decided (TBD-06). Only aiPerDay is enforced by the API today.
 */
const PLANS = [
  { code: 'free', nameEn: 'Free', nameBn: 'ফ্রি', price: 0, features: ['Free courses', '1 live listing', 'Business Studio basics', 'AI assistant 5 a day'], limits: { listings: 1, aiPerDay: 5 } },
  { code: 'starter', nameEn: 'Starter', nameBn: 'স্টার্টার', price: 499, features: ['Beginner courses included', '5 live listings', 'Full Business Studio templates', 'AI assistant 20 a day'], limits: { listings: 5, aiPerDay: 20 } },
  { code: 'growth', nameEn: 'Entrepreneur', nameBn: 'উদ্যোক্তা', price: 999, features: ['Beginner and intermediate courses', '15 live listings and RFQ inbox', 'AI assistant 50 a day', 'Sales and order reports'], limits: { listings: 15, aiPerDay: 50 } },
  { code: 'pro', nameEn: 'Professional', nameBn: 'প্রফেশনাল', price: 1999, features: ['All courses, incl. the AI track', 'Unlimited listings in all marketplaces', 'AI assistant 200 a day', '1 mentor session a month', 'Team of 20'], limits: { listings: -1, aiPerDay: 200 } },
];

/** DEMO data for subscriptions and mentorship. Idempotent; never overwrites a price an admin changed. */
export async function seedDemoModules(db: Database) {
  for (const p of PLANS) {
    await db
      .insert(plans)
      .values({ code: p.code, audience: 'entrepreneur', nameEn: p.nameEn, nameBn: p.nameBn, priceBdtMonth: String(p.price), features: p.features, limits: p.limits, isActive: true })
      .onConflictDoNothing();
  }
  const [tanvir] = await db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, '+8801810000202'));
  if (tanvir) {
    await db
      .insert(mentorProfiles)
      .values({ userId: tanvir.id, expertise: ['Pricing', 'Branding', 'Facebook selling'], bio: 'DEMO mentor. Trainer at Jamuna University; helps first-time sellers price and present their offer.', isVerified: true })
      .onConflictDoNothing();
  }
}

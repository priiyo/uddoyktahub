import type { Bi } from "@/lib/utils";
import type { IncubationApp } from "@/data/types";
import { daysFromNow } from "@/lib/utils";

/**
 * Selection criteria for incubation applicants.
 * WORKING ASSUMPTION: the SRS lists incubation only in the appendix and defines no criteria or weights (pending AP-05).
 */
export const INC_CRITERIA: { id: string; label: Bi; hint: Bi; weight: number }[] = [
  { id: "plan", label: { en: "Business plan", bn: "ব্যবসায়িক পরিকল্পনা" }, hint: { en: "Is the offer, customer and price clear?", bn: "অফার, ক্রেতা ও দাম কি স্পষ্ট?" }, weight: 25 },
  { id: "demand", label: { en: "Market demand", bn: "বাজার চাহিদা" }, hint: { en: "Evidence of buyers: orders, RFQs, enquiries", bn: "ক্রেতার প্রমাণ: অর্ডার, RFQ, জিজ্ঞাসা" }, weight: 25 },
  { id: "founder", label: { en: "Founder commitment", bn: "উদ্যোক্তার প্রতিশ্রুতি" }, hint: { en: "Course progress, time available, follow-through", bn: "কোর্স অগ্রগতি, সময়, লেগে থাকা" }, weight: 20 },
  { id: "impact", label: { en: "Local impact", bn: "স্থানীয় প্রভাব" }, hint: { en: "Jobs, women-led, district reach", bn: "কর্মসংস্থান, নারী-নেতৃত্ব, জেলায় প্রভাব" }, weight: 15 },
  { id: "feasible", label: { en: "Feasibility", bn: "বাস্তবায়নযোগ্যতা" }, hint: { en: "Can it run with the support on offer?", bn: "দেওয়া সহায়তায় কি চালানো সম্ভব?" }, weight: 15 },
];

/** Weighted total out of 100, or undefined until every criterion is scored. */
export function incTotal(scores?: Record<string, number>) {
  if (!scores || INC_CRITERIA.some((c) => !scores[c.id])) return undefined;
  return Math.round(INC_CRITERIA.reduce((a, c) => a + (scores[c.id] / 5) * c.weight, 0));
}

const P1 = { en: "North Bengal Craft Accelerator (DEMO, appendix feature)", bn: "উত্তরবঙ্গ হস্তশিল্প অ্যাক্সেলারেটর (ডেমো, পরিশিষ্ট ফিচার)" };
const P2 = { en: "Women-led Food Business Incubator (DEMO)", bn: "নারী-নেতৃত্বাধীন খাদ্য ব্যবসা ইনকিউবেটর (ডেমো)" };
const ms = (id: string) => [
  { id: `${id}-m1`, title: { en: "Complete business plan", bn: "ব্যবসায়িক পরিকল্পনা সম্পন্ন" }, due: daysFromNow(14), done: false },
  { id: `${id}-m2`, title: { en: "First verified sale", bn: "প্রথম যাচাইকৃত বিক্রি" }, due: daysFromNow(30), done: false },
];

/** Extra sample applicants so the reviewer queue is not empty (added once, see ensureIncubationSeed). */
export const INC_SAMPLE: IncubationApp[] = [
  { id: "inc2", userId: "u_mitu", programme: P2, status: "submitted", readinessScore: 48, submittedAt: daysFromNow(-5), pitch: "Tea-garden snack boxes from my home kitchen. 40 boxes sold to neighbours; want packaging and a corporate buyer.", milestones: ms("inc2") },
  { id: "inc3", userId: "u_lima", programme: P1, status: "submitted", readinessScore: 71, submittedAt: daysFromNow(-3), pitch: "Handloom saree reseller working with 6 Jashore weavers. Need help with pricing and online orders.", milestones: ms("inc3") },
  { id: "inc4", userId: "u_babul", programme: P1, status: "submitted", readinessScore: 55, submittedAt: daysFromNow(-2), pitch: "Cane and bamboo furniture. Hotels in Kushtia asked for bulk chairs; need a costed offer and delivery plan.", milestones: ms("inc4") },
  { id: "inc5", userId: "u_tania", programme: P2, status: "submitted", readinessScore: 39, submittedAt: daysFromNow(-1), pitch: "Mango pickle and jam e-shop. Seasonal now; want to sell year-round.", milestones: ms("inc5") },
];

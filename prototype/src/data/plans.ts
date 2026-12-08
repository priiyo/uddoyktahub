import type { Bi } from "@/lib/utils";
import type { Subscription } from "@/data/types";

/**
 * Sample subscription tiers, aligned with the QA report's SRS tiers (Free, Starter, Entrepreneur, Professional + Accelerator).
 * Internal ids stay free/starter/growth/pro so stored demo data keeps working.
 * Prices sit inside the Feasibility Study range (BDT 499–1,999 per month); features and the yearly discount are SAMPLE values.
 */
export const PLANS: { id: Subscription["plan"]; name: Bi; monthly: number; tagline: Bi; features: Bi[]; popular?: boolean }[] = [
  { id: "free", name: { en: "Free", bn: "ফ্রি" }, monthly: 0, tagline: { en: "Start learning and list one service", bn: "শেখা শুরু ও একটি সেবা লিস্ট করুন" }, features: [{ en: "Free courses", bn: "ফ্রি কোর্স" }, { en: "1 live listing", bn: "১টি সক্রিয় লিস্টিং" }, { en: "Business Studio basics", bn: "বিজনেস স্টুডিও মৌলিক" }, { en: "AI assistant 5 a day", bn: "এআই সহায়ক দিনে ৫ বার" }] },
  { id: "starter", name: { en: "Starter", bn: "স্টার্টার" }, monthly: 499, tagline: { en: "For new sellers getting first orders", bn: "প্রথম অর্ডার পেতে নতুন বিক্রেতাদের জন্য" }, features: [{ en: "Beginner courses included", bn: "প্রাথমিক কোর্স অন্তর্ভুক্ত" }, { en: "5 live listings", bn: "৫টি সক্রিয় লিস্টিং" }, { en: "Full Business Studio templates", bn: "সম্পূর্ণ বিজনেস স্টুডিও টেমপ্লেট" }, { en: "AI assistant 20 a day", bn: "এআই সহায়ক দিনে ২০ বার" }] },
  { id: "growth", name: { en: "Entrepreneur", bn: "উদ্যোক্তা" }, monthly: 999, popular: true, tagline: { en: "For growing businesses selling every week", bn: "প্রতি সপ্তাহে বিক্রি করা ব্যবসার জন্য" }, features: [{ en: "Beginner and intermediate courses", bn: "প্রাথমিক ও মধ্যম কোর্স" }, { en: "15 live listings and RFQ inbox", bn: "১৫টি লিস্টিং ও আরএফকিউ ইনবক্স" }, { en: "AI assistant 50 a day", bn: "এআই সহায়ক দিনে ৫০ বার" }, { en: "Sales and order reports", bn: "বিক্রি ও অর্ডার রিপোর্ট" }] },
  { id: "pro", name: { en: "Professional", bn: "প্রফেশনাল" }, monthly: 1999, tagline: { en: "AI, all marketplaces and a mentor", bn: "এআই, সব মার্কেটপ্লেস ও মেন্টর" }, features: [{ en: "All courses, incl. the AI track", bn: "এআই ট্র্যাকসহ সব কোর্স" }, { en: "Unlimited listings in all marketplaces", bn: "সব মার্কেটপ্লেসে সীমাহীন লিস্টিং" }, { en: "AI assistant 200 a day", bn: "এআই সহায়ক দিনে ২০০ বার" }, { en: "1 mentor session a month", bn: "মাসে ১টি মেন্টর সেশন" }, { en: "Team of 20", bn: "২০ জনের টিম" }] },
];

/** Accelerator: incubation-level plan with a price range, by application (not bought online). SAMPLE. */
export const ACCELERATOR = {
  name: { en: "Accelerator", bn: "অ্যাক্সিলারেটর" } as Bi,
  from: 5000,
  to: 15000,
  tagline: { en: "For founders ready to scale, by application", bn: "বড় হতে প্রস্তুত উদ্যোক্তাদের জন্য, আবেদনের মাধ্যমে" } as Bi,
  features: [
    { en: "Everything in Professional", bn: "প্রফেশনালের সব" },
    { en: "Incubation programme with weekly mentor", bn: "সাপ্তাহিক মেন্টরসহ ইনকিউবেশন" },
    { en: "Pitch and investor-readiness review", bn: "পিচ ও বিনিয়োগ-প্রস্তুতি পর্যালোচনা" },
  ] as Bi[],
};

/** Yearly = 10 × monthly (two months free), a working assumption. */
export const planPrice = (id: Subscription["plan"], cycle: Subscription["cycle"]) => {
  const p = PLANS.find((x) => x.id === id)!;
  return cycle === "yearly" ? p.monthly * 10 : p.monthly;
};

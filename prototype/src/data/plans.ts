import type { Bi } from "@/lib/utils";
import type { Subscription } from "@/data/types";

/**
 * Sample subscription tiers. Prices sit inside the Feasibility Study range (BDT 499–1,999 per month);
 * tier names, features and the yearly discount are blueprint working assumptions pending pricing approval (TBD-06).
 */
export const PLANS: { id: Subscription["plan"]; name: Bi; monthly: number; tagline: Bi; features: Bi[]; popular?: boolean }[] = [
  { id: "free", name: { en: "Free", bn: "ফ্রি" }, monthly: 0, tagline: { en: "Start learning and list one service", bn: "শেখা শুরু ও একটি সেবা লিস্ট করুন" }, features: [{ en: "Open courses", bn: "উন্মুক্ত কোর্স" }, { en: "1 live listing", bn: "১টি সক্রিয় লিস্টিং" }, { en: "Business Studio basics", bn: "বিজনেস স্টুডিও মৌলিক" }, { en: "AI assist 5 uses/day", bn: "এআই সহায়তা দিনে ৫ বার" }] },
  { id: "starter", name: { en: "Starter", bn: "স্টার্টার" }, monthly: 499, tagline: { en: "For new sellers getting first orders", bn: "প্রথম অর্ডার পেতে নতুন বিক্রেতাদের জন্য" }, features: [{ en: "5 live listings", bn: "৫টি সক্রিয় লিস্টিং" }, { en: "Full Business Studio templates", bn: "সম্পূর্ণ বিজনেস স্টুডিও টেমপ্লেট" }, { en: "AI assist 20 uses/day", bn: "এআই সহায়তা দিনে ২০ বার" }, { en: "RFQ inbox", bn: "আরএফকিউ ইনবক্স" }] },
  { id: "growth", name: { en: "Growth", bn: "গ্রোথ" }, monthly: 999, popular: true, tagline: { en: "For SMEs buying and selling regularly", bn: "নিয়মিত কেনাবেচা করা এসএমই-এর জন্য" }, features: [{ en: "15 live listings", bn: "১৫টি সক্রিয় লিস্টিং" }, { en: "Team of 5", bn: "৫ জনের টিম" }, { en: "Sales and order reports", bn: "বিক্রি ও অর্ডার রিপোর্ট" }, { en: "Priority support", bn: "অগ্রাধিকার সহায়তা" }] },
  { id: "pro", name: { en: "Pro", bn: "প্রো" }, monthly: 1999, tagline: { en: "For agencies and established providers", bn: "এজেন্সি ও প্রতিষ্ঠিত সেবাদাতার জন্য" }, features: [{ en: "Unlimited listings", bn: "সীমাহীন লিস্টিং" }, { en: "Team of 20", bn: "২০ জনের টিম" }, { en: "Featured placement requests", bn: "ফিচার্ড প্লেসমেন্ট অনুরোধ" }, { en: "Dedicated success contact", bn: "নির্দিষ্ট সাফল্য যোগাযোগ" }] },
];

/** Yearly = 10 × monthly (two months free), a working assumption. */
export const planPrice = (id: Subscription["plan"], cycle: Subscription["cycle"]) => {
  const p = PLANS.find((x) => x.id === id)!;
  return cycle === "yearly" ? p.monthly * 10 : p.monthly;
};

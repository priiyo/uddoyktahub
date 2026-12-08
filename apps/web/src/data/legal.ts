import type { Bi } from "@/lib/utils";

type Sec = { h: Bi; p: Bi; ref?: string };
export type LegalDoc = { id: string; title: Bi; version: string; updated: string; sections: Sec[] };

const s = (hen: string, hbn: string, pen: string, pbn: string, ref?: string): Sec => ({ h: { en: hen, bn: hbn }, p: { en: pen, bn: pbn }, ref });

/** Plain-language DRAFTS. Every rule here restates an SRS rule (ref given) or is marked as a working assumption. Not legal text. */
export const LEGAL_DOCS: LegalDoc[] = [
  { id: "terms", title: { en: "Terms of Use", bn: "ব্যবহারের শর্তাবলি" }, version: "v0.9-demo", updated: "2026-12-06", sections: [
    s("Who we are", "আমরা কারা", "UddoyktaHub connects learning, business building and a moderated marketplace. This prototype is operated for review only (brand and operator pending decision).", "উদ্যোক্তাহাব শেখা, ব্যবসা গড়া ও মডারেটেড মার্কেটপ্লেসকে যুক্ত করে। এই প্রোটোটাইপ শুধু পর্যালোচনার জন্য (ব্র্যান্ড ও পরিচালক সিদ্ধান্তের অপেক্ষায়)।"),
    s("Your account", "আপনার অ্যাকাউন্ট", "One account can hold several roles. You must verify your phone or email before buying, selling or enrolling.", "এক অ্যাকাউন্টে একাধিক ভূমিকা থাকতে পারে। কেনা, বিক্রি বা ভর্তির আগে ফোন বা ইমেইল যাচাই করতে হবে।", "BR-001, BR-002"),
    s("No guarantees", "কোনো নিশ্চয়তা নেই", "We do not guarantee business success, jobs, grants, sales or financing.", "আমরা ব্যবসায়িক সাফল্য, চাকরি, অনুদান, বিক্রি বা অর্থায়নের নিশ্চয়তা দিই না।", "BR-018"),
    s("Money", "টাকা", "We never hold your money. There is no wallet or stored balance. Payments go through a licensed payment provider.", "আমরা কখনো আপনার টাকা রাখি না। কোনো ওয়ালেট বা জমা ব্যালান্স নেই। পেমেন্ট লাইসেন্সপ্রাপ্ত প্রোভাইডারের মাধ্যমে হয়।", "BR-012"),
    s("AI help", "এআই সহায়তা", "AI suggestions are advisory. You review and decide; AI never publishes or pays on your behalf.", "এআই পরামর্শ শুধু পরামর্শ। আপনি পর্যালোচনা ও সিদ্ধান্ত নেন; এআই আপনার হয়ে কখনো প্রকাশ বা পরিশোধ করে না।", "BR-013"),
  ] },
  { id: "privacy", title: { en: "Privacy Notice", bn: "গোপনীয়তা বিজ্ঞপ্তি" }, version: "v0.9-demo", updated: "2026-12-06", sections: [
    s("What we collect", "আমরা কী সংগ্রহ করি", "Account details, learning records, business workspace content, orders and support conversations.", "অ্যাকাউন্টের তথ্য, শেখার রেকর্ড, বিজনেস ওয়ার্কস্পেসের কনটেন্ট, অর্ডার ও সাপোর্ট কথোপকথন।"),
    s("Who can see it", "কে দেখতে পারে", "Your learning record is private to you. Sponsoring institutions see only their own cohorts.", "আপনার শেখার রেকর্ড শুধু আপনার। স্পনসর প্রতিষ্ঠান শুধু নিজেদের ব্যাচ দেখে।", "BR-006, BR-007"),
    s("Your choices", "আপনার পছন্দ", "Download your data or ask us to close your account from Account settings. Some records must be kept by law.", "অ্যাকাউন্ট সেটিংস থেকে ডেটা ডাউনলোড করুন বা অ্যাকাউন্ট বন্ধের অনুরোধ করুন। কিছু রেকর্ড আইন অনুযায়ী রাখতে হয়।", "FR-GOV-002, BR-017"),
    s("How long we keep it", "কত দিন রাখি", "Retention periods are proposals pending legal review and are not final.", "সংরক্ষণকাল প্রস্তাবিত, আইনি পর্যালোচনার অপেক্ষায়, চূড়ান্ত নয়।", "FR-GOV-003"),
  ] },
  { id: "refunds", title: { en: "Cancellation & Refund Policy", bn: "বাতিল ও রিফান্ড নীতি" }, version: "v0.9-demo", updated: "2026-12-06", sections: [
    s("Before work starts", "কাজ শুরুর আগে", "You can request cancellation from the order page.", "অর্ডার পেজ থেকে বাতিলের অনুরোধ করা যায়।", "FR-ORD-011"),
    s("After work starts", "কাজ শুরুর পরে", "Raise a dispute with your reason and evidence. Operations reviews it.", "কারণ ও প্রমাণসহ বিরোধ তুলুন। অপারেশনস তা পর্যালোচনা করে।", "FR-ORD-012, BR-011"),
    s("Refund approval", "রিফান্ড অনুমোদন", "Refunds are approved by Finance with a second approver and paid back through the payment provider.", "রিফান্ড ফাইন্যান্স দ্বিতীয় অনুমোদনকারীসহ অনুমোদন করে এবং পেমেন্ট প্রোভাইডারের মাধ্যমে ফেরত দেয়।", "FR-PAY-008, FR-ADM-004"),
    s("Time limits", "সময়সীমা", "Acceptance and refund windows are not yet decided (working assumption: 7 days).", "গ্রহণ ও রিফান্ডের সময়সীমা এখনো ঠিক হয়নি (কার্যকরী অনুমান: ৭ দিন)।"),
  ] },
  { id: "seller-terms", title: { en: "Seller Terms", bn: "বিক্রেতার শর্তাবলি" }, version: "v0.9-demo", updated: "2026-12-06", sections: [
    s("Verification first", "আগে যাচাই", "Complete identity or business verification before publishing a listing.", "লিস্টিং প্রকাশের আগে পরিচয় বা ব্যবসা যাচাই সম্পন্ন করুন।", "BR-003"),
    s("Moderation", "মডারেশন", "Listings are reviewed before they appear publicly.", "লিস্টিং প্রকাশ্যে আসার আগে পর্যালোচনা হয়।", "BR-004"),
    s("Platform fee", "প্ল্যাটফর্ম ফি", "A platform fee applies to paid orders at the rate in force when the order is placed (sample rate 10%, not approved).", "পরিশোধিত অর্ডারে অর্ডারের সময় কার্যকর হারে প্ল্যাটফর্ম ফি প্রযোজ্য (নমুনা হার ১০%, অনুমোদিত নয়)।", "BR-010"),
    s("Keep it on the platform", "প্ল্যাটফর্মেই রাখুন", "Do not move buyers to off-platform payment or contact (working assumption, no SRS rule).", "ক্রেতাকে প্ল্যাটফর্মের বাইরে পেমেন্ট বা যোগাযোগে নেবেন না (কার্যকরী অনুমান, SRS-এ নিয়ম নেই)।"),
  ] },
];

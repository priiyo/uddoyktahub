import { daysFromNow } from "@/lib/utils";
import type { Article, Contract, CourseVersion } from "@/data/types";

export const courseVersions: CourseVersion[] = [
  { id: "cv1", courseId: "c_found", version: 1, note: "First published version", by: "u_tanvir", at: daysFromNow(-160), status: "published", lessons: 8 },
  { id: "cv2", courseId: "c_found", version: 2, note: "Added live pricing clinic and capstone brief", by: "u_tanvir", at: daysFromNow(-80), status: "published", lessons: 9 },
  { id: "cv3", courseId: "c_digital", version: 1, note: "First published version", by: "u_tanvir", at: daysFromNow(-60), status: "published", lessons: 9 },
  { id: "cv4", courseId: "c_brand", version: 1, note: "First published version", by: "u_tanvir", at: daysFromNow(-200), status: "published", lessons: 7 },
];

const a = (id: string, slug: string, cat: Article["category"], en: string, bn: string, ben: string, bbn: string, views: number, status: Article["status"] = "published", audience: Article["audience"] = "public"): Article => ({ id, slug, category: cat, title: { en, bn }, body: { en: ben, bn: bbn }, audience, status, updatedAt: daysFromNow(-views % 40), views, helpful: Math.round(views * 0.12) });

export const articles: Article[] = [
  a("kb1", "create-account", "getting-started", "Create your account and verify your phone", "অ্যাকাউন্ট খুলুন ও ফোন যাচাই করুন", "Register with your mobile number or email. We send a one-time code to confirm it. In this prototype the code is always 246810 and no SMS is sent.", "মোবাইল নম্বর বা ইমেইল দিয়ে নিবন্ধন করুন। নিশ্চিত করতে আমরা একটি এককালীন কোড পাঠাই। এই প্রোটোটাইপে কোড সবসময় ২৪৬৮১০ এবং কোনো SMS পাঠানো হয় না।", 1840),
  a("kb2", "switch-roles", "getting-started", "One account, several roles", "এক অ্যাকাউন্টে একাধিক ভূমিকা", "You can be a learner, a seller and a buyer with the same account. Use the workspace switcher at the top of the sidebar to change role or organization.", "একই অ্যাকাউন্টে আপনি শিক্ষার্থী, বিক্রেতা ও ক্রেতা হতে পারেন। ভূমিকা বা প্রতিষ্ঠান বদলাতে সাইডবারের উপরের ওয়ার্কস্পেস সুইচার ব্যবহার করুন।", 920),
  a("kb3", "certificates", "learning", "How certificates are issued and checked", "সনদ কীভাবে দেওয়া ও যাচাই করা হয়", "A certificate is issued automatically when you complete every lesson of a course. Anyone can check it on the Verify certificate page using its code.", "কোর্সের সব পাঠ শেষ হলে স্বয়ংক্রিয়ভাবে সনদ দেওয়া হয়। যে কেউ কোড দিয়ে 'সনদ যাচাই' পাতায় তা যাচাই করতে পারেন।", 760),
  a("kb4", "publish-listing", "selling", "From Business Studio offer to marketplace listing", "বিজনেস স্টুডিও অফার থেকে মার্কেটপ্লেস লিস্টিং", "Build your offer and packages in Business Studio, then submit it for review. Marketplace operations approve, request changes or reject; only approved offers become public listings.", "বিজনেস স্টুডিওতে অফার ও প্যাকেজ তৈরি করে পর্যালোচনার জন্য জমা দিন। মার্কেটপ্লেস অপারেশনস অনুমোদন, পরিবর্তনের অনুরোধ বা প্রত্যাখ্যান করে; শুধু অনুমোদিত অফার পাবলিক লিস্টিং হয়।", 1310),
  a("kb5", "when-paid", "payments", "When is an order counted as paid?", "অর্ডার কখন পরিশোধিত ধরা হয়?", "Only after the payment provider sends a verified confirmation. Clicking Pay is not enough. UddoyktaHub does not hold money in a wallet or escrow.", "শুধু পেমেন্ট প্রোভাইডার যাচাইকৃত নিশ্চিতকরণ পাঠানোর পর। 'পে' চাপাই যথেষ্ট নয়। উদ্যোক্তাহাব কোনো ওয়ালেট বা এসক্রোতে টাকা রাখে না।", 2210),
  a("kb6", "refunds", "payments", "Cancellations and refunds", "বাতিল ও রিফান্ড", "You can cancel before work starts. After that, raise a dispute from the order page. Refunds are approved by Finance with a second approver.", "কাজ শুরুর আগে বাতিল করা যায়। এরপর অর্ডার পাতা থেকে বিরোধ তুলুন। রিফান্ড ফাইন্যান্স দ্বিতীয় অনুমোদনকারীসহ অনুমোদন করে।", 1480),
  a("kb7", "rfq-guide", "buying", "Requesting quotations (RFQ)", "কোটেশন অনুরোধ (আরএফকিউ)", "Describe what you need, your budget and deadline. Verified sellers send quotes; compare them side by side and accept one to create an order.", "আপনার প্রয়োজন, বাজেট ও সময়সীমা লিখুন। যাচাইকৃত বিক্রেতারা কোট পাঠান; পাশাপাশি তুলনা করে একটি গ্রহণ করলে অর্ডার তৈরি হয়।", 640),
  a("kb8", "privacy", "account", "Your data and privacy choices", "আপনার ডেটা ও গোপনীয়তা", "You can download a copy of your data or ask us to delete your account from Account settings. Some records must be kept for legal reasons.", "অ্যাকাউন্ট সেটিংস থেকে ডেটার কপি নামাতে বা অ্যাকাউন্ট মুছতে অনুরোধ করতে পারেন। আইনি কারণে কিছু রেকর্ড রাখতে হয়।", 410),
  a("kb9", "pricing-toolkit", "resources", "Pricing worksheet for service businesses", "সেবা ব্যবসার দাম নির্ধারণ ওয়ার্কশিট", "A one-page worksheet to calculate cost, effort and margin before setting a package price.", "প্যাকেজের দাম ঠিক করার আগে খরচ, পরিশ্রম ও মুনাফা হিসাবের এক পাতার ওয়ার্কশিট।", 980, "published", "members"),
  a("kb10", "trade-licence", "resources", "Getting a trade licence: a checklist", "ট্রেড লাইসেন্স পাওয়ার চেকলিস্ট", "Draft guide awaiting review by the content team.", "কনটেন্ট টিমের পর্যালোচনার অপেক্ষায় খসড়া গাইড।", 0, "draft", "members"),
];

export const contracts: Contract[] = [
  { id: "ct1", code: "CT-2026-014", orgId: "o_sonar", title: { en: "Youth Entrepreneurship 2026 delivery agreement", bn: "যুব উদ্যোক্তা ২০২৬ বাস্তবায়ন চুক্তি" }, counterparty: "eHut Limited", value: 1250000, startDate: daysFromNow(-90), endDate: daysFromNow(275), status: "active", file: "sonar-ye26-agreement.pdf", programmeId: "p_youth26" },
  { id: "ct2", code: "CT-2026-009", orgId: "o_jamuna", title: { en: "Campus Launchpad licence", bn: "ক্যাম্পাস লঞ্চপ্যাড লাইসেন্স" }, counterparty: "eHut Limited", value: 450000, startDate: daysFromNow(-140), endDate: daysFromNow(225), status: "active", file: "jamuna-launchpad.pdf", programmeId: "p_campus" },
  { id: "ct3", code: "CT-2025-031", orgId: "o_jamuna", title: { en: "2025 pilot cohort", bn: "২০২৫ পাইলট ব্যাচ" }, counterparty: "eHut Limited", value: 300000, startDate: daysFromNow(-500), endDate: daysFromNow(-140), status: "expired" },
];

export const studioFeedback: import("@/data/types").StudioFeedback[] = [
  { id: "sf1", workspaceId: "ws_rahima", by: "u_tanvir", section: "pricing", text: "Your corporate hamper price leaves only ~12% margin after courier. Try a minimum order of 20.", at: daysFromNow(-3), resolved: false },
  { id: "sf2", workspaceId: "ws_rahima", by: "u_hasan", section: "documents", text: "Upload your trade licence renewal before publishing to corporate buyers.", at: daysFromNow(-6), resolved: false },
  { id: "sf3", workspaceId: "ws_rahima", by: "u_tanvir", section: "canvas", text: "Good segments. Add 'diaspora gifting' as a test segment.", at: daysFromNow(-12), resolved: true },
];

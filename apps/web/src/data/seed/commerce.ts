import type { Category, Dispute, Invoice, Listing, Offer, Order, Payment, Pkg, Quote, Refund, Review, RFQ, Settlement, Subscription } from "../types";
import { daysFromNow } from "@/lib/utils";

export const categories: Category[] = [
  { id: "design", name: { en: "Design & Branding", bn: "ডিজাইন ও ব্র্যান্ডিং" }, icon: "Palette", active: true, listings: 0 },
  { id: "marketing", name: { en: "Digital Marketing", bn: "ডিজিটাল মার্কেটিং" }, icon: "Megaphone", active: true, listings: 0 },
  { id: "tech", name: { en: "Web & Tech", bn: "ওয়েব ও প্রযুক্তি" }, icon: "Code2", active: true, listings: 0 },
  { id: "finance", name: { en: "Accounts & Compliance", bn: "হিসাব ও কমপ্লায়েন্স" }, icon: "Calculator", active: true, listings: 0 },
  { id: "writing", name: { en: "Writing & Translation", bn: "লেখা ও অনুবাদ" }, icon: "PenLine", active: true, listings: 0 },
  { id: "photo", name: { en: "Photo & Video", bn: "ছবি ও ভিডিও" }, icon: "Camera", active: true, listings: 0 },
  { id: "craft", name: { en: "Handicrafts & Textiles", bn: "হস্তশিল্প ও বস্ত্র" }, icon: "Shirt", active: true, listings: 0 },
  { id: "food", name: { en: "Food & Agro", bn: "খাদ্য ও কৃষি" }, icon: "Wheat", active: true, listings: 0 },
  { id: "training", name: { en: "Training & Coaching", bn: "প্রশিক্ষণ ও কোচিং" }, icon: "GraduationCap", active: true, listings: 0 },
  { id: "events", name: { en: "Events & Catering", bn: "ইভেন্ট ও ক্যাটারিং" }, icon: "PartyPopper", active: false, listings: 0 },
];

function pk(base: number, days: number, en: [string, string, string], bn: [string, string, string], feats: [string, string][]): Pkg[] {
  return (["basic", "standard", "premium"] as const).map((tier, i) => ({
    tier,
    name: { en: en[i], bn: bn[i] },
    price: Math.round((base * [1, 1.9, 3.2][i]) / 50) * 50,
    days: days + i * Math.max(1, Math.round(days / 2)),
    revisions: [1, 2, 4][i],
    features: feats.slice(0, 2 + i).map(([e, b]) => ({ en: e, bn: b })),
  }));
}

type LDef = [string, string, string, string, string, string, string, Listing["kind"], number, number, [string, string][], number, number, number, string[], Listing["delivery"]];
const defs: LDef[] = [
  ["l_logo", "u_farhan", "o_farhan", "design", "Logo & brand identity for small businesses", "ক্ষুদ্র ব্যবসার লোগো ও ব্র্যান্ড পরিচিতি", "Chattogram", "service", 3500, 3, [["Logo in 3 concepts", "৩টি কনসেপ্টে লোগো"], ["Colour & font guide", "রং ও ফন্ট গাইড"], ["Social media kit", "সোশ্যাল মিডিয়া কিট"], ["Business card & letterhead", "ভিজিটিং কার্ড ও লেটারহেড"]], 4.9, 86, 340, ["logo", "branding", "bangla typography"], "online"],
  ["l_pack", "u_farhan", "o_farhan", "design", "Product packaging & label design", "পণ্যের প্যাকেজিং ও লেবেল ডিজাইন", "Chattogram", "service", 5000, 5, [["Print-ready label", "প্রিন্ট-উপযোগী লেবেল"], ["BSTI-style info panel layout", "বিএসটিআই-ধাঁচের তথ্য প্যানেল লেআউট"], ["3D mock-up", "৩ডি মক-আপ"], ["Printer liaison", "প্রিন্টারের সাথে সমন্বয়"]], 4.8, 41, 120, ["packaging", "label"], "online"],
  ["l_kantha", "u_rahima", "o_rahima", "craft", "Hand-stitched nakshi kantha cushion covers (set of 4)", "হাতে সেলাই নকশিকাঁথা কুশন কভার (৪টির সেট)", "Rajshahi", "product", 2200, 4, [["Set of 4 covers", "৪টি কভারের সেট"], ["Gift wrapping", "উপহার মোড়ক"], ["Custom colour", "পছন্দের রং"], ["Name embroidery", "নাম এমব্রয়ডারি"]], 4.9, 58, 212, ["nakshi kantha", "home decor", "gift"], "both"],
  ["l_kantha_corp", "u_rahima", "o_rahima", "craft", "Corporate gift hampers with nakshi kantha", "নকশিকাঁথাসহ কর্পোরেট গিফট হ্যাম্পার", "Rajshahi", "product", 1800, 10, [["Min. 20 hampers", "ন্যূনতম ২০টি হ্যাম্পার"], ["Branded card", "ব্র্যান্ডেড কার্ড"], ["Company colours", "কোম্পানির রং"], ["Delivery anywhere in BD", "দেশের যেকোনো স্থানে ডেলিভারি"]], 4.8, 12, 19, ["corporate gift", "eid"], "both"],
  ["l_fb", "u_ruma", "o_sonar", "marketing", "Facebook page management (Bangla content)", "ফেসবুক পেজ ম্যানেজমেন্ট (বাংলা কনটেন্ট)", "Tangail", "service", 6000, 30, [["12 posts / month", "মাসে ১২টি পোস্ট"], ["Comment replies", "কমেন্টের উত্তর"], ["Boost management", "বুস্ট ম্যানেজমেন্ট"], ["Monthly report", "মাসিক রিপোর্ট"]], 4.7, 33, 96, ["facebook", "social media", "bangla"], "online"],
  ["l_web", "u_rakib", "o_jamuna", "tech", "Online shop website with bKash/Nagad checkout (demo)", "বিকাশ/নগদ চেকআউটসহ অনলাইন শপ ওয়েবসাইট (ডেমো)", "Cumilla", "service", 15000, 10, [["Up to 20 products", "২০টি পর্যন্ত পণ্য"], ["Mobile-first design", "মোবাইল-ফার্স্ট ডিজাইন"], ["Payment gateway setup", "পেমেন্ট গেটওয়ে সেটআপ"], ["3 months support", "৩ মাসের সাপোর্ট"]], 4.6, 21, 44, ["website", "ecommerce"], "online"],
  ["l_books", "u_shapla", "o_jamuna", "finance", "Monthly bookkeeping for small shops", "ছোট দোকানের মাসিক হিসাবরক্ষণ", "Barishal", "service", 2500, 30, [["Monthly ledger", "মাসিক খতিয়ান"], ["Cash-flow summary", "নগদ প্রবাহ সারাংশ"], ["VAT return preparation", "ভ্যাট রিটার্ন প্রস্তুতি"], ["Quarterly review call", "ত্রৈমাসিক পর্যালোচনা কল"]], 4.8, 47, 150, ["bookkeeping", "vat"], "both"],
  ["l_vat", "u_hasan", "o_padma", "finance", "Trade licence, TIN & VAT registration guidance", "ট্রেড লাইসেন্স, টিআইএন ও ভ্যাট নিবন্ধন সহায়তা", "Dinajpur", "service", 3000, 7, [["Document checklist", "ডকুমেন্ট চেকলিস্ট"], ["Form filling support", "ফর্ম পূরণে সহায়তা"], ["Follow-up with office", "অফিসে ফলো-আপ"], ["Compliance calendar", "কমপ্লায়েন্স ক্যালেন্ডার"]], 4.7, 29, 88, ["trade licence", "tin", "vat"], "both"],
  ["l_photo", "u_priya", "o_jamuna", "photo", "Product photography for e-commerce", "ই-কমার্সের জন্য প্রোডাক্ট ফটোগ্রাফি", "Dhaka", "service", 4000, 3, [["10 edited photos", "১০টি এডিটেড ছবি"], ["White background", "সাদা ব্যাকগ্রাউন্ড"], ["Lifestyle shots", "লাইফস্টাইল শট"], ["Short reel video", "ছোট রিল ভিডিও"]], 4.9, 52, 175, ["photography", "product"], "onsite"],
  ["l_write", "u_ruma", "o_sonar", "writing", "Bangla–English product descriptions & translation", "বাংলা–ইংরেজি পণ্য বিবরণ ও অনুবাদ", "Tangail", "service", 1200, 2, [["10 descriptions", "১০টি বিবরণ"], ["SEO keywords", "এসইও কিওয়ার্ড"], ["Both languages", "উভয় ভাষায়"], ["Brand voice guide", "ব্র্যান্ড ভয়েস গাইড"]], 4.6, 38, 130, ["copywriting", "translation"], "online"],
  ["l_mango", "u_tania", "o_tania", "food", "Rajshahi mango pickle & chutney (wholesale)", "রাজশাহীর আমের আচার ও চাটনি (পাইকারি)", "Rajshahi", "product", 3200, 4, [["12 jars mixed", "১২টি মিশ্র বয়াম"], ["Food-safety labelled", "খাদ্য নিরাপত্তা লেবেলযুক্ত"], ["Custom label for retailers", "খুচরা বিক্রেতার জন্য নিজস্ব লেবেল"], ["Monthly supply plan", "মাসিক সরবরাহ পরিকল্পনা"]], 4.5, 18, 61, ["food", "wholesale", "mango"], "both"],
  ["l_cane", "u_babul", "o_babul", "craft", "Cane & bamboo furniture for cafés", "ক্যাফের জন্য বেত ও বাঁশের আসবাব", "Kushtia", "product", 9000, 14, [["2 chairs + table", "২টি চেয়ার + টেবিল"], ["Weather finish", "আবহাওয়া-সহনীয় ফিনিশ"], ["Custom size", "নিজস্ব মাপ"], ["Delivery & setup", "ডেলিভারি ও সেটআপ"]], 4.4, 6, 9, ["furniture", "bamboo", "cafe"], "onsite"],
  ["l_mkt_train", "u_tanvir", "o_padma", "training", "In-house digital marketing workshop for SMEs", "এসএমই-র জন্য ইন-হাউস ডিজিটাল মার্কেটিং কর্মশালা", "Dhaka", "service", 12000, 2, [["Half-day session", "অর্ধ-দিবস সেশন"], ["Workbook in Bangla", "বাংলা ওয়ার্কবুক"], ["Follow-up clinic", "ফলো-আপ ক্লিনিক"], ["Team audit", "টিম অডিট"]], 4.9, 14, 31, ["training", "workshop"], "both"],
  ["l_saree", "u_lima", "o_sonar", "craft", "Tangail & Jamdani handloom sarees (retail/bulk)", "টাঙ্গাইল ও জামদানি তাঁতের শাড়ি (খুচরা/পাইকারি)", "Jashore", "product", 4500, 5, [["1 saree, gift box", "১টি শাড়ি, গিফট বক্স"], ["5-saree bundle", "৫টি শাড়ির বান্ডেল"], ["Bulk for retailers", "খুচরা বিক্রেতার জন্য পাইকারি"], ["Authenticity card", "খাঁটিত্ব কার্ড"]], 4.7, 27, 82, ["saree", "handloom", "jamdani"], "both"],
  ["l_repair", "u_sohel", "o_sonar", "tech", "Office phone & laptop maintenance plan", "অফিসের ফোন ও ল্যাপটপ রক্ষণাবেক্ষণ প্ল্যান", "Rangpur", "service", 2000, 30, [["Up to 10 devices", "১০টি পর্যন্ত ডিভাইস"], ["Monthly check-up", "মাসিক চেক-আপ"], ["Priority repair", "অগ্রাধিকার মেরামত"], ["Spare parts at cost", "খরচে স্পেয়ার পার্টস"]], 4.3, 11, 23, ["repair", "it support"], "onsite"],
  ["l_template", "u_hasan", "o_padma", "finance", "Business plan & cash-flow template pack (digital)", "ব্যবসায়িক পরিকল্পনা ও নগদ প্রবাহ টেমপ্লেট প্যাক (ডিজিটাল)", "Dinajpur", "digital", 600, 1, [["Excel templates", "এক্সেল টেমপ্লেট"], ["Bangla guide", "বাংলা গাইড"], ["Video walkthrough", "ভিডিও ওয়াকথ্রু"], ["1 review call", "১টি রিভিউ কল"]], 4.6, 64, 410, ["template", "digital"], "online"],
];

export const listings: Listing[] = defs.map(
  ([id, sellerId, orgId, category, en, bn, district, kind, base, days, feats, rating, reviews, orders, tags, delivery], i): Listing => ({
    id,
    slug: id.replace("l_", "") + "-" + sellerId.slice(2),
    sellerId,
    orgId,
    kind,
    title: { en, bn },
    summary: { en: feats.map((f) => f[0]).slice(0, 3).join(" · "), bn: feats.map((f) => f[1]).slice(0, 3).join(" · ") },
    description: {
      en: `${en}. Delivered by a verified UddoyktaHub ${kind === "product" ? "maker" : "provider"} in ${district}. Clear packages, fixed prices in BDT and an order timeline you can follow. Payments are confirmed only after the payment provider verifies them.`,
      bn: `${bn}। ${district === "Dhaka" ? "ঢাকা" : "স্থানীয়"} একজন যাচাইকৃত উদ্যোক্তাহাব ${kind === "product" ? "নির্মাতা" : "সেবাদাতা"} কর্তৃক সরবরাহ। পরিষ্কার প্যাকেজ, টাকায় নির্দিষ্ট দাম ও অনুসরণযোগ্য অর্ডার টাইমলাইন। পেমেন্ট প্রোভাইডার যাচাই করার পরেই পেমেন্ট নিশ্চিত হয়।`,
    },
    category,
    district,
    packages: pk(base, days, ["Basic", "Standard", "Premium"], ["বেসিক", "স্ট্যান্ডার্ড", "প্রিমিয়াম"], feats),
    rating,
    reviews,
    orders,
    hue: [162, 340, 20, 32, 210, 230, 48, 110, 300, 260, 40, 95, 180, 350, 200, 140][i],
    tags,
    status: id === "l_cane" ? "pending" : "published",
    delivery,
    createdAt: daysFromNow(-200 + i * 11),
    featured: ["l_logo", "l_kantha", "l_books", "l_photo"].includes(id),
    stock: kind === "product" ? [0, 0, 24, 60, 0, 0, 0, 0, 0, 0, 80, 4, 0, 30][i] : undefined,
    responseHours: [1, 2, 3, 4, 2, 6, 1, 3, 2, 2, 5, 8, 1, 3, 4, 1][i],
  }),
);

export const offers: Offer[] = [
  {
    id: "of_rahima_corp",
    workspaceId: "ws_rahima",
    ownerId: "u_rahima",
    title: { en: "Eid corporate gift hampers", bn: "ঈদ কর্পোরেট গিফট হ্যাম্পার" },
    summary: { en: "Nakshi kantha table runners and cards for staff gifts.", bn: "কর্মীদের উপহারের জন্য নকশিকাঁথা টেবিল রানার ও কার্ড।" },
    category: "craft",
    packages: pk(1500, 12, ["Team (20)", "Department (50)", "Company (120)"], ["টিম (২০)", "বিভাগ (৫০)", "কোম্পানি (১২০)"], [["Branded card", "ব্র্যান্ডেড কার্ড"], ["Gift box", "গিফট বক্স"], ["Company colours", "কোম্পানির রং"], ["Delivery", "ডেলিভারি"]]),
    status: "draft",
    aiAssisted: false,
    updatedAt: daysFromNow(-1),
  },
];

export const wishlistSeed: Record<string, string[]> = { u_sadia: ["l_kantha_corp", "l_saree"], u_karim: ["l_pack", "l_books"], u_rahima: ["l_photo"] };

export const rfqs: RFQ[] = [
  { id: "rfq1", code: "RFQ-2026-0141", buyerId: "u_sadia", orgId: "o_meghna", title: "Eid gift hampers for 120 staff", category: "craft", description: "Handmade hampers for factory staff. Should include a locally made textile item and a card with our logo. Delivery to Gazipur factory before Eid.", budgetMin: 150000, budgetMax: 220000, deadline: daysFromNow(9), district: "Gazipur", visibility: "public", invited: ["u_rahima", "u_lima"], status: "quoted", createdAt: daysFromNow(-4), attachments: ["hamper-brief.pdf"] },
  { id: "rfq2", code: "RFQ-2026-0139", buyerId: "u_karim", orgId: "o_karim", title: "Packaging redesign for 3 pickle SKUs", category: "design", description: "Need new labels for mango, olive and mixed pickle jars, Bangla + English, room for food-safety info.", budgetMin: 12000, budgetMax: 25000, deadline: daysFromNow(5), district: "Bogura", visibility: "invited", invited: ["u_farhan"], status: "open", createdAt: daysFromNow(-2), attachments: [] },
  { id: "rfq3", code: "RFQ-2026-0120", buyerId: "u_sadia", orgId: "o_meghna", title: "Bookkeeping support for CSR micro-grants", category: "finance", description: "Monthly bookkeeping for 15 micro-grant recipients for six months.", budgetMin: 60000, budgetMax: 90000, deadline: daysFromNow(-6), district: "Gazipur", visibility: "public", invited: [], status: "awarded", createdAt: daysFromNow(-25), attachments: [] },
  { id: "rfq4", code: "RFQ-2026-0144", buyerId: "u_nusrat", orgId: "o_jamuna", title: "Product photos for 40 student startups", category: "photo", description: "One-day shoot on campus for 40 student startups, 5 photos each.", budgetMin: 40000, budgetMax: 70000, deadline: daysFromNow(14), district: "Dhaka", visibility: "public", invited: [], status: "open", createdAt: daysFromNow(-1), attachments: [] },
];

export const quotes: Quote[] = [
  { id: "q1", rfqId: "rfq1", sellerId: "u_rahima", amount: 198000, days: 12, note: "120 hampers with nakshi kantha table runner, card and jute bag. Sample in 3 days.", status: "shortlisted", submittedAt: daysFromNow(-3), validUntil: daysFromNow(10) },
  { id: "q2", rfqId: "rfq1", sellerId: "u_lima", amount: 214000, days: 10, note: "Handloom gamchha + sweets box, delivered in two batches.", status: "submitted", submittedAt: daysFromNow(-2), validUntil: daysFromNow(8) },
  { id: "q3", rfqId: "rfq3", sellerId: "u_shapla", amount: 72000, days: 180, note: "Monthly ledgers + summary report for each recipient.", status: "accepted", submittedAt: daysFromNow(-20), validUntil: daysFromNow(-5) },
  { id: "q4", rfqId: "rfq3", sellerId: "u_hasan", amount: 85000, days: 180, note: "Includes VAT advisory.", status: "declined", submittedAt: daysFromNow(-19), validUntil: daysFromNow(-5) },
];

const tl = (steps: [Order["status"] | "note", number, string, string?][]) => steps.map(([status, d, by, note]) => ({ status, at: daysFromNow(d), by, note }));

export const orders: Order[] = [
  { id: "ord1", code: "ORD-2026-1182", buyerId: "u_karim", buyerOrgId: "o_karim", sellerId: "u_farhan", listingId: "l_pack", title: { en: "Product packaging & label design", bn: "পণ্যের প্যাকেজিং ও লেবেল ডিজাইন" }, tier: "standard", amount: 9500, feePct: 10, status: "in_progress", createdAt: daysFromNow(-6), dueAt: daysFromNow(4), timeline: tl([["pending_payment", -6, "u_karim"], ["paid", -6, "SYSTEM", "Verified PSP callback (DEMO)"], ["in_progress", -5, "u_farhan", "Started: first concepts by Thursday"]]), deliveredFiles: [] },
  { id: "ord2", code: "ORD-2026-1175", buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_rahima", listingId: "l_kantha", title: { en: "Nakshi kantha cushion covers (3 sets of 4)", bn: "নকশিকাঁথা কুশন কভার (৪টির ৩ সেট)" }, tier: "premium", amount: 6600, feePct: 10, status: "delivered", createdAt: daysFromNow(-12), dueAt: daysFromNow(-2), timeline: tl([["pending_payment", -12, "u_sadia"], ["paid", -12, "SYSTEM", "Verified PSP callback (DEMO)"], ["in_progress", -11, "u_rahima"], ["delivered", -2, "u_rahima", "Courier: sample tracking DEMO-88213"]]), deliveredFiles: ["delivery-photo.jpg"] },
  { id: "ord3", code: "ORD-2026-1140", buyerId: "u_rahima", buyerOrgId: "o_rahima", sellerId: "u_priya", listingId: "l_photo", title: { en: "Product photography for e-commerce", bn: "ই-কমার্সের জন্য প্রোডাক্ট ফটোগ্রাফি" }, tier: "basic", amount: 4000, feePct: 10, status: "completed", createdAt: daysFromNow(-30), dueAt: daysFromNow(-26), timeline: tl([["pending_payment", -30, "u_rahima"], ["paid", -30, "SYSTEM"], ["in_progress", -29, "u_priya"], ["delivered", -27, "u_priya"], ["completed", -25, "u_rahima"]]), deliveredFiles: ["photos.zip"], reviewed: true, sponsorProgrammeId: "p_youth26" },
  { id: "ord4", code: "ORD-2026-1101", buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_shapla", rfqId: "rfq3", title: { en: "Bookkeeping support for CSR micro-grants", bn: "সিএসআর ক্ষুদ্র-অনুদানের হিসাবরক্ষণ সহায়তা" }, tier: "standard", amount: 72000, feePct: 10, status: "in_progress", createdAt: daysFromNow(-18), dueAt: daysFromNow(160), timeline: tl([["pending_payment", -18, "u_sadia"], ["paid", -18, "SYSTEM"], ["in_progress", -17, "u_shapla"]]), deliveredFiles: [], sponsorProgrammeId: "p_campus" },
  { id: "ord5", code: "ORD-2026-1190", buyerId: "u_karim", buyerOrgId: "o_karim", sellerId: "u_shapla", listingId: "l_books", title: { en: "Monthly bookkeeping for small shops", bn: "ছোট দোকানের মাসিক হিসাবরক্ষণ" }, tier: "basic", amount: 2500, feePct: 10, status: "pending_payment", createdAt: daysFromNow(0, 8), dueAt: daysFromNow(30), timeline: tl([["pending_payment", 0, "u_karim"]]), deliveredFiles: [] },
  { id: "ord6", code: "ORD-2026-1121", buyerId: "u_nusrat", buyerOrgId: "o_jamuna", sellerId: "u_tanvir", listingId: "l_mkt_train", title: { en: "In-house digital marketing workshop", bn: "ইন-হাউস ডিজিটাল মার্কেটিং কর্মশালা" }, tier: "standard", amount: 22800, feePct: 10, status: "completed", createdAt: daysFromNow(-50), dueAt: daysFromNow(-40), timeline: tl([["pending_payment", -50, "u_nusrat"], ["paid", -50, "SYSTEM"], ["in_progress", -45, "u_tanvir"], ["delivered", -41, "u_tanvir"], ["completed", -40, "u_nusrat"]]), deliveredFiles: ["workshop-report.pdf"], reviewed: true },
  { id: "ord7", code: "ORD-2026-1168", buyerId: "u_karim", buyerOrgId: "o_karim", sellerId: "u_sohel", listingId: "l_repair", title: { en: "Office phone & laptop maintenance plan", bn: "অফিসের ফোন ও ল্যাপটপ রক্ষণাবেক্ষণ প্ল্যান" }, tier: "basic", amount: 2000, feePct: 10, status: "disputed", createdAt: daysFromNow(-15), dueAt: daysFromNow(-5), timeline: tl([["pending_payment", -15, "u_karim"], ["paid", -15, "SYSTEM"], ["in_progress", -14, "u_sohel"], ["disputed", -3, "u_karim", "Technician did not visit on agreed date"]]), deliveredFiles: [] },
  { id: "ord8", code: "ORD-2026-1150", buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_farhan", listingId: "l_logo", title: { en: "Logo & brand identity", bn: "লোগো ও ব্র্যান্ড পরিচিতি" }, tier: "premium", amount: 11200, feePct: 10, status: "cancelled", createdAt: daysFromNow(-22), dueAt: daysFromNow(-12), timeline: tl([["pending_payment", -22, "u_sadia"], ["cancelled", -21, "u_sadia", "Budget moved to next quarter"]]), deliveredFiles: [] },
  { id: "ord9", code: "ORD-2026-1133", buyerId: "u_rahima", buyerOrgId: "o_rahima", sellerId: "u_ruma", listingId: "l_write", title: { en: "Bangla–English product descriptions", bn: "বাংলা–ইংরেজি পণ্য বিবরণ" }, tier: "standard", amount: 2300, feePct: 10, status: "refunded", createdAt: daysFromNow(-35), dueAt: daysFromNow(-33), timeline: tl([["pending_payment", -35, "u_rahima"], ["paid", -35, "SYSTEM"], ["cancelled", -34, "u_ruma", "Seller unavailable"], ["refunded", -32, "u_shirin", "Full refund (maker-checker)"]]), deliveredFiles: [] },
  { id: "ord10", code: "ORD-2026-1110", buyerId: "u_karim", buyerOrgId: "o_karim", sellerId: "u_farhan", listingId: "l_logo", title: { en: "Logo & brand identity", bn: "লোগো ও ব্র্যান্ড পরিচিতি" }, tier: "standard", amount: 6650, feePct: 10, status: "completed", createdAt: daysFromNow(-60), dueAt: daysFromNow(-55), timeline: tl([["pending_payment", -60, "u_karim"], ["paid", -60, "SYSTEM"], ["in_progress", -59, "u_farhan"], ["delivered", -56, "u_farhan"], ["completed", -55, "u_karim"]]), deliveredFiles: ["logo-final.zip"], reviewed: true },
  // FR-ORD-013: reviews rv4-rv6 need real completed orders (audit BUG-032; they pointed to placeholder ids).
  { id: "ord11", code: "ORD-2026-1085", buyerId: "u_imran", buyerOrgId: "o_jamuna", sellerId: "u_farhan", listingId: "l_logo", title: { en: "Logo & brand identity", bn: "লোগো ও ব্র্যান্ড পরিচিতি" }, tier: "basic", amount: 3500, feePct: 10, status: "completed", createdAt: daysFromNow(-92), dueAt: daysFromNow(-87), timeline: tl([["pending_payment", -92, "u_imran"], ["paid", -92, "SYSTEM"], ["in_progress", -91, "u_farhan"], ["delivered", -86, "u_farhan"], ["revision", -85, "u_imran"], ["delivered", -82, "u_farhan"], ["completed", -81, "u_imran"]]), deliveredFiles: ["logo-v2.zip"], reviewed: true },
  { id: "ord12", code: "ORD-2026-1092", buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_rahima", listingId: "l_kantha", title: { en: "Hand-stitched nakshi kantha cushion covers (set of 4)", bn: "হাতে সেলাই নকশিকাঁথা কুশন কভার (৪টি)" }, tier: "basic", amount: 2200, feePct: 10, status: "completed", createdAt: daysFromNow(-75), dueAt: daysFromNow(-68), timeline: tl([["pending_payment", -75, "u_sadia"], ["paid", -75, "SYSTEM"], ["in_progress", -74, "u_rahima"], ["delivered", -69, "u_rahima"], ["completed", -68, "u_sadia"]]), deliveredFiles: ["delivery-note.pdf"], reviewed: true },
  { id: "ord13", code: "ORD-2026-1097", buyerId: "u_tania", buyerOrgId: "o_tania", sellerId: "u_sohel", listingId: "l_repair", title: { en: "Office phone & laptop maintenance plan", bn: "অফিস ফোন ও ল্যাপটপ রক্ষণাবেক্ষণ প্ল্যান" }, tier: "basic", amount: 2000, feePct: 10, status: "completed", createdAt: daysFromNow(-40), dueAt: daysFromNow(-37), timeline: tl([["pending_payment", -40, "u_tania"], ["paid", -40, "SYSTEM"], ["in_progress", -39, "u_sohel"], ["delivered", -36, "u_sohel"], ["completed", -35, "u_tania"]]), deliveredFiles: ["service-report.pdf"], reviewed: true },
];

let pc = 5000;
export const payments: Payment[] = orders
  .filter((o) => o.status !== "pending_payment" && !(o.status === "cancelled" && !o.timeline.some((t) => t.status === "paid")))
  .map((o, i): Payment => ({
    id: `pay_${o.id}`,
    code: `PAY-2026-${pc++}`,
    orderId: o.id,
    payerId: o.buyerId,
    amount: o.amount,
    fee: Math.round((o.amount * o.feePct) / 100),
    method: (["bkash", "nagad", "card", "bkash", "bank", "rocket", "bkash", "card"] as const)[i % 8],
    status: o.status === "refunded" ? "refunded" : "succeeded",
    createdAt: o.createdAt,
    callbacks: [
      { at: o.createdAt, event: "payment.succeeded", verified: true },
      ...(i === 2 ? [{ at: o.createdAt, event: "payment.succeeded", verified: true, duplicate: true }] : []),
    ],
    pspRef: `DEMO-PSP-${(731000 + i * 137).toString()}`,
    reconciled: i % 3 !== 1,
  }));
payments.push(
  { id: "pay_fail1", code: `PAY-2026-${pc++}`, orderId: "ord5", payerId: "u_karim", amount: 2500, fee: 250, method: "nagad", status: "failed", createdAt: daysFromNow(0, 8), callbacks: [{ at: daysFromNow(0, 8), event: "payment.failed", verified: true }], pspRef: "DEMO-PSP-731999", reconciled: false },
  { id: "pay_pend1", code: `PAY-2026-${pc++}`, orderId: "ord5", payerId: "u_karim", amount: 2500, fee: 250, method: "bkash", status: "pending", createdAt: daysFromNow(0, 9), callbacks: [], pspRef: "DEMO-PSP-732044", reconciled: false },
  { id: "pay_inv1", code: `PAY-2026-${pc++}`, invoiceId: "inv1", payerId: "u_nusrat", amount: 690000, fee: 0, method: "bank", status: "succeeded", createdAt: daysFromNow(-70), callbacks: [{ at: daysFromNow(-70), event: "payment.succeeded", verified: true }], pspRef: "DEMO-BANK-55120", reconciled: true },
  { id: "pay_inv4", code: `PAY-2026-${pc++}`, invoiceId: "inv4", payerId: "u_rahima", amount: 574, fee: 0, method: "bkash", status: "succeeded", createdAt: daysFromNow(-30), callbacks: [{ at: daysFromNow(-30), event: "payment.succeeded", verified: true }], pspRef: "DEMO-PSP-640215", reconciled: true }, // paid invoice needs its verified payment (audit BUG-032)
);

export const invoices: Invoice[] = [
  { id: "inv1", code: "INV-2026-0201", orgId: "o_sonar", userId: "u_nusrat", kind: "cohort", description: { en: "Youth Enterprise Programme · 3 cohorts (sample)", bn: "যুব উদ্যোক্তা কর্মসূচি · ৩টি ব্যাচ (নমুনা)" }, amount: 600000, vat: 90000, status: "paid", issuedAt: daysFromNow(-75), dueAt: daysFromNow(-60) },
  { id: "inv2", code: "INV-2026-0233", orgId: "o_jamuna", userId: "u_nusrat", kind: "cohort", description: { en: "Campus Startup Launchpad · Freelance Track", bn: "ক্যাম্পাস স্টার্টআপ লঞ্চপ্যাড · ফ্রিল্যান্স ট্র্যাক" }, amount: 250000, vat: 37500, status: "issued", issuedAt: daysFromNow(-10), dueAt: daysFromNow(20) },
  { id: "inv3", code: "INV-2026-0240", orgId: "o_karim", userId: "u_karim", kind: "subscription", description: { en: "Entrepreneur plan · monthly", bn: "উদ্যোক্তা প্ল্যান · মাসিক" }, amount: 999, vat: 150, meta: { plan: "growth", cycle: "monthly" }, status: "overdue", issuedAt: daysFromNow(-20), dueAt: daysFromNow(-5) },
  { id: "inv4", code: "INV-2026-0215", orgId: "o_rahima", userId: "u_rahima", kind: "subscription", description: { en: "Starter plan · monthly", bn: "স্টার্টার প্ল্যান · মাসিক" }, amount: 499, vat: 75, status: "paid", issuedAt: daysFromNow(-33), dueAt: daysFromNow(-26) },
  { id: "inv5", code: "INV-2026-0244", orgId: "o_karim", userId: "u_karim", kind: "package", description: { en: "SME readiness package (sample)", bn: "এসএমই প্রস্তুতি প্যাকেজ (নমুনা)" }, amount: 15000, vat: 2250, status: "draft", issuedAt: daysFromNow(-1), dueAt: daysFromNow(14) },
];

export const refunds: Refund[] = [
  { id: "rf1", code: "RF-2026-0031", paymentId: "pay_ord9", orderId: "ord9", amount: 2300, reason: "Seller unavailable", requestedBy: "u_arif", approvedBy: "u_shirin", status: "processed", createdAt: daysFromNow(-33) },
  { id: "rf2", code: "RF-2026-0036", paymentId: "pay_ord7", orderId: "ord7", amount: 2000, reason: "Service not delivered (dispute DSP-2026-0012)", requestedBy: "u_arif", status: "requested", createdAt: daysFromNow(-1) },
];

export const settlements: Settlement[] = [
  { id: "st1", code: "STL-2026-11-A", sellerId: "u_farhan", period: "Nov 2026", gross: 6650, fee: 665, net: 5985, status: "settled", orders: ["ord10"], settledAt: daysFromNow(-20) },
  { id: "st2", code: "STL-2026-11-B", sellerId: "u_priya", period: "Nov 2026", gross: 4000, fee: 400, net: 3600, status: "settled", orders: ["ord3"], settledAt: daysFromNow(-20) },
  { id: "st3", code: "STL-2026-12-A", sellerId: "u_tanvir", period: "Dec 2026", gross: 22800, fee: 2280, net: 20520, status: "processing", orders: ["ord6"] },
  { id: "st4", code: "STL-2026-12-B", sellerId: "u_rahima", period: "Dec 2026", gross: 6600, fee: 660, net: 5940, status: "scheduled", orders: ["ord2"] },
  { id: "st5", code: "STL-2026-12-C", sellerId: "u_sohel", period: "Dec 2026", gross: 2000, fee: 200, net: 1800, status: "on_hold", orders: ["ord7"] },
];

export const subscriptions: Subscription[] = [
  { id: "sub1", orgId: "o_rahima", userId: "u_rahima", plan: "starter", status: "active", renewsAt: daysFromNow(26), cycle: "monthly" },
  { id: "sub2", orgId: "o_karim", userId: "u_karim", plan: "growth", status: "past_due", renewsAt: daysFromNow(-5), cycle: "monthly" },
  { id: "sub3", orgId: "o_farhan", userId: "u_farhan", plan: "pro", status: "active", renewsAt: daysFromNow(200), cycle: "yearly" },
  { id: "sub4", orgId: "o_tania", userId: "u_tania", plan: "free", status: "trial", renewsAt: daysFromNow(9), cycle: "monthly" },
];

export const reviews: Review[] = [
  { id: "rv1", orderId: "ord3", listingId: "l_photo", authorId: "u_rahima", sellerId: "u_priya", rating: 5, text: "Photos made my kantha look premium. Sales on my page went up the same week.", createdAt: daysFromNow(-24), status: "published", reply: "Thank you apa! Happy to shoot the next collection." },
  { id: "rv2", orderId: "ord6", listingId: "l_mkt_train", authorId: "u_nusrat", sellerId: "u_tanvir", rating: 5, text: "Practical and in Bangla. Students could apply it the same day.", createdAt: daysFromNow(-39), status: "published" },
  { id: "rv3", orderId: "ord10", listingId: "l_logo", authorId: "u_karim", sellerId: "u_farhan", rating: 5, text: "Understood our brand quickly. Very professional.", createdAt: daysFromNow(-54), status: "published" },
  { id: "rv4", orderId: "ord11", listingId: "l_logo", authorId: "u_imran", sellerId: "u_farhan", rating: 4, text: "Good work, one revision took longer than expected.", createdAt: daysFromNow(-80), status: "published" },
  { id: "rv5", orderId: "ord12", listingId: "l_kantha", authorId: "u_sadia", sellerId: "u_rahima", rating: 5, text: "Beautiful stitching. Our guests loved them.", createdAt: daysFromNow(-70), status: "published" },
  { id: "rv6", orderId: "ord13", listingId: "l_repair", authorId: "u_tania", sellerId: "u_sohel", rating: 2, text: "Call me on my personal number for cheaper deal 01X…", createdAt: daysFromNow(-4), status: "flagged" },
];

export const disputes: Dispute[] = [
  { id: "dsp1", code: "DSP-2026-0012", orderId: "ord7", raisedBy: "u_karim", reason: "Service not delivered", detail: "Technician did not visit on the agreed date and is not answering.", status: "investigating", createdAt: daysFromNow(-3), assignee: "u_arif", notes: [{ at: daysFromNow(-2), by: "u_arif", text: "Contacted seller; awaiting response within 24h." }] },
];

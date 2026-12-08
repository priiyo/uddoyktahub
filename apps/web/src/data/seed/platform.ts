import { INC_SAMPLE } from "@/data/incubation";
import type { Lead,
  AiLog, Announcement, ApiService, AuditEvent, Campaign, FeatureFlag, IncubationApp, Mentor, MentorRequest, ModerationItem,
  Notification, OutboxMsg, PlatformConfig, StudioWorkspace, Thread, Ticket, Verification,
} from "../types";
import { daysFromNow } from "@/lib/utils";

export const PLAN_SECTIONS = [
  { id: "summary", title: { en: "Executive summary", bn: "সারসংক্ষেপ" } },
  { id: "problem", title: { en: "Problem & customer", bn: "সমস্যা ও গ্রাহক" } },
  { id: "solution", title: { en: "Offer & value", bn: "অফার ও মূল্য প্রস্তাব" } },
  { id: "market", title: { en: "Market & competitors", bn: "বাজার ও প্রতিযোগী" } },
  { id: "marketing", title: { en: "Marketing & sales", bn: "মার্কেটিং ও বিক্রি" } },
  { id: "operations", title: { en: "Operations", bn: "পরিচালনা" } },
  { id: "finance", title: { en: "Financial plan", bn: "আর্থিক পরিকল্পনা" } },
  { id: "risks", title: { en: "Risks & next steps", bn: "ঝুঁকি ও পরবর্তী পদক্ষেপ" } },
];

export const studios: StudioWorkspace[] = [
  {
    id: "ws_rahima",
    ownerId: "u_rahima",
    orgId: "o_rahima",
    businessName: "Rahima's Nakshi Studio",
    sector: "craft",
    district: "Rajshahi",
    stage: "launch",
    setupStep: 3,
    setupData: { name: "Rahima's Nakshi Studio", sector: "craft", district: "Rajshahi", structure: "sole", team: "4 artisans" },
    canvas: {
      segments: "Urban women 25–40 buying gifts; corporate HR teams for Eid gifts",
      value: "Authentic hand-stitched nakshi kantha with modern colours, gift-ready",
      channels: "Facebook page, UddoyktaHub marketplace, Rajshahi fairs",
      relationships: "WhatsApp follow-up, custom name embroidery",
      revenue: "Product sales; corporate bulk orders",
      resources: "4 artisans in Paba upazila, fabric supplier",
      activities: "Design, stitching, quality check, packaging",
      partners: "Local courier, Sonar Bangla Youth Foundation",
      costs: "Fabric, thread, artisan wages, packaging, courier",
    },
    persona: { name: "Nadia, 31", job: "Bank officer in Dhaka", goal: "Gifts that feel personal and Bangladeshi", pain: "Mass-produced gifts look cheap", channel: "Facebook, Instagram" },
    plan: [
      { id: "summary", title: { en: "Executive summary", bn: "সারসংক্ষেপ" }, body: "Rahima's Nakshi Studio turns traditional nakshi kantha into gift-ready home décor for urban buyers and corporate gifting.", done: true },
      { id: "problem", title: { en: "Problem & customer", bn: "সমস্যা ও গ্রাহক" }, body: "Urban buyers want meaningful Bangladeshi gifts but cannot find consistent quality online.", done: true },
      { id: "solution", title: { en: "Offer & value", bn: "অফার ও মূল্য প্রস্তাব" }, body: "Cushion cover sets, table runners and corporate hampers with name embroidery.", done: true },
      { id: "market", title: { en: "Market & competitors", bn: "বাজার ও প্রতিযোগী" }, body: "", done: false },
      { id: "marketing", title: { en: "Marketing & sales", bn: "মার্কেটিং ও বিক্রি" }, body: "", done: false },
      { id: "operations", title: { en: "Operations", bn: "পরিচালনা" }, body: "", done: false },
      { id: "finance", title: { en: "Financial plan", bn: "আর্থিক পরিকল্পনা" }, body: "", done: false },
      { id: "risks", title: { en: "Risks & next steps", bn: "ঝুঁকি ও পরবর্তী পদক্ষেপ" }, body: "", done: false },
    ],
    pricing: { cost: 900, hours: 6, margin: 35, competitor: 2400 },
    readiness: { profile: true, canvas: true, persona: true, pricing: true, plan: false, documents: false, offer: false, listing: true },
    documents: [
      { id: "d1", name: "trade-licence-2026.pdf", kind: "trade-license", size: "412 KB", uploadedAt: daysFromNow(-50), scan: "clean" },
      { id: "d2", name: "brand-colours.png", kind: "brand", size: "1.2 MB", uploadedAt: daysFromNow(-30), scan: "clean" },
    ],
    savedAt: daysFromNow(-1),
  },
  {
    id: "ws_karim",
    ownerId: "u_karim",
    orgId: "o_karim",
    businessName: "Karim Agro Foods Ltd.",
    sector: "food",
    district: "Bogura",
    stage: "growth",
    setupStep: 4,
    setupData: { name: "Karim Agro Foods Ltd.", sector: "food", district: "Bogura", structure: "ltd", team: "18 staff" },
    canvas: { segments: "Retail shops in North Bengal; super shops in Dhaka", value: "Consistent, safe, affordable pickles", channels: "Distributors, super shops, online", relationships: "", revenue: "Wholesale", resources: "Processing unit", activities: "Sourcing, processing, packing", partners: "Farmers' groups", costs: "Raw material, labour, packaging" },
    persona: {},
    plan: [],
    pricing: { cost: 140, hours: 0, margin: 28, competitor: 220 },
    readiness: { profile: true, canvas: true, persona: false, pricing: true, plan: false, documents: true, offer: false, listing: false },
    documents: [{ id: "d3", name: "bsti-certificate.pdf", kind: "other", size: "380 KB", uploadedAt: daysFromNow(-80), scan: "clean" }],
    savedAt: daysFromNow(-4),
  },
];

export const mentors: Mentor[] = [
  { id: "m_tanvir", userId: "u_tanvir", expertise: ["Digital marketing", "Pricing", "Facebook commerce"], bio: { en: "12 years helping small businesses sell online. Former agency lead.", bn: "১২ বছর ধরে ক্ষুদ্র ব্যবসাকে অনলাইনে বিক্রিতে সহায়তা করছেন। সাবেক এজেন্সি লিড।" }, sessions: 214, rating: 4.9, languages: ["bn", "en"], slots: [daysFromNow(1, 16), daysFromNow(2, 11), daysFromNow(4, 15)] },
  { id: "m_hasan", userId: "u_hasan", expertise: ["Accounts", "VAT", "Licensing"], bio: { en: "Chartered-accountant trainee turned SME advisor in North Bengal.", bn: "উত্তরবঙ্গে এসএমই উপদেষ্টা, হিসাববিজ্ঞানে প্রশিক্ষিত।" }, sessions: 96, rating: 4.7, languages: ["bn"], slots: [daysFromNow(1, 10), daysFromNow(3, 17)] },
  { id: "m_farhan", userId: "u_farhan", expertise: ["Branding", "Packaging"], bio: { en: "Designer who has branded 80+ local food and craft businesses.", bn: "৮০টির বেশি স্থানীয় খাদ্য ও হস্তশিল্প ব্যবসার ব্র্যান্ডিং করেছেন।" }, sessions: 41, rating: 4.8, languages: ["bn", "en"], slots: [daysFromNow(2, 19), daysFromNow(5, 19)] },
];

export const mentorRequests: MentorRequest[] = [
  { id: "mr1", mentorId: "m_tanvir", menteeId: "u_rahima", topic: "Pricing corporate hampers", message: "I have an RFQ for 120 hampers. How do I price bulk without losing margin?", slot: daysFromNow(1, 16), status: "accepted", createdAt: daysFromNow(-2) },
  { id: "mr2", mentorId: "m_tanvir", menteeId: "u_mitu", topic: "Facebook boost budget", message: "Is ৳500 a week enough for my snack box page?", slot: daysFromNow(2, 11), status: "requested", createdAt: daysFromNow(-1) },
  { id: "mr3", mentorId: "m_tanvir", menteeId: "u_sohel", topic: "Service packaging", message: "Need help writing 3 packages.", slot: daysFromNow(-6, 15), status: "completed", createdAt: daysFromNow(-10), notes: "Agreed basic/standard/premium; follow-up in 2 weeks." },
];

export const incubation: IncubationApp[] = [
  ...INC_SAMPLE,
  {
    id: "inc1",
    userId: "u_rahima",
    programme: { en: "North Bengal Craft Accelerator (DEMO, appendix feature)", bn: "উত্তরবঙ্গ হস্তশিল্প অ্যাক্সেলারেটর (ডেমো, পরিশিষ্ট ফিচার)" },
    status: "shortlisted",
    readinessScore: 64,
    submittedAt: daysFromNow(-14),
    milestones: [
      { id: "ms1", title: { en: "Complete business plan", bn: "ব্যবসায়িক পরিকল্পনা সম্পন্ন" }, due: daysFromNow(7), done: false },
      { id: "ms2", title: { en: "First corporate order", bn: "প্রথম কর্পোরেট অর্ডার" }, due: daysFromNow(21), done: false },
      { id: "ms3", title: { en: "Trade licence uploaded", bn: "ট্রেড লাইসেন্স আপলোড" }, due: daysFromNow(-10), done: true },
      { id: "ms4", title: { en: "Pitch to panel", bn: "প্যানেলে পিচ" }, due: daysFromNow(35), done: false },
    ],
  },
];

export const notificationsSeed: Notification[] = [
  { id: "n1", userId: "u_rahima", title: { en: "Quote shortlisted", bn: "কোটেশন শর্টলিস্টেড" }, body: { en: "Meghna Textiles shortlisted your quote for RFQ-2026-0141.", bn: "মেঘনা টেক্সটাইলস RFQ-2026-0141-এ আপনার কোটেশন শর্টলিস্ট করেছে।" }, kind: "rfq", href: "/app/sell/rfqs", read: false, createdAt: daysFromNow(0, 8) },
  { id: "n2", userId: "u_rahima", title: { en: "Mentor session confirmed", bn: "মেন্টর সেশন নিশ্চিত" }, body: { en: "Tanvir Hasan accepted your session for tomorrow 4 pm.", bn: "তানভীর হাসান আগামীকাল বিকাল ৪টার সেশন গ্রহণ করেছেন।" }, kind: "mentor", href: "/app/mentors", read: false, createdAt: daysFromNow(-1, 18) },
  { id: "n3", userId: "u_rahima", title: { en: "Assignment graded", bn: "অ্যাসাইনমেন্ট মূল্যায়িত" }, body: { en: "Customer persona worksheet: 85/100.", bn: "গ্রাহক পারসোনা ওয়ার্কশিট: ৮৫/১০০।" }, kind: "learning", href: "/app/learn", read: true, createdAt: daysFromNow(-3) },
  { id: "n4", userId: "u_karim", title: { en: "Payment failed", bn: "পেমেন্ট ব্যর্থ" }, body: { en: "Your Nagad payment for ORD-2026-1190 failed. You can retry.", bn: "ORD-2026-1190-এর নগদ পেমেন্ট ব্যর্থ হয়েছে। আবার চেষ্টা করতে পারেন।" }, kind: "payment", href: "/app/orders/ord5", read: false, createdAt: daysFromNow(0, 8) },
  { id: "n5", userId: "u_farhan", title: { en: "New RFQ invitation", bn: "নতুন আরএফকিউ আমন্ত্রণ" }, body: { en: "Karim Agro Foods invited you to quote on packaging redesign.", bn: "করিম অ্যাগ্রো ফুডস প্যাকেজিং রিডিজাইনে কোটেশন দিতে আমন্ত্রণ জানিয়েছে।" }, kind: "rfq", href: "/app/sell/rfqs", read: false, createdAt: daysFromNow(-2) },
  { id: "n6", userId: "u_arif", title: { en: "3 listings awaiting review", bn: "৩টি লিস্টিং পর্যালোচনার অপেক্ষায়" }, body: { en: "Moderation queue has new submissions.", bn: "মডারেশন কিউতে নতুন জমা।" }, kind: "moderation", href: "/app/ops/moderation", read: false, createdAt: daysFromNow(0, 7) },
  { id: "n7", userId: "u_shirin", title: { en: "Refund needs approval", bn: "রিফান্ড অনুমোদন প্রয়োজন" }, body: { en: "RF-2026-0036 requested by operations (maker-checker).", bn: "RF-2026-0036 অপারেশনস অনুরোধ করেছে (মেকার-চেকার)।" }, kind: "payment", href: "/app/finance/refunds", read: false, createdAt: daysFromNow(-1) },
  { id: "n8", userId: "u_nusrat", title: { en: "Cohort report ready", bn: "ব্যাচ রিপোর্ট প্রস্তুত" }, body: { en: "Rajshahi Cohort 1 weekly progress report is ready.", bn: "রাজশাহী ব্যাচ ১-এর সাপ্তাহিক অগ্রগতি রিপোর্ট প্রস্তুত।" }, kind: "learning", href: "/app/institution/reports", read: false, createdAt: daysFromNow(-1, 9) },
  { id: "n9", userId: "u_tanvir", title: { en: "4 submissions to mark", bn: "৪টি জমা মূল্যায়ন বাকি" }, body: { en: "New assignments and a capstone are waiting.", bn: "নতুন অ্যাসাইনমেন্ট ও একটি ক্যাপস্টোন অপেক্ষমাণ।" }, kind: "learning", href: "/app/train/marking", read: false, createdAt: daysFromNow(0, 7) },
  { id: "n10", userId: "u_sadia", title: { en: "Order delivered", bn: "অর্ডার ডেলিভারি হয়েছে" }, body: { en: "ORD-2026-1175 was marked delivered. Please confirm or request a revision.", bn: "ORD-2026-1175 ডেলিভারড হিসেবে চিহ্নিত। নিশ্চিত করুন বা রিভিশন চান।" }, kind: "order", href: "/app/orders/ord2", read: false, createdAt: daysFromNow(-2) },
  { id: "n11", userId: "u_mahmud", title: { en: "SLA breach risk", bn: "এসএলএ লঙ্ঘনের ঝুঁকি" }, body: { en: "TCK-2026-0310 is due in 2 hours.", bn: "TCK-2026-0310-এর সময়সীমা ২ ঘণ্টা পর।" }, kind: "system", href: "/app/support/console", read: false, createdAt: daysFromNow(0, 9) },
  { id: "n12", userId: "u_ayesha", title: { en: "Fee change awaiting second approval", bn: "ফি পরিবর্তন দ্বিতীয় অনুমোদনের অপেক্ষায়" }, body: { en: "Commission change proposed by Finance (maker-checker).", bn: "ফাইন্যান্স কমিশন পরিবর্তন প্রস্তাব করেছে (মেকার-চেকার)।" }, kind: "system", href: "/app/admin/approvals", read: false, createdAt: daysFromNow(-1) },
];

export const outboxSeed: OutboxMsg[] = [
  { id: "ob1", channel: "sms", to: "+880 1710-••0101", template: "otp.login", subject: "", body: "Your UddoyktaHub code is ••••••. Valid 5 min. (DEMO – not sent)", createdAt: daysFromNow(-1, 9), status: "delivered" },
  { id: "ob2", channel: "email", to: "ka•••@demo.uddoyktahub.test", template: "payment.failed", subject: "Payment failed for ORD-2026-1190", body: "Your payment could not be completed. No money was taken. (DEMO)", createdAt: daysFromNow(0, 8), status: "delivered" },
  { id: "ob3", channel: "email", to: "sa•••@demo.uddoyktahub.test", template: "order.delivered", subject: "Your order has been delivered", body: "Please confirm delivery or request a revision within 3 days. (DEMO)", createdAt: daysFromNow(-2), status: "delivered" },
  { id: "ob4", channel: "sms", to: "+880 1510-••0505", template: "rfq.invite", subject: "", body: "New RFQ invitation from Karim Agro Foods. (DEMO – not sent)", createdAt: daysFromNow(-2), status: "failed" },
];

export const threadsSeed: Thread[] = [
  { id: "t_ord1", orderId: "ord1", participants: ["u_karim", "u_farhan"], messages: [
    { id: "tm1", by: "u_karim", text: "Assalamu alaikum. Our jars are 400 g and 1 kg. Please keep the Bangla name large.", at: daysFromNow(-5, 11) },
    { id: "tm2", by: "u_farhan", text: "Walaikum assalam. Noted. I'll share 3 directions on Thursday.", at: daysFromNow(-5, 12) },
    { id: "tm3", by: "u_farhan", text: "Sharing a mood board for direction.", at: daysFromNow(-3, 15), file: "moodboard.pdf" },
  ] },
  { id: "t_ord2", orderId: "ord2", participants: ["u_sadia", "u_rahima"], messages: [
    { id: "tm4", by: "u_sadia", text: "Can you use maroon and cream?", at: daysFromNow(-11, 10) },
    { id: "tm5", by: "u_rahima", text: "Ji apa, done. Sent with courier today.", at: daysFromNow(-2, 17) },
  ] },
];

export const tickets: Ticket[] = [
  { id: "tk1", code: "TCK-2026-0310", userId: "u_karim", subject: "Payment deducted but order still pending", category: "payment", priority: "high", status: "open", createdAt: daysFromNow(0, 7), slaDueAt: daysFromNow(0, 13), messages: [{ at: daysFromNow(0, 7), by: "u_karim", text: "Nagad showed an error but I think money was taken. Order ORD-2026-1190." }] },
  { id: "tk2", code: "TCK-2026-0305", userId: "u_mitu", subject: "Cannot open lesson video on my phone", category: "course", priority: "normal", status: "pending", createdAt: daysFromNow(-1), slaDueAt: daysFromNow(1), assignee: "u_mahmud", messages: [{ at: daysFromNow(-1), by: "u_mitu", text: "Video keeps loading on mobile data." }, { at: daysFromNow(-1, 15), by: "u_mahmud", text: "Please try the low-data option in the player settings and tell us if it works." }] },
  { id: "tk3", code: "TCK-2026-0298", userId: "u_tania", subject: "Verification taking long", category: "account", priority: "normal", status: "open", createdAt: daysFromNow(-2), slaDueAt: daysFromNow(0, 18), messages: [{ at: daysFromNow(-2), by: "u_tania", text: "I uploaded my trade licence 2 days ago." }] },
  { id: "tk4", code: "TCK-2026-0281", userId: "u_sadia", subject: "Need VAT invoice for order", category: "payment", priority: "low", status: "resolved", createdAt: daysFromNow(-6), slaDueAt: daysFromNow(-4), assignee: "u_mahmud", messages: [{ at: daysFromNow(-6), by: "u_sadia", text: "Please share VAT invoice for ORD-2026-1175." }, { at: daysFromNow(-5), by: "u_mahmud", text: "Invoice is now available under Billing → Invoices." }] },
  { id: "tk5", code: "TCK-2026-0312", userId: "u_babul", subject: "How do I add product photos?", category: "technical", priority: "low", status: "open", createdAt: daysFromNow(0, 9), slaDueAt: daysFromNow(2), messages: [{ at: daysFromNow(0, 9), by: "u_babul", text: "Listing form does not show photo button on my phone." }] },
];

export const verifications: Verification[] = [
  { id: "v1", subjectType: "org", subjectId: "o_rahima", docs: ["trade-licence-2026.pdf"], status: "pending", submittedAt: daysFromNow(-3) },
  { id: "v2", subjectType: "org", subjectId: "o_tania", docs: ["trade-licence.jpg", "nid-front.jpg"], status: "pending", submittedAt: daysFromNow(-2) },
  { id: "v3", subjectType: "seller", subjectId: "u_babul", docs: ["nid-front.jpg"], status: "info_requested", submittedAt: daysFromNow(-6), reviewer: "u_arif", note: "Trade licence missing" },
  { id: "v4", subjectType: "seller", subjectId: "u_priya", docs: ["nid.pdf", "portfolio.pdf"], status: "approved", submittedAt: daysFromNow(-40), reviewer: "u_arif" },
  { id: "v5", subjectType: "seller", subjectId: "u_farhan", docs: ["nid.pdf", "trade-licence.pdf", "portfolio.pdf"], status: "approved", submittedAt: daysFromNow(-60), reviewer: "u_arif" },
  // BR-003: every seller with a live listing has an approved seller verification (seed consistency, audit BUG-031).
  { id: "v6", subjectType: "seller", subjectId: "u_rahima", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-50), reviewer: "u_arif" },
  { id: "v7", subjectType: "seller", subjectId: "u_ruma", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-54), reviewer: "u_arif" },
  { id: "v8", subjectType: "seller", subjectId: "u_rakib", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-58), reviewer: "u_arif" },
  { id: "v9", subjectType: "seller", subjectId: "u_shapla", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-62), reviewer: "u_arif" },
  { id: "v10", subjectType: "seller", subjectId: "u_hasan", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-66), reviewer: "u_arif" },
  { id: "v11", subjectType: "seller", subjectId: "u_tania", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-70), reviewer: "u_arif" },
  { id: "v12", subjectType: "seller", subjectId: "u_tanvir", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-74), reviewer: "u_arif" },
  { id: "v13", subjectType: "seller", subjectId: "u_lima", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-78), reviewer: "u_arif" },
  { id: "v14", subjectType: "seller", subjectId: "u_sohel", docs: ["nid.pdf"], status: "approved", submittedAt: daysFromNow(-82), reviewer: "u_arif" },
  { id: "v15", subjectType: "seller", subjectId: "u_mitu", docs: ["nid-front.jpg", "nid-back.jpg"], status: "pending", submittedAt: daysFromNow(0, 7) },
];

export const moderation: ModerationItem[] = [
  { id: "mod1", kind: "listing", refId: "l_cane", title: "Cane & bamboo furniture for cafés", reason: "New listing", status: "pending", createdAt: daysFromNow(-1) },
  { id: "mod2", kind: "review", refId: "rv6", title: "Review on ‘Office phone & laptop maintenance plan’", reason: "Contains phone number (off-platform contact)", reporter: "SYSTEM", status: "pending", createdAt: daysFromNow(-4), aiFlag: "Possible personal contact details (DEMO AI flag)" },
  { id: "mod3", kind: "offer", refId: "of_mitu", title: "Tea-garden snack box (Mitu Begum)", reason: "Offer submitted for approval (FR-BIZ-008)", status: "pending", createdAt: daysFromNow(0, 8) },
  { id: "mod4", kind: "report", refId: "l_repair", title: "Report: ‘Office phone & laptop maintenance plan’", reason: "Reported as misleading by a buyer", reporter: "u_karim", status: "pending", createdAt: daysFromNow(-2) },
  { id: "mod5", kind: "listing", refId: "l_template", title: "Business plan & cash-flow template pack", reason: "Edited listing", status: "approved", createdAt: daysFromNow(-9) },
];

const ips = ["103.92.••.14", "45.248.••.201", "180.211.••.77", "202.84.••.9", "203.76.••.150"];
const ev = (d: number, actorId: string, role: AuditEvent["role"], action: string, entity: string, entityId: string, severity: AuditEvent["severity"] = "info", detail?: string, orgId?: string): AuditEvent => ({
  id: `ae_${Math.abs(d * 1000 + action.length + entityId.length)}_${actorId}_${action}`,
  at: daysFromNow(d, 9 + (Math.abs(Math.round(d * 7)) % 9)),
  actorId, role, action, entity, entityId, severity, detail, orgId, ip: ips[Math.abs(Math.round(d)) % ips.length],
});
export const auditSeed: AuditEvent[] = [
  ev(0, "u_ayesha", "ADM", "auth.login.mfa", "session", "s_ayesha", "notice", "MFA (TOTP, DEMO) verified"),
  ev(-0.2, "SYSTEM", "SYSTEM", "payment.callback.duplicate_ignored", "payment", "pay_ord3", "notice", "Idempotency key matched; no second state change"),
  ev(-0.5, "u_arif", "OPS", "listing.approve", "listing", "l_template", "info"),
  ev(-1, "u_shirin", "FIN", "fee.change.proposed", "config", "commissionPct", "warning", "10% → 9% for craft category (awaiting checker)"),
  ev(-1, "u_arif", "OPS", "refund.request", "refund", "rf2", "notice", "Dispute DSP-2026-0012"),
  ev(-1.5, "u_nusrat", "INS", "report.export", "cohort", "ch_raj1", "notice", "CSV export of learner progress (masked)", "o_sonar"),
  ev(-2, "u_ayesha", "ADM", "role.grant", "membership", "u_hasan", "warning", "Granted TRN in Padma Skills Institute"),
  ev(-2, "u_mahmud", "SUP", "pii.view.masked", "user", "u_karim", "info", "Viewed masked phone during ticket TCK-2026-0310"),
  ev(-3, "u_karim", "SME", "dispute.open", "order", "ord7", "notice"),
  ev(-3, "u_jamal", "AUD", "audit.export", "audit_log", "range-30d", "notice", "Export watermarked (DEMO)"),
  ev(-4, "SYSTEM", "SYSTEM", "auth.login.failed", "user", "u_babul", "warning", "5 failed attempts – temporary lock (DEMO)"),
  ev(-5, "u_tanvir", "TRN", "attendance.mark", "cohort", "ch_raj1", "info", "Session 8", "o_sonar"),
  ev(-6, "u_ayesha", "ADM", "flag.toggle", "feature_flag", "ai.assistant", "warning", "Enabled for pilot"),
  ev(-8, "u_arif", "OPS", "verification.approve", "seller", "u_priya", "info"),
  ev(-9, "u_shirin", "FIN", "reconciliation.close", "batch", "REC-2026-11", "notice", "3 unmatched items carried forward"),
  ev(-12, "u_ayesha", "ADM", "config.update", "config", "otpTtlSec", "warning", "300 → 300 (no change, DEMO)"),
];

export const announcements: Announcement[] = [
  { id: "an1", title: { en: "This is a DEMO prototype", bn: "এটি একটি ডেমো প্রোটোটাইপ" }, body: { en: "All data, payments, SMS and emails are simulated. No real money moves.", bn: "সব ডেটা, পেমেন্ট, এসএমএস ও ইমেইল অনুকরণ করা। কোনো আসল টাকা লেনদেন হয় না।" }, audience: "all", createdAt: daysFromNow(-1), active: true },
  { id: "an2", title: { en: "Eid gifting season: RFQs are open", bn: "ঈদ উপহারের মৌসুম: আরএফকিউ খোলা" }, body: { en: "Corporate buyers are posting gift RFQs. Sellers, check your RFQ inbox.", bn: "কর্পোরেট ক্রেতারা উপহারের আরএফকিউ দিচ্ছেন। বিক্রেতারা আরএফকিউ ইনবক্স দেখুন।" }, audience: "SEL", createdAt: daysFromNow(-3), active: true },
];

export const flags: FeatureFlag[] = [
  { key: "ai.assistant", label: { en: "AI advisory assistant (labelled, advisory only)", bn: "এআই পরামর্শ সহকারী (লেবেলযুক্ত, শুধু পরামর্শ)" }, enabled: true, scope: "pilot", note: "FR-AI-001…006; never auto-publishes" },
  { key: "rfq", label: { en: "RFQ & quotations", bn: "আরএফকিউ ও কোটেশন" }, enabled: true, scope: "global", note: "Working assumption for AP-15 (include lightly)" },
  { key: "mentorship", label: { en: "Mentorship (appendix feature)", bn: "মেন্টরশিপ (পরিশিষ্ট ফিচার)" }, enabled: true, scope: "pilot", note: "Working assumption for AP-05" },
  { key: "incubation", label: { en: "Incubation (appendix feature)", bn: "ইনকিউবেশন (পরিশিষ্ট ফিচার)" }, enabled: true, scope: "pilot", note: "UI-only; AP-05" },
  { key: "digital.goods", label: { en: "Digital goods listings", bn: "ডিজিটাল পণ্য লিস্টিং" }, enabled: true, scope: "pilot", note: "Appendix-only (AP-21)" },
  { key: "wallet", label: { en: "Wallet / escrow / payouts", bn: "ওয়ালেট / এসক্রো / পেআউট" }, enabled: false, scope: "global", note: "Out of MVP scope (BR-012, C-02). Cannot be enabled." },
];

export const configSeed: PlatformConfig = { commissionPct: 10, vatPct: 15, otpTtlSec: 300, sessionMinutes: 30, maxUploadMb: 10, aiQuotaPerDay: 20, sellerResponseHours: 48, disputeWindowDays: 7, disputeReplyDays: 3, pendingFeeChange: { value: 9, by: "u_shirin", at: daysFromNow(-1) } };

export const campaigns: Campaign[] = [
  { id: "cp1", name: "Eid gifting – sellers", channel: "email", audience: "Sellers in craft & food", status: "running", sent: 1840, opened: 1012, converted: 96, startAt: daysFromNow(-3) },
  { id: "cp2", name: "Rajshahi cohort recruitment", channel: "sms", audience: "Rajshahi division leads", status: "completed", sent: 5200, opened: 0, converted: 312, startAt: daysFromNow(-40) },
  { id: "cp3", name: "Business Studio onboarding nudge", channel: "in-app", audience: "Learners without a workspace", status: "scheduled", sent: 0, opened: 0, converted: 0, startAt: daysFromNow(2) },
  { id: "cp4", name: "Corporate buyer webinar", channel: "email", audience: "Corporate buyers", status: "draft", sent: 0, opened: 0, converted: 0, startAt: daysFromNow(10) },
];

export const apiServices: ApiService[] = [
  { id: "psp", name: "Payment provider (sandbox, DEMO)", kind: "psp", status: "operational", latencyMs: 420, errorRate: 0.8, calls24h: 1320 },
  { id: "sms", name: "SMS gateway (DEMO)", kind: "sms", status: "degraded", latencyMs: 1900, errorRate: 4.2, calls24h: 3810 },
  { id: "email", name: "Email service (DEMO)", kind: "email", status: "operational", latencyMs: 310, errorRate: 0.3, calls24h: 5120 },
  { id: "storage", name: "File storage + malware scan (DEMO)", kind: "storage", status: "operational", latencyMs: 160, errorRate: 0.1, calls24h: 940 },
  { id: "ai", name: "AI model provider (DEMO)", kind: "ai", status: "operational", latencyMs: 2300, errorRate: 1.4, calls24h: 610 },
];

export const aiLogs: AiLog[] = [
  { id: "ai1", userId: "u_rahima", feature: "offer.describe", prompt: "Write a listing description for nakshi kantha cushion covers", output: "Hand-stitched in Rajshahi…", at: daysFromNow(-6), accepted: true },
  { id: "ai2", userId: "u_mitu", feature: "plan.section", prompt: "Draft marketing section", output: "Focus on office deliveries…", at: daysFromNow(-2), accepted: false },
];

export const leads: Lead[] = [
  { id: "ld1", code: "LD-2026-0041", name: "Shamima Akter", org: "Bogura Women's Chamber", email: "shamima@example.org", topic: "institution", message: "We want to sponsor a 40-person cohort for women-led food businesses.", source: "institutions", status: "qualified", createdAt: daysFromNow(-4), consent: true },
  { id: "ld2", code: "LD-2026-0042", name: "Rafiq Hasan", org: "Meghna Textiles", email: "procurement@example.com", topic: "corporate", message: "Looking for local suppliers for 800 Eid gift boxes.", source: "contact", status: "contacted", createdAt: daysFromNow(-2), consent: true },
  { id: "ld3", code: "LD-2026-0043", name: "Nadia Islam", email: "nadia@example.com", topic: "seller", message: "Can I sell handmade jewellery without a trade licence?", source: "contact", status: "new", createdAt: daysFromNow(-1), consent: false },
];

import type { Certificate, Cohort, Course, Enrollment, Lesson, Programme, Submission } from "../types";
import { daysFromNow } from "@/lib/utils";

type LDef = [string, string, Lesson["kind"], number];
function mod(id: string, en: string, bn: string, lessons: LDef[]) {
  return {
    id,
    title: { en, bn },
    lessons: lessons.map(([le, lb, kind, minutes], i): Lesson => ({
      id: `${id}-l${i + 1}`,
      title: { en: le, bn: lb },
      kind,
      minutes,
      body: {
        en: `${le}. In this lesson you will work through a practical example from a Bangladeshi small business, then apply the idea to your own business using the worksheet at the end.`,
        bn: `${lb}। এই পাঠে বাংলাদেশের একটি ক্ষুদ্র ব্যবসার বাস্তব উদাহরণ দেখে শেষে ওয়ার্কশিট ব্যবহার করে নিজের ব্যবসায় প্রয়োগ করবেন।`,
      },
    })),
  };
}

export const courses: Course[] = [
  {
    id: "c_found",
    slug: "business-foundations",
    title: { en: "Business Foundations for New Entrepreneurs", bn: "নতুন উদ্যোক্তাদের জন্য ব্যবসার ভিত্তি" },
    summary: { en: "Turn a skill into a viable business: customers, value, pricing and your first sale.", bn: "দক্ষতাকে টেকসই ব্যবসায় রূপ দিন: গ্রাহক, মূল্য প্রস্তাব, দাম নির্ধারণ ও প্রথম বিক্রি।" },
    category: "business",
    level: "beginner",
    language: "both",
    hours: 14,
    price: 2500,
    trainerId: "u_tanvir",
    hue: 162,
    rating: 4.8,
    learners: 1240,
    outcomes: [
      { en: "Define your customer and the problem you solve", bn: "আপনার গ্রাহক ও আপনি কোন সমস্যার সমাধান করছেন তা নির্ধারণ" },
      { en: "Build a one-page business model canvas", bn: "এক পাতার বিজনেস মডেল ক্যানভাস তৈরি" },
      { en: "Price a service with margin you can live on", bn: "টেকসই মুনাফা রেখে সেবার দাম নির্ধারণ" },
      { en: "Launch a first offer on the marketplace", bn: "মার্কেটপ্লেসে প্রথম অফার চালু" },
    ],
    modules: [
      mod("c_found-m1", "Finding your customer", "আপনার গ্রাহক খোঁজা", [
        ["Why most small businesses stall", "বেশিরভাগ ক্ষুদ্র ব্যবসা কেন থেমে যায়", "video", 9],
        ["Talking to ten customers", "দশজন গ্রাহকের সাথে কথা বলা", "reading", 12],
        ["Customer persona worksheet", "গ্রাহক পারসোনা ওয়ার্কশিট", "assignment", 25],
      ]),
      mod("c_found-m2", "Value and the business model", "মূল্য প্রস্তাব ও বিজনেস মডেল", [
        ["The business model canvas, block by block", "বিজনেস মডেল ক্যানভাস, প্রতিটি ব্লক", "video", 14],
        ["Case: a Rajshahi mango e-shop", "কেস: রাজশাহীর একটি আমের ই-শপ", "reading", 10],
        ["Check your understanding", "নিজেকে যাচাই করুন", "quiz", 8],
      ]),
      mod("c_found-m3", "Pricing and first sale", "দাম নির্ধারণ ও প্রথম বিক্রি", [
        ["Cost-plus vs value pricing", "খরচভিত্তিক বনাম মূল্যভিত্তিক দাম", "video", 11],
        ["Live clinic: price your offer", "লাইভ ক্লিনিক: আপনার অফারের দাম ঠিক করুন", "live", 60],
        ["Capstone: publish-ready offer", "ক্যাপস্টোন: প্রকাশযোগ্য অফার", "assignment", 45],
      ]),
    ],
    status: "published",
    version: 3,
    updatedAt: daysFromNow(-12),
  },
  {
    id: "c_digital",
    slug: "digital-marketing-facebook-commerce",
    title: { en: "Digital Marketing & Facebook Commerce", bn: "ডিজিটাল মার্কেটিং ও ফেসবুক কমার্স" },
    summary: { en: "Grow sales through Facebook pages, content calendars and paid boosts on a small budget.", bn: "স্বল্প বাজেটে ফেসবুক পেজ, কনটেন্ট ক্যালেন্ডার ও বুস্ট দিয়ে বিক্রি বাড়ান।" },
    category: "marketing",
    level: "beginner",
    language: "bn",
    hours: 10,
    price: 1800,
    trainerId: "u_tanvir",
    hue: 210,
    rating: 4.7,
    learners: 2310,
    outcomes: [
      { en: "Set up a trustworthy business page", bn: "বিশ্বাসযোগ্য বিজনেস পেজ সেটআপ" },
      { en: "Plan 30 days of content", bn: "৩০ দিনের কনটেন্ট পরিকল্পনা" },
      { en: "Run a ৳1,000 boost and read the results", bn: "৳১,০০০ বুস্ট চালিয়ে ফলাফল বোঝা" },
    ],
    modules: [
      mod("c_digital-m1", "Your page and your promise", "আপনার পেজ ও আপনার প্রতিশ্রুতি", [
        ["What makes buyers trust a page", "ক্রেতারা কোন পেজে আস্থা রাখেন", "video", 8],
        ["Photos that sell (phone only)", "ফোনেই বিক্রয়যোগ্য ছবি", "video", 12],
        ["Quiz: page basics", "কুইজ: পেজের মৌলিক বিষয়", "quiz", 6],
      ]),
      mod("c_digital-m2", "Content and boosting", "কনটেন্ট ও বুস্টিং", [
        ["A 30-day content calendar", "৩০ দিনের কনটেন্ট ক্যালেন্ডার", "reading", 15],
        ["Boosting on a small budget", "স্বল্প বাজেটে বুস্ট", "video", 13],
        ["Assignment: your calendar", "অ্যাসাইনমেন্ট: আপনার ক্যালেন্ডার", "assignment", 30],
      ]),
    ],
    status: "published",
    version: 2,
    updatedAt: daysFromNow(-30),
  },
  {
    id: "c_finance",
    slug: "bookkeeping-vat-small-business",
    title: { en: "Bookkeeping, VAT & Cash Flow", bn: "হিসাবরক্ষণ, ভ্যাট ও নগদ প্রবাহ" },
    summary: { en: "Keep simple books, understand VAT obligations and never run out of cash.", bn: "সহজ খাতা রাখুন, ভ্যাটের দায় বুঝুন এবং নগদ সংকট এড়ান।" },
    category: "finance",
    level: "intermediate",
    language: "both",
    hours: 12,
    price: 3200,
    trainerId: "u_hasan",
    hue: 48,
    rating: 4.6,
    learners: 860,
    outcomes: [
      { en: "Record daily sales and expenses", bn: "দৈনিক বিক্রি ও খরচ লিপিবদ্ধ করা" },
      { en: "Read a simple cash-flow statement", bn: "সহজ নগদ প্রবাহ বিবরণী পড়া" },
      { en: "Know when VAT registration applies", bn: "কখন ভ্যাট নিবন্ধন প্রযোজ্য তা জানা" },
    ],
    modules: [
      mod("c_finance-m1", "Simple books", "সহজ খাতা", [
        ["The one-notebook system", "এক খাতার পদ্ধতি", "video", 10],
        ["From notebook to spreadsheet", "খাতা থেকে স্প্রেডশিট", "reading", 14],
        ["Quiz: recording transactions", "কুইজ: লেনদেন লিপিবদ্ধকরণ", "quiz", 8],
      ]),
      mod("c_finance-m2", "Cash flow and VAT", "নগদ প্রবাহ ও ভ্যাট", [
        ["Cash is not profit", "নগদ মানেই মুনাফা নয়", "video", 12],
        ["VAT basics for small firms", "ছোট প্রতিষ্ঠানের ভ্যাটের মৌলিক বিষয়", "reading", 16],
        ["Assignment: 3-month cash plan", "অ্যাসাইনমেন্ট: ৩ মাসের নগদ পরিকল্পনা", "assignment", 35],
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-45),
  },
  {
    id: "c_brand",
    slug: "branding-packaging",
    title: { en: "Branding & Packaging that Sells", bn: "বিক্রয়বান্ধব ব্র্যান্ডিং ও প্যাকেজিং" },
    summary: { en: "Create a simple brand identity and packaging that earns a premium price.", bn: "সহজ ব্র্যান্ড পরিচিতি ও প্যাকেজিং যা বাড়তি দাম আনে।" },
    category: "craft",
    level: "intermediate",
    language: "both",
    hours: 8,
    price: 2200,
    trainerId: "u_tanvir",
    hue: 340,
    rating: 4.9,
    learners: 540,
    outcomes: [
      { en: "Name and position your brand", bn: "ব্র্যান্ডের নাম ও অবস্থান নির্ধারণ" },
      { en: "Brief a designer clearly", bn: "ডিজাইনারকে পরিষ্কার ব্রিফ দেওয়া" },
    ],
    modules: [
      mod("c_brand-m1", "Brand basics", "ব্র্যান্ডের মৌলিক বিষয়", [
        ["What a brand really is", "ব্র্যান্ড আসলে কী", "video", 9],
        ["Writing a designer brief", "ডিজাইনার ব্রিফ লেখা", "assignment", 20],
        ["Quiz: brand basics", "কুইজ: ব্র্যান্ডের মৌলিক বিষয়", "quiz", 6],
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-20),
  },
  {
    id: "c_agri",
    slug: "agri-value-addition",
    title: { en: "Agri Value Addition & Food Safety", bn: "কৃষিপণ্যে মূল্য সংযোজন ও খাদ্য নিরাপত্তা" },
    summary: { en: "Process, pack and sell farm produce safely, from licences to labels.", bn: "লাইসেন্স থেকে লেবেল পর্যন্ত, নিরাপদে কৃষিপণ্য প্রক্রিয়াজাত, প্যাক ও বিক্রি।" },
    category: "agri",
    level: "intermediate",
    language: "bn",
    hours: 9,
    price: 2000,
    trainerId: "u_hasan",
    hue: 95,
    rating: 4.5,
    learners: 410,
    outcomes: [{ en: "Plan a small processing unit", bn: "ছোট প্রক্রিয়াজাতকরণ ইউনিট পরিকল্পনা" }],
    modules: [
      mod("c_agri-m1", "From farm to shelf", "খামার থেকে দোকানের তাক", [
        ["Value addition options", "মূল্য সংযোজনের বিকল্প", "video", 10],
        ["Labelling and food-safety basics", "লেবেলিং ও খাদ্য নিরাপত্তার মৌলিক বিষয়", "reading", 12],
        ["Quiz: food safety", "কুইজ: খাদ্য নিরাপত্তা", "quiz", 6],
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-60),
  },
  {
    id: "c_freelance",
    slug: "freelancing-service-business",
    title: { en: "Freelancing as a Service Business", bn: "সেবা-ব্যবসা হিসেবে ফ্রিল্যান্সিং" },
    summary: { en: "Package your skill, win local clients and deliver like a professional.", bn: "দক্ষতাকে প্যাকেজ করুন, স্থানীয় ক্লায়েন্ট পান ও পেশাদারভাবে ডেলিভারি দিন।" },
    category: "digital",
    level: "beginner",
    language: "both",
    hours: 7,
    price: 0,
    trainerId: "u_tanvir",
    hue: 260,
    rating: 4.7,
    learners: 3020,
    outcomes: [{ en: "Write three service packages", bn: "তিনটি সেবা প্যাকেজ লেখা" }],
    modules: [
      mod("c_freelance-m1", "Package your skill", "দক্ষতাকে প্যাকেজ করুন", [
        ["Basic, standard, premium", "বেসিক, স্ট্যান্ডার্ড, প্রিমিয়াম", "video", 8],
        ["Answering an RFQ well", "আরএফকিউ-এর ভালো উত্তর দেওয়া", "reading", 9],
        ["Quiz: packaging", "কুইজ: প্যাকেজিং", "quiz", 5],
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-15),
  },
  {
    id: "c_ai_tools",
    slug: "ai-tools-for-small-business",
    title: { en: "AI Tools for Small Business", bn: "ক্ষুদ্র ব্যবসার জন্য এআই টুল" },
    summary: { en: "Use free AI tools to write posts, reply to buyers and plan your week, in Bangla.", bn: "বাংলায় পোস্ট লেখা, ক্রেতাকে উত্তর ও সপ্তাহের পরিকল্পনায় ফ্রি এআই টুল ব্যবহার।" },
    category: "ai",
    level: "beginner",
    language: "both",
    hours: 4,
    price: 1500,
    trainerId: "u_tanvir",
    hue: 190,
    rating: 4.6,
    learners: 640,
    outcomes: [{ en: "Set up three AI helpers for daily work", bn: "দৈনন্দিন কাজে তিনটি এআই সহায়ক চালু করা" }],
    modules: [
      mod("c_ai_tools-m1", "What AI can and cannot do", "এআই কী পারে, কী পারে না", [
        ["AI in plain words", "সহজ ভাষায় এআই", "video", 12],
        ["Writing good prompts in Bangla", "বাংলায় ভালো প্রম্পট লেখা", "reading", 10],
        ["Quiz: AI basics", "কুইজ: এআই-এর মূল কথা", "quiz", 5]
      ]),
      mod("c_ai_tools-m2", "AI for daily work", "দৈনন্দিন কাজে এআই", [
        ["Drafting buyer replies", "ক্রেতার উত্তরের খসড়া", "video", 14],
        ["Checking AI answers before you send", "পাঠানোর আগে এআই-এর উত্তর যাচাই", "reading", 8],
        ["Assignment: your AI toolkit", "অ্যাসাইনমেন্ট: আপনার এআই টুলকিট", "assignment", 20]
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-6),
  },
  {
    id: "c_ai_marketing",
    slug: "ai-marketing-and-content",
    title: { en: "AI for Marketing and Content", bn: "মার্কেটিং ও কনটেন্টে এআই" },
    summary: { en: "Plan a month of Facebook posts, product photos and captions with AI help.", bn: "এআই-এর সাহায্যে এক মাসের ফেসবুক পোস্ট, পণ্যের ছবি ও ক্যাপশন পরিকল্পনা।" },
    category: "ai",
    level: "intermediate",
    language: "both",
    hours: 5,
    price: 2400,
    trainerId: "u_tanvir",
    hue: 280,
    rating: 4.7,
    learners: 410,
    outcomes: [{ en: "Publish a 30-day content calendar", bn: "৩০ দিনের কনটেন্ট ক্যালেন্ডার প্রকাশ" }],
    modules: [
      mod("c_ai_marketing-m1", "Content with AI", "এআই দিয়ে কনটেন্ট", [
        ["A month of posts in one hour", "এক ঘণ্টায় এক মাসের পোস্ট", "video", 15],
        ["Captions that sound like you", "আপনার মতো শোনায় এমন ক্যাপশন", "reading", 9]
      ]),
      mod("c_ai_marketing-m2", "Photos and ads", "ছবি ও বিজ্ঞাপন", [
        ["Better product photos with a phone and AI", "ফোন ও এআই দিয়ে ভালো পণ্যের ছবি", "video", 13],
        ["Quiz: honest marketing", "কুইজ: সৎ মার্কেটিং", "quiz", 5]
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-6),
  },
  {
    id: "c_ai_service",
    slug: "ai-customer-service",
    title: { en: "AI Customer Service and Chat Replies", bn: "এআই দিয়ে গ্রাহকসেবা ও চ্যাট উত্তর" },
    summary: { en: "Answer common buyer questions faster with saved replies and an AI draft you check first.", bn: "সংরক্ষিত উত্তর ও যাচাই করা এআই খসড়ায় ক্রেতার সাধারণ প্রশ্নের দ্রুত উত্তর।" },
    category: "ai",
    level: "intermediate",
    language: "both",
    hours: 4,
    price: 3000,
    trainerId: "u_tanvir",
    hue: 320,
    rating: 4.5,
    learners: 270,
    outcomes: [{ en: "Build a reply library for your top 20 questions", bn: "শীর্ষ ২০টি প্রশ্নের উত্তর-লাইব্রেরি তৈরি" }],
    modules: [
      mod("c_ai_service-m1", "Reply faster", "দ্রুত উত্তর", [
        ["Your top 20 buyer questions", "ক্রেতার শীর্ষ ২০টি প্রশ্ন", "video", 11],
        ["AI drafts, human checks", "এআই খসড়া, মানুষের যাচাই", "reading", 9]
      ]),
      mod("c_ai_service-m2", "Keep buyers happy", "ক্রেতা সন্তুষ্ট রাখা", [
        ["Handling complaints politely", "ভদ্রভাবে অভিযোগ সামলানো", "video", 12],
        ["Assignment: reply library", "অ্যাসাইনমেন্ট: উত্তর-লাইব্রেরি", "assignment", 20]
      ]),
    ],
    status: "published",
    version: 1,
    updatedAt: daysFromNow(-6),
  },
  {
    id: "c_export",
    slug: "export-readiness",
    title: { en: "Export Readiness for Craft SMEs", bn: "হস্তশিল্প এসএমই-র রপ্তানি প্রস্তুতি" },
    summary: { en: "Draft course under review: documentation, pricing in USD, buyer expectations.", bn: "পর্যালোচনাধীন খসড়া কোর্স: ডকুমেন্টেশন, ডলারে দাম, ক্রেতার প্রত্যাশা।" },
    category: "business",
    level: "advanced",
    language: "en",
    hours: 6,
    price: 4500,
    trainerId: "u_tanvir",
    hue: 20,
    rating: 0,
    learners: 0,
    outcomes: [{ en: "Prepare an export checklist", bn: "রপ্তানি চেকলিস্ট প্রস্তুত" }],
    modules: [mod("c_export-m1", "Getting started", "শুরু করা", [["Is export right for you?", "রপ্তানি কি আপনার জন্য?", "video", 10]])],
    status: "review",
    version: 1,
    updatedAt: daysFromNow(-2),
  },
];

export const programmes: Programme[] = [
  {
    id: "p_youth26",
    orgId: "o_sonar",
    name: { en: "Youth Enterprise Programme 2026", bn: "যুব উদ্যোক্তা কর্মসূচি ২০২৬" },
    sponsor: { en: "Sonar Bangla Youth Foundation (sample sponsor)", bn: "সোনার বাংলা যুব ফাউন্ডেশন (নমুনা স্পনসর)" },
    budget: 1200000,
    spent: 742000,
    target: 120,
    startDate: daysFromNow(-75),
    endDate: daysFromNow(105),
    status: "active",
    districts: ["Rajshahi", "Rangpur", "Bogura"],
  },
  {
    id: "p_women",
    orgId: "o_sonar",
    name: { en: "Women in Craft Enterprise", bn: "হস্তশিল্পে নারী উদ্যোক্তা" },
    sponsor: { en: "Sample CSR partner", bn: "নমুনা সিএসআর অংশীদার" },
    budget: 650000,
    spent: 120000,
    target: 60,
    startDate: daysFromNow(14),
    endDate: daysFromNow(150),
    status: "draft",
    districts: ["Rajshahi", "Jashore"],
  },
  {
    id: "p_campus",
    orgId: "o_jamuna",
    name: { en: "Campus Startup Launchpad", bn: "ক্যাম্পাস স্টার্টআপ লঞ্চপ্যাড" },
    sponsor: { en: "Jamuna University (sample)", bn: "যমুনা বিশ্ববিদ্যালয় (নমুনা)" },
    budget: 900000,
    spent: 610000,
    target: 80,
    startDate: daysFromNow(-120),
    endDate: daysFromNow(30),
    status: "active",
    districts: ["Dhaka", "Gazipur"],
  },
];

export const cohorts: Cohort[] = [
  { id: "ch_raj1", programmeId: "p_youth26", orgId: "o_sonar", courseId: "c_found", name: { en: "Rajshahi Cohort 1", bn: "রাজশাহী ব্যাচ ১" }, trainerId: "u_tanvir", startDate: daysFromNow(-70), endDate: daysFromNow(20), capacity: 40, offRoster: 32, status: "running", schedule: { en: "Sat & Tue, 3–5 pm", bn: "শনি ও মঙ্গল, বিকাল ৩–৫টা" }, venue: { en: "Rajshahi city centre + online", bn: "রাজশাহী শহর কেন্দ্র + অনলাইন" }, mode: "hybrid", district: "Rajshahi" },
  { id: "ch_rng1", programmeId: "p_youth26", orgId: "o_sonar", courseId: "c_digital", name: { en: "Rangpur Cohort 1", bn: "রংপুর ব্যাচ ১" }, trainerId: "u_tanvir", startDate: daysFromNow(-40), endDate: daysFromNow(35), capacity: 40, offRoster: 31, status: "running", schedule: { en: "Sun & Wed, 4–6 pm", bn: "রবি ও বুধ, বিকাল ৪–৬টা" }, venue: { en: "Online", bn: "অনলাইন" }, mode: "online" },
  { id: "ch_bog1", programmeId: "p_youth26", orgId: "o_sonar", courseId: "c_agri", name: { en: "Bogura Agri Cohort", bn: "বগুড়া কৃষি ব্যাচ" }, trainerId: "u_hasan", startDate: daysFromNow(10), endDate: daysFromNow(80), capacity: 40, status: "planned", schedule: { en: "Fri, 10 am–1 pm", bn: "শুক্র, সকাল ১০টা–দুপুর ১টা" }, venue: { en: "Bogura training hall", bn: "বগুড়া প্রশিক্ষণ হল" }, mode: "offline", district: "Bogura" },
  { id: "ch_jam1", programmeId: "p_campus", orgId: "o_jamuna", courseId: "c_found", name: { en: "Launchpad Spring", bn: "লঞ্চপ্যাড বসন্ত" }, trainerId: "u_tanvir", startDate: daysFromNow(-115), endDate: daysFromNow(-10), capacity: 40, offRoster: 36, status: "completed", schedule: { en: "Thu, 2–5 pm", bn: "বৃহঃ, দুপুর ২–৫টা" }, venue: { en: "Business School room 304", bn: "বিজনেস স্কুল কক্ষ ৩০৪" }, mode: "offline", district: "Dhaka" },
  { id: "ch_jam2", programmeId: "p_campus", orgId: "o_jamuna", courseId: "c_freelance", name: { en: "Launchpad Freelance Track", bn: "লঞ্চপ্যাড ফ্রিল্যান্স ট্র্যাক" }, trainerId: "u_tanvir", startDate: daysFromNow(-30), endDate: daysFromNow(25), capacity: 50, offRoster: 27, status: "running", schedule: { en: "Mon, 6–8 pm", bn: "সোম, সন্ধ্যা ৬–৮টা" }, venue: { en: "Online", bn: "অনলাইন" }, mode: "online" },
  // Open offline batches (FR-LMS-003/006/007): anyone can book a seat at the course fee. Venue, dates and seats are SAMPLE values; venues are partner rooms, not platform-owned centres.
  { id: "ch_dhk_off1", programmeId: "", orgId: "o_padma", courseId: "c_digital", name: { en: "Dhaka Offline Batch 1", bn: "ঢাকা অফলাইন ব্যাচ ১" }, trainerId: "u_tanvir", startDate: daysFromNow(18), endDate: daysFromNow(60), capacity: 40, offRoster: 33, status: "planned", schedule: { en: "Fri & Sat, 10 am–1 pm", bn: "শুক্র ও শনি, সকাল ১০টা–দুপুর ১টা" }, venue: { en: "Padma Skills Institute, Dhanmondi", bn: "পদ্মা স্কিলস ইনস্টিটিউট, ধানমন্ডি" }, mode: "offline", district: "Dhaka", open: true },
  { id: "ch_ctg_off1", programmeId: "", orgId: "o_padma", courseId: "c_found", name: { en: "Chattogram Offline Batch 1", bn: "চট্টগ্রাম অফলাইন ব্যাচ ১" }, trainerId: "u_hasan", startDate: daysFromNow(25), endDate: daysFromNow(70), capacity: 30, offRoster: 19, status: "planned", schedule: { en: "Sat, 3–6 pm", bn: "শনি, বিকাল ৩–৬টা" }, venue: { en: "Partner training room, Agrabad", bn: "পার্টনার প্রশিক্ষণ কক্ষ, আগ্রাবাদ" }, mode: "offline", district: "Chattogram", open: true },
];

const L = (cid: string) => courses.find((c) => c.id === cid)!.modules.flatMap((m) => m.lessons.map((l) => l.id));
const att = (n: number, pattern: string) => {
  const o: Record<string, "present" | "absent" | "late"> = {};
  for (let i = 0; i < n; i++) o[`s${i + 1}`] = pattern[i % pattern.length] === "p" ? "present" : pattern[i % pattern.length] === "l" ? "late" : "absent";
  return o;
};

export const enrollments: Enrollment[] = [
  { id: "e1", userId: "u_rahima", courseId: "c_found", cohortId: "ch_raj1", status: "active", enrolledAt: daysFromNow(-70), completedLessons: L("c_found").slice(0, 5), lastLessonId: "c_found-m2-l2", score: 82, attendance: att(8, "ppplpppp") },
  { id: "e2", userId: "u_rahima", courseId: "c_brand", status: "completed", enrolledAt: daysFromNow(-120), completedLessons: L("c_brand"), score: 91, attendance: {} },
  { id: "e3", userId: "u_rahima", courseId: "c_digital", status: "active", enrolledAt: daysFromNow(-10), completedLessons: L("c_digital").slice(0, 1), lastLessonId: "c_digital-m1-l1", attendance: {} },
  ...["u_mitu", "u_sohel", "u_lima", "u_nayeem", "u_ruma", "u_tania"].map((u, i): Enrollment => ({
    id: `e_raj_${u}`,
    userId: u,
    courseId: "c_found",
    cohortId: "ch_raj1",
    status: i === 3 ? "withdrawn" : "active",
    enrolledAt: daysFromNow(-70),
    completedLessons: L("c_found").slice(0, [8, 6, 7, 2, 4, 8][i]),
    score: [88, 74, 79, 40, 66, 85][i],
    attendance: att(8, ["pppppppp", "ppappplp", "pplppppp", "paaapaaa", "ppapplpp", "pppppppl"][i]),
  })),
  ...["u_sohel", "u_lima", "u_ruma"].map((u, i): Enrollment => ({ id: `e_rng_${u}`, userId: u, courseId: "c_digital", cohortId: "ch_rng1", status: "active", enrolledAt: daysFromNow(-40), completedLessons: L("c_digital").slice(0, [3, 4, 2][i]), score: [70, 81, 65][i], attendance: att(5, ["ppppp", "pplpp", "papap"][i]) })),
  ...["u_rakib", "u_shapla", "u_imran", "u_priya"].map((u, i): Enrollment => ({ id: `e_jam_${u}`, userId: u, courseId: "c_found", cohortId: "ch_jam1", status: i === 2 ? "active" : "completed", enrolledAt: daysFromNow(-115), completedLessons: L("c_found").slice(0, [9, 9, 6, 9][i]), score: [92, 86, 61, 89][i], attendance: att(10, ["pppppppppp", "pppplppppp", "ppapapppap", "pppppppppl"][i]) })),
];

export const submissions: Submission[] = [
  { id: "sb1", userId: "u_rahima", courseId: "c_found", lessonId: "c_found-m1-l3", kind: "assignment", submittedAt: daysFromNow(-40), status: "graded", score: 85, feedback: "Clear persona. Add price sensitivity next time.", text: "My customer: urban women 25–40 who buy gifts for weddings and Eid…" },
  { id: "sb2", userId: "u_sohel", courseId: "c_found", lessonId: "c_found-m1-l3", kind: "assignment", submittedAt: daysFromNow(-3), status: "submitted", text: "Customers are students needing quick phone repair near campus…" },
  { id: "sb3", userId: "u_lima", courseId: "c_found", lessonId: "c_found-m1-l3", kind: "assignment", submittedAt: daysFromNow(-2), status: "submitted", text: "Working women who want authentic handloom sarees delivered…" },
  { id: "sb4", userId: "u_mitu", courseId: "c_found", lessonId: "capstone", kind: "capstone", submittedAt: daysFromNow(-1), status: "submitted", text: "Offer: weekly tea-garden snack box for offices in Sylhet. Basic ৳650 …", fileName: "mitu-capstone-offer.pdf" },
  { id: "sb5", userId: "u_ruma", courseId: "c_digital", lessonId: "c_digital-m2-l3", kind: "assignment", submittedAt: daysFromNow(-1), status: "submitted", text: "30-day calendar for a Bangla content-writing service…" },
];

export const certificates: Certificate[] = [
  { id: "cert1", code: "UH-CRT-2026-0412", userId: "u_rahima", courseId: "c_brand", issuedAt: daysFromNow(-95), status: "valid" },
  { id: "cert2", code: "UH-CRT-2026-0388", userId: "u_rakib", courseId: "c_found", issuedAt: daysFromNow(-9), status: "valid" },
  { id: "cert3", code: "UH-CRT-2026-0389", userId: "u_shapla", courseId: "c_found", issuedAt: daysFromNow(-9), status: "valid" },
  { id: "cert4", code: "UH-CRT-2026-0390", userId: "u_priya", courseId: "c_found", issuedAt: daysFromNow(-9), status: "valid" },
  { id: "cert5", code: "UH-CRT-2025-0101", userId: "u_imran", courseId: "c_digital", issuedAt: daysFromNow(-200), status: "revoked" },
];

export const QUIZ: Record<string, { q: { en: string; bn: string }; options: { en: string; bn: string }[]; answer: number }[]> = {
  default: [
    { q: { en: "What should you validate first?", bn: "প্রথমে কী যাচাই করা উচিত?" }, options: [{ en: "The logo", bn: "লোগো" }, { en: "That a real customer has the problem", bn: "সত্যিকারের গ্রাহকের সমস্যাটি আছে কি না" }, { en: "Office space", bn: "অফিসের জায়গা" }], answer: 1 },
    { q: { en: "Cost-plus pricing means…", bn: "খরচভিত্তিক দাম মানে…" }, options: [{ en: "Price = cost + chosen margin", bn: "দাম = খরচ + নির্ধারিত মুনাফা" }, { en: "Match the cheapest competitor", bn: "সবচেয়ে সস্তা প্রতিযোগীর সমান" }, { en: "Charge what buyers say", bn: "ক্রেতা যা বলেন তাই" }], answer: 0 },
    { q: { en: "When is an order counted as paid on UddoyktaHub?", bn: "উদ্যোক্তাহাবে কখন অর্ডারকে পরিশোধিত ধরা হয়?" }, options: [{ en: "When the buyer clicks Pay", bn: "ক্রেতা 'পে' চাপলে" }, { en: "Only after a verified payment-provider callback", bn: "শুধু যাচাইকৃত পেমেন্ট-প্রোভাইডার কলব্যাকের পর" }, { en: "When the seller says so", bn: "বিক্রেতা বললে" }], answer: 1 },
    { q: { en: "Which block describes who you serve?", bn: "কোন ব্লক বলে আপনি কাদের সেবা দেন?" }, options: [{ en: "Key resources", bn: "মূল সম্পদ" }, { en: "Customer segments", bn: "গ্রাহক শ্রেণি" }, { en: "Cost structure", bn: "খরচের কাঠামো" }], answer: 1 },
  ],
};

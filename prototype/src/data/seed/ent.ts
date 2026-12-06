import type { EntProfile, PlanTask, PortfolioItem } from "../types";
import { daysFromNow } from "@/lib/utils";

export const entProfiles: EntProfile[] = [
  { id: "u_rahima", skills: ["Nakshi kantha embroidery", "Product photography (phone)", "Facebook selling"], experience: "8 years stitching; 2 years selling to neighbours and on Facebook", interests: ["Home décor", "Corporate gifts"], availability: "full", stage: "running", pathways: ["product", "service"], step: 4, completed: true, updatedAt: daysFromNow(-60) },
  { id: "u_mitu", skills: ["Cooking", "Packaging"], experience: "Home kitchen for 3 years", interests: ["Food"], availability: "part", stage: "side", pathways: ["product"], step: 2, completed: false, updatedAt: daysFromNow(-5) },
];

export const tasks: PlanTask[] = [
  { id: "tk_r1", userId: "u_rahima", title: { en: "Finish the ‘Market & competitors’ plan section", bn: "‘বাজার ও প্রতিযোগী’ অংশ শেষ করুন" }, due: daysFromNow(2), done: false, href: "/app/studio/templates", source: "plan" },
  { id: "tk_r2", userId: "u_rahima", title: { en: "Submit the corporate hamper offer for approval", bn: "কর্পোরেট হ্যাম্পার অফার অনুমোদনের জন্য জমা দিন" }, due: daysFromNow(4), done: false, href: "/app/studio/offers/of_rahima_corp", source: "plan" },
  { id: "tk_r3", userId: "u_rahima", title: { en: "Upload trade licence for verification", bn: "যাচাইয়ের জন্য ট্রেড লাইসেন্স আপলোড করুন" }, due: daysFromNow(-3), done: true, href: "/app/studio/documents", source: "plan" },
  { id: "tk_r4", userId: "u_rahima", title: { en: "Prepare bulk price sheet before mentor session", bn: "মেন্টর সেশনের আগে পাইকারি দামের তালিকা তৈরি করুন" }, due: daysFromNow(1), done: false, href: "/app/studio/pricing", source: "mentor" },
  { id: "tk_r5", userId: "u_rahima", title: { en: "Complete lesson ‘Case: a Rajshahi mango e-shop’", bn: "‘কেস: রাজশাহীর একটি আমের ই-শপ’ পাঠ শেষ করুন" }, due: daysFromNow(3), done: false, href: "/app/learn/c_found/c_found-m2-l2", source: "plan" },
];

export const portfolio: PortfolioItem[] = [
  { id: "pf1", userId: "u_rahima", kind: "skill", title: "Nakshi kantha embroidery", detail: "Running stitch, kantha fill, motif design", createdAt: daysFromNow(-60) },
  { id: "pf2", userId: "u_rahima", kind: "credential", title: "Branding & Packaging that Sells", detail: "UddoyktaHub certificate UH-CRT-2026-0412", createdAt: daysFromNow(-95) },
  { id: "pf3", userId: "u_rahima", kind: "project", title: "Wedding gift collection 2026", detail: "120 cushion sets for a Dhaka wedding planner", file: "wedding-collection.jpg", scan: "clean", createdAt: daysFromNow(-40) },
  { id: "pf4", userId: "u_farhan", kind: "sample", title: "Pickle jar label system", detail: "3 SKUs, Bangla-first typography", file: "labels.pdf", scan: "clean", createdAt: daysFromNow(-50) },
  { id: "pf5", userId: "u_farhan", kind: "skill", title: "Bangla typography", detail: "Custom lettering for brands", createdAt: daysFromNow(-200) },
];

import type { LearningLog } from "../types";
/** 35 days of sample learning activity for the learner dashboard streak. */
export const learningLog: LearningLog[] = Array.from({ length: 35 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (34 - i));
  const active = i > 20 ? i !== 27 : (i * 7) % 3 !== 0;
  return { id: `ll_${i}`, userId: "u_rahima", day: d.toISOString().slice(0, 10), minutes: active ? 10 + ((i * 13) % 40) : 0, lessons: active ? 1 + (i % 2) : 0 };
}).filter((x) => x.minutes > 0);

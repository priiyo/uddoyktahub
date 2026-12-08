import type { RoleCode } from "@/data/types";
import type { Bi } from "./utils";
import permissions from "@/data/trace/permissions.json";

/** The 12 SRS user classes (§2.3 p.7) with the prototype workspace each one lands in. */
export const ROLES: Record<RoleCode, { name: Bi; short: Bi; home: string; tone: string; dashboards: string[] }> = {
  VIS: { name: { en: "Visitor", bn: "দর্শনার্থী" }, short: { en: "Visitor", bn: "দর্শনার্থী" }, home: "/", tone: "#7a8199", dashboards: [] },
  ENT: { name: { en: "Entrepreneur / learner", bn: "উদ্যোক্তা / শিক্ষার্থী" }, short: { en: "Entrepreneur", bn: "উদ্যোক্তা" }, home: "/app/start", tone: "#0f5c4d", dashboards: ["D06", "D05", "D09", "D12"] },
  TRN: { name: { en: "Trainer / course instructor / mentor", bn: "প্রশিক্ষক / কোর্স ইনস্ট্রাক্টর / মেন্টর" }, short: { en: "Trainer", bn: "প্রশিক্ষক" }, home: "/app/train", tone: "#2563a8", dashboards: ["D04"] },
  INS: { name: { en: "Institution / training provider", bn: "প্রতিষ্ঠান / প্রশিক্ষণ প্রদানকারী" }, short: { en: "Institution", bn: "প্রতিষ্ঠান" }, home: "/app/institution", tone: "#6b4ab0", dashboards: ["D03", "D15", "D12"] },
  SME: { name: { en: "SME client", bn: "এসএমই ক্লায়েন্ট" }, short: { en: "SME", bn: "এসএমই" }, home: "/app/sme", tone: "#9a5b00", dashboards: ["D08", "D09"] },
  SEL: { name: { en: "Seller / service provider", bn: "বিক্রেতা / সেবা প্রদানকারী" }, short: { en: "Seller", bn: "বিক্রেতা" }, home: "/app/sell", tone: "#16794a", dashboards: ["D10", "D07"] },
  BUY: { name: { en: "Buyer / corporate buyer", bn: "ক্রেতা / কর্পোরেট ক্রেতা" }, short: { en: "Buyer", bn: "ক্রেতা" }, home: "/app/buy", tone: "#1f5fbf", dashboards: ["D11"] },
  OPS: { name: { en: "Marketplace operations", bn: "মার্কেটপ্লেস অপারেশনস" }, short: { en: "Operations", bn: "অপারেশনস" }, home: "/app/ops", tone: "#0c4b3f", dashboards: ["D02", "D15"] },
  FIN: { name: { en: "Finance", bn: "ফাইন্যান্স" }, short: { en: "Finance", bn: "ফাইন্যান্স" }, home: "/app/finance", tone: "#7a4800", dashboards: ["D13"] },
  SUP: { name: { en: "Support", bn: "সাপোর্ট" }, short: { en: "Support", bn: "সাপোর্ট" }, home: "/app/support/dashboard", tone: "#434a60", dashboards: ["D14"] },
  ADM: { name: { en: "Super admin (platform)", bn: "সুপার অ্যাডমিন (প্ল্যাটফর্ম)" }, short: { en: "Admin", bn: "অ্যাডমিন" }, home: "/app/admin", tone: "#14213d", dashboards: ["D01", "D02", "D13", "D15", "D16", "D17", "D18", "D19", "D20"] },
  AUD: { name: { en: "Auditor", bn: "নিরীক্ষক" }, short: { en: "Auditor", bn: "নিরীক্ষক" }, home: "/app/audit", tone: "#5a6178", dashboards: ["D19", "D15"] },
};

export const ROLE_ORDER: RoleCode[] = ["VIS", "ENT", "TRN", "INS", "SME", "SEL", "BUY", "OPS", "FIN", "SUP", "ADM", "AUD"];

/**
 * Route access for the DEMO. Longest matching prefix wins.
 * Derived from the PROPOSED role-permission matrix (pending AP-08) – not an approved permission model,
 * and front-end checks here are not security controls.
 */
const RULES: [string, RoleCode[] | "any"][] = [
  ["/app/notifications", "any"],
  ["/app/account", "any"],
  ["/app/support/dashboard", ["SUP", "ADM"]],
  ["/app/support/console", ["SUP", "ADM"]],
  ["/app/support", "any"],
  ["/app/coverage", "any"],
  ["/app/start", ["ENT"]],
  ["/app/assistant", ["ENT"]],
  ["/app/portfolio", ["ENT", "SEL"]],
  ["/app/milestones", ["ENT"]],
  ["/app/learn", ["ENT"]],
  ["/app/train", ["TRN"]],
  ["/app/mentoring", ["TRN"]],
  ["/app/content", ["ADM", "TRN"]],
  ["/app/institution", ["INS"]],
  ["/app/org", ["INS", "SME", "SEL", "BUY", "ENT", "ADM"]],
  ["/app/org/contracts", ["INS", "ADM"]],
  ["/app/studio/sme-readiness", ["SME"]],
  ["/app/studio", ["ENT", "SME"]],
  ["/app/sme", ["SME"]],
  ["/app/sell", ["SEL"]],
  ["/app/buy", ["BUY", "SME", "INS", "ENT"]],
  ["/app/checkout", ["BUY", "SME", "INS", "ENT"]],
  ["/app/orders", ["BUY", "SME", "INS", "ENT", "SEL", "OPS", "SUP", "ADM", "FIN", "AUD"]],
  ["/app/payments", ["BUY", "SME", "INS", "ENT", "FIN", "ADM", "AUD"]],
  ["/app/billing", ["BUY", "SME", "INS", "ENT", "SEL"]],
  ["/app/finance", ["FIN", "ADM", "AUD"]],
  ["/app/finance/fees", ["FIN", "ADM"]],
  ["/app/mentors", ["ENT", "SME"]],
  ["/app/incubation/dashboard", ["ENT", "INS"]],
  ["/app/incubation", ["ENT"]],
  ["/app/ops/disputes", ["OPS", "ADM", "SUP"]],
  ["/app/ops/reports", ["OPS", "ADM", "SUP"]],
  ["/app/ops", ["OPS", "ADM"]],
  ["/app/admin/approvals", ["ADM", "FIN"]],
  ["/app/admin", ["ADM"]],
  ["/app/audit", ["AUD", "ADM"]],
  ["/app/analytics/impact", ["ADM", "OPS", "INS", "AUD"]],
  ["/app/analytics", ["ADM", "OPS", "INS", "AUD"]],
];

export function allowedRoles(pathname: string): RoleCode[] | "any" {
  let best: [string, RoleCode[] | "any"] | null = null;
  for (const r of RULES) {
    if (pathname === r[0] || pathname.startsWith(r[0] + "/")) {
      if (!best || r[0].length > best[0].length) best = r;
    }
  }
  return best ? best[1] : "any";
}
export function canAccess(pathname: string, role: RoleCode | null) {
  const a = allowedRoles(pathname);
  if (a === "any") return true;
  return !!role && a.includes(role);
}

export type PermValue = string;
export const PERMISSIONS = permissions as { capability: string; values: Record<RoleCode, PermValue>; basis: string }[];

/** Read-only auditors never mutate data in the DEMO. */
export function isReadOnly(role: RoleCode | null) {
  return role === "AUD";
}

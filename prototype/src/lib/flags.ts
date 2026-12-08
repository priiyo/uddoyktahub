import type { FeatureFlag, RoleCode } from "@/data/types";
import type { Db } from "@/store";

/** Which pages/menus each flag controls (FR-ADM-007). Turning a flag off removes these from menus and blocks the pages. */
export const FLAG_PATHS: Record<string, string[]> = {
  "ai.assistant": ["/app/assistant"],
  rfq: ["/app/buy/rfqs", "/app/sell/rfqs"],
  mentorship: ["/app/mentors", "/app/mentoring"],
  incubation: ["/app/incubation"],
  "digital.goods": [],
  wallet: [],
};

/** Places a flag controls that are not whole pages (shown to the admin). */
export const FLAG_SPOTS: Record<string, { en: string; bn: string }> = {
  "ai.assistant": { en: "Learning assistant page, home cards, dock item and buttons in lessons, Business Studio and offers", bn: "শেখার সহকারী পেজ, হোমের কার্ড, ডক আইটেম এবং পাঠ, বিজনেস স্টুডিও ও অফারে সহকারী বোতাম" },
  "digital.goods": { en: "Digital option in the listing type", bn: "লিস্টিং ধরনে ডিজিটাল অপশন" },
  wallet: { en: "Nothing: locked off", bn: "কিছুই না: বন্ধ রাখা" },
};

type Ctx = { role: RoleCode | null; userId?: string | null };

function inCohorts(db: Pick<Db, "enrollments" | "cohorts" | "memberships">, userId: string | null | undefined, cohorts: string[]) {
  if (!userId || cohorts.length === 0) return false;
  if (db.enrollments.some((e) => e.userId === userId && e.cohortId && cohorts.includes(e.cohortId))) return true;
  const mine = db.cohorts.filter((c) => cohorts.includes(c.id));
  if (mine.some((c) => c.trainerId === userId)) return true;
  const orgs = db.memberships.filter((m) => m.userId === userId).map((m) => m.orgId);
  return mine.some((c) => orgs.includes(c.orgId));
}

/** Is the flag on for this person? Staff admin always sees the setting, not the feature. */
export function flagOn(db: Pick<Db, "flags" | "enrollments" | "cohorts" | "memberships">, key: string, ctx: Ctx) {
  const f: FeatureFlag | undefined = db.flags.find((x) => x.key === key);
  if (!f) return true;
  if (!f.enabled) return false;
  const a = f.audience ?? { mode: "all" };
  if (a.mode === "all") return true;
  if (a.mode === "roles") return !!ctx.role && (a.roles ?? []).includes(ctx.role);
  return inCohorts(db, ctx.userId, a.cohorts ?? []);
}

/** The flag that blocks this path for this person, if any. */
export function blockedBy(db: Pick<Db, "flags" | "enrollments" | "cohorts" | "memberships">, path: string, ctx: Ctx) {
  for (const [key, paths] of Object.entries(FLAG_PATHS)) {
    if (paths.some((p) => path === p || path.startsWith(p + "/")) && !flagOn(db, key, ctx)) return db.flags.find((f) => f.key === key) ?? null;
  }
  return null;
}

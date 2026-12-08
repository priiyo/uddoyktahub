/**
 * ONE source for every headline DEMO figure shown on public pages (QA report B1–B7).
 * Pages must read these values (or the cohort helpers in lib/cohort.ts) instead of typing numbers.
 * All values are SAMPLE data, not programme results.
 */

/** Running cohort used as the "live" example (hero card, course page, catalogue). */
export const RUNNING_COHORT = {
  id: "ch_raj1",
  name: { en: "Rajshahi Cohort 1", bn: "রাজশাহী ব্যাচ ১" },
  /** Average lesson progress across the cohort, %. */
  avgProgress: 81,
} as const;

/** Finished cohort whose outcomes are quoted (hero stats, sponsor report, institutions funnel). */
const funded = 40;
const finished = 33;
const offersLive = 28;
const paidSellers = 19;
export const OUTCOME_COHORT = {
  id: "ch_jam1",
  name: { en: "Launchpad Spring", bn: "লঞ্চপ্যাড বসন্ত" },
  funded,
  finished,
  offersLive,
  paidSellers,
  /** Share of funded learners who sold something within 12 weeks. */
  soldPct: Math.round((paidSellers / funded) * 100),
  typicalFirstOrder: 2200,
} as const;

/** Sample order shown in the hero: price per set × sets = total, so the maths adds up (B4). */
export const HERO_ORDER = { code: "ORD-2026-1175", unit: 2200, qty: 3 } as const;
export const heroOrderTotal = HERO_ORDER.unit * HERO_ORDER.qty;

/** One tagline everywhere (B8), SRS §1 journey. */
export const TAGLINE = {
  steps: [
    { en: "Learn", bn: "শিখুন" },
    { en: "Build", bn: "গড়ুন" },
    { en: "Launch", bn: "চালু করুন" },
    { en: "Earn", bn: "আয় করুন" },
    { en: "Scale", bn: "বড় হোন" },
  ],
} as const;

export const TAGLINE_TEXT = {
  en: TAGLINE.steps.map((s) => s.en).join(" → "),
  bn: TAGLINE.steps.map((s) => s.bn).join(" → "),
};

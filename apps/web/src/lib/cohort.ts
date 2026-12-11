import type { Cohort, CohortMode, Enrollment } from "@/data/types";

/** Learners counted in a cohort: demo accounts enrolled + learners not modelled as demo accounts (offRoster). */
export function cohortHeadcount(c: Cohort, enrollments: Enrollment[]): number {
  const live = enrollments.filter((e) => e.cohortId === c.id && (e.status === "active" || e.status === "completed")).length;
  return live + (c.offRoster ?? 0);
}

/** Delivery mode; older saved cohorts without `mode` are read from the venue text. */
export function cohortMode(c: Cohort): CohortMode {
  if (c.mode) return c.mode;
  const v = c.venue.en.toLowerCase();
  return v === "online" ? "online" : v.startsWith("hybrid") ? "hybrid" : "offline";
}

/** Why an open batch can't take a self-enrolment now (FR-LMS-007 capacity + enrolment window), or null. */
export function openBatchBlock(c: Cohort, enrollments: Enrollment[]): "full" | "closed" | null {
  if (cohortHeadcount(c, enrollments) >= c.capacity) return "full";
  if (c.status !== "planned" || new Date(c.startDate).getTime() < Date.now()) return "closed";
  return null;
}

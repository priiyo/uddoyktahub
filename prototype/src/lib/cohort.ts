import type { Cohort, Enrollment } from "@/data/types";

/** Learners counted in a cohort: demo accounts enrolled + learners not modelled as demo accounts (offRoster). */
export function cohortHeadcount(c: Cohort, enrollments: Enrollment[]): number {
  const live = enrollments.filter((e) => e.cohortId === c.id && (e.status === "active" || e.status === "completed")).length;
  return live + (c.offRoster ?? 0);
}

/** A cohort that already started is not "upcoming". */
export const isUpcoming = (c: Cohort) => c.status === "planned";

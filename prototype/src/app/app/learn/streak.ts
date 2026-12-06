import type { LearningLog } from "@/data/types";
/** Consecutive active days ending today or yesterday. */
export function streakOf(log: LearningLog[]) {
  const days = new Set(log.filter((l) => l.minutes > 0).map((l) => l.day));
  const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

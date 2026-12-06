import type { AppState } from "@/store";
import { attendanceRate, coursePct } from "./academy";

const PAID = ["paid", "in_progress", "delivered", "revision", "completed"];

/** Outcome chain for sponsor reporting: enrolled → completed → certified → listed → first verified transaction (FS KPI). */
export function programmeMetrics(st: AppState, programmeIds: string[]) {
  const cohorts = st.cohorts.filter((c) => programmeIds.includes(c.programmeId));
  const ens = st.enrollments.filter((e) => cohorts.some((c) => c.id === e.cohortId));
  const learnerIds = Array.from(new Set(ens.map((e) => e.userId)));
  const active = ens.filter((e) => e.status === "active").length;
  const completed = ens.filter((e) => e.status === "completed").length;
  const withdrawn = ens.filter((e) => e.status === "withdrawn").length;
  const certified = st.certificates.filter((c) => learnerIds.includes(c.userId) && c.status === "valid" && cohorts.some((h) => h.courseId === c.courseId)).length;
  const listed = learnerIds.filter((u) => st.listings.some((l) => l.sellerId === u && l.status === "published")).length;
  const sellerOrders = st.orders.filter((o) => learnerIds.includes(o.sellerId) && PAID.includes(o.status));
  const firstTxn = learnerIds.filter((u) => sellerOrders.some((o) => o.sellerId === u)).length;
  const gmv = sellerOrders.reduce((a, o) => a + o.amount, 0);
  const progress = ens.length ? Math.round(ens.reduce((a, e) => { const c = st.courses.find((x) => x.id === e.courseId); return a + (c ? coursePct(c, e.completedLessons) : 0); }, 0) / ens.length) : 0;
  const attendance = ens.length ? Math.round(ens.reduce((a, e) => a + attendanceRate(e.attendance), 0) / ens.length) : 0;
  const byDistrict: Record<string, number> = {};
  learnerIds.forEach((u) => { const d = st.users.find((x) => x.id === u)?.district ?? "—"; byDistrict[d] = (byDistrict[d] ?? 0) + 1; });
  return { cohorts, ens, learnerIds, enrolled: ens.length, active, completed, withdrawn, certified, listed, firstTxn, gmv, progress, attendance, byDistrict, sellerOrders };
}

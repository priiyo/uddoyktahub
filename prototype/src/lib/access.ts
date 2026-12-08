/* Record-level access rules for detail pages (FR-IAM-007: unauthorized cross-tenant/resource access is blocked).
   Route rules in rbac.ts decide which roles may open a page type; these decide whether THIS record may be shown.
   FRONTEND SIMULATION: production must enforce the same rules on the server. */
import type { Db } from "@/store";

type Who = { userId?: string | null; role?: string | null; orgId?: string | null };
const READ_STAFF = ["ADM", "AUD"];

export function canSeeRfq(st: Db, rfqId: string, w: Who) {
  const r = st.rfqs.find((x) => x.id === rfqId);
  if (!r || !w.userId) return false;
  if (r.buyerId === w.userId || [...READ_STAFF, "OPS", "SUP"].includes(w.role ?? "")) return true;
  return r.orgId === w.orgId && ["BUY", "SME", "INS"].includes(w.role ?? "");
}
export function canSeeOffer(st: Db, offerId: string, w: Who) {
  const o = st.offers.find((x) => x.id === offerId);
  return !!o && (o.ownerId === w.userId || [...READ_STAFF, "OPS"].includes(w.role ?? ""));
}
export function canEditCourse(st: Db, courseId: string, w: Who) {
  const c = st.courses.find((x) => x.id === courseId);
  return !!c && (c.trainerId === w.userId || READ_STAFF.includes(w.role ?? ""));
}
export function canSeeCohort(st: Db, cohortId: string, w: Who) {
  const c = st.cohorts.find((x) => x.id === cohortId);
  if (!c || !w.userId) return false;
  if (READ_STAFF.includes(w.role ?? "") || c.trainerId === w.userId) return true;
  return w.role === "INS" && c.orgId === w.orgId;
}
export function canMarkSubmission(st: Db, submissionId: string, w: Who) {
  const s = st.submissions.find((x) => x.id === submissionId);
  const c = s && st.courses.find((x) => x.id === s.courseId);
  return !!c && (c.trainerId === w.userId || READ_STAFF.includes(w.role ?? ""));
}

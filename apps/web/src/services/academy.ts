import { isServerId, serverLessonDone } from "./server-sync";
import { useApp } from "@/store";
import { audit, latency, notify, nextCode, guard } from "./core";
import { uid } from "@/lib/utils";
import type { Course } from "@/data/types";
import { cohortHeadcount } from "@/lib/cohort";

export const lessonsOf = (c: Course) => c.modules.flatMap((m) => m.lessons);
/** Quizzes and assignments are "work", kept out of the lesson flow. */
export const isWork = (l: { kind: string }) => l.kind === "quiz" || l.kind === "assignment";
export const learnLessons = (c: Course) => lessonsOf(c).filter((l) => !isWork(l));
/** Where a learner picks up: the first lesson (not work) they haven't completed. */
export function resumeLesson(c: Course, completed: string[] = []) {
  const ls = learnLessons(c);
  return ls.find((l) => !completed.includes(l.id)) ?? ls[ls.length - 1] ?? lessonsOf(c)[0];
}
/** Next lesson in the flow after a given lesson or work item (skips work). */
export function nextLearnAfter(c: Course, id: string) {
  const all = lessonsOf(c);
  const i = all.findIndex((l) => l.id === id);
  return all.slice(i + 1).find((l) => !isWork(l));
}
export function coursePct(c: Course, completed: string[]) {
  const n = lessonsOf(c).length || 1;
  return Math.round((completed.filter((id) => lessonsOf(c).some((l) => l.id === id)).length / n) * 100);
}

export async function enrol(userId: string, courseId: string, cohortId?: string) {
  await latency(500);
  const st = useApp.getState();
  const ex = st.enrollments.find((e) => e.userId === userId && e.courseId === courseId && e.status !== "withdrawn");
  if (ex) return ex;
  const cohort = cohortId ? st.cohorts.find((c) => c.id === cohortId) : undefined;
  const seats = cohort ? cohortHeadcount(cohort, st.enrollments) : 0;
  const e = {
    id: uid("e"),
    userId,
    courseId,
    cohortId,
    status: cohort && seats >= cohort.capacity ? ("waitlist" as const) : ("active" as const),
    enrolledAt: new Date().toISOString(),
    completedLessons: [],
    attendance: {},
  };
  st.add("enrollments", e);
  const c = st.courses.find((x) => x.id === courseId)!;
  st.patch("courses", courseId, { learners: c.learners + 1 });
  audit("enrolment.create", "enrollment", e.id, { detail: `${courseId}${cohortId ? " / " + cohortId : ""} · ${e.status}` });
  notify(userId, { en: "Enrolment confirmed", bn: "ভর্তি নিশ্চিত" }, { en: `You're enrolled in ${c.title.en}.`, bn: `আপনি ${c.title.bn}-এ ভর্তি হয়েছেন।` }, "learning", `/app/learn`);
  return e;
}

export function completeLesson(userId: string, courseId: string, lessonId: string, minutes = 10) {
  const st = useApp.getState();
  const e = st.enrollments.find((x) => x.userId === userId && x.courseId === courseId && x.status !== "withdrawn");
  if (!e || e.status === "waitlist") return { pct: 0, finished: false };
  const done = e.completedLessons.includes(lessonId) ? e.completedLessons : [...e.completedLessons, lessonId];
  const c = st.courses.find((x) => x.id === courseId)!;
  const pct = coursePct(c, done);
  if (isServerId(courseId)) {
    // Server course: record progress there; the server decides completion and any certificate (shown after the re-sync).
    st.patch("enrollments", e.id, { completedLessons: done, lastLessonId: lessonId });
    void serverLessonDone(courseId, lessonId).catch(() => undefined);
    return { pct, finished: false };
  }
  const finished = pct === 100 && e.status !== "completed";
  st.patch("enrollments", e.id, { completedLessons: done, lastLessonId: lessonId, status: pct === 100 ? "completed" : e.status });
  const day = new Date().toISOString().slice(0, 10);
  const log = st.learningLog.find((l) => l.userId === userId && l.day === day);
  if (log) st.patch("learningLog", log.id, { minutes: log.minutes + minutes, lessons: log.lessons + 1 });
  else st.add("learningLog", { id: uid("ll"), userId, day, minutes, lessons: 1 });
  audit("lesson.complete", "lesson", lessonId, { detail: `${pct}%` });
  if (finished) issueCertificate(userId, courseId);
  return { pct, finished };
}

function issueCertificate(userId: string, courseId: string) {
  const st = useApp.getState();
  if (st.certificates.some((c) => c.userId === userId && c.courseId === courseId && c.status === "valid")) return;
  const code = nextCode("UH-CRT", st.certificates.map((c) => ({ code: c.code })));
  st.add("certificates", { id: uid("cert"), code, userId, courseId, issuedAt: new Date().toISOString(), status: "valid" });
  const c = st.courses.find((x) => x.id === courseId)!;
  audit("certificate.issue", "certificate", code);
  notify(userId, { en: "Certificate issued 🎉", bn: "সনদ প্রদান করা হয়েছে 🎉" }, { en: `${c.title.en} · ${code}`, bn: `${c.title.bn} · ${code}` }, "learning", "/app/learn/certificates");
}

export async function submitWork(userId: string, courseId: string, lessonId: string, kind: "quiz" | "assignment" | "capstone", payload: { text?: string; fileName?: string; score?: number }) {
  await latency(500);
  const st = useApp.getState();
  const s = { id: uid("sb"), userId, courseId, lessonId, kind, submittedAt: new Date().toISOString(), status: kind === "quiz" ? ("graded" as const) : ("submitted" as const), score: payload.score, text: payload.text, fileName: payload.fileName };
  st.add("submissions", s);
  audit(`${kind}.submit`, "submission", s.id);
  if (kind !== "quiz") {
    const c = st.courses.find((x) => x.id === courseId)!;
    notify(c.trainerId, { en: `New ${kind} to mark`, bn: `মূল্যায়নের জন্য নতুন ${kind === "capstone" ? "ক্যাপস্টোন" : "অ্যাসাইনমেন্ট"}` }, { en: `${c.title.en}`, bn: `${c.title.bn}` }, "learning", "/app/train/marking");
  }
  return s;
}

export function gradeSubmission(id: string, score: number, feedback: string, returned = false) {
  const st = useApp.getState();
  const s = st.submissions.find((x) => x.id === id)!;
  guard("submission.grade", { roles: ["ADM"], ownerIds: [st.courses.find((c) => c.id === s.courseId)?.trainerId], entityId: id });
  st.patch("submissions", id, { status: returned ? "returned" : "graded", score, feedback });
  audit(returned ? "submission.return" : "submission.grade", "submission", id, { detail: `${score}` });
  notify(s.userId, { en: returned ? "Work returned for changes" : "Work graded", bn: returned ? "পরিবর্তনের জন্য ফেরত" : "মূল্যায়ন সম্পন্ন" }, { en: `Score ${score}/100. ${feedback}`, bn: `স্কোর ${score}/১০০। ${feedback}` }, "learning", "/app/learn");
  if (!returned) completeLesson(s.userId, s.courseId, s.lessonId, 0);
}

/** Paid self-paced enrolment: a payment record is created and becomes "succeeded" only through the simulated verified callback. */
export async function recordCoursePayment(userId: string, courseId: string, method: "bkash" | "nagad" | "card" | "bank" | "rocket", outcome: "succeeded" | "failed" | "cancelled", cohortId?: string) {
  const st = useApp.getState();
  const c = st.courses.find((x) => x.id === courseId)!;
  const cohort = cohortId ? st.cohorts.find((x) => x.id === cohortId) : undefined;
  const orgId = st.memberships.find((m) => m.userId === userId)?.orgId ?? "o_platform";
  const invId = uid("inv");
  const invCode = nextCode("INV", st.invoices);
  st.add("invoices", { id: invId, code: invCode, orgId, userId, kind: "cohort", description: cohort ? { en: `Course: ${c.title.en} · ${cohort.name.en}`, bn: `কোর্স: ${c.title.bn} · ${cohort.name.bn}` } : { en: `Course: ${c.title.en}`, bn: `কোর্স: ${c.title.bn}` }, amount: c.price, vat: Math.round(c.price * 0.15), status: outcome === "succeeded" ? "paid" : "issued", issuedAt: new Date().toISOString(), dueAt: new Date(Date.now() + 7 * 864e5).toISOString() });
  st.add("payments", { id: uid("pay"), code: nextCode("PAY", st.payments), invoiceId: invId, payerId: userId, amount: c.price, fee: 0, method, status: outcome === "cancelled" ? "cancelled" : outcome, createdAt: new Date().toISOString(), callbacks: [{ at: new Date().toISOString(), event: `payment.${outcome}`, verified: true }], pspRef: `DEMO-PSP-${Math.floor(Math.random() * 1e6)}`, reconciled: false });
  audit(`payment.${outcome}`, "invoice", invCode, { detail: `course ${courseId} via ${method}` });
  if (outcome === "succeeded") await enrol(userId, courseId, cohortId);
}

export function attendanceRate(att: Record<string, string>) {
  const v = Object.values(att);
  return v.length ? Math.round((v.filter((x) => x !== "absent").length / v.length) * 100) : 0;
}

export function markAttendance(enrollmentId: string, session: string, value: "present" | "absent" | "late") {
  guard("attendance.mark", { roles: ["TRN", "INS", "ADM"], entityId: enrollmentId });
  const st = useApp.getState();
  st.patch("enrollments", enrollmentId, (e) => ({ attendance: { ...e.attendance, [session]: value } }));
}

/** A course is visible to learners once any version is approved, even while an update is in review. */
export const isLive = (c: Course) => c.status === "published" || (c.liveVersion ?? 0) > 0;

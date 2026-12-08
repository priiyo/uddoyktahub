import { useApp } from "@/store";
import { audit, notify } from "./core";
import type { Course, Lesson, LessonLive, LessonVideo } from "@/data/types";

/** DEMO live classes: scheduling, a sample room, and turning a recording into a video lesson. No real call or upload happens. */
const st = () => useApp.getState();
const now = () => new Date().toISOString();

export type LiveItem = { course: Course; lesson: Lesson; live: LessonLive; start: number; end: number };

function patchLesson(courseId: string, lessonId: string, p: Partial<Lesson>) {
  const c = st().courses.find((x) => x.id === courseId);
  if (!c) return;
  st().patch("courses", courseId, { modules: c.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => (l.id === lessonId ? { ...l, ...p } : l)) })) });
}

const at = (minsFromNow: number) => {
  const d = new Date(Date.now() + minsFromNow * 60000);
  d.setSeconds(0, 0);
  return d.toISOString();
};
const dayAt = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setUTCHours(hour - 6, 0, 0, 0); // hour in Asia/Dhaka (UTC+6)
  return d.toISOString();
};

/**
 * Give sample live lessons a schedule the first time the demo needs one (once, then stored), so the
 * trainer calendar and the learner "starting soon" alert have something real to show.
 */
export function ensureLiveSchedule() {
  const s = st();
  let n = 0;
  s.courses.forEach((c) => {
    const missing = c.modules.some((m) => m.lessons.some((l) => l.kind === "live" && !l.live));
    if (!missing) return;
    s.patch("courses", c.id, {
      modules: c.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((l) => {
          if (l.kind !== "live" || l.live) return l;
          const live: LessonLive = { at: n === 0 ? at(10) : dayAt(n * 2, 16), minutes: l.minutes || 60, provider: "meet", link: `https://meet.google.com/demo-${l.id.slice(-6)}`, status: "scheduled" };
          n++;
          return { ...l, live };
        }),
      })),
    });
  });
  // Tanvir's digital course gets one sample live Q&A so the trainer calendar has more than one class.
  const dig = st().courses.find((c) => c.id === "c_digital");
  if (dig && !dig.modules.some((m) => m.lessons.some((l) => l.kind === "live")) && dig.modules[1]) {
    const lesson: Lesson = { id: "c_digital-live1", title: { en: "Live Q&A: boosting a post on a small budget", bn: "লাইভ প্রশ্নোত্তর: কম বাজেটে পোস্ট বুস্ট" }, kind: "live", minutes: 45, live: { at: dayAt(1, 18), minutes: 45, provider: "zoom", link: "https://zoom.us/j/0000000000", status: "scheduled" } };
    st().patch("courses", dig.id, { modules: dig.modules.map((m, i) => (i === 1 ? { ...m, lessons: [...m.lessons, lesson] } : m)) });
  }
}

export function liveItems(courses: Course[]): LiveItem[] {
  return courses
    .flatMap((course) => course.modules.flatMap((m) => m.lessons.filter((l) => l.kind === "live" && l.live).map((lesson) => {
      const start = new Date(lesson.live!.at).getTime();
      return { course, lesson, live: lesson.live!, start, end: start + lesson.live!.minutes * 60000 };
    })))
    .sort((a, b) => a.start - b.start);
}

/** Minutes until start (negative once started). */
export const minsTo = (i: LiveItem, t = Date.now()) => Math.round((i.start - t) / 60000);

export function startLive(courseId: string, lessonId: string) {
  const c = st().courses.find((x) => x.id === courseId);
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  if (!c || !l?.live) return;
  patchLesson(courseId, lessonId, { live: { ...l.live, status: "live", startedAt: now() } });
  st().enrollments.filter((e) => e.courseId === courseId && e.status === "active").forEach((e) => notify(e.userId, { en: "Your live class has started", bn: "আপনার লাইভ ক্লাস শুরু হয়েছে" }, l.title, "system", `/app/live/${courseId}/${lessonId}`));
  audit("live.start", "lesson", lessonId);
}

export function endLive(courseId: string, lessonId: string) {
  const l = st().courses.find((x) => x.id === courseId)?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  if (!l?.live) return;
  patchLesson(courseId, lessonId, { live: { ...l.live, status: "ended", endedAt: now() } });
  audit("live.end", "lesson", lessonId);
}

/** The recording replaces the live slot: the lesson becomes a video lesson learners can watch. */
export function attachRecording(courseId: string, lessonId: string, video: LessonVideo) {
  const l = st().courses.find((x) => x.id === courseId)?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  if (!l) return;
  patchLesson(courseId, lessonId, { kind: "video", video: { ...video, fromLive: true }, minutes: Math.max(1, Math.round(video.seconds / 60)), live: l.live ? { ...l.live, status: "ended" } : undefined });
  st().enrollments.filter((e) => e.courseId === courseId && e.status === "active").forEach((e) => notify(e.userId, { en: "Class recording is ready", bn: "ক্লাসের রেকর্ডিং প্রস্তুত" }, l.title, "system", `/app/learn/${courseId}/${lessonId}`));
  audit("live.recording_attached", "lesson", lessonId, { detail: video.name });
}

export function scheduleLive(courseId: string, moduleIndex: number, title: string, live: Omit<LessonLive, "status">) {
  const c = st().courses.find((x) => x.id === courseId);
  if (!c) return;
  const lesson: Lesson = { id: `${courseId}-live-${Date.now().toString(36)}`, title: { en: title, bn: title }, kind: "live", minutes: live.minutes, live: { ...live, status: "scheduled" } };
  st().patch("courses", courseId, { modules: c.modules.map((m, i) => (i === moduleIndex ? { ...m, lessons: [...m.lessons, lesson] } : m)) });
  st().enrollments.filter((e) => e.courseId === courseId && e.status === "active").forEach((e) => notify(e.userId, { en: "New live class scheduled", bn: "নতুন লাইভ ক্লাস নির্ধারিত" }, lesson.title, "system", `/app/learn/${courseId}/${lesson.id}`));
  audit("live.schedule", "lesson", lesson.id, { detail: live.at });
  return lesson;
}

export const PROVIDERS: Record<LessonLive["provider"], string> = { meet: "Google Meet", zoom: "Zoom", jitsi: "Jitsi", other: "Other link" };

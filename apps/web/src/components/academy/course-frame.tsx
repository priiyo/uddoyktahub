"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpen, Check, CheckCircle2, ChevronDown, Circle, FileQuestion, MessageSquareHeart, PenLine, PlayCircle, Radio, Trophy } from "lucide-react";
import { useApp } from "@/store";
import { syncLearning, useServerSync } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { coursePct, isWork, lessonsOf } from "@/services/academy";
import { cn } from "@/lib/utils";
import { CourseSteps } from "@/components/ent/course-steps";
import { Ring } from "@/components/ent/kit";
import { Cover } from "@/components/shared/cards";
import type { Course, Enrollment, Lesson } from "@/data/types";

export const KIND_ICON = { video: PlayCircle, reading: BookOpen, quiz: FileQuestion, assignment: PenLine, live: Radio };

/** Route for a lesson: quizzes and assignments have their own screens (L-03, L-04). */
export function lessonHref(c: Course, l: Lesson) {
  if (l.kind === "quiz") return `/app/learn/${c.id}/quiz/${l.id}`;
  if (l.kind === "assignment") return `/app/learn/${c.id}/assignment/${l.id}`;
  return `/app/learn/${c.id}/${l.id}`;
}

const KIND_TONE: Record<Lesson["kind"], string> = { video: "#0f5c4d", reading: "#3c4aa8", quiz: "#c27a12", assignment: "#b04a1e", live: "#b42318" };

function Outline({ c, e, active, onNav }: { c: Course; e?: Enrollment; active?: string; onNav?: () => void }) {
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  const done = e?.completedLessons ?? [];
  const uid = useApp((st) => st.session.userId);
  const allSubs = useApp((st) => st.submissions);
  const subs = allSubs.filter((x) => x.userId === uid && x.courseId === c.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const works = lessonsOf(c).filter(isWork);
  const activeMod = c.modules.find((m) => m.lessons.some((l) => l.id === active))?.id;
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(c.modules.map((m, i) => [m.id, m.id === activeMod || (!activeMod && i === 0)])));
  return (
    <div className="space-y-2.5">
      {c.modules.map((m, mi) => {
        const ml = m.lessons.filter((l) => !isWork(l));
        const n = ml.filter((l) => done.includes(l.id)).length;
        const isOpen = !!open[m.id];
        const full = n === ml.length;
        return (
          <div key={m.id} className={cn("overflow-hidden rounded-2xl border transition-colors", isOpen ? "border-black/[0.08] bg-surface" : "border-black/[0.05] bg-[#f6f8f7]")}>
            <button onClick={() => setOpen({ ...open, [m.id]: !isOpen })} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-3.5 py-3 text-left">
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[12px] font-bold tabular", full ? "bg-mint-400/20 text-brand-700" : "bg-night-900 text-lime-300")}>{full ? <Check className="h-4 w-4" /> : num(mi + 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-ink-900">{L(m.title)}</span>
                <span className="mt-1 flex items-center gap-2"><span className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${(n / Math.max(1, ml.length)) * 100}%` }} transition={{ duration: 0.7 }} className="block h-full rounded-full bg-mint-400" /></span><span className="text-[11px] font-medium text-ink-500 tabular">{num(n)}/{num(ml.length)}</span></span>
              </span>
              <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-400 transition-transform", !isOpen && "-rotate-90")} />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden px-1.5 pb-1.5">
                  {ml.map((l) => {
                    const Icon = KIND_ICON[l.kind];
                    const isDone = done.includes(l.id);
                    const isActive = active === l.id;
                    const tone = KIND_TONE[l.kind];
                    return (
                      <li key={l.id}>
                        <Link href={lessonHref(c, l)} onClick={onNav} aria-current={isActive ? "page" : undefined} className={cn("relative flex items-center gap-3 rounded-xl p-2 transition-colors", isActive ? "" : "hover:bg-ink-50")}>
                          {isActive && <motion.span layoutId="lesson-active" className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-600/15" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                          <span className="relative flex h-11 w-16 shrink-0 flex-col justify-between overflow-hidden rounded-lg p-1.5 text-white" style={{ background: `linear-gradient(135deg, ${tone}, ${tone}cc)` }}>
                            <Icon className="h-3.5 w-3.5 opacity-90" />
                            {!isActive && <span className="self-end text-[9.5px] font-semibold tabular opacity-90">{num(l.minutes)} {tx("min", "মি")}</span>}
                            {isActive && <span className="absolute inset-0 flex items-end justify-center gap-[3px] bg-night-900/45 pb-2.5" aria-hidden>{[0, 1, 2].map((k) => <motion.i key={k} className="w-[3px] rounded-full bg-lime-300" animate={reduce ? { height: 8 } : { height: [4, 12, 6, 10, 4] }} transition={{ duration: 1, repeat: Infinity, delay: k * 0.15 }} />)}</span>}
                          </span>
                          <span className={cn("relative min-w-0 flex-1 text-[13px] leading-snug", isActive ? "font-semibold text-brand-800" : isDone ? "text-ink-700" : "text-ink-600")}><span className="line-clamp-2">{L(l.title)}</span></span>
                          <span className="relative shrink-0">{isDone ? <CheckCircle2 className="h-[18px] w-[18px] text-success-600" /> : <Circle className="h-[18px] w-[18px] text-ink-200" />}</span>
                        </Link>
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        );
      })}
      <div className="rounded-2xl border border-black/[0.06] p-3">
        <p className="px-1 pb-2 text-[13px] font-semibold text-ink-900">{tx("Your work", "আপনার কাজ")}</p>
        <ul className="space-y-1">
          {works.map((w) => {
            const Icon = KIND_ICON[w.kind];
            const sub = subs.find((x) => x.lessonId === w.id);
            const isDone = done.includes(w.id) || sub?.status === "graded";
            const label = isDone ? tx("Done", "সম্পন্ন") : sub?.status === "submitted" ? tx("With trainer", "প্রশিক্ষকের কাছে") : sub?.status === "returned" ? tx("Fix", "ঠিক করুন") : tx("To do", "বাকি");
            return (
              <li key={w.id}><Link href={lessonHref(c, w)} onClick={onNav} aria-current={active === w.id ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-2 text-[12.5px]", active === w.id ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50")}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: KIND_TONE[w.kind] }}><Icon className="h-3.5 w-3.5" /></span>
                <span className="min-w-0 flex-1 truncate">{L(w.title)}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold", isDone ? "bg-success-50 text-success-700" : sub?.status === "submitted" ? "bg-info-50 text-info-700" : sub?.status === "returned" ? "bg-gold-50 text-gold-700" : "bg-ink-100 text-ink-500")}>{label}</span>
              </Link></li>
            );
          })}
          <li><Link href={`/app/learn/${c.id}/capstone`} onClick={onNav} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-2 text-[12.5px]", active === "capstone" ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50")}><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold-50 text-gold-600"><Trophy className="h-3.5 w-3.5" /></span><span className="flex-1">{tx("Capstone project", "ক্যাপস্টোন প্রকল্প")}</span></Link></li>
          <li><Link href={`/app/learn/${c.id}/feedback`} onClick={onNav} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-2 text-[12.5px]", active === "feedback" ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-50")}><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-500"><MessageSquareHeart className="h-3.5 w-3.5" /></span><span className="flex-1">{tx("Course feedback", "কোর্স মতামত")}</span></Link></li>
        </ul>
      </div>
    </div>
  );
}

/** Two-pane learning frame shared by L-02…L-05 and L-07: curriculum outline + content. */
export function CourseFrame({ courseId, active, children }: { courseId: string; active?: string; children: (ctx: { c: Course; e?: Enrollment }) => React.ReactNode }) {
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  useServerSync(syncLearning, [courseId]);
  const c = st.courses.find((x) => x.id === courseId);
  if (!c || !user) return <div className="py-20 text-center text-ink-500">{tx("Course not found.", "কোর্স পাওয়া যায়নি।")} <Link className="text-brand-700 underline" href="/app/learn">{tx("Back to my courses", "আমার কোর্সে ফিরুন")}</Link></div>;
  const anyE = st.enrollments.find((x) => x.userId === user.id && x.courseId === c.id && x.status !== "withdrawn");
  // A waitlisted learner can preview but does not progress until a seat opens.
  const e = anyE?.status === "waitlist" ? undefined : anyE;
  const pct = coursePct(c, e?.completedLessons ?? []);
  return (
    <div>
      {/* Course header: where you are in the five steps */}
      <section className="relative mb-6 overflow-hidden rounded-[24px] bg-night-900 text-white">
        <div className="absolute inset-0 opacity-25"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={1200} className="h-full w-full" /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-night-900 via-night-900/95 to-night-900/70" />
        <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_1.15fr] lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <Ring value={pct} size={68} stroke={6} color="#c8f169" track="rgba(255,255,255,0.12)"><span className="text-[14px] font-semibold tabular">{num(pct)}%</span></Ring>
            <div className="min-w-0">
              <Link href="/app/learn" className="text-[12px] text-white/55 hover:text-white">← {tx("My courses", "আমার কোর্স")}</Link>
              <p className="mt-0.5 line-clamp-2 text-[18px] leading-snug font-semibold sm:text-[20px]">{L(c.title)}</p>
              <p className="mt-0.5 text-[12px] text-white/55 tabular">{tx(`${e?.completedLessons.length ?? 0} of ${lessonsOf(c).length} lessons done`, `${num(lessonsOf(c).length)}টির মধ্যে ${num(e?.completedLessons.length ?? 0)}টি পাঠ সম্পন্ন`)}</p>
            </div>
          </div>
          <CourseSteps c={c} e={e} userId={user.id} dark />
        </div>
      </section>
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">{children({ c, e })}</div>
      <aside className="min-w-0 lg:sticky lg:top-20">
        <div className="rounded-[20px] border border-black/[0.05] bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]">
          <div className="flex items-center justify-between px-1 pt-0.5 pb-3">
            <p className="text-[15px] font-semibold text-ink-900">{tx("Course syllabus", "কোর্স সিলেবাস")}</p>
            <span className="rounded-full bg-night-900 px-2.5 py-0.5 text-[11px] font-semibold text-lime-300 tabular">{tx(`${e?.completedLessons.length ?? 0}/${lessonsOf(c).length} done`, `${num(e?.completedLessons.length ?? 0)}/${num(lessonsOf(c).length)} সম্পন্ন`)}</span>
          </div>
          <div className="scrollbar-thin lg:max-h-[calc(100vh-170px)] lg:overflow-y-auto"><Outline c={c} e={e} active={active} /></div>
        </div>
      </aside>
    </div>
    </div>
  );
}

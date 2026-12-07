"use client";
import { LiveAlert } from "@/components/academy/live-classes";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Compass, Flame, PlayCircle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Cover } from "@/components/shared/cards";
import { Button } from "@/components/ui/button";
import { coursePct, lessonsOf, resumeLesson } from "@/services/academy";
import { lessonHref } from "@/components/academy/course-frame";
import { streakOf } from "@/app/app/learn/streak";
import { cn } from "@/lib/utils";
import type { Enrollment } from "@/data/types";
import { EASE, EntHero, Ring, ghostOnDark } from "./kit";
import { CourseSteps } from "./course-steps";

function CourseTile({ e, i }: { e: Enrollment; i: number }) {
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  const c = useApp((s) => s.courses.find((x) => x.id === e.courseId))!;
  const cohort = useApp((s) => s.cohorts.find((h) => h.id === e.cohortId));
  const pct = coursePct(c, e.completedLessons);
  const next = resumeLesson(c, e.completedLessons);
  const href = e.status === "completed" ? `/app/learn/${c.id}/${lessonsOf(c)[0].id}` : lessonHref(c, next);
  return (
    <motion.article layout initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.06, duration: 0.5, ease: EASE }} whileHover={reduce ? undefined : { y: -4 }} className="group min-w-0 overflow-hidden rounded-[20px] border border-black/[0.06] bg-surface transition-shadow hover:shadow-[0_24px_48px_-26px_rgba(16,48,42,0.35)]">
      <Link href={href} className="relative block h-36 overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.05]"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={600} className="h-full w-full" /></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2620]/70 via-transparent to-transparent" />
        {cohort && <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-night-900">{L(cohort.name)}</span>}
        <span className="absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-full bg-lime-300 text-night-900 opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100"><PlayCircle className="h-5 w-5" /></span>
        <div className="absolute bottom-3 left-3 rounded-full bg-white/95 p-0.5"><Ring value={pct} size={40} stroke={4} color={pct === 100 ? "#16794a" : "#3c4aa8"}><span className="text-[10px] font-semibold text-ink-900 tabular">{num(pct)}%</span></Ring></div>
      </Link>
      <div className="p-4">
        <Link href={href}><h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-ink-900 hover:text-academy-600">{L(c.title)}</h3></Link>
        <p className="mt-1 line-clamp-1 text-[12.5px] text-ink-500">
          {e.status === "completed" ? tx("Finished. Review any lesson.", "সম্পন্ন। যেকোনো পাঠ আবার দেখুন।") : e.status === "waitlist" ? tx("On the waitlist for this cohort", "এই ব্যাচের অপেক্ষা তালিকায়") : <>{tx("Next:", "পরের পাঠ:")} {L(next.title)}</>}
        </p>
        <div className="mt-4 border-t border-line pt-4"><CourseSteps c={c} e={e} userId={e.userId} compact /></div>
      </div>
    </motion.article>
  );
}

/** L-01 My courses (FR-LMS-006/009). */
export function MyCourses() {
  const { tx, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"active" | "completed" | "waitlist">("active");
  if (!user) return null;
  const mine = st.enrollments.filter((e) => e.userId === user.id && e.status !== "withdrawn");
  const view = mine.filter((e) => e.status === tab);
  const streak = streakOf(st.learningLog.filter((l) => l.userId === user.id));
  const tabs = [
    { v: "active" as const, l: tx("In progress", "চলমান") },
    { v: "completed" as const, l: tx("Finished", "সম্পন্ন") },
    { v: "waitlist" as const, l: tx("Waitlist", "অপেক্ষা তালিকা") },
  ];
  return (
    <div>
      <LiveAlert userId={user!.id} className="mb-4" />
      <EntHero
        eyebrow={tx("Learn", "শিখুন")}
        title={tx("My courses", "আমার কোর্স")}
        sub={tx("Each course has five steps: lessons, a quiz, assignments, a capstone, then your certificate.", "প্রতিটি কোর্সে পাঁচটি ধাপ: পাঠ, কুইজ, অ্যাসাইনমেন্ট, ক্যাপস্টোন, তারপর সনদ।")}
        actions={<>
          <span className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 text-[13px] font-semibold text-[#ffcf9e] ring-1 ring-white/10"><Flame className="h-4 w-4" />{tx(`${streak}-day streak`, `${num(streak)} দিনের ধারা`)}</span>
          <Link href="/programmes"><Button variant="ghost" className={ghostOnDark}><Compass className="h-4 w-4" />{tx("Browse courses", "কোর্স দেখুন")}</Button></Link>
        </>}
        art={(() => {
          const act = mine.filter((e) => e.status === "active");
          const avg = act.length ? Math.round(act.reduce((a, e) => a + coursePct(st.courses.find((c) => c.id === e.courseId)!, e.completedLessons), 0) / act.length) : 0;
          const left = act.reduce((a, e) => a + lessonsOf(st.courses.find((c) => c.id === e.courseId)!).length - e.completedLessons.length, 0);
          return (
            <div className="flex items-center gap-5 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 sm:p-5 lg:ml-auto lg:max-w-[380px]">
              <Ring value={avg} size={84} stroke={7} color="#c8f169" track="rgba(255,255,255,0.12)"><span className="text-[18px] font-semibold tabular">{num(avg)}%</span></Ring>
              <div className="min-w-0 text-[13px] text-white/70">
                <p className="text-[15px] font-semibold text-white">{tx("Average progress", "গড় অগ্রগতি")}</p>
                <p className="mt-1">{tx(`${act.length} courses running, ${left} lessons left in total`, `${num(act.length)}টি কোর্স চলছে, মোট আর ${num(left)}টি পাঠ`)}</p>
              </div>
            </div>
          );
        })()}
      />
      <div role="tablist" className="mb-5 inline-flex rounded-full border border-black/[0.06] bg-surface p-1">
        {tabs.map((t) => {
          const n = mine.filter((e) => e.status === t.v).length;
          const on = tab === t.v;
          return (
            <button key={t.v} role="tab" aria-selected={on} onClick={() => setTab(t.v)} className={cn("relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors", on ? "text-white" : "text-ink-600 hover:text-ink-900")}>
              {on && <motion.span layoutId="mc-tab" className="absolute inset-0 rounded-full bg-night-900" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">{t.l} <span className={cn("tabular", on ? "text-lime-300" : "text-ink-400")}>{num(n)}</span></span>
            </button>
          );
        })}
      </div>
      <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {view.map((e, i) => <CourseTile key={e.id} e={e} i={i} />)}
        </AnimatePresence>
      </motion.div>
      {view.length === 0 && (
        <div className="rounded-[20px] border border-dashed border-line-strong bg-surface/60 p-10 text-center">
          <p className="text-[15px] font-semibold text-ink-900">{tab === "completed" ? tx("Nothing finished yet", "এখনো কিছু শেষ হয়নি") : tab === "waitlist" ? tx("You're not on any waitlist", "কোনো অপেক্ষা তালিকায় নেই") : tx("No course in progress", "কোনো কোর্স চলছে না")}</p>
          <Link href="/programmes"><Button size="sm" className="mt-4">{tx("Find a course", "কোর্স খুঁজুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
        </div>
      )}
    </div>
  );
}

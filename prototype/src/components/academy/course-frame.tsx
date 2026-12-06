"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, CheckCircle2, ChevronDown, Circle, FileQuestion, ListTree, MessageSquareHeart, PenLine, PlayCircle, Radio, Trophy } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { ProgressBar } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { coursePct, lessonsOf } from "@/services/academy";
import { cn } from "@/lib/utils";
import type { Course, Enrollment, Lesson } from "@/data/types";

export const KIND_ICON = { video: PlayCircle, reading: BookOpen, quiz: FileQuestion, assignment: PenLine, live: Radio };

/** Route for a lesson: quizzes and assignments have their own screens (L-03, L-04). */
export function lessonHref(c: Course, l: Lesson) {
  if (l.kind === "quiz") return `/app/learn/${c.id}/quiz/${l.id}`;
  if (l.kind === "assignment") return `/app/learn/${c.id}/assignment/${l.id}`;
  return `/app/learn/${c.id}/${l.id}`;
}

function Outline({ c, e, active, onNav }: { c: Course; e?: Enrollment; active?: string; onNav?: () => void }) {
  const { tx, L, num } = useI18n();
  const done = e?.completedLessons ?? [];
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <div className="space-y-1">
      {c.modules.map((m, mi) => {
        const n = m.lessons.filter((l) => done.includes(l.id)).length;
        const isClosed = closed[m.id];
        return (
          <div key={m.id}>
            <button onClick={() => setClosed({ ...closed, [m.id]: !isClosed })} aria-expanded={!isClosed} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-ink-50">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-ink-100 text-[10.5px] font-bold text-ink-600 tabular">{num(mi + 1)}</span>
              <span className="flex-1 text-[12.5px] font-semibold text-ink-800">{L(m.title)}</span>
              <span className="text-[11px] text-ink-400 tabular">{num(n)}/{num(m.lessons.length)}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 text-ink-400 transition-transform", isClosed && "-rotate-90")} />
            </button>
            <AnimatePresence initial={false}>
              {!isClosed && (
                <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                  {m.lessons.map((l) => {
                    const Icon = KIND_ICON[l.kind];
                    const isDone = done.includes(l.id);
                    const isActive = active === l.id;
                    return (
                      <li key={l.id}>
                        <Link href={lessonHref(c, l)} onClick={onNav} aria-current={isActive ? "page" : undefined} className={cn("relative ml-2 flex items-center gap-2 rounded-md py-1.5 pr-2 pl-3 text-[12.5px] transition-colors", isActive ? "text-brand-800" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900")}>
                          {isActive && <motion.span layoutId="lesson-active" className="absolute inset-0 rounded-md bg-brand-50" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                          <span className="relative">{isDone ? <CheckCircle2 className="h-4 w-4 text-success-600" /> : <Circle className="h-4 w-4 text-ink-300" />}</span>
                          <Icon className="relative h-3.5 w-3.5 shrink-0 text-ink-400" />
                          <span className="relative flex-1 truncate">{L(l.title)}</span>
                          <span className="relative text-[11px] text-ink-400 tabular">{num(l.minutes)}′</span>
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
      <div className="mt-2 space-y-0.5 border-t border-line pt-2">
        <Link href={`/app/learn/${c.id}/capstone`} onClick={onNav} className={cn("flex items-center gap-2 rounded-md px-3 py-1.5 text-[12.5px] hover:bg-ink-50", active === "capstone" ? "bg-brand-50 text-brand-800" : "text-ink-700")}><Trophy className="h-4 w-4 text-gold-500" />{tx("Capstone project", "ক্যাপস্টোন প্রকল্প")}</Link>
        <Link href={`/app/learn/${c.id}/feedback`} onClick={onNav} className={cn("flex items-center gap-2 rounded-md px-3 py-1.5 text-[12.5px] hover:bg-ink-50", active === "feedback" ? "bg-brand-50 text-brand-800" : "text-ink-700")}><MessageSquareHeart className="h-4 w-4 text-ink-400" />{tx("Course feedback", "কোর্স মতামত")}</Link>
      </div>
    </div>
  );
}

/** Two-pane learning frame shared by L-02…L-05 and L-07: curriculum outline + content. */
export function CourseFrame({ courseId, active, children }: { courseId: string; active?: string; children: (ctx: { c: Course; e?: Enrollment }) => React.ReactNode }) {
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [sheet, setSheet] = useState(false);
  const c = st.courses.find((x) => x.id === courseId);
  if (!c || !user) return <div className="py-20 text-center text-ink-500">{tx("Course not found.", "কোর্স পাওয়া যায়নি।")} <Link className="text-brand-700 underline" href="/app/learn">{tx("Back to my courses", "আমার কোর্সে ফিরুন")}</Link></div>;
  const e = st.enrollments.find((x) => x.userId === user.id && x.courseId === c.id && x.status !== "withdrawn");
  const pct = coursePct(c, e?.completedLessons ?? []);
  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-lg border border-line bg-surface p-3 shadow-card">
          <Link href="/app/learn" className="text-[12px] text-ink-500 hover:text-ink-900">← {tx("My courses", "আমার কোর্স")}</Link>
          <p className="mt-2 px-1 text-[14px] leading-snug font-semibold text-ink-900">{L(c.title)}</p>
          <div className="mt-2 px-1"><ProgressBar value={pct} size="sm" label={tx("Course progress", "কোর্সের অগ্রগতি")} /><p className="mt-1 text-[11.5px] text-ink-500 tabular">{tx(`${pct}% complete · ${lessonsOf(c).length} lessons`, `${num(pct)}% সম্পন্ন · ${num(lessonsOf(c).length)}টি পাঠ`)}</p></div>
          <div className="scrollbar-thin mt-3 max-h-[calc(100vh-260px)] overflow-y-auto"><Outline c={c} e={e} active={active} /></div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="mb-3 flex items-center gap-2 lg:hidden">
          <Button variant="secondary" size="sm" onClick={() => setSheet(true)}><ListTree className="h-4 w-4" />{tx("Curriculum", "পাঠ্যক্রম")}</Button>
          <div className="flex-1"><ProgressBar value={pct} size="sm" label={tx("Course progress", "কোর্সের অগ্রগতি")} /></div>
          <span className="text-[12px] text-ink-500 tabular">{num(pct)}%</span>
        </div>
        <Sheet open={sheet} onOpenChange={setSheet} title={L(c.title)} widthClass="w-[320px]"><div className="p-3"><p className="px-2 pb-2 text-[14px] font-semibold text-ink-900">{L(c.title)}</p><Outline c={c} e={e} active={active} onNav={() => setSheet(false)} /></div></Sheet>
        {children({ c, e })}
      </div>
    </div>
  );
}

"use client";
import { AiEntryCard } from "@/components/academy/ai-entry";
import { LiveAlert } from "@/components/academy/live-classes";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Award, BookOpen, ClipboardCheck, Flame, GraduationCap } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Cover } from "@/components/shared/cards";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { coursePct, lessonsOf, resumeLesson } from "@/services/academy";
import { cn } from "@/lib/utils";
import { EASE, EntHero, FnFooter, Panel, Ring, ghostOnDark, useCount } from "./kit";

function Stat({ icon: Icon, label, value, tone, i }: { icon: typeof Flame; label: string; value: number; tone: string; i: number }) {
  const { num } = useI18n();
  const reduce = useReducedMotion();
  const v = useCount(value);
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06, duration: 0.5, ease: EASE }} className="flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-surface p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${tone}18`, color: tone }}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0">
        <span className="block text-[22px] leading-none font-semibold text-ink-900 tabular">{num(v)}</span>
        <span className="mt-1 block text-[12px] leading-tight text-ink-500">{label}</span>
      </span>
    </motion.div>
  );
}

/** Hero art: overall lesson progress across the learner's courses (FR-LMS-009). */
function ProgressArt({ done, total, courses }: { done: number; total: number; courses: number }) {
  const { tx, num } = useI18n();
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex items-center gap-5 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 sm:p-5">
      <Ring value={pct} size={96} stroke={9} color="#c8f169" track="rgba(255,255,255,0.1)"><span className="text-[20px] font-semibold tabular">{num(pct)}%</span></Ring>
      <div>
        <p className="text-[15px] font-semibold">{tx("Overall progress", "সামগ্রিক অগ্রগতি")}</p>
        <p className="mt-1 text-[12.5px] text-white/60">{tx(`${done} of ${total} lessons done across ${courses} courses`, `${num(courses)}টি কোর্সে ${num(total)}টির মধ্যে ${num(done)}টি পাঠ সম্পন্ন`)}</p>
      </div>
    </div>
  );
}

/** D05 Learner dashboard: enrolment, learning, assessments, certificates, progress. */
export function LearnDashboard() {
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  if (!user) return null;
  const enr = st.enrollments.filter((e) => e.userId === user.id && e.status !== "withdrawn");
  const subs = st.submissions.filter((s) => s.userId === user.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const certs = st.certificates.filter((c) => c.userId === user.id && c.status === "valid");
  const lessonsDone = enr.reduce((a, e) => a + e.completedLessons.length, 0);
  const active = enr.filter((e) => e.status === "active");
  const cur = active[0];
  const cc = cur && st.courses.find((c) => c.id === cur.courseId);
  const nxt = cc && cur ? resumeLesson(cc, cur.completedLessons) : undefined;
  const totalLessons = enr.reduce((a, e) => { const c = st.courses.find((x) => x.id === e.courseId); return a + (c ? lessonsOf(c).length : 0); }, 0);

  return (
    <div>
      <LiveAlert userId={user!.id} className="mb-4" />
      <EntHero
        eyebrow={<><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold text-white/80">D05</span> {tx("Learning dashboard", "শিক্ষা ড্যাশবোর্ড")}</>}
        title={tx("Your learning", "আপনার শেখা")}
        sub={tx("Ten minutes a day is enough to finish a course in a month.", "দিনে দশ মিনিট শিখলেই এক মাসে একটি কোর্স শেষ।")}
        actions={<>
          {cc && nxt ? <Link href={`/app/learn/${cc.id}/${nxt.id}`}><Button variant="lime">{tx("Continue", "চালিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button></Link> : <Link href="/programmes"><Button variant="lime">{tx("Find a course", "কোর্স খুঁজুন")}</Button></Link>}
          <Link href="/app/learn"><Button variant="ghost" className={ghostOnDark}><BookOpen className="h-4 w-4" />{tx("My courses", "আমার কোর্স")}</Button></Link>
        </>}
        art={<ProgressArt done={lessonsDone} total={totalLessons} courses={enr.length} />}
      />

      <AiEntryCard context="learn-dashboard" />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat i={0} icon={GraduationCap} label={tx("Courses in progress", "চলমান কোর্স")} value={active.length} tone="#3c4aa8" />
        <Stat i={1} icon={BookOpen} label={tx("Lessons finished", "সম্পন্ন পাঠ")} value={lessonsDone} tone="#1d7a65" />
        <Stat i={2} icon={ClipboardCheck} label={tx("Work submitted", "জমা দেওয়া কাজ")} value={subs.length} tone="#b04a1e" />
        <Stat i={3} icon={Award} label={tx("Certificates", "সনদ")} value={certs.length} tone="#c27a12" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Panel icon="book" tone="#3c4aa8" title={tx("Your courses", "আপনার কোর্স")} action={<Link href="/app/learn" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All", "সব")}</Link>}>
          <ul className="space-y-3">
            {enr.map((e, i) => {
              const c = st.courses.find((x) => x.id === e.courseId)!;
              const pct = coursePct(c, e.completedLessons);
              const total = lessonsOf(c).length;
              const n = resumeLesson(c, e.completedLessons);
              return (
                <motion.li key={e.id} initial={reduce ? false : { opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                  <Link href={`/app/learn/${c.id}/${n.id}`} className="group flex items-center gap-4 rounded-2xl border border-black/[0.05] p-3 transition hover:border-academy-600/30 hover:bg-ink-50/40">
                    <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl"><div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.06]"><Cover hue={c.hue} photoId={c.id} width={160} className="h-full w-full" /></div></div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[14px] font-semibold text-ink-900">{L(c.title)}</p>
                      <p className="mt-0.5 text-[12px] text-ink-500">{pct === 100 ? tx("Finished", "সম্পন্ন") : tx(`${total - e.completedLessons.length} lessons left`, `আর ${num(total - e.completedLessons.length)}টি পাঠ`)}</p>
                    </div>
                    <Ring value={pct} size={52} stroke={5} color={pct === 100 ? "#16794a" : "#3c4aa8"}><span className="text-[11px] font-semibold text-ink-900 tabular">{num(pct)}%</span></Ring>
                  </Link>
                </motion.li>
              );
            })}
            {enr.length === 0 && <li className="py-6 text-center text-[13px] text-ink-500">{tx("You haven't joined a course yet.", "এখনো কোনো কোর্সে যোগ দেননি।")} <Link href="/programmes" className="font-semibold text-brand-700">{tx("Browse courses", "কোর্স দেখুন")}</Link></li>}
          </ul>
        </Panel>

        <Panel delay={0.06} icon="check" tone="#3c4aa8" title={tx("Marked work", "মূল্যায়িত কাজ")}>
          <ul className="divide-y divide-line">
            {subs.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5 text-[13px]">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[12px] font-semibold tabular", s.score !== undefined ? "bg-[#eefaf4] text-[#16794a]" : "bg-ink-50 text-ink-400")}>{s.score !== undefined ? num(s.score) : "–"}</span>
                <span className="min-w-0 flex-1 truncate text-ink-800">{s.kind === "capstone" ? tx("Capstone", "ক্যাপস্টোন") : L(st.courses.find((c) => c.id === s.courseId)?.modules.flatMap((m) => m.lessons).find((l) => l.id === s.lessonId)?.title)}</span>
                <StatusBadge status={s.status} />
              </li>
            ))}
            {subs.length === 0 && <li className="py-6 text-center text-[13px] text-ink-500">{tx("Nothing submitted yet", "এখনো কিছু জমা দেননি")}</li>}
          </ul>
        </Panel>
      </div>
      <FnFooter id="D05" />
    </div>
  );
}

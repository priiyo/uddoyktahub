"use client";
import { LiveAlert } from "@/components/academy/live-classes";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Award, BookOpen, ClipboardCheck, Flame, GraduationCap, Lock, Target, Trophy } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Cover } from "@/components/shared/cards";
import { BarChart } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { coursePct, lessonsOf, resumeLesson } from "@/services/academy";
import { streakOf } from "@/app/app/learn/streak";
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

/** Seven day dots that fill in one by one; today pulses. */
function WeekStrip({ days, streak, mins }: { days: { k: string; m: number; d: Date }[]; streak: number; mins: number }) {
  const { tx, num, lang } = useI18n();
  const reduce = useReducedMotion();
  const m = useCount(mins);
  const week = days.slice(-7);
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] text-white/55"><Flame className="h-3.5 w-3.5 text-[#ffab7a]" />{tx("Streak", "ধারা")}</p>
          <p className="mt-1 text-[28px] leading-none font-semibold tabular">{num(streak)} <span className="text-[14px] font-normal text-white/60">{tx("days", "দিন")}</span></p>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-white/55">{tx("This week", "এই সপ্তাহে")}</p>
          <p className="mt-1 text-[20px] leading-none font-semibold text-lime-300 tabular">{num(m)} <span className="text-[12px] font-normal text-white/60">{tx("min", "মিনিট")}</span></p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {week.map((d, i) => {
          const on = d.m > 0;
          const today = i === week.length - 1;
          return (
            <div key={d.k} className="flex flex-col items-center gap-1.5">
              <motion.span initial={reduce ? false : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.08, type: "spring", stiffness: 380, damping: 16 }} className={cn("relative flex h-14 w-full max-w-[22px] items-end overflow-hidden rounded-md", on ? "bg-white/10" : "bg-white/[0.04] ring-1 ring-white/10")}>
                {on && <motion.span className="w-full rounded-md bg-lime-300" initial={{ height: reduce ? `${Math.min(100, (d.m / 45) * 100)}%` : 0 }} animate={{ height: `${Math.max(25, Math.min(100, (d.m / 45) * 100))}%` }} transition={{ delay: 0.5 + i * 0.08, duration: 0.6, ease: EASE }} />}
                {today && !reduce && <span className="absolute inset-0 animate-pulse rounded-md ring-2 ring-lime-300/60" />}
              </motion.span>
              <span className={cn("text-[10.5px]", today ? "font-semibold text-white" : "text-white/45")}>{d.d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "narrow" })}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** D05 Learner dashboard: enrolment, learning, assessments, certificates, progress. */
export function LearnDashboard() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  if (!user) return null;
  const enr = st.enrollments.filter((e) => e.userId === user.id && e.status !== "withdrawn");
  const log = st.learningLog.filter((l) => l.userId === user.id);
  const streak = streakOf(log);
  const subs = st.submissions.filter((s) => s.userId === user.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const certs = st.certificates.filter((c) => c.userId === user.id && c.status === "valid");
  const lessonsDone = enr.reduce((a, e) => a + e.completedLessons.length, 0);
  const days = Array.from({ length: 35 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (34 - i)); const k = d.toISOString().slice(0, 10); return { k, m: log.find((l) => l.day === k)?.minutes ?? 0, d }; });
  const weeks = Array.from({ length: 5 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const weekMins = weeks.map((w) => w.reduce((a, x) => a + x.m, 0));
  const active = enr.filter((e) => e.status === "active");
  const cur = active[0];
  const cc = cur && st.courses.find((c) => c.id === cur.courseId);
  const nxt = cc && cur ? resumeLesson(cc, cur.completedLessons) : undefined;
  const badges = [
    { icon: Flame, t: tx("7-day streak", "৭ দিনের ধারা"), ok: streak >= 7 },
    { icon: BookOpen, t: tx("10 lessons", "১০টি পাঠ"), ok: lessonsDone >= 10 },
    { icon: Award, t: tx("First certificate", "প্রথম সনদ"), ok: certs.length > 0 },
    { icon: ClipboardCheck, t: tx("First graded work", "প্রথম মূল্যায়িত কাজ"), ok: subs.some((s) => s.status === "graded") },
    { icon: Target, t: tx("Capstone sent", "ক্যাপস্টোন জমা"), ok: subs.some((s) => s.kind === "capstone") },
    { icon: Trophy, t: tx("Course finished", "কোর্স সম্পন্ন"), ok: enr.some((e) => e.status === "completed") },
  ];

  return (
    <div>
      <LiveAlert userId={user!.id} className="mb-4" />
      <EntHero
        eyebrow={<><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold text-white/80">D05</span> {tx("Learning dashboard", "শিক্ষা ড্যাশবোর্ড")}</>}
        title={tx("Your learning", "আপনার শেখা")}
        sub={streak > 0 ? tx(`You've learned ${streak} days in a row. Ten minutes today keeps it going.`, `টানা ${num(streak)} দিন শিখছেন। আজ দশ মিনিট শিখলেই ধারা চলবে।`) : tx("Ten minutes a day is enough to finish a course in a month.", "দিনে দশ মিনিট শিখলেই এক মাসে একটি কোর্স শেষ।")}
        actions={<>
          {cc && nxt ? <Link href={`/app/learn/${cc.id}/${nxt.id}`}><Button variant="lime">{tx("Continue", "চালিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button></Link> : <Link href="/programmes"><Button variant="lime">{tx("Find a course", "কোর্স খুঁজুন")}</Button></Link>}
          <Link href="/app/learn"><Button variant="ghost" className={ghostOnDark}><BookOpen className="h-4 w-4" />{tx("My courses", "আমার কোর্স")}</Button></Link>
        </>}
        art={<WeekStrip days={days} streak={streak} mins={weekMins[4]} />}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat i={0} icon={GraduationCap} label={tx("Courses in progress", "চলমান কোর্স")} value={active.length} tone="#3c4aa8" />
        <Stat i={1} icon={BookOpen} label={tx("Lessons finished", "সম্পন্ন পাঠ")} value={lessonsDone} tone="#1d7a65" />
        <Stat i={2} icon={ClipboardCheck} label={tx("Work submitted", "জমা দেওয়া কাজ")} value={subs.length} tone="#b04a1e" />
        <Stat i={3} icon={Award} label={tx("Certificates", "সনদ")} value={certs.length} tone="#c27a12" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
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
                    <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl"><div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.06]"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={160} className="h-full w-full" /></div></div>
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

        <Panel delay={0.06} icon="flag" tone="#c27a12" title={tx("Badges", "ব্যাজ")} sub={tx(`${badges.filter((b) => b.ok).length} of ${badges.length} earned`, `${num(badges.length)}টির মধ্যে ${num(badges.filter((b) => b.ok).length)}টি অর্জিত`)}>
          <div className="grid grid-cols-3 gap-3">
            {badges.map((b, i) => (
              <motion.div key={b.t} initial={reduce ? false : { opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 300, damping: 16 }} whileHover={reduce || !b.ok ? undefined : { rotate: [0, -8, 8, 0], transition: { duration: 0.5 } }} className="flex flex-col items-center text-center">
                <span className={cn("relative flex h-12 w-12 items-center justify-center rounded-2xl", b.ok ? "bg-night-900 text-lime-300 shadow-[0_10px_20px_-10px_rgba(16,48,42,0.6)]" : "bg-ink-100 text-ink-300")}>
                  <b.icon className="h-5 w-5" />
                  {!b.ok && <Lock className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-surface p-0.5 text-ink-400" />}
                </span>
                <span className={cn("mt-1.5 text-[11px] leading-tight", b.ok ? "font-medium text-ink-800" : "text-ink-400")}>{b.t}</span>
              </motion.div>
            ))}
          </div>
        </Panel>

        <Panel icon="clock" tone="#3c4aa8" title={tx("Time spent learning", "শেখার সময়")} sub={tx("Last 5 weeks, minutes", "শেষ ৫ সপ্তাহ, মিনিট")}>
          <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
            <div>
              <div className="grid grid-flow-col grid-rows-7 gap-1.5" role="img" aria-label={tx("Daily activity", "দৈনিক কার্যকলাপ")}>
                {days.map((d, i) => (
                  <motion.span key={d.k} title={`${date(d.d)} · ${d.m} min`} initial={reduce ? false : { scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.012, type: "spring", stiffness: 400, damping: 20 }} className={cn("h-4 w-4 rounded-[4px]", d.m === 0 ? "bg-ink-100" : d.m < 20 ? "bg-[#cfe9df]" : d.m < 35 ? "bg-[#6fc3a3]" : "bg-[#1d7a65]")} />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-400">{tx("Less", "কম")}<span className="h-3 w-3 rounded-[3px] bg-ink-100" /><span className="h-3 w-3 rounded-[3px] bg-[#cfe9df]" /><span className="h-3 w-3 rounded-[3px] bg-[#6fc3a3]" /><span className="h-3 w-3 rounded-[3px] bg-[#1d7a65]" />{tx("More", "বেশি")}</div>
            </div>
            <BarChart height={170} labels={weeks.map((w) => date(w[0].d, "short"))} series={[{ name: tx("Minutes", "মিনিট"), values: weekMins, color: "#1d7a65" }]} format={(n) => num(n)} />
          </div>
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

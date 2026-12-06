"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Award, BookOpen, ClipboardCheck, Flame, GraduationCap, Medal, Sparkles, Target, Trophy } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader } from "@/components/shared/dashboard";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { BarChart } from "@/components/charts";
import { ProgressBar } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { coursePct, lessonsOf } from "@/services/academy";
import { streakOf } from "../streak";
import { cn } from "@/lib/utils";

/** D05 Learner dashboard: enrolment, learning, assessments, certificates, progress. */
export default function LearnerDashboard() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const enr = st.enrollments.filter((e) => e.userId === user.id && e.status !== "withdrawn");
  const log = st.learningLog.filter((l) => l.userId === user.id);
  const streak = streakOf(log);
  const subs = st.submissions.filter((s) => s.userId === user.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const certs = st.certificates.filter((c) => c.userId === user.id && c.status === "valid");
  const lessonsDone = enr.reduce((a, e) => a + e.completedLessons.length, 0);
  // last 35 days grid
  const days = Array.from({ length: 35 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (34 - i)); const k = d.toISOString().slice(0, 10); return { k, m: log.find((l) => l.day === k)?.minutes ?? 0, d }; });
  const weeks = Array.from({ length: 5 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const weekMins = weeks.map((w) => w.reduce((a, x) => a + x.m, 0));
  const badges = [
    { icon: Flame, t: tx("7-day streak", "৭ দিনের ধারা"), ok: streak >= 7 },
    { icon: BookOpen, t: tx("10 lessons", "১০টি পাঠ"), ok: lessonsDone >= 10 },
    { icon: Award, t: tx("First certificate", "প্রথম সনদ"), ok: certs.length > 0 },
    { icon: ClipboardCheck, t: tx("First graded work", "প্রথম মূল্যায়িত কাজ"), ok: subs.some((s) => s.status === "graded") },
    { icon: Target, t: tx("Capstone submitted", "ক্যাপস্টোন জমা"), ok: subs.some((s) => s.kind === "capstone") },
    { icon: Trophy, t: tx("Course completed", "কোর্স সম্পন্ন"), ok: enr.some((e) => e.status === "completed") },
  ];
  return (
    <div>
      <DashHeader id="D05" title={tx("Your learning", "আপনার শিক্ষা")} subtitle={tx("Keep your streak alive. Small daily progress adds up.", "ধারা বজায় রাখুন। প্রতিদিনের ছোট অগ্রগতি অনেক বড় হয়।")} actions={<Link href="/app/learn"><Button>{tx("Continue learning", "শেখা চালিয়ে যান")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={tx("Day streak", "দিনের ধারা")} value={streak} format={num} icon={<Flame />} tone="#cc8622" hint={tx("days in a row", "টানা দিন")} />
        <StatCard label={tx("Active enrolments", "সক্রিয় ভর্তি")} value={enr.filter((e) => e.status === "active").length} format={num} icon={<GraduationCap />} />
        <StatCard label={tx("Lessons completed", "সম্পন্ন পাঠ")} value={lessonsDone} format={num} icon={<BookOpen />} tone="#2563a8" spark={weekMins} />
        <StatCard label={tx("Certificates", "সনদ")} value={certs.length} format={num} icon={<Award />} tone="#6b4ab0" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Learning activity", "শেখার কার্যকলাপ")} subtitle={tx("Last 5 weeks", "শেষ ৫ সপ্তাহ")} />
          <CardBody className="grid gap-6 md:grid-cols-[auto_1fr]">
            <div>
              <div className="grid grid-flow-col grid-rows-7 gap-1.5" role="img" aria-label={tx("Daily activity heatmap", "দৈনিক কার্যকলাপের হিটম্যাপ")}>
                {days.map((d, i) => (
                  <motion.span key={d.k} title={`${date(d.d)} · ${d.m} min`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.012, type: "spring", stiffness: 400, damping: 20 }} className={cn("h-4 w-4 rounded-[4px]", d.m === 0 ? "bg-ink-100" : d.m < 20 ? "bg-brand-200" : d.m < 35 ? "bg-brand-400" : "bg-brand-600")} />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-400">{tx("Less", "কম")}<span className="h-3 w-3 rounded-[3px] bg-ink-100" /><span className="h-3 w-3 rounded-[3px] bg-brand-200" /><span className="h-3 w-3 rounded-[3px] bg-brand-400" /><span className="h-3 w-3 rounded-[3px] bg-brand-600" />{tx("More", "বেশি")}</div>
            </div>
            <BarChart height={180} labels={weeks.map((w) => date(w[0].d, "short"))} series={[{ name: tx("Minutes", "মিনিট"), values: weekMins, color: "#1d7a65" }]} format={(n) => num(n)} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={tx("Achievements", "অর্জন")} />
          <CardBody>
            <div className="grid grid-cols-3 gap-3">
              {badges.map((b, i) => (
                <motion.div key={b.t} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.07, type: "spring", stiffness: 300, damping: 16 }} className="flex flex-col items-center text-center">
                  <span className={cn("flex h-12 w-12 items-center justify-center rounded-full", b.ok ? "bg-gradient-to-br from-gold-300 to-gold-500 text-white shadow-raised" : "bg-ink-100 text-ink-300")}><b.icon className="h-5 w-5" /></span>
                  <span className={cn("mt-1.5 text-[11px] leading-tight", b.ok ? "font-medium text-ink-800" : "text-ink-400")}>{b.t}</span>
                </motion.div>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Course progress", "কোর্সের অগ্রগতি")} />
          <CardBody>
            <ul className="space-y-4">
              {enr.map((e) => {
                const c = st.courses.find((x) => x.id === e.courseId)!;
                const pct = coursePct(c, e.completedLessons);
                const total = lessonsOf(c).length;
                return (
                  <li key={e.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-[13.5px]">
                      <Link href={`/app/learn/${c.id}/${e.lastLessonId ?? lessonsOf(c)[0].id}`} className="truncate font-medium hover:text-brand-700">{L(c.title)}</Link>
                      <span className="flex shrink-0 items-center gap-2 text-[12px] text-ink-500">{num(e.completedLessons.length)}/{num(total)}{pct === 100 && <Medal className="h-4 w-4 text-gold-500" />}</span>
                    </div>
                    <ProgressBar value={pct} tone={pct === 100 ? "success" : "brand"} />
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={tx("Assessments", "মূল্যায়ন")} />
          <ul className="divide-y divide-line">
            {subs.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                <Sparkles className="h-4 w-4 text-ink-300" />
                <span className="min-w-0 flex-1 truncate">{L(st.courses.find((c) => c.id === s.courseId)?.modules.flatMap((m) => m.lessons).find((l) => l.id === s.lessonId)?.title)}</span>
                {s.score !== undefined && <span className="font-semibold tabular">{num(s.score)}</span>}
                <StatusBadge status={s.status} />
              </li>
            ))}
            {subs.length === 0 && <li className="px-5 py-6 text-center text-[13px] text-ink-500">{tx("No submissions yet", "এখনো কোনো জমা নেই")}</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookOpen, ClipboardList, Star } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { LiveClassesPanel } from "@/components/academy/live-classes";
import { attendanceRate, coursePct } from "@/services/academy";
import { EntHero, Panel, Ring, FnFooter, ghostOnDark, EASE } from "@/components/ent/kit";

const HUES = ["#0f5c4d", "#3c4aa8", "#b04a1e", "#7a3670", "#1d7340", "#c27a12"];
const ini = (n: string) => n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();

/** D04 Trainer / Mentor dashboard: courses, sessions (C), attendance, assignments, mentees. */
export function TrainerHome() {
  const { tx, L, num, dec, dateTime, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  if (!user) return null;
  const myCohorts = st.cohorts.filter((c) => c.trainerId === user.id);
  const myCourses = st.courses.filter((c) => c.trainerId === user.id);
  const learners = st.enrollments.filter((e) => myCohorts.some((c) => c.id === e.cohortId) && e.status !== "withdrawn");
  const queue = st.submissions.filter((s) => s.status === "submitted" && myCourses.some((c) => c.id === s.courseId));
  const att = learners.length ? Math.round(learners.reduce((a, e) => a + attendanceRate(e.attendance), 0) / learners.length) : 0;
  const fb = st.courseFeedback.filter((f) => myCourses.some((c) => c.id === f.courseId));
  const rating = myCourses.length ? myCourses.reduce((a, c) => a + c.rating, 0) / myCourses.length : 0;
  const mentor = st.mentors.find((m) => m.userId === user.id);
  const sessions = mentor ? st.mentorRequests.filter((r) => r.mentorId === mentor.id) : [];
  const upcoming = sessions.filter((r) => r.status === "accepted" && new Date(r.slot) > new Date()).sort((a, b) => a.slot.localeCompare(b.slot));
  const pending = sessions.filter((r) => r.status === "requested");
  const cohortStats = myCohorts.map((c) => {
    const es = st.enrollments.filter((e) => e.cohortId === c.id && e.status !== "withdrawn");
    const course = st.courses.find((x) => x.id === c.courseId)!;
    return { id: c.id, name: L(c.name), avg: es.length ? Math.round(es.reduce((a, e) => a + coursePct(course, e.completedLessons), 0) / es.length) : 0 };
  }).filter((c) => c.avg > 0 || myCohorts.length <= 4).slice(0, 4);
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D04</span>{tx(`Welcome back, ${user.name.split(" ")[0]}`, `স্বাগতম, ${user.nameBn.split(" ")[0]}`)}</span>}
        title={queue.length ? tx(`${queue.length} submission${queue.length === 1 ? "" : "s"} waiting for you`, `${num(queue.length)}টি জমা আপনার অপেক্ষায়`) : tx("Marking is all done", "সব মূল্যায়ন শেষ")}
        sub={tx(`${learners.filter((e) => e.status === "active").length} active learners in ${myCohorts.length} cohorts. Attendance ${att}%, rating ${rating.toFixed(1)}.`, `${num(myCohorts.length)}টি ব্যাচে ${num(learners.filter((e) => e.status === "active").length)} জন সক্রিয় শিক্ষার্থী। উপস্থিতি ${num(att)}%, রেটিং ${dec(rating, 1)}।`)}
        actions={<><Link href="/app/train/marking"><Button variant="lime"><ClipboardList className="h-4 w-4" />{tx("Start marking", "মূল্যায়ন শুরু")}</Button></Link><Link href="/app/content"><Button variant="ghost" className={ghostOnDark}><BookOpen className="h-4 w-4" />{tx("Edit courses", "কোর্স সম্পাদনা")}</Button></Link></>}
        art={
          <div className="ml-auto max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center justify-between"><p className="text-[11.5px] text-white/55">{tx("Cohort progress", "ব্যাচের অগ্রগতি")}</p><p className="flex items-center gap-1 text-[12.5px] text-white/80"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{dec(rating, 1)}{fb.length > 0 && <span className="text-white/50"> · {tx(`${fb.length} review${fb.length === 1 ? "" : "s"}`, `${num(fb.length)}টি মতামত`)}</span>}</p></div>
            <ul className="mt-3 space-y-2.5">
              {cohortStats.map((c, i) => (
                <li key={c.id}>
                  <div className="flex justify-between text-[11.5px]"><span className="truncate text-white/75">{c.name}</span><span className="tabular text-white/90">{num(c.avg)}%</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/10"><motion.div initial={reduce ? false : { width: 0 }} animate={{ width: `${Math.max(3, c.avg)}%` }} transition={{ delay: 0.3 + i * 0.1, duration: 0.8, ease: EASE }} className={`h-full rounded-full ${i === 0 ? "bg-lime-300" : "bg-mint-400"}`} /></div>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <div className="mb-5"><LiveClassesPanel trainerId={user.id} /></div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="users" tone="#3c4aa8" title={tx("My cohorts", "আমার ব্যাচ")} action={<Link href="/app/train/cohorts" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All cohorts", "সব ব্যাচ")}</Link>}>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {myCohorts.map((c) => {
              const es = st.enrollments.filter((e) => e.cohortId === c.id && e.status !== "withdrawn");
              const course = st.courses.find((x) => x.id === c.courseId)!;
              const avg = es.length ? Math.round(es.reduce((a, e) => a + coursePct(course, e.completedLessons), 0) / es.length) : 0;
              return (
                <li key={c.id} className="flex flex-col rounded-2xl border border-black/[0.06] p-4">
                  <div className="flex items-start gap-3">
                    <Ring value={avg} size={56} stroke={6} color="#3c4aa8" track="#e6e8f5"><span className="text-[12.5px] font-semibold tabular">{num(avg)}%</span></Ring>
                    <div className="min-w-0 flex-1"><p className="text-[13.5px] font-semibold text-ink-900">{L(c.name)}</p><p className="line-clamp-1 text-[12px] text-ink-500">{L(course.title)}</p><div className="mt-1"><StatusBadge status={c.status} /></div></div>
                  </div>
                  <p className="mt-3 text-[12px] text-ink-500">{L(c.schedule)}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex -space-x-2">{es.slice(0, 5).map((e, i) => { const u = st.users.find((x) => x.id === e.userId); return <span key={e.id} className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white" style={{ background: HUES[i % HUES.length] }}>{ini(u?.name ?? "?")}</span>; })}{es.length > 5 && <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-ink-100 text-[10px] font-semibold text-ink-600">+{es.length - 5}</span>}</span>
                    <Link href={`/app/train/cohorts/${c.id}/attendance`} className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Attendance", "উপস্থিতি")}</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <div className="min-w-0 space-y-5">
          <Panel icon="check" tone="#3c4aa8" title={tx("Marking queue", "মূল্যায়ন সারি")} delay={0.05}>
            {queue.length === 0 ? <p className="text-[13px] text-ink-500">{tx("All caught up.", "সব শেষ।")}</p> : (
              <ul className="space-y-2">
                {queue.slice(0, 5).map((s, i) => { const u = st.users.find((x) => x.id === s.userId)!; return (
                  <li key={s.id}><Link href={s.kind === "capstone" ? `/app/train/capstones/${s.id}` : `/app/train/marking?open=${s.id}`} className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#f3f7f4]">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl text-[11.5px] font-semibold text-white" style={{ background: HUES[i % HUES.length] }}>{ini(u.name)}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-ink-900">{u.name}</p><p className="text-[12px] text-ink-500">{s.kind === "capstone" ? tx("Capstone", "ক্যাপস্টোন") : tx("Assignment", "অ্যাসাইনমেন্ট")} · {rel(s.submittedAt)}</p></div>
                    <ArrowRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5" />
                  </Link></li>); })}
              </ul>
            )}
          </Panel>
          <Panel icon="cal" tone="#3c4aa8" title={tx("Mentees & sessions", "মেন্টি ও সেশন")} action={<Link href="/app/mentoring/sessions" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} delay={0.08}>
            {pending.length > 0 && <p className="mb-3 rounded-xl bg-gold-50 px-3 py-2 text-[12.5px] text-gold-700">{tx(`${pending.length} new session request(s)`, `${num(pending.length)}টি নতুন সেশন অনুরোধ`)}</p>}
            <ul className="space-y-2.5">{upcoming.slice(0, 3).map((r) => { const u = st.users.find((x) => x.id === r.menteeId)!; return <li key={r.id} className="flex items-center gap-3 text-[12.5px]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-[10.5px] font-semibold text-white">{ini(u.name)}</span><div><p className="font-semibold text-ink-900">{u.name} · {r.topic}</p><p className="text-ink-500">{dateTime(r.slot)}</p></div></li>; })}</ul>
            {upcoming.length === 0 && pending.length === 0 && <p className="text-[12.5px] text-ink-500">{tx("No upcoming sessions.", "আসন্ন কোনো সেশন নেই।")}</p>}
          </Panel>
        </div>
      </div>
      <div className="mt-5"><PlaceholderPanel status="C" title={tx("Session calendar sync", "সেশন ক্যালেন্ডার সিঙ্ক")} note={tx("Scheduling and video sessions are UI-only in the prototype (App F 'sessions' = C).", "সময়সূচি ও ভিডিও সেশন প্রোটোটাইপে শুধু UI (App F 'sessions' = C)।")} /></div>
      <FnFooter id="D04" />
    </div>
  );
}

"use client";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, ClipboardList, Star, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/status";
import { BarChart } from "@/components/charts";
import { EmptyState } from "@/components/ui/empty";
import { attendanceRate, coursePct } from "@/services/academy";

/** D04 Trainer / Mentor dashboard: courses, sessions (C), attendance, assignments, mentees. */
export default function TrainerHome() {
  const { tx, L, num, pct, dateTime, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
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
  const weeks = ["W1", "W2", "W3", "W4", "W5", "W6"];
  const subsByWeek = weeks.map((_, i) => st.submissions.filter((s) => myCourses.some((c) => c.id === s.courseId) && Math.floor((Date.now() - new Date(s.submittedAt).getTime()) / (7 * 864e5)) === 5 - i).length);
  return (
    <div>
      <DashHeader id="D04" title={tx(`Welcome back, ${user.name.split(" ")[0]}`, `স্বাগতম, ${user.nameBn.split(" ")[0]}`)} subtitle={tx("Your cohorts, marking and mentees at a glance.", "আপনার ব্যাচ, মূল্যায়ন ও মেন্টি এক নজরে।")}
        actions={<><Link href="/app/content"><Button variant="secondary"><BookOpen className="h-4 w-4" />{tx("Edit courses", "কোর্স সম্পাদনা")}</Button></Link><Link href="/app/train/marking"><Button><ClipboardList className="h-4 w-4" />{tx(`Mark ${queue.length} submissions`, `${num(queue.length)}টি মূল্যায়ন করুন`)}</Button></Link></>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Active learners", "সক্রিয় শিক্ষার্থী")} value={learners.filter((e) => e.status === "active").length} format={num} icon={<Users />} />
        <StatCard label={tx("Waiting to be marked", "মূল্যায়নের অপেক্ষায়")} value={queue.length} format={num} icon={<ClipboardList />} tone="#9a5b00" />
        <StatCard label={tx("Attendance rate", "উপস্থিতির হার")} value={att} format={(n) => pct(n)} icon={<CalendarCheck />} tone="#2563a8" />
        <StatCard label={tx("Average course rating", "গড় কোর্স রেটিং")} value={Math.round(rating * 10) / 10} format={(n) => n.toFixed(1)} icon={<Star />} tone="#e8a33d" hint={tx(`${fb.length} new reviews`, `${num(fb.length)}টি নতুন মতামত`)} />
      </Stagger>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("My cohorts", "আমার ব্যাচ")} action={<Link href="/app/train/cohorts" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("All cohorts", "সব ব্যাচ")}</Link>} />
          <ul className="divide-y divide-line">
            {myCohorts.map((c) => {
              const es = st.enrollments.filter((e) => e.cohortId === c.id && e.status !== "withdrawn");
              const course = st.courses.find((x) => x.id === c.courseId)!;
              const avg = es.length ? Math.round(es.reduce((a, e) => a + coursePct(course, e.completedLessons), 0) / es.length) : 0;
              return (
                <li key={c.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1"><p className="font-medium text-ink-900">{L(c.name)}</p><p className="text-[12.5px] text-ink-500">{L(course.title)} · {L(c.schedule)}</p></div>
                  <div className="w-40"><ProgressBar value={avg} size="sm" label={tx("Average progress", "গড় অগ্রগতি")} /><p className="mt-1 text-[11.5px] text-ink-500 tabular">{tx(`${es.length} learners · ${avg}% avg`, `${num(es.length)} জন · গড় ${num(avg)}%`)}</p></div>
                  <StatusBadge status={c.status} />
                  <Link href={`/app/train/cohorts/${c.id}/attendance`}><Button size="sm" variant="secondary">{tx("Attendance", "উপস্থিতি")}</Button></Link>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <CardHeader title={tx("Marking queue", "মূল্যায়ন সারি")} />
          {queue.length === 0 ? <EmptyState compact kind="inbox" title={tx("All caught up", "সব শেষ")} /> : (
            <ul className="divide-y divide-line">
              {queue.slice(0, 5).map((s) => {
                const u = st.users.find((x) => x.id === s.userId)!;
                return (
                  <li key={s.id}><Link href={s.kind === "capstone" ? `/app/train/capstones/${s.id}` : `/app/train/marking?open=${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60">
                    <Avatar name={u.name} hue={u.avatarHue} size={30} />
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium text-ink-900">{u.name}</p><p className="text-[12px] text-ink-500">{s.kind === "capstone" ? tx("Capstone", "ক্যাপস্টোন") : tx("Assignment", "অ্যাসাইনমেন্ট")} · {rel(s.submittedAt)}</p></div>
                    <ArrowRight className="h-4 w-4 text-ink-300" />
                  </Link></li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5">
          <p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Submissions received, last 6 weeks", "গত ৬ সপ্তাহে জমা")}</p>
          <BarChart labels={weeks.map((w, i) => tx(`W${i + 1}`, `স${num(i + 1)}`))} series={[{ name: tx("Submissions", "জমা"), values: subsByWeek, color: "#0f5c4d" }]} height={180} format={num} />
        </Card>
        <Card>
          <CardHeader title={tx("Mentees & sessions", "মেন্টি ও সেশন")} action={<Link href="/app/mentoring/sessions" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} />
          <div className="space-y-3 px-5 pb-5">
            {pending.length > 0 && <p className="rounded-md bg-gold-50 px-3 py-2 text-[12.5px] text-gold-700">{tx(`${pending.length} new session request(s)`, `${num(pending.length)}টি নতুন সেশন অনুরোধ`)}</p>}
            {upcoming.slice(0, 3).map((r) => { const u = st.users.find((x) => x.id === r.menteeId)!; return <div key={r.id} className="flex items-center gap-3"><Avatar name={u.name} hue={u.avatarHue} size={28} /><div className="text-[12.5px]"><p className="font-medium text-ink-900">{u.name} · {r.topic}</p><p className="text-ink-500">{dateTime(r.slot)}</p></div></div>; })}
            {upcoming.length === 0 && pending.length === 0 && <p className="text-[12.5px] text-ink-500">{tx("No upcoming sessions.", "আসন্ন কোনো সেশন নেই।")}</p>}
            <PlaceholderPanel status="C" title={tx("Session calendar sync", "সেশন ক্যালেন্ডার সিঙ্ক")} note={tx("Scheduling and video sessions are UI-only in the prototype (App F 'sessions' = C).", "সময়সূচি ও ভিডিও সেশন প্রোটোটাইপে শুধু UI (App F 'sessions' = C)।")} />
          </div>
        </Card>
      </div>
    </div>
  );
}

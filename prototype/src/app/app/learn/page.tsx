"use client";
import Link from "next/link";
import { Compass, Flame } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { CourseCard } from "@/components/shared/cards";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Tabs } from "@/components/ui/tabs";
import { useState } from "react";
import { coursePct, lessonsOf } from "@/services/academy";
import { streakOf } from "./streak";

/** L-01 My learning (FR-LMS-006/009). */
export default function MyLearning() {
  const { tx, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"active" | "completed" | "waitlist">("active");
  if (!user) return null;
  const mine = st.enrollments.filter((e) => e.userId === user.id && e.status !== "withdrawn");
  const view = mine.filter((e) => e.status === tab);
  const streak = streakOf(st.learningLog.filter((l) => l.userId === user.id));
  return (
    <div>
      <PageHeader title={tx("My courses", "আমার কোর্স")} subtitle={tx("Pick up where you left off.", "যেখানে থেমেছিলেন সেখান থেকে শুরু করুন।")} actions={<><span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-gold-200 bg-gold-50 px-3 text-[13px] font-semibold text-gold-700"><Flame className="h-4 w-4" />{tx(`${streak}-day streak`, `${num(streak)} দিনের ধারা`)}</span><Link href="/programmes"><Button variant="secondary"><Compass className="h-4 w-4" />{tx("Browse catalogue", "ক্যাটালগ দেখুন")}</Button></Link></>} />
      <Tabs id="learn" value={tab} onChange={setTab} tabs={[{ value: "active", label: tx("In progress", "চলমান"), count: mine.filter((e) => e.status === "active").length }, { value: "completed", label: tx("Completed", "সম্পন্ন"), count: mine.filter((e) => e.status === "completed").length }, { value: "waitlist", label: tx("Waitlist", "অপেক্ষা তালিকা"), count: mine.filter((e) => e.status === "waitlist").length }]} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {view.map((e) => {
          const c = st.courses.find((x) => x.id === e.courseId)!;
          const next = lessonsOf(c).find((l) => !e.completedLessons.includes(l.id)) ?? lessonsOf(c)[0];
          return <CourseCard key={e.id} c={c} progress={coursePct(c, e.completedLessons)} href={`/app/learn/${c.id}/${e.lastLessonId && e.status !== "completed" ? next.id : next.id}`} />;
        })}
      </div>
      {view.length === 0 && <Card className="mt-5"><EmptyState kind="growth" title={tx("No courses here", "এখানে কোনো কোর্স নেই")} action={<Link href="/programmes"><Button size="sm">{tx("Find a course", "কোর্স খুঁজুন")}</Button></Link>} /></Card>}
    </div>
  );
}

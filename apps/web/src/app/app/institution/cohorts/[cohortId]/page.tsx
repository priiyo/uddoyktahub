"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, BadgeCheck, CalendarCheck, Store, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { CohortModeTag, useVenue } from "@/components/academy/cohort-mode";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canSeeCohort } from "@/lib/access";
import { SwitchToOrg } from "@/components/shared/switch-to-org";
import { useSession } from "@/hooks/use-session";
import { BarChart } from "@/components/charts";
import { programmeMetrics } from "@/services/outcomes";
import { attendanceRate, coursePct } from "@/services/academy";
import { cohortHeadcount } from "@/lib/cohort";

/** L-32 Cohort overview for sponsors (FR-LMS-004/005, FR-ANL-002). */
export default function CohortOverview() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const { tx, L, num, pct, date } = useI18n();
  const venue = useVenue();
  const st = useApp();
  const { user, role, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const c = st.cohorts.find((x) => x.id === cohortId);
  if (!c) return <EmptyState title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} />;
  if (!canSeeCohort(st, cohortId, who)) return <EmptyState kind="lock" title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} body={tx("This cohort belongs to another organization or trainer. Switch workspace if it is yours.", "এই ব্যাচ অন্য প্রতিষ্ঠান বা প্রশিক্ষকের। আপনার হলে ওয়ার্কস্পেস বদলান।")} action={<SwitchToOrg orgId={st.cohorts.find((x) => x.id === cohortId)?.orgId} roles={["INS"]} />} />;
  const course = st.courses.find((x) => x.id === c.courseId)!;
  const p = st.programmes.find((x) => x.id === c.programmeId);
  const all = programmeMetrics(st, [c.programmeId]);
  const ens = all.ens.filter((e) => e.cohortId === c.id);
  const trainer = st.users.find((u) => u.id === c.trainerId);
  const buckets = [0, 25, 50, 75, 100];
  const dist = buckets.slice(0, -1).map((b, i) => ens.filter((e) => { const v = coursePct(course, e.completedLessons); return v >= b && (i === 3 ? v <= 100 : v < buckets[i + 1]); }).length);
  const sellers = ens.filter((e) => st.listings.some((l) => l.sellerId === e.userId && l.status === "published")).length;
  const first = ens.filter((e) => all.sellerOrders.some((o) => o.sellerId === e.userId)).length;
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Programmes", "কর্মসূচি"), href: "/app/institution/programmes" }, { label: p ? L(p.name) : "" }, { label: L(c.name) }]} title={L(c.name)} meta={<StatusBadge status={c.status} />}
        actions={<Link href={`/app/institution/cohorts/${c.id}/learners`}><Button><Users className="h-4 w-4" />{tx("Learners", "শিক্ষার্থী")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Enrolled", "নিবন্ধিত")} value={cohortHeadcount(c, st.enrollments)} format={num} hint={tx(`of ${c.capacity} seats`, `${num(c.capacity)} আসনের`)} icon={<Users />} />
        <StatCard label={tx("Attendance", "উপস্থিতি")} value={ens.length ? Math.round(ens.reduce((a, e) => a + attendanceRate(e.attendance), 0) / ens.length) : 0} format={(n) => pct(n)} icon={<CalendarCheck />} tone="#2563a8" />
        <StatCard label={tx("Selling", "বিক্রি করছেন")} value={sellers} format={num} icon={<Store />} tone="#9a5b00" />
        <StatCard label={tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি")} value={first} format={num} icon={<BadgeCheck />} tone="#16794a" />
      </Stagger>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2"><p className="mb-3 text-[14px] font-semibold">{tx("Progress distribution", "অগ্রগতির বণ্টন")}</p><BarChart labels={["0–24%", "25–49%", "50–74%", "75–100%"]} series={[{ name: tx("Learners", "শিক্ষার্থী"), values: dist, color: "#0f5c4d" }]} height={190} format={num} /></Card>
        <Card><CardHeader title={tx("Details", "বিবরণ")} /><div className="px-5 pb-5"><KeyValue cols={1} items={[{ k: tx("Course", "কোর্স"), v: L(course.title) }, { k: tx("Trainer", "প্রশিক্ষক"), v: trainer?.name }, { k: tx("Dates", "তারিখ"), v: `${date(c.startDate)} – ${date(c.endDate)}` }, { k: tx("Schedule", "সময়সূচি"), v: L(c.schedule) }, { k: tx("Venue", "স্থান"), v: <span className="inline-flex flex-wrap items-center gap-1.5">{venue(c)}<CohortModeTag c={c} /></span> }, { k: tx("Certificates", "সনদ"), v: <span className="inline-flex items-center gap-1"><Award className="h-3.5 w-3.5 text-gold-500" />{num(st.certificates.filter((x) => ens.some((e) => e.userId === x.userId) && x.courseId === c.courseId).length)}</span> }]} /></div></Card>
      </div>
    </div>
  );
}

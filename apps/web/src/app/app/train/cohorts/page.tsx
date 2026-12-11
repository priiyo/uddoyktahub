"use client";
import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { CohortModeTag, useVenue } from "@/components/academy/cohort-mode";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/status";
import { Cover } from "@/components/shared/cards";
import { attendanceRate, coursePct } from "@/services/academy";
import { cohortHeadcount } from "@/lib/cohort";

/** Trainer cohort list (FR-LMS-004/005). */
export default function TrainerCohorts() {
  const { tx, L, num, date } = useI18n();
  const venue = useVenue();
  const { user, role } = useSession();
  const st = useApp();
  const list = st.cohorts.filter((c) => role !== "TRN" || c.trainerId === user?.id);
  return (
    <div>
      <PageHeader title={tx("My cohorts", "আমার ব্যাচ")} subtitle={tx("Cohorts you teach across programmes and sponsors.", "বিভিন্ন কর্মসূচি ও স্পনসরের যে ব্যাচগুলো আপনি পড়ান।")} />
      <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const course = st.courses.find((x) => x.id === c.courseId)!;
          const es = st.enrollments.filter((e) => e.cohortId === c.id && e.status !== "withdrawn");
          const prog = es.length ? Math.round(es.reduce((a, e) => a + coursePct(course, e.completedLessons), 0) / es.length) : 0;
          const att = es.length ? Math.round(es.reduce((a, e) => a + attendanceRate(e.attendance), 0) / es.length) : 0;
          const org = st.orgs.find((o) => o.id === c.orgId);
          return (
            <StaggerItem key={c.id}>
              <Card className="overflow-hidden transition-shadow hover:shadow-raised">
                <Cover hue={course.hue} seed={c.id.length} photoId={course.id} src={course.cover} width={400} className="h-24" />
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2"><div><p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink-900">{L(c.name)}<CohortModeTag c={c} /></p><p className="text-[12.5px] text-ink-500">{L(course.title)}</p></div><StatusBadge status={c.status} /></div>
                  <div className="space-y-1 text-[12.5px] text-ink-600">
                    <p className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-ink-400" />{date(c.startDate)} – {date(c.endDate)} · {L(c.schedule)}</p>
                    <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-ink-400" />{venue(c)}</p>
                    <p className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-ink-400" />{tx(`${cohortHeadcount(c, st.enrollments)}/${c.capacity} seats`, `${num(cohortHeadcount(c, st.enrollments))}/${num(c.capacity)} আসন`)} · {org ? L(org.name) : ""}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3"><div><p className="text-[11px] text-ink-500">{tx("Progress", "অগ্রগতি")}</p><ProgressBar value={prog} size="sm" label={tx("Progress", "অগ্রগতি")} /><p className="text-[11.5px] font-medium tabular">{num(prog)}%</p></div><div><p className="text-[11px] text-ink-500">{tx("Attendance", "উপস্থিতি")}</p><ProgressBar value={att} size="sm" tone="info" label={tx("Attendance", "উপস্থিতি")} /><p className="text-[11.5px] font-medium tabular">{num(att)}%</p></div></div>
                  <div className="flex gap-2"><Link href={`/app/train/cohorts/${c.id}/attendance`} className="flex-1"><Button size="sm" className="w-full">{tx("Take attendance", "উপস্থিতি নিন")}</Button></Link><Link href={`/app/train/marking?cohort=${c.id}`}><Button size="sm" variant="secondary">{tx("Marking", "মূল্যায়ন")}</Button></Link></div>
                </div>
              </Card>
            </StaggerItem>
          );
        })}
      </Stagger>
    </div>
  );
}

"use client";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { cohortMode } from "@/lib/cohort";
import { useHub } from "@/hooks/use-hub";
import { DISTRICTS_BN } from "@/data/seed/people";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type { Cohort, Course } from "@/data/types";

const STYLE = { offline: "bg-gold-100 text-gold-800", hybrid: "bg-academy-50 text-academy-600", online: "bg-brand-50 text-brand-700" } as const;

/** Small online / offline / hybrid tag for a batch (FR-LMS-003). */
export function CohortModeTag({ c, className }: { c: Cohort; className?: string }) {
  const { tx } = useI18n();
  const m = cohortMode(c);
  const label = m === "offline" ? tx("Offline", "অফলাইন") : m === "hybrid" ? tx("Hybrid", "হাইব্রিড") : tx("Online", "অনলাইন");
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", STYLE[m], className)}>{label}</span>;
}

/** Venue line: "venue, district" for in-person batches. */
export function useVenue() {
  const { L, lang } = useI18n();
  return (c: Cohort) => {
    const d = c.district ? (lang === "bn" ? DISTRICTS_BN[c.district] ?? c.district : c.district) : "";
    const v = L(c.venue);
    return d && !v.includes(d) ? `${v}, ${d}` : v;
  };
}

/** Compact card for an open in-person batch (Academy catalogue). Links to the course page batch list. */
export function OfflineBatchCard({ c, course, seats }: { c: Cohort; course: Course; seats: number }) {
  const { tx, L, num, date } = useI18n();
  const venue = useVenue();
  const hub = useHub();
  const left = Math.max(0, c.capacity - seats);
  return (
    <Link href={`${hub.course(course.slug)}#batches`} className="group flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 transition hover:border-brand-400 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3"><p className="text-[15px] font-semibold text-ink-900">{L(c.name)}</p><CohortModeTag c={c} className="shrink-0" /></div>
      <p className="mt-0.5 line-clamp-1 text-[12.5px] text-ink-500">{L(course.title)}</p>
      <div className="mt-3 space-y-1.5 text-[12.5px] text-ink-600">
        <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />{date(c.startDate)} · {L(c.schedule)}</p>
        <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{venue(c)}</p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-[12.5px]">
        <span className="text-ink-600">{tx(`${left} seats left`, `${num(left)}টি আসন বাকি`)}</span>
        <span className="flex items-center gap-1 font-semibold text-brand-700">{tx("Book a seat", "সিট বুক করুন")}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </Link>
  );
}

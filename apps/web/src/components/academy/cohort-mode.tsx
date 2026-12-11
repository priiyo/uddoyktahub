"use client";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { cohortMode } from "@/lib/cohort";
import { DISTRICTS_BN } from "@/data/seed/people";
import type { Cohort } from "@/data/types";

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

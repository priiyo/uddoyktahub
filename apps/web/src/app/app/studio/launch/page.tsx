"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Button } from "@/components/ui/button";
import { STEP_ICON } from "@/components/studio/visuals";
import { EASE } from "@/components/ent/kit";
import { studioChecklist } from "@/services/studio";
import { cn } from "@/lib/utils";

/** B-08 Launch checklist (FR-BIZ-005/006): a launch pad whose rocket climbs with each finished step. Criteria are a working assumption. */
export default function LaunchChecklist() {
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  return (
    <StudioShell>
      {({ w, offers }) => {
        const list = studioChecklist(w, offers);
        const done = list.filter((x) => x.done).length;
        const ready = done === list.length;
        const frac = done / list.length;
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_1fr]">
            <div className="relative overflow-hidden rounded-[24px] bg-night-900 p-6 text-white">
              <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
              <div className="relative flex h-full min-h-[300px] gap-5">
                <div className="relative w-14 shrink-0">
                  <div className="absolute top-2 bottom-12 left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-white/10" />
                  <motion.div className="absolute bottom-12 left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-gradient-to-t from-mint-400 to-lime-300" initial={reduce ? false : { height: 0 }} animate={{ height: `calc((100% - 56px) * ${frac})` }} transition={{ duration: 1.4, ease: EASE }} />
                  <motion.span className="absolute left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-2xl bg-lime-300 text-night-900 shadow-[0_10px_30px_-8px_rgba(200,241,105,0.7)]" initial={reduce ? false : { bottom: 0 }} animate={{ bottom: `calc((100% - 56px) * ${frac})` }} transition={{ duration: 1.4, ease: EASE }}>
                    <motion.span animate={reduce ? undefined : { y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}><Rocket className="h-6 w-6 -rotate-45" /></motion.span>
                  </motion.span>
                  <span className="absolute bottom-0 left-1/2 h-3 w-12 -translate-x-1/2 rounded-full bg-white/10" />
                </div>
                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-[12px] font-semibold tracking-wide text-lime-300 uppercase">{ready ? tx("Ready", "প্রস্তুত") : tx("Launch pad", "লঞ্চ প্যাড")}</p>
                    <p className="mt-1 text-[44px] leading-none font-semibold tabular">{num(done)}<span className="text-[22px] text-white/40">/{num(list.length)}</span></p>
                    <p className="mt-2 text-[14px] text-white/65">{ready ? tx("Everything is in place.", "সব প্রস্তুত।") : tx("steps done", "ধাপ সম্পন্ন")}</p>
                  </div>
                  <Link href="/app/studio/publish"><Button variant={ready ? "lime" : "secondary"} className={cn(!ready && "border-white/15 bg-white/[0.06] text-white hover:bg-white/10")}>{tx("Go to publish", "প্রকাশে যান")}<ArrowRight className="h-4 w-4" /></Button></Link>
                </div>
              </div>
            </div>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {list.map((x, i) => {
                const I = STEP_ICON[x.k] ?? Check;
                const next = !x.done && list.findIndex((y) => !y.done) === i;
                return (
                  <motion.li key={x.k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="min-w-0">
                    <Link href={x.href} className={cn("group flex h-full items-center gap-3.5 rounded-[18px] border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgba(16,24,40,0.35)]", next ? "border-studio-600 ring-1 ring-studio-600" : "border-black/[0.06]")}>
                      <span className={cn("relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", x.done ? "bg-success-50 text-success-700" : next ? "bg-studio-600 text-white" : "bg-ink-50 text-ink-400")}>
                        <I className="h-5 w-5" />
                        {x.done && <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-success-600 text-white ring-2 ring-white"><Check className="h-2.5 w-2.5" /></span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold text-ink-400">{tx("Step", "ধাপ")} {num(i + 1)}{next ? ` · ${tx("next", "পরের")}` : ""}</span>
                        <span className={cn("block text-[13.5px] leading-snug font-medium", x.done ? "text-ink-500" : "text-ink-900")}>{L(x)}</span>
                      </span>
                      {!x.done && <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />}
                    </Link>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        );
      }}
    </StudioShell>
  );
}

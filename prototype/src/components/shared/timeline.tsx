"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Timeline({ items }: { items: { title: React.ReactNode; meta?: React.ReactNode; body?: React.ReactNode; state: "done" | "current" | "upcoming" | "error" }[] }) {
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06, duration: 0.3 }} className="relative flex gap-3 pb-5 last:pb-0">
          {i < items.length - 1 && (
            <motion.span
              aria-hidden
              className={cn("absolute top-6 left-[11px] w-px origin-top", it.state === "done" ? "bg-brand-300" : "bg-line")}
              style={{ bottom: 0 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: i * 0.06 + 0.1, duration: 0.35 }}
            />
          )}
          <span
            className={cn(
              "relative z-10 mt-0.5 flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-full border-2",
              it.state === "done" && "border-brand-600 bg-brand-600 text-white",
              it.state === "current" && "border-brand-600 bg-surface",
              it.state === "upcoming" && "border-line-strong bg-surface",
              it.state === "error" && "border-danger-600 bg-danger-50",
            )}
          >
            {it.state === "done" && <Check className="h-3 w-3" strokeWidth={3} />}
            {it.state === "current" && <span className="h-2 w-2 animate-pulse rounded-full bg-brand-600" />}
            {it.state === "error" && <span className="h-2 w-2 rounded-full bg-danger-600" />}
          </span>
          <div className="min-w-0 pt-0.5">
            <div className={cn("text-[13.5px] font-medium", it.state === "upcoming" ? "text-ink-400" : "text-ink-900")}>{it.title}</div>
            {it.meta && <div className="mt-0.5 text-[12px] text-ink-500">{it.meta}</div>}
            {it.body && <div className="mt-1.5 text-[13px] text-ink-600">{it.body}</div>}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

export function Stepper({ steps, current, onStep }: { steps: string[]; current: number; onStep?: (i: number) => void }) {
  return (
    <ol className="flex w-full items-center gap-2" aria-label="Progress">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        return (
          <li key={i} className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              disabled={!onStep || i > current}
              onClick={() => onStep?.(i)}
              aria-current={state === "current" ? "step" : undefined}
              className="flex min-w-0 items-center gap-2 disabled:cursor-default"
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-colors duration-300",
                  state === "done" && "bg-brand-600 text-white",
                  state === "current" && "bg-brand-50 text-brand-700 ring-2 ring-brand-500",
                  state === "upcoming" && "bg-ink-100 text-ink-400",
                )}
              >
                {state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("hidden truncate text-[13px] font-medium lg:block", state === "upcoming" ? "text-ink-400" : "text-ink-800")}>{s}</span>
            </button>
            {i < steps.length - 1 && (
              <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                <motion.span className="absolute inset-y-0 left-0 bg-brand-500" initial={false} animate={{ width: i < current ? "100%" : "0%" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

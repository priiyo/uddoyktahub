"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function Tabs<T extends string>({ value, onChange, tabs, id, className }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: React.ReactNode; count?: number }[]; id: string; className?: string }) {
  return (
    <div role="tablist" className={cn("no-scrollbar -mb-px flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            className={cn("relative flex h-10 shrink-0 items-center gap-1.5 px-3 text-[13.5px] font-medium transition-colors", on ? "text-ink-900" : "text-ink-500 hover:text-ink-800")}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={cn("rounded-full px-1.5 py-px text-[11px] tabular", on ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-500")}>{t.count}</span>
            )}
            {on && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          </button>
        );
      })}
    </div>
  );
}

/** Content that fades/slides when the active tab changes. */
export function TabPanel({ k, children, className }: { k: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.div key={k} role="tabpanel" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

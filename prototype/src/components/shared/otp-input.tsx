"use client";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

export function OtpInput({ value, onChange, invalid, label }: { value: string; onChange: (v: string) => void; invalid?: boolean; label: string }) {
  return (
    <div className="relative" aria-label={label}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        aria-label={label}
        aria-invalid={invalid}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        maxLength={6}
      />
      <div className="grid grid-cols-6 gap-2" aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.div
            key={i}
            animate={invalid ? { x: [0, -5, 5, -3, 0] } : {}}
            transition={{ duration: 0.35 }}
            className={cn(
              "flex h-13 items-center justify-center rounded-md border bg-surface text-xl font-semibold tabular shadow-xs transition-colors",
              invalid ? "border-danger-600" : value.length === i ? "border-brand-500 ring-3 ring-brand-500/15" : "border-line",
            )}
          >
            <AnimatePresence mode="popLayout">
              {value[i] && (
                <motion.span key={value[i] + i} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                  {value[i]}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}


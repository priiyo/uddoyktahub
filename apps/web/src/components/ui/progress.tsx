"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, className, tone = "brand", size = "md", label }: { value: number; className?: string; tone?: "brand" | "gold" | "success" | "danger" | "info" | "ink"; size?: "sm" | "md"; label?: string }) {
  const c = { brand: "bg-brand-500", gold: "bg-gold-400", success: "bg-success-600", danger: "bg-danger-600", info: "bg-info-600", ink: "bg-ink-700" }[tone];
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("w-full overflow-hidden rounded-full bg-ink-100", size === "sm" ? "h-1.5" : "h-2", className)}>
      <motion.div className={cn("h-full rounded-full", c)} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

export function ProgressRing({ value, size = 64, stroke = 6, children, tone = "#1d7a65", track = "#e7e9ef" }: { value: number; size?: number; stroke?: number; children?: React.ReactNode; tone?: string; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(v)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v / 100) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

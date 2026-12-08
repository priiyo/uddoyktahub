"use client";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/ui/countup";
import { Sparkline } from "@/components/charts";
import { StaggerItem } from "./motion";

export function StatCard({
  label, value, format, delta, hint, spark, icon, tone = "#1d7a65", className, demo,
}: { label: string; value: number; format: (n: number) => string; delta?: number; hint?: string; spark?: number[]; icon?: React.ReactNode; tone?: string; className?: string; demo?: boolean }) {
  const up = (delta ?? 0) >= 0;
  return (
    <StaggerItem className={cn("group relative overflow-hidden rounded-lg border border-line bg-surface p-4 shadow-card transition-shadow duration-200 hover:shadow-raised", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-medium text-ink-500">{label}</p>
        {icon && <span className="flex h-7 w-7 items-center justify-center rounded-md [&>svg]:h-3.5 [&>svg]:w-3.5" style={{ background: `${tone}14`, color: tone }}>{icon}</span>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[24px] leading-none font-semibold tracking-[-0.02em] text-ink-900">
            <CountUp value={value} format={format} />
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
            {delta !== undefined && (
              <span className={cn("inline-flex items-center gap-0.5 font-medium", up ? "text-success-600" : "text-danger-600")}>
                {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {up ? "+" : ""}
                {delta}%
              </span>
            )}
            {hint && <span className="text-ink-400">{hint}</span>}
            {demo && <span className="rounded bg-gold-50 px-1 text-[10px] font-semibold text-gold-700">DEMO</span>}
          </div>
        </div>
        {spark && <Sparkline values={spark} color={tone} width={78} height={30} />}
      </div>
    </StaggerItem>
  );
}

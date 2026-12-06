"use client";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { Tooltip } from "./tooltip";

/** Marks anything simulated. Required by the SRS rule that simulated features are never presented as production-ready. */
export function DemoBadge({ className, label }: { className?: string; label?: string }) {
  const { tx } = useI18n();
  return (
    <Tooltip content={label ?? tx("Simulated in this prototype. No real service is called.", "এই প্রোটোটাইপে অনুকরণ করা। কোনো আসল সেবা ব্যবহার হয় না।")}>
      <span tabIndex={0} className={cn("inline-flex h-5 items-center gap-1 rounded-[5px] bg-gold-100 px-1.5 text-[10.5px] font-bold tracking-[0.06em] text-gold-700 ring-1 ring-inset ring-gold-200", className)}>
        <FlaskConical className="h-3 w-3" aria-hidden />
        DEMO
      </span>
    </Tooltip>
  );
}

export function SimNotice({ children, className, tone = "gold" }: { children: React.ReactNode; className?: string; tone?: "gold" | "info" }) {
  return (
    <div className={cn("flex items-start gap-2.5 rounded-md px-3 py-2.5 text-[12.5px] leading-snug", tone === "gold" ? "demo-stripes border border-gold-200 bg-gold-50 text-gold-700" : "border border-[#d3e2f8] bg-info-50 text-info-600", className)}>
      <FlaskConical className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

/** Labels screens/functions that are only a UI representation or depend on an open decision. */
export function StatusTag({ status, refs }: { status: "A" | "B" | "C" | "D" | "E"; refs?: string }) {
  const { tx } = useI18n();
  const m = {
    A: [tx("Interactive", "ইন্টারঅ্যাকটিভ"), "bg-success-50 text-success-600"],
    B: [tx("Simulated", "অনুকরণকৃত"), "bg-gold-50 text-gold-700"],
    C: [tx("UI only", "শুধু ইউআই"), "bg-info-50 text-info-600"],
    D: [tx("Deferred", "স্থগিত"), "bg-ink-100 text-ink-600"],
    E: [tx("Needs decision", "সিদ্ধান্ত প্রয়োজন"), "bg-danger-50 text-danger-600"],
  }[status];
  return (
    <span title={refs} className={cn("inline-flex h-5 items-center rounded-[5px] px-1.5 text-[10.5px] font-semibold", m[1])}>
      {status} · {m[0]}
    </span>
  );
}

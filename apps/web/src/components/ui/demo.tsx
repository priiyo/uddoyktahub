"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, FlaskConical } from "lucide-react";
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

/** One quiet line that marks simulated content. Long notes are clamped to a single line; the chevron opens the rest. */
export function SimNotice({ children, className, tone = "gold" }: { children: React.ReactNode; className?: string; tone?: "gold" | "info" }) {
  const { tx } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);
  return (
    <div className={cn("flex min-w-0 items-start gap-2 rounded-lg px-3 py-1.5 text-[12px] leading-[1.5]", tone === "gold" ? "bg-gold-50/80 text-gold-700 ring-1 ring-inset ring-gold-200/70" : "bg-info-50/70 text-info-600 ring-1 ring-inset ring-[#d3e2f8]", className)}>
      <FlaskConical className="mt-[3px] h-3 w-3 shrink-0" aria-hidden />
      <div ref={ref} className={cn("min-w-0 flex-1", !open && "line-clamp-1")}>{children}</div>
      {(long || open) && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? tx("Show less", "কম দেখান") : tx("Show more", "আরও দেখান")} className="-mr-1 shrink-0 rounded p-0.5 opacity-70 hover:opacity-100">
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </button>
      )}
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

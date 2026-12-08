"use client";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useApp } from "@/store";
import { toast } from "@/components/ui/toast";

/** The assistant's mark: a speech bubble holding "AI". No sparkles. */
export function AiMark({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-4 w-4", className)} aria-hidden>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.6c-.5.4-1.3 0-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill={dark ? "#c8f169" : "currentColor"} />
      <text x="12" y="12.6" textAnchor="middle" fontSize="7.4" fontWeight="800" fontFamily="ui-sans-serif, system-ui" fill={dark ? "#10302a" : "#fff"}>AI</text>
    </svg>
  );
}

/** Prominent entry to the advisory assistant: dark pill, moving light on the border, lime mark. */
export function AiButton({ onClick, label, className, size = "md" }: { onClick: () => void; label?: string; className?: string; size?: "sm" | "md" }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  return (
    <button type="button" onClick={onClick} className={cn("group relative isolate inline-flex shrink-0 items-center rounded-full bg-[linear-gradient(100deg,#3fd1a1,#c8f169_55%,#3fd1a1)] p-[1.5px] shadow-[0_0_0_4px_rgba(200,241,105,0.14),0_10px_24px_-12px_rgba(63,209,161,0.7)] transition-shadow hover:shadow-[0_0_0_6px_rgba(200,241,105,0.2),0_10px_24px_-12px_rgba(63,209,161,0.8)] focus-visible:outline-none", className)}>
      <span className={cn("relative flex items-center gap-2 overflow-hidden rounded-full bg-night-900 font-semibold text-white", size === "sm" ? "px-3 py-1.5 text-[12.5px]" : "px-4 py-2 text-[13.5px]")}>
        {!reduce && <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-white/10" initial={{ left: "-20%" }} animate={{ left: "120%" }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut" }} />}
        <AiMark dark className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
        {label ?? tx("Ask the assistant", "সহকারীকে জিজ্ঞেস করুন")}
        <span className="rounded-full bg-lime-300/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-lime-300">{tx("ADVISORY", "পরামর্শ")}</span>
      </span>
    </button>
  );
}

/** Same look as AiButton, as a span for use inside a link. */
export function AiButtonLook({ label, className, size = "md" }: { label?: string; className?: string; size?: "sm" | "md" }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  return (
    <span className={cn("group relative isolate inline-flex shrink-0 items-center rounded-full bg-[linear-gradient(100deg,#3fd1a1,#c8f169_55%,#3fd1a1)] p-[1.5px] shadow-[0_0_0_4px_rgba(200,241,105,0.14),0_10px_24px_-12px_rgba(63,209,161,0.7)] transition-shadow hover:shadow-[0_0_0_6px_rgba(200,241,105,0.2),0_10px_24px_-12px_rgba(63,209,161,0.8)] focus-visible:outline-none", className)}>
      <span className={cn("relative flex items-center gap-2 overflow-hidden rounded-full bg-night-900 font-semibold text-white", size === "sm" ? "px-3 py-1.5 text-[12.5px]" : "px-4 py-2 text-[13.5px]")}>
        {!reduce && <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-white/10" initial={{ left: "-20%" }} animate={{ left: "120%" }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut" }} />}
        <AiMark dark className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
        {label ?? tx("Ask the assistant", "সহকারীকে জিজ্ঞেস করুন")}
        <span className="rounded-full bg-lime-300/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-lime-300">{tx("ADVISORY", "পরামর্শ")}</span>
      </span>
    </span>
  );
}

/** FR-AI-005: shown when the daily AI quota (admin configuration) is used up. */
export function quotaToast() {
  const bn = useApp.getState().lang === "bn";
  toast.error(bn ? "আজকের এআই ব্যবহারের সীমা শেষ" : "Today's AI limit is used up", bn ? "আগামীকাল আবার চেষ্টা করুন। সীমা অ্যাডমিন কনফিগারেশনে নির্ধারিত।" : "Try again tomorrow. The limit is set in admin configuration.");
}

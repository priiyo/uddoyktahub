"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Simple, original line illustrations in brand colours. */
const art = {
  inbox: (
    <g>
      <rect x="18" y="34" width="84" height="50" rx="10" fill="#eef7f4" stroke="#77b9a6" strokeWidth="2" />
      <path d="M18 60h24l6 10h24l6-10h24" fill="none" stroke="#77b9a6" strokeWidth="2" />
      <circle cx="88" cy="28" r="8" fill="#fae9c9" stroke="#e8a33d" strokeWidth="2" />
    </g>
  ),
  search: (
    <g>
      <circle cx="54" cy="52" r="22" fill="#eef7f4" stroke="#77b9a6" strokeWidth="2.5" />
      <path d="M70 68l18 18" stroke="#0f5c4d" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 52h20" stroke="#e8a33d" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  growth: (
    <g>
      <path d="M22 84h76" stroke="#cdd1dc" strokeWidth="2" />
      <rect x="30" y="62" width="12" height="22" rx="3" fill="#d5ebe4" />
      <rect x="50" y="50" width="12" height="34" rx="3" fill="#aad6c8" />
      <rect x="70" y="36" width="12" height="48" rx="3" fill="#1d7a65" />
      <path d="M86 26c-6 2-10 8-8 14 6-2 10-8 8-14z" fill="#e8a33d" />
    </g>
  ),
  box: (
    <g>
      <path d="M60 24l34 16v38L60 94 26 78V40z" fill="#fdf6ea" stroke="#e8a33d" strokeWidth="2" />
      <path d="M26 40l34 16 34-16M60 56v38" fill="none" stroke="#e8a33d" strokeWidth="2" />
    </g>
  ),
  lock: (
    <g>
      <rect x="34" y="50" width="52" height="38" rx="8" fill="#eef7f4" stroke="#0f5c4d" strokeWidth="2.5" />
      <path d="M44 50V40a16 16 0 0132 0v10" fill="none" stroke="#0f5c4d" strokeWidth="2.5" />
      <circle cx="60" cy="68" r="5" fill="#e8a33d" />
    </g>
  ),
};

export function EmptyState({ title, body, action, kind = "inbox", className, compact }: { title: string; body?: string; action?: React.ReactNode; kind?: keyof typeof art; className?: string; compact?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className={cn("flex flex-col items-center px-6 text-center", compact ? "py-8" : "py-14", className)}>
      <motion.svg viewBox="0 0 120 110" className={compact ? "h-16 w-18" : "h-24 w-28"} initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} aria-hidden>
        {art[kind]}
      </motion.svg>
      <h3 className="mt-3 text-[15px] font-semibold text-ink-900">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[13px] text-ink-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

"use client";
import { motion, useReducedMotion } from "motion/react";
import { Check, CircleCheckBig, Clock, Lock, MessageSquareWarning, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";

export type ApprovalState = "waiting" | "approved" | "changes" | "rejected";

/**
 * One status strip for every submit → review → decision flow (courses, offers, listings, verifications,
 * refunds, applications, fee changes). Shows the same three steps to the person who submitted and to the reviewer.
 */
export function ApprovalTracker({ state, title, body, reviewer, submittedAt, decidedAt, decidedBy, note, outcome, actions, className = "" }: {
  state: ApprovalState;
  title: string;
  body?: React.ReactNode;
  /** Who reviews, e.g. "Admin", "Marketplace ops". */
  reviewer: string;
  submittedAt?: string;
  decidedAt?: string;
  decidedBy?: string;
  note?: string;
  /** Label for the last step when approved, e.g. "Live", "Verified". */
  outcome?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  const { tx, dateTime } = useI18n();
  const reduce = useReducedMotion();
  const users = useApp((s) => s.users);
  const byName = decidedBy ? users.find((u) => u.id === decidedBy)?.name ?? decidedBy : undefined;
  const dark = state === "waiting" || state === "approved";
  const last =
    state === "approved" ? (outcome ?? tx("Approved", "অনুমোদিত"))
    : state === "changes" ? tx("Changes requested", "পরিবর্তন চাওয়া হয়েছে")
    : state === "rejected" ? tx("Declined", "নাকচ")
    : (outcome ?? tx("Decision", "সিদ্ধান্ত"));
  const steps = [
    { t: tx("Submitted", "জমা দেওয়া হয়েছে"), s: submittedAt ? dateTime(submittedAt) : "", st: "done" as const },
    { t: tx(`${reviewer} review`, `${reviewer} পর্যালোচনা`), s: state === "waiting" ? tx("In progress", "চলছে") : byName ?? tx("Reviewed", "পর্যালোচিত"), st: state === "waiting" ? ("now" as const) : ("done" as const) },
    { t: last, s: state === "waiting" ? tx("Next", "পরে") : decidedAt ? dateTime(decidedAt) : "", st: state === "waiting" ? ("todo" as const) : state === "approved" ? ("done" as const) : state === "changes" ? ("warn" as const) : ("bad" as const) },
  ];
  const Icon = state === "approved" ? CircleCheckBig : state === "changes" ? MessageSquareWarning : state === "rejected" ? X : Lock;
  const shell =
    state === "changes" ? "border border-warning-600/25 bg-warning-50 text-ink-900"
    : state === "rejected" ? "border border-danger-600/20 bg-danger-50 text-ink-900"
    : "bg-night-900 text-white";
  const chip =
    state === "approved" ? "bg-lime-300 text-night-900"
    : state === "changes" ? "bg-warning-600/15 text-warning-700"
    : state === "rejected" ? "bg-danger-600/15 text-danger-700"
    : "bg-white/10 text-lime-300";
  const muted = dark ? "text-white/60" : "text-ink-600";
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`overflow-hidden rounded-[20px] ${shell} ${className}`} role="status">
      <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:gap-6">
        <div className="flex min-w-0 items-start gap-3 md:w-[320px] md:shrink-0">
          <motion.span initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${chip}`}>
            {state === "waiting" ? <Clock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
          </motion.span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">{title}</p>
            {body && <div className={`mt-0.5 text-[12.5px] ${muted}`}>{body}</div>}
            {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
          </div>
        </div>
        <ol className="flex flex-1 items-start" aria-label={tx("Review steps", "পর্যালোচনার ধাপ")}>
          {steps.map((x, i) => (
            <li key={i} className="flex min-w-0 flex-1 items-start">
              <div className="flex min-w-0 flex-col items-center text-center">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold ${
                  x.st === "done" ? (dark ? "bg-lime-300 text-night-900" : "bg-success-600 text-white")
                  : x.st === "warn" ? "bg-warning-600 text-white"
                  : x.st === "bad" ? "bg-danger-600 text-white"
                  : x.st === "now" ? "bg-white text-night-900 ring-4 ring-white/15"
                  : dark ? "bg-white/10 text-white/50" : "bg-ink-100 text-ink-500"}`}>
                  {x.st === "done" ? <Check className="h-3.5 w-3.5" /> : x.st === "now" ? <motion.span animate={reduce ? undefined : { opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="h-2 w-2 rounded-full bg-night-900" /> : x.st === "bad" ? <X className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="mt-1.5 text-[12px] leading-tight font-medium">{x.t}</span>
                {x.s && <span className={`text-[11px] leading-tight ${dark ? "text-white/50" : "text-ink-500"}`}>{x.s}</span>}
              </div>
              {i < steps.length - 1 && <span className={`mx-1 mt-3.5 h-0.5 min-w-3 flex-1 rounded-full ${x.st === "done" ? (dark ? "bg-lime-300/60" : "bg-success-600/50") : dark ? "bg-white/15" : "bg-ink-100"}`} />}
            </li>
          ))}
        </ol>
      </div>
      {note && <div className={`border-t px-5 py-3 text-[13px] ${dark ? "border-white/10 text-white/80" : "border-black/[0.06] bg-white/60 text-ink-800"}`}><span className="font-semibold">{tx("Reviewer note: ", "পর্যালোচকের নোট: ")}</span>{note}</div>}
    </motion.div>
  );
}

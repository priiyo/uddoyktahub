"use client";
import { motion, useReducedMotion } from "motion/react";
import { BadgeCheck, CreditCard, Hammer, PackageCheck, ShoppingCart } from "lucide-react";
import { useI18n } from "@/i18n";
import { EASE } from "@/components/ent/kit";
import { cn } from "@/lib/utils";
import type { Order } from "@/data/types";

export const FLOW = ["pending_payment", "paid", "in_progress", "delivered", "completed"] as const;
const ICONS = [ShoppingCart, CreditCard, Hammer, PackageCheck, BadgeCheck];

/** Index of the current step on the order flow, or -1 for cancelled/disputed/refunded. */
export function orderStep(o: Order) {
  if (o.status === "revision") return 2;
  return FLOW.indexOf(o.status as (typeof FLOW)[number]);
}

/** Date each step was reached, read from the order timeline. */
function stepDates(o: Order) {
  return FLOW.map((s, i) => (i === 0 ? o.createdAt : o.timeline.find((t) => t.status === s)?.at));
}

/** Graphical order tracker: five stops, animated fill and a marker on the current stop. */
export function OrderTrack({ o, dark }: { o: Order; dark?: boolean }) {
  const { tx, date } = useI18n();
  const reduce = useReducedMotion();
  const cur = orderStep(o);
  const stopped = cur < 0;
  const dates = stepDates(o);
  const labels = [tx("Placed", "স্থাপিত"), tx("Paid", "পরিশোধিত"), o.status === "revision" ? tx("Revision", "সংশোধন") : tx("In progress", "চলমান"), tx("Delivered", "ডেলিভারড"), tx("Completed", "সম্পন্ন")];
  const reached = stopped ? Math.max(0, ...dates.map((d, i) => (d ? i : 0))) : cur;
  const frac = reached / (FLOW.length - 1);
  return (
    <div className="relative">
      <div className={cn("absolute top-[17px] right-[10%] left-[10%] h-[4px] sm:top-[21px] rounded-full", dark ? "bg-white/10" : "bg-ink-100")} />
      <motion.div initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: frac }} transition={{ duration: 1.3, ease: EASE, delay: 0.2 }} style={{ transformOrigin: "left" }} className={cn("absolute top-[17px] left-[10%] h-[4px] w-[80%] sm:top-[21px] rounded-full", stopped ? "bg-ink-300" : dark ? "bg-lime-300" : "bg-brand-600")} />
      {!stopped && cur < FLOW.length - 1 && !reduce && (
        <motion.span initial={{ left: "10%" }} animate={{ left: `${10 + frac * 80}%` }} transition={{ duration: 1.3, ease: EASE, delay: 0.2 }} className="absolute top-[11px] -ml-2 h-4 w-4 sm:top-[15px]" aria-hidden>
          <span className={cn("absolute inset-0 animate-ping rounded-full opacity-40", dark ? "bg-lime-300" : "bg-brand-600")} />
        </motion.span>
      )}
      <ol className="relative grid grid-cols-5">
        {FLOW.map((s, i) => {
          const I = ICONS[i];
          const done = !stopped && (i < cur || cur === FLOW.length - 1);
          const now = !stopped && i === cur && cur < FLOW.length - 1;
          const past = stopped && !!dates[i];
          return (
            <li key={s} className="flex flex-col items-center text-center">
              <motion.span initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.45, ease: EASE }}
                className={cn("relative z-10 flex h-[38px] w-[38px] items-center justify-center rounded-xl sm:h-[46px] sm:w-[46px] sm:rounded-2xl",
                  done || past ? (dark ? "bg-lime-300 text-night-900" : "bg-brand-600 text-white") : now ? (dark ? "bg-night-950 text-lime-300 ring-2 ring-lime-300" : "bg-white text-brand-700 ring-2 ring-brand-600") : dark ? "bg-night-800 text-white/35 ring-1 ring-white/12" : "bg-white text-ink-300 ring-1 ring-ink-200")}>
                <I className="h-4 w-4 sm:h-5 sm:w-5" />
              </motion.span>
              <span className={cn("mt-2 px-0.5 text-[10.5px] leading-tight font-medium break-words sm:text-[12px]", dark ? (done || now || past ? "text-white" : "text-white/40") : done || now || past ? "text-ink-900" : "text-ink-400")}>{labels[i]}</span>
              <span className={cn("mt-0.5 hidden text-[11px] sm:block", dark ? "text-white/45" : "text-ink-400")}>{dates[i] ? date(dates[i]!, "short") : i === FLOW.length - 2 && !stopped ? `${tx("due", "নির্ধারিত")} ${date(o.dueAt, "short")}` : "—"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Slim tracker for lists: five segments and the current step's name. */
export function OrderTrackMini({ o }: { o: Order }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const cur = orderStep(o);
  const labels = [tx("Awaiting payment", "পেমেন্টের অপেক্ষা"), tx("Paid", "পরিশোধিত"), o.status === "revision" ? tx("Revision", "সংশোধন") : tx("In progress", "চলমান"), tx("Delivered", "ডেলিভারড"), tx("Completed", "সম্পন্ন")];
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex flex-1 gap-1">
        {FLOW.map((s, i) => (
          <span key={s} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
            {cur >= i && <motion.span initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.4, ease: EASE }} style={{ transformOrigin: "left" }} className={cn("absolute inset-0 rounded-full", i === cur && cur < 4 ? "bg-mint-400" : "bg-brand-600")} />}
          </span>
        ))}
      </div>
      <span className="w-[92px] shrink-0 text-right text-[11.5px] text-ink-500">{cur < 0 ? "—" : labels[cur]}</span>
    </div>
  );
}

/** "Where is my order" strip: who has the ball now, what comes next, and time left to the due date. */
export function OrderNow({ o, viewer, sellerName }: { o: Order; viewer: "buyer" | "seller" | "other"; sellerName: string }) {
  const { tx, num, date } = useI18n();
  const reduce = useReducedMotion();
  const paidAt = o.timeline.find((t) => t.status === "paid")?.at;
  const start = new Date(paidAt ?? o.createdAt).getTime();
  const due = new Date(o.dueAt).getTime();
  const now = Date.now();
  const daysLeft = Math.ceil((due - now) / 86400000);
  const pct = Math.max(0, Math.min(1, (now - start) / Math.max(1, due - start)));
  const late = daysLeft < 0 && ["paid", "in_progress", "revision"].includes(o.status);
  const me = viewer === "buyer";
  const M: Partial<Record<Order["status"], { who: string; now: string; next: string }>> = {
    pending_payment: { who: me ? tx("You", "আপনি") : tx("Buyer", "ক্রেতা"), now: tx("Payment not received yet", "পেমেন্ট এখনো আসেনি"), next: tx("Work starts once the payment provider confirms", "পেমেন্ট নিশ্চিত হলে কাজ শুরু") },
    paid: { who: sellerName, now: tx("Paid. Seller is getting ready to start", "পরিশোধিত। বিক্রেতা শুরুর প্রস্তুতি নিচ্ছেন"), next: tx("Seller marks the order as started", "বিক্রেতা অর্ডার শুরু করবেন") },
    in_progress: { who: sellerName, now: tx("Seller is working on your order", "বিক্রেতা আপনার অর্ডারে কাজ করছেন"), next: tx("Seller uploads the delivery", "বিক্রেতা ডেলিভারি আপলোড করবেন") },
    revision: { who: sellerName, now: tx("Seller is making the revision you asked for", "আপনার চাওয়া সংশোধন চলছে"), next: tx("Updated delivery comes back to you", "সংশোধিত ডেলিভারি আপনার কাছে আসবে") },
    delivered: { who: me ? tx("You", "আপনি") : tx("Buyer", "ক্রেতা"), now: tx("Delivered. Waiting for acceptance", "ডেলিভারড। গ্রহণের অপেক্ষা"), next: tx("Accept to complete, or ask for a revision", "গ্রহণ করে সম্পন্ন করুন, বা সংশোধন চান") },
    completed: { who: "—", now: tx("Order completed", "অর্ডার সম্পন্ন"), next: o.reviewed ? tx("Thanks for the review", "রিভিউর জন্য ধন্যবাদ") : tx("Leave a review for the seller", "বিক্রেতার জন্য রিভিউ দিন") },
  };
  const m = M[o.status];
  if (!m) return null;
  const R = 22, C = 2 * Math.PI * R;
  const showClock = ["paid", "in_progress", "revision"].includes(o.status);
  return (
    <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-lime-300 uppercase">{tx("Now", "এখন")}</p>
        <p className="mt-0.5 text-[14px] font-semibold text-white">{m.now}</p>
        {m.who !== "—" && <p className="text-[12px] text-white/50">{tx("With", "দায়িত্বে")}: {m.who}</p>}
      </div>
      <div className="min-w-0 border-white/10 sm:border-l sm:pl-4">
        <p className="text-[11px] font-semibold tracking-wide text-white/45 uppercase">{tx("Next", "এরপর")}</p>
        <p className="mt-0.5 text-[13.5px] text-white/85">{m.next}</p>
      </div>
      {showClock && (
        <div className="flex items-center gap-3 border-white/10 sm:border-l sm:pl-4">
          <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90" aria-hidden>
            <circle cx="28" cy="28" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5" />
            <motion.circle cx="28" cy="28" r={R} fill="none" stroke={late ? "#f97066" : "#c8f169"} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} initial={reduce ? false : { strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct) }} transition={{ duration: 1.2, ease: EASE }} />
          </svg>
          <div>
            <p className={cn("text-[20px] leading-none font-semibold tabular", late ? "text-[#f97066]" : "text-white")}>{late ? num(-daysLeft) : num(Math.max(0, daysLeft))}</p>
            <p className="text-[11.5px] text-white/55">{late ? tx("days late", "দিন দেরি") : tx("days left", "দিন বাকি")} · {date(o.dueAt, "short")}</p>
          </div>
        </div>
      )}
    </div>
  );
}

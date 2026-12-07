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

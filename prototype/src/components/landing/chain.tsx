"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Banknote, FileText, GraduationCap, Lightbulb, LineChart, MessagesSquare, Store } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Seven module chips joined by a line; a lime glow travels along and each chip lights in turn. */
export function ModuleChain({ className }: { className?: string }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-60px 0px" });
  const [active, setActive] = useState(0);
  const mods = [
    { icon: GraduationCap, c: "#3c4aa8", l: tx("Academy", "একাডেমি") },
    { icon: Lightbulb, c: "#c2364a", l: tx("Business Studio", "বিজনেস স্টুডিও") },
    { icon: Store, c: "#1d7340", l: tx("Marketplace", "মার্কেটপ্লেস") },
    { icon: FileText, c: "#0f5c4d", l: tx("Requests for quotes", "কোটেশনের অনুরোধ") },
    { icon: Banknote, c: "#d98a1c", l: tx("Payments", "পেমেন্ট") },
    { icon: LineChart, c: "#7a3670", l: tx("Sponsor reports", "স্পনসর রিপোর্ট") },
    { icon: MessagesSquare, c: "#2f6fb0", l: tx("Mentoring", "মেন্টরিং") },
  ];
  useEffect(() => {
    if (reduce || !inView) return;
    const id = setInterval(() => setActive((a) => (a + 1) % mods.length), 1100);
    return () => clearInterval(id);
  }, [reduce, inView, mods.length]);
  const pct = (active / (mods.length - 1)) * 100;

  return (
    <div ref={ref} className={cn("relative flex items-center", className)} aria-label={tx("Seven connected modules", "সাতটি যুক্ত মডিউল")} role="list">
      {/* track */}
      <span className="absolute inset-x-4 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-ink-900/[0.08]" aria-hidden />
      {/* filled part up to the active chip */}
      <span className="absolute top-1/2 left-4 h-[2px] -translate-y-1/2 overflow-hidden" style={{ right: "1rem" }} aria-hidden>
        <motion.span className="block h-full origin-left rounded-full bg-gradient-to-r from-brand-600 via-mint-400 to-lime-300" animate={{ scaleX: reduce ? 1 : pct / 100 }} transition={{ duration: 0.9, ease: EASE }} />
      </span>
      {/* travelling glow */}
      {!reduce && <span className="chain-glow pointer-events-none absolute top-1/2 h-2 w-14 -translate-y-1/2 rounded-full bg-lime-300/80 blur-[6px]" aria-hidden />}
      <ul className="relative flex w-full items-center justify-between gap-2">
        {mods.map((m, k) => {
          const on = !reduce && k === active;
          const passed = reduce || k <= active;
          return (
            <motion.li
              key={k}
              role="listitem"
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 + k * 0.08, duration: 0.5, ease: EASE }}
              className="group relative"
            >
              <motion.span
                animate={{ scale: on ? 1.22 : 1, y: on ? -3 : 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white ring-[3px] ring-[#eaf2ee] transition-[filter,box-shadow] duration-500"
                style={{ background: m.c, filter: passed ? "none" : "saturate(0.35) opacity(0.65)", boxShadow: on ? `0 0 0 4px ${m.c}22, 0 10px 22px -6px ${m.c}` : "0 4px 10px -6px rgba(16,24,40,0.35)" }}
                tabIndex={0}
                title={m.l}
                aria-label={m.l}
              >
                <m.icon className="h-4 w-4" strokeWidth={1.9} />
              </motion.span>
              <span className={cn("pointer-events-none absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-md bg-night-900 px-2 py-1 text-[11px] whitespace-nowrap text-white shadow-lg transition-opacity", on ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
                {m.l}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

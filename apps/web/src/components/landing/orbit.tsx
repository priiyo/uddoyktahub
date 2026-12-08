"use client";
import { motion, useReducedMotion } from "motion/react";
import { Banknote, GraduationCap, Lightbulb, LineChart, Rocket, Store } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type Planet = { icon: typeof Rocket; c: string; label: string; angle: number };

function Ring({ r, dur, reverse, planets, delay0, dark, compact }: { r: number; dur: number; reverse?: boolean; planets: Planet[]; delay0: number; dark?: boolean; compact?: boolean }) {
  const reduce = useReducedMotion();
  const size = `${r * 2}%`;
  return (
    <>
      {/* faint ring + a travelling spark */}
      <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border", dark ? "border-white/[0.09]" : "border-ink-900/[0.08]")} style={{ width: size, height: size }} aria-hidden />
      <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full", !reduce && "orbit")} style={{ width: size, height: size, animationDuration: `${dur / 2.5}s`, animationDirection: reverse ? "normal" : "reverse" }} aria-hidden>
        <span className="absolute top-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full " style={{ background: dark ? "#c8f169" : "rgba(15,92,77,0.5)", boxShadow: dark ? "0 0 10px #c8f169" : "0 0 10px rgba(15,92,77,0.6)" }} />
      </div>
      <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2", !reduce && "orbit")} style={{ width: size, height: size, animationDuration: `${dur}s`, animationDirection: reverse ? "reverse" : "normal" }}>
        {planets.map((p, k) => {
          const a = (p.angle * Math.PI) / 180;
          return (
            <div key={k} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%` }}>
              {/* counter-rotate so the icon stays upright, then undo the initial angle offset */}
              <div className={cn(!reduce && "orbit")} style={{ animationDuration: `${dur}s`, animationDirection: reverse ? "normal" : "reverse" }}>
                <motion.div
                  initial={reduce ? false : { scale: 0, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: delay0 + k * 0.15, duration: 0.7, ease: EASE }}
                  className="group relative"
                  tabIndex={0}
                  aria-label={p.label}
                  title={p.label}
                >
                  {!reduce && <span className="planet-ping absolute inset-0 rounded-full" style={{ background: p.c, animationDelay: `${delay0 + k * 1.1}s` }} aria-hidden />}
                  <span
                    className={cn("relative flex items-center justify-center rounded-full text-white", compact ? "h-9 w-9 ring-2" : "h-11 w-11 ring-[3px] sm:h-14 sm:w-14", dark ? "ring-night-900/80" : "ring-white")}
                    style={{ background: `linear-gradient(145deg, ${p.c}, ${p.c}cc)`, boxShadow: compact ? `0 6px 16px -6px ${p.c}aa, 0 0 0 5px ${p.c}14` : `0 10px 24px -8px ${p.c}aa, 0 0 0 8px ${p.c}14` }}
                  >
                    <p.icon className={compact ? "h-4 w-4" : "h-5 w-5 sm:h-6 sm:w-6"} strokeWidth={1.8} />
                  </span>
                  <span className="pointer-events-none absolute top-full left-1/2 z-10 mt-2 -translate-x-1/2 rounded-md bg-night-900 px-2 py-1 text-[11px] whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100">
                    {p.label}
                  </span>
                </motion.div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Module orbit: a lime rocket core with the modules circling it. Icons only; labels on hover or focus. */
export function OrbitSystem({ dark, compact, className }: { dark?: boolean; compact?: boolean; className?: string }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const inner: Planet[] = [
    { icon: GraduationCap, c: "#5865d6", label: tx("Academy", "একাডেমি"), angle: -60 },
    { icon: Lightbulb, c: "#d6455a", label: tx("Business Studio", "বিজনেস স্টুডিও"), angle: 120 },
  ];
  const outer: Planet[] = [
    { icon: Store, c: "#23955a", label: tx("Marketplace", "মার্কেটপ্লেস"), angle: -150 },
    { icon: Banknote, c: "#e39a2c", label: tx("Payments by bKash, Nagad, card", "বিকাশ, নগদ, কার্ডে পেমেন্ট"), angle: -30 },
    { icon: LineChart, c: "#9c4a90", label: tx("Sponsor report", "স্পনসর রিপোর্ট"), angle: 90 },
  ];
  return (
    <div className={cn("relative aspect-square", className)}>
      <div className={cn("pointer-events-none absolute inset-[12%] rounded-full blur-xl", dark ? "bg-[radial-gradient(closest-side,rgba(200,241,105,0.22),rgba(63,209,161,0.08)_60%,transparent)]" : "bg-[radial-gradient(closest-side,rgba(200,241,105,0.45),rgba(63,209,161,0.12)_60%,transparent)]")} aria-hidden />
      <Ring r={27} dur={26} planets={inner} delay0={0.6} dark={dark} compact={compact} />
      <Ring r={46} dur={44} reverse planets={outer} delay0={0.9} dark={dark} compact={compact} />
      <div className="absolute top-1/2 left-1/2 h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2">
        {!reduce && <span className="core-ring absolute inset-0 rounded-full border-2 border-lime-300" aria-hidden />}
        {!reduce && <span className="core-ring absolute inset-0 rounded-full border-2 border-mint-400 [animation-delay:1.5s]" aria-hidden />}
        <motion.span
          animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className={cn("absolute inset-0 flex items-center justify-center rounded-full bg-gradient-to-br from-lime-300 to-[#a8e85a] text-night-900", dark ? "shadow-[0_0_0_8px_rgba(200,241,105,0.12),0_0_60px_rgba(200,241,105,0.45)]" : "shadow-[0_0_0_8px_rgba(255,255,255,0.7),0_20px_50px_-12px_rgba(120,180,40,0.7)]")}
          title="UddoyktaHub"
        >
          <Rocket className="h-[44%] w-[44%]" strokeWidth={1.8} />
        </motion.span>
      </div>
    </div>
  );
}

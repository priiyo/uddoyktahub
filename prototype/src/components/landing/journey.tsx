"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Banknote, Check, GraduationCap, Lightbulb, LineChart, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const LOOP = 11; // seconds for one full journey (incl. a short rest at the end)

/** Bridge between the dark hero and the light page: one sample learner's path, with a lime dot travelling through the five stages. */
export function LandingJourney() {
  const { tx, bdt } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const p = useMotionValue(reduce ? 1 : 0);
  const [active, setActive] = useState(reduce ? 4 : 0);
  const left = useTransform(p, (v) => `${10 + v * 80}%`);
  const fill = useTransform(p, (v) => v);
  const t0 = useRef<number | null>(null);

  useAnimationFrame((time) => {
    if (reduce || !inView) { t0.current = null; return; }
    if (t0.current === null) t0.current = time - p.get() * (LOOP - 1.5) * 1000;
    const t = ((time - t0.current) / 1000) % LOOP;
    const v = Math.min(t / (LOOP - 1.5), 1);
    p.set(v);
    const a = Math.min(4, Math.floor(v * 4 + 0.08));
    if (a !== active) setActive(a);
  });

  const stages = [
    { icon: GraduationCap, c: "#3c4aa8", l: tx("Learn", "শিখুন"), e: tx("Cohort joined", "ব্যাচে যোগ") },
    { icon: Lightbulb, c: "#c2364a", l: tx("Build", "গড়ুন"), e: tx(`Offer priced ${bdt(2200)}`, `অফারের দাম ${bdt(2200)}`) },
    { icon: Rocket, c: "#1d7340", l: tx("Launch", "চালু"), e: tx("Listing approved", "লিস্টিং অনুমোদিত") },
    { icon: Banknote, c: "#d98a1c", l: tx("Earn", "আয়"), e: tx("Paid via bKash", "বিকাশে পরিশোধিত") },
    { icon: LineChart, c: "#7a3670", l: tx("Scale", "বড় হোন"), e: tx("Sponsor report updated", "স্পনসর রিপোর্ট হালনাগাদ") },
  ];
  const cur = stages[active];

  return (
    <div className="relative z-10 -mt-12 px-3 pb-8 sm:-mt-16 sm:px-6 sm:pb-12">
      <motion.div
        ref={ref}
        initial={reduce ? false : { opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="relative mx-auto max-w-[1100px] overflow-hidden rounded-[26px] border border-black/[0.06] bg-white px-4 pt-5 pb-6 shadow-[0_30px_70px_-30px_rgba(12,38,32,0.55),0_2px_6px_rgba(16,24,40,0.05)] sm:px-8 sm:pt-6 sm:pb-8"
      >
        {/* soft tint that follows the active stage colour */}
        <motion.div className="pointer-events-none absolute inset-0" animate={{ background: `radial-gradient(40% 120% at ${10 + active * 20}% 100%, ${cur.c}14, transparent 70%)` }} transition={{ duration: 0.8 }} aria-hidden />

        <div className="relative flex items-center justify-between gap-3">
          <p className="text-[12.5px] font-medium text-ink-500">{tx("One learner's path, start to first sale", "একজন শিক্ষার্থীর পথ, শুরু থেকে প্রথম বিক্রি")}</p>
          <span className="rounded-full bg-ink-50 px-2 py-0.5 text-[11px] text-ink-500 ring-1 ring-black/[0.05]">{tx("Sample", "নমুনা")}</span>
        </div>

        <div className="relative mt-6">
          {/* track */}
          <div className="absolute top-6 right-[10%] left-[10%] h-[3px] -translate-y-1/2 rounded-full bg-ink-100 sm:top-7" aria-hidden>
            <motion.div className="h-full origin-left rounded-full bg-gradient-to-r from-[#3c4aa8] via-[#1d7340] to-[#7a3670]" style={{ scaleX: fill }} />
          </div>
          {/* travelling dot */}
          {!reduce && (
            <motion.span className="pointer-events-none absolute top-6 z-20 -translate-x-1/2 -translate-y-1/2 sm:top-7" style={{ left }} aria-hidden>
              <span className="absolute -inset-3 rounded-full bg-lime-300/50 blur-md" />
              <span className="relative block h-3.5 w-3.5 rounded-full bg-lime-300 ring-2 ring-white shadow-[0_0_12px_rgba(200,241,105,0.9)]" />
            </motion.span>
          )}

          <ol className="relative grid grid-cols-5">
            {stages.map((s, k) => {
              const lit = k <= active;
              const on = k === active;
              return (
                <li key={k} className="flex min-w-0 flex-col items-center text-center">
                  <motion.span
                    animate={{ scale: on && !reduce ? 1.12 : 1, backgroundColor: lit ? s.c : "#ffffff", color: lit ? "#ffffff" : s.c, boxShadow: on ? `0 0 0 6px ${s.c}1f, 0 14px 28px -10px ${s.c}` : lit ? `0 8px 18px -10px ${s.c}` : "0 0 0 1px rgba(16,24,40,0.08)" }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl sm:h-14 sm:w-14"
                  >
                    <s.icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
                    {on && !reduce && <span key={active} className="step-ping absolute inset-0 rounded-2xl" style={{ background: s.c }} aria-hidden />}
                  </motion.span>
                  <span className={cn("mt-2.5 text-[12px] font-semibold transition-colors sm:text-[14px]", lit ? "text-ink-900" : "text-ink-400")}>{s.l}</span>
                  <span className="mt-1 hidden h-6 sm:block">
                    <AnimatePresence initial={false}>
                      {lit && (
                        <motion.span
                          initial={reduce ? false : { opacity: 0, y: 6, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4, ease: EASE }}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap"
                          style={{ background: `${s.c}12`, color: s.c }}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.6} /> {s.e}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </li>
              );
            })}
          </ol>

          {/* phone: one caption for the active stage */}
          <div className="mt-4 flex h-7 justify-center sm:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={active} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-medium" style={{ background: `${cur.c}12`, color: cur.c }}>
                <Check className="h-3 w-3" strokeWidth={2.6} /> {cur.e}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

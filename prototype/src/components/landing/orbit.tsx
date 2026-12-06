"use client";
import { motion, useReducedMotion } from "motion/react";
import { Banknote, GraduationCap, Lightbulb, LineChart, Rocket, Store } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type Planet = { icon: typeof Rocket; c: string; label: string; angle: number };

function Ring({ r, dur, reverse, planets, delay0 }: { r: number; dur: number; reverse?: boolean; planets: Planet[]; delay0: number }) {
  const reduce = useReducedMotion();
  const size = `${r * 2}%`;
  return (
    <>
      {/* faint ring + a travelling spark */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink-900/[0.08]" style={{ width: size, height: size }} aria-hidden />
      <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full", !reduce && "orbit")} style={{ width: size, height: size, animationDuration: `${dur / 2.5}s`, animationDirection: reverse ? "normal" : "reverse" }} aria-hidden>
        <span className="absolute top-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/50 shadow-[0_0_10px_rgba(15,92,77,0.6)]" />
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
                    className="relative flex h-11 w-11 items-center justify-center rounded-full text-white ring-[3px] ring-white sm:h-14 sm:w-14"
                    style={{ background: `linear-gradient(145deg, ${p.c}, ${p.c}cc)`, boxShadow: `0 10px 24px -8px ${p.c}aa, 0 0 0 8px ${p.c}14` }}
                  >
                    <p.icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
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

/** "Everything connects": modules orbit a lime core. Icons only; labels appear on hover or focus. */
export function LandingOrbit() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const inner: Planet[] = [
    { icon: GraduationCap, c: "#3c4aa8", label: tx("Academy", "একাডেমি"), angle: -60 },
    { icon: Lightbulb, c: "#c2364a", label: tx("Business Studio", "বিজনেস স্টুডিও"), angle: 120 },
  ];
  const outer: Planet[] = [
    { icon: Store, c: "#1d7340", label: tx("Marketplace", "মার্কেটপ্লেস"), angle: -150 },
    { icon: Banknote, c: "#d98a1c", label: tx("Payments by bKash, Nagad, card", "বিকাশ, নগদ, কার্ডে পেমেন্ট"), angle: -30 },
    { icon: LineChart, c: "#7a3670", label: tx("Sponsor report", "স্পনসর রিপোর্ট"), angle: 90 },
  ];
  return (
    <section className="overflow-x-clip bg-[#eaf2ee]">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pt-16 pb-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:pt-24">
        <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }}>
          <h2 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[52px]">
            {tx("Everything", "সবকিছু")} <span className="font-display font-normal text-brand-600 italic">{tx("connects.", "জুড়ে আছে।")}</span>
          </h2>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-600">
            {tx("Classes feed the Studio, the Studio feeds the marketplace, and every confirmed payment lands in the sponsor's report.", "ক্লাস থেকে স্টুডিও, স্টুডিও থেকে মার্কেটপ্লেস, আর প্রতিটি নিশ্চিত পেমেন্ট পৌঁছায় স্পনসরের রিপোর্টে।")}
          </p>
          <p className="mt-2 max-w-md text-[14px] text-ink-500">{tx("Hover or tap a planet to see which part it is.", "কোন অংশ তা দেখতে গ্রহে মাউস রাখুন বা ট্যাপ করুন।")}</p>
        </motion.div>

        <div className="relative mx-auto aspect-square w-full max-w-[300px] sm:max-w-[460px]">
          <div className="pointer-events-none absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(200,241,105,0.45),rgba(63,209,161,0.12)_60%,transparent)] blur-xl" aria-hidden />
          <Ring r={27} dur={26} planets={inner} delay0={0.2} />
          <Ring r={46} dur={44} reverse planets={outer} delay0={0.5} />
          {/* core */}
          <div className="absolute top-1/2 left-1/2 h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2">
            {!reduce && <span className="core-ring absolute inset-0 rounded-full border-2 border-lime-300" aria-hidden />}
            {!reduce && <span className="core-ring absolute inset-0 rounded-full border-2 border-mint-400 [animation-delay:1.5s]" aria-hidden />}
            <motion.span
              animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-gradient-to-br from-lime-300 to-[#a8e85a] text-night-900 shadow-[0_0_0_8px_rgba(255,255,255,0.7),0_20px_50px_-12px_rgba(120,180,40,0.7)]"
              title="UddoyktaHub"
            >
              <Rocket className="h-[44%] w-[44%]" strokeWidth={1.8} />
            </motion.span>
          </div>
        </div>
      </div>
    </section>
  );
}

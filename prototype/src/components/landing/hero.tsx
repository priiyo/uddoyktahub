"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, BadgeCheck, CheckCircle2, Circle, GraduationCap, Lightbulb, Store } from "lucide-react";
import { useI18n, Code } from "@/i18n";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TAGLINE_TEXT, HERO_ORDER, heroOrderTotal, OUTCOME_COHORT, RUNNING_COHORT } from "@/data/demo-facts";
import { cohortHeadcount } from "@/lib/cohort";
import { useApp } from "@/store";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Orbit is decorative and sits below the fold on phones: load its code only when it is about to show. */
const OrbitSystem = dynamic(() => import("@/components/landing/orbit").then((m) => m.OrbitSystem), { ssr: false });

/**
 * Headline that rises in word by word with a soft blur, like a curtain lifting.
 * Pure CSS (.hero-word in globals.css): it starts at first paint instead of waiting for
 * JavaScript, and on phones / reduced motion the words are simply there from the start.
 */
function SplitHeadline({ parts }: { parts: { text: string; accent?: boolean }[] }) {
  let n = 0;
  return (
    <h1 className="text-[40px] leading-[1.02] font-semibold tracking-[-0.035em] text-white sm:text-[64px] lg:text-[76px]">
      {parts.map((p, pi) => (
        <span key={pi} className={cn(p.accent && "font-display font-normal text-lime-300 italic")}>
          {p.text.split(" ").map((w, wi) => {
            const i = n++;
            return (
              <Fragment key={wi}>
                <span className="hero-clip inline-block overflow-hidden align-bottom">
                  <span className="hero-word inline-block" style={{ animationDelay: `${0.08 + i * 0.055}s` }}>
                    {w}
                  </span>
                </span>{" "}
              </Fragment>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

/** True on lg+ screens without reduced motion: only there do the heavy extras (parallax, orbit spin-up) run. */
function useRichMotion() {
  const reduce = useReducedMotion();
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide && !reduce;
}

function Float({ children, className, y, delay, rotate = 0, bob = 0, parallax }: { children: React.ReactNode; className?: string; y: MotionValue<number>; delay: number; rotate?: number; bob?: number; parallax: boolean }) {
  return (
    <motion.div style={parallax ? { y } : undefined} className={cn("absolute", className)}>
      <div className="card-bob" style={{ animationDelay: `${-bob * 1.7}s`, animationDuration: `${6 + bob * 1.3}s` }}>
        <div
          className="hero-card rounded-2xl border border-white/10 bg-night-800/95 p-4 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] lg:bg-night-800/80 lg:backdrop-blur-xl"
          style={{ "--r": `${rotate}deg`, transform: `rotate(${rotate}deg)`, animationDelay: `${delay}s` } as React.CSSProperties}
        >
          {children}
        </div>
      </div>
    </motion.div>
  );
}

/** Thin lime/mint lines flowing behind the cards, each with a glow that travels along it (glow layer on lg+ only). */
function DataLines() {
  const reduce = useReducedMotion();
  const paths = [
    "M -50 520 C 300 480, 520 300, 820 330 S 1250 220, 1550 120",
    "M -50 640 C 360 600, 620 460, 900 470 S 1300 380, 1550 300",
    "M 400 900 C 620 700, 760 560, 1000 540 S 1360 520, 1550 460",
    "M -50 300 C 260 340, 560 180, 860 200 S 1260 80, 1550 40",
  ];
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-70 max-sm:opacity-40" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="dl-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#3fd1a1" stopOpacity="0" />
          <stop offset="50%" stopColor="#c8f169" stopOpacity="1" />
          <stop offset="100%" stopColor="#3fd1a1" stopOpacity="0" />
        </linearGradient>
        <filter id="dl-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      {paths.map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="rgba(200,241,105,0.07)" strokeWidth="1" />
          {!reduce && (
            <>
              {/* blurred glow trail: a filter repaint every frame, too heavy for phones */}
              <path d={d} fill="none" stroke="url(#dl-grad)" strokeWidth="4" strokeLinecap="round" pathLength={1000} strokeDasharray="90 910" className="data-flow max-lg:hidden" style={{ animationDuration: `${7 + i * 1.7}s`, animationDelay: `${-i * 2.3}s` }} filter="url(#dl-glow)" opacity="0.55" />
              <path d={d} fill="none" stroke="#dcf79c" strokeWidth="1.2" strokeLinecap="round" pathLength={1000} strokeDasharray="60 940" className="data-flow" style={{ animationDuration: `${7 + i * 1.7}s`, animationDelay: `${-i * 2.3}s` }} opacity="0.8" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/** Counts up to `to` each time `run` changes. */
function CountUp({ to, run, fmt }: { to: number; run: number; fmt: (n: number) => string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? to : 0);
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    mv.set(0);
    const c = animate(mv, to, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [run, to, mv, reduce]);
  return <>{fmt(v)}</>;
}

/** The four looping sample cards. Own component so the 1.9 s loop re-renders only the cards, never the headline. */
function HeroCards({ scroll }: { scroll: MotionValue<number> }) {
  const { tx, L, bdt, num } = useI18n();
  const reduce = useReducedMotion();
  const rich = useRichMotion();
  const ref = useRef<HTMLDivElement>(null);
  const y1 = useTransform(scroll, [0, 1], [0, -90]);
  const y2 = useTransform(scroll, [0, 1], [0, -160]);
  const y3 = useTransform(scroll, [0, 1], [0, -50]);
  const y4 = useTransform(scroll, [0, 1], [0, -120]);
  const barSets = [[28, 41, 36, 58, 72, 66], [22, 35, 48, 44, 63, 80], [34, 30, 52, 61, 58, 74], [26, 44, 40, 66, 70, 88]];
  const pcts = [56, 64, 73, RUNNING_COHORT.avgProgress];
  const raj = useApp((s) => s.cohorts.find((c) => c.id === RUNNING_COHORT.id));
  const rajCount = useApp((s) => (raj ? cohortHeadcount(raj, s.enrollments) : 0));
  const inView = useInView(ref, { margin: "-40px 0px" });
  const near = useInView(ref, { once: true, margin: "200px 0px" });
  const [phase, setPhase] = useState(0);
  const [loop, setLoop] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const id = setInterval(() => setPhase((p) => { const n = (p + 1) % 4; if (n === 0) setLoop((l) => l + 1); return n; }), 1900);
    return () => clearInterval(id);
  }, [reduce, inView]);
  const ph = reduce ? 3 : phase;
  const bars = barSets[ph];
  const pct = reduce ? RUNNING_COHORT.avgProgress : pcts[ph];

  return (
        <div ref={ref} className="relative h-[660px] sm:h-[720px] min-[1600px]:h-[470px]" aria-label={tx("Sample screens from the platform", "প্ল্যাটফর্মের নমুনা স্ক্রিন")} role="img">
          {/* module orbit behind the cards */}
          <div className="absolute top-[455px] left-1/2 w-[190px] -translate-x-1/2 opacity-75 sm:top-[480px] sm:w-[220px] sm:opacity-85 min-[1600px]:hidden">
            {near && <OrbitSystem dark compact />}
          </div>
          <Float y={y1} delay={0.35} rotate={-2} bob={0} parallax={rich} className="top-0 left-0 w-[78%] sm:w-[55%]">
            <div className="flex items-center gap-2 text-[11.5px] text-white/60">
              <GraduationCap className="h-3.5 w-3.5 text-[#9aa6ff]" /> {tx("Academy", "একাডেমি")} · {L(RUNNING_COHORT.name)}
            </div>
            <p className="mt-2 text-[15px] font-semibold">{tx("Business Foundations", "ব্যবসার ভিত্তি")}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div className="relative h-full overflow-hidden rounded-full bg-[#9aa6ff]" initial={{ width: reduce ? `${RUNNING_COHORT.avgProgress}%` : 0 }} animate={{ width: `${pct}%` }} transition={{ duration: ph === 0 ? 0.6 : 1.2, ease: EASE }}>
                {!reduce && <span className="bar-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent" />}
              </motion.div>
            </div>
            <div className="mt-2 flex justify-between text-[11.5px] text-white/55"><span className="tabular">{num(pct)}% {tx("done", "সম্পন্ন")}</span><span>{tx(`${rajCount} learners`, `${num(rajCount)} জন`)}</span></div>
          </Float>

          <Float y={y2} delay={0.55} rotate={2} bob={1} parallax={rich} className="top-[140px] right-0 w-[70%] sm:top-[92px] sm:w-[44%]">
            <div className="flex items-center gap-2 text-[11.5px] text-white/60">
              <Lightbulb className="h-3.5 w-3.5 text-[#ffab7a]" /> {tx("Business Studio · offer", "বিজনেস স্টুডিও · অফার")}
            </div>
            <ul className="mt-2.5 space-y-1.5 text-[12.5px]">
              {[
                [true, tx(`Price set: ${bdt(HERO_ORDER.unit)} per set`, `দাম: সেটপ্রতি ${bdt(HERO_ORDER.unit)}`)],
                [true, tx("Delivery in 5 days", "৫ দিনে ডেলিভারি")],
                [ph >= 2, tx("Add 3 sample photos", "৩টি নমুনা ছবি দিন")],
              ].map(([ok, t]) => (
                <li key={String(t)} className="flex items-center gap-2">
                  <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                    <AnimatePresence initial={false} mode="popLayout">
                      {ok ? (
                        <motion.span key="y" initial={reduce ? false : { scale: 0, rotate: -90 }} animate={{ scale: [0, 1.35, 1], rotate: 0 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="absolute inset-0"><CheckCircle2 className="h-3.5 w-3.5 text-lime-300" /></motion.span>
                      ) : (
                        <motion.span key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0"><Circle className="h-3.5 w-3.5 text-white/35" /></motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span className={cn("transition-colors duration-500", ok ? "text-white/85" : "text-white/55")}>{t}</span>
                </li>
              ))}
            </ul>
          </Float>

          <Float y={y3} delay={0.75} rotate={-1} bob={2} parallax={rich} className="top-[300px] left-[4%] w-[72%] sm:top-[258px] sm:left-[1%] sm:w-[53%]">
            <div className="flex items-center gap-2 text-[11.5px] text-white/60">
              <Store className="h-3.5 w-3.5 text-mint-400" /> <Code v={HERO_ORDER.code} />
            </div>
            <div className="mt-2 flex items-end justify-between">
              <p className="text-[13px] text-white/75">{tx(`Cushion cover sets ×${HERO_ORDER.qty}`, `কুশন কভার সেট ×${num(HERO_ORDER.qty)}`)}</p>
              <p className="text-[20px] font-semibold tabular"><CountUp to={heroOrderTotal} run={loop} fmt={(n) => bdt(n)} /></p>
            </div>
            <div className="mt-2 h-[22px]">
              <AnimatePresence mode="wait" initial={false}>
                {ph >= 1 ? (
                  <motion.p key="paid" initial={reduce ? false : { scale: 0.6, opacity: 0, y: 4 }} animate={{ scale: [0.6, 1.12, 1], opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.5, ease: EASE }} className="inline-flex origin-left items-center gap-1.5 rounded-full bg-lime-300/15 px-2 py-0.5 text-[11.5px] font-medium text-lime-200 shadow-[0_0_18px_rgba(200,241,105,0.25)]">
                    <BadgeCheck className="h-3.5 w-3.5" /> {tx("Paid · confirmed by bKash", "পরিশোধিত · বিকাশ নিশ্চিত")}
                  </motion.p>
                ) : (
                  <motion.p key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[11.5px] font-medium text-white/70">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold-400" /> {tx("Waiting for bKash…", "বিকাশের অপেক্ষায়…")}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </Float>

          <Float y={y4} delay={0.95} rotate={1.5} bob={3} parallax={rich} className="top-[330px] right-[1%] hidden w-[43%] sm:block">
            <p className="text-[11.5px] text-white/60">{tx("Sponsor report · first sales", "স্পনসর রিপোর্ট · প্রথম বিক্রি")}</p>
            <div className="mt-3 flex h-16 items-end gap-1.5">
              {bars.map((h, i) => (
                <motion.span key={i} className="flex-1 rounded-t-sm bg-[#d79ccd]" initial={{ height: reduce ? `${h}%` : 0 }} animate={{ height: `${h}%` }} transition={{ duration: 0.9, delay: i * 0.06, ease: EASE }} />
              ))}
            </div>
          </Float>
        </div>
  );
}

/** Dark hero with grid, glow, split headline and floating product cards that drift at different speeds on scroll. */
export function LandingHero() {
  const { tx, L, bdt, num } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const rich = useRichMotion();

  return (
    <section ref={ref} className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
      <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
      <DataLines />
      <div className="glow-pulse pointer-events-none absolute top-[-18%] left-1/2 h-[620px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.28),rgba(63,209,161,0.06)_60%,transparent)]" aria-hidden />
      <div className="pointer-events-none absolute right-[-10%] bottom-[-30%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(200,241,105,0.14),transparent)]" aria-hidden />

      <div className="relative mx-auto grid grid-cols-1 max-w-[1240px] gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-24 lg:pb-28">
        <div>
          <div style={{ animationDelay: "0s" }} className="hero-fade inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] py-1 pr-3 pl-1 text-[12.5px] text-white/75">
            <span className="rounded-full bg-lime-300 px-2 py-0.5 text-[11px] font-semibold text-night-900">DEMO</span>
            {L(TAGLINE_TEXT)}
          </div>
          <div className="mt-6">
            <SplitHeadline
              parts={[
                { text: tx("Training built to reach a", "প্রশিক্ষণ, যার লক্ষ্য") },
                { text: tx("paying customer.", "সত্যিকারের ক্রেতা।"), accent: true },
              ]}
            />
          </div>
          <p style={{ animationDelay: "0.55s" }} className="hero-fade mt-6 max-w-[33rem] text-[17px] leading-relaxed text-white/70">
            {tx(
              "Funded cohorts for new entrepreneurs in Bangladesh. Learn with a batch, turn your project into a priced offer, sell to verified buyers, and let sponsors see who actually got paid.",
              "বাংলাদেশের নতুন উদ্যোক্তাদের জন্য অর্থায়িত ব্যাচ। ব্যাচের সঙ্গে শিখুন, প্রজেক্টকে দামসহ অফারে রূপ দিন, যাচাইকৃত ক্রেতার কাছে বিক্রি করুন, আর স্পনসর দেখুক কে সত্যিই টাকা পেলেন।",
            )}
          </p>
          <div style={{ animationDelay: "0.7s" }} className="hero-fade mt-8 flex flex-wrap items-center gap-3">
            <Link href="/register">
              <Button size="lg" variant="lime">
                {tx("Join a cohort", "ব্যাচে যোগ দিন")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="ghost" className="border border-white/15 text-white hover:bg-white/10 hover:text-white">
                {tx("Try the demo", "ডেমো দেখুন")}
              </Button>
            </Link>
          </div>
            <>
              <p style={{ animationDelay: "0.8s" }} className="hero-fade mt-4 text-[14px] text-white/65">
                {tx("Free when a sponsor funds your batch. Self-paced courses from ৳1,800, and one is free.", "স্পনসর ব্যাচের খরচ দিলে বিনামূল্যে। নিজের গতিতে কোর্স ৳১,৮০০ থেকে, একটি একদম ফ্রি।")}{" "}
                <Link href="/plans" className="font-medium text-lime-300 underline-offset-4 hover:underline">{tx("See pricing", "মূল্য দেখুন")}</Link>
              </p>
              <dl style={{ animationDelay: "0.9s" }} className="hero-fade mt-9 max-w-md border-t border-white/10 pt-5">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    [`${num(OUTCOME_COHORT.soldPct)}%`, tx("sold something within 12 weeks", "১২ সপ্তাহে কিছু বিক্রি করেছেন")],
                    [bdt(OUTCOME_COHORT.typicalFirstOrder), tx("typical first order", "সাধারণ প্রথম অর্ডার")],
                    [`${num(OUTCOME_COHORT.finished)}/${num(OUTCOME_COHORT.funded)}`, tx("finished the course", "কোর্স শেষ করেছেন")],
                  ].map(([v, l]) => (
                    <div key={String(l)}>
                      <dt className="text-[24px] font-semibold tracking-tight text-white tabular">{v}</dt>
                      <dd className="mt-0.5 text-[12px] leading-snug text-white/55">{l}</dd>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-white/40">{tx(`Sample cohort: ${OUTCOME_COHORT.name.en} · DEMO figures, not results`, `নমুনা ব্যাচ: ${OUTCOME_COHORT.name.bn} · ডেমো সংখ্যা, প্রকৃত ফল নয়`)}</p>
              </dl>
            </>
        </div>

        <HeroCards scroll={scrollYProgress} />
      </div>

      {/* wide screens: orbit gets its own zone in the right margin, peeking from the edge */}
      <div className="absolute top-[45%] hidden -translate-y-1/2 opacity-60 min-[1600px]:block" style={{ width: "min(460px, calc((100vw - 1240px) * 0.55))", right: "calc((100vw - 1240px) * -0.15)" }}>
        {rich && <OrbitSystem dark />}
      </div>

      {/* Marquee of what's on the platform (not partner logos) */}
      <div className="relative border-y border-white/8 bg-night-950/60 py-4" aria-hidden>
        <div className="marquee gap-10 text-[14px] text-white/45">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 gap-10 pr-10">
              {[
                tx("Bangla and English", "বাংলা ও ইংরেজি"), "bKash", tx("Nagad", "নগদ"), tx("Cards", "কার্ড"), tx("Cohort learning", "ব্যাচে শেখা"), tx("Business Studio", "বিজনেস স্টুডিও"),
                tx("Moderated listings", "মডারেটেড লিস্টিং"), tx("Requests for quotes", "কোটেশনের অনুরোধ"), tx("Sponsor reports", "স্পনসর রিপোর্ট"), tx("Mentoring", "মেন্টরিং"), tx("64 districts", "৬৪ জেলা"),
              ].map((t) => (
                <span key={t} className="flex shrink-0 items-center gap-10 whitespace-nowrap">
                  {t}
                  <span className="h-1 w-1 rounded-full bg-lime-300/60" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="h-16 sm:h-20" aria-hidden />
    </section>
  );
}

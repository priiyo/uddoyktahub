"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion, type PanInfo } from "motion/react";
import { ArrowLeft, ArrowRight, BadgeCheck, GraduationCap, Lightbulb, Rocket, Banknote, LineChart, Quote } from "lucide-react";
import { useI18n } from "@/i18n";
import { Cover } from "@/components/shared/cards";
import { DemoBadge } from "@/components/ui/demo";
import { PHOTOS, type Photo } from "@/data/photos";
import { MODULE_ACCENT } from "@/lib/modules";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const DURATION = 7000;

type Story = {
  key: string;
  initials: string;
  name: [string, string];
  role: [string, string];
  place: [string, string];
  photo: Photo;
  accent: string;
  quote: [string, string];
  steps: { icon: typeof GraduationCap; wk: number; t: [string, string] }[];
  result: { amount: number; label: [string, string] };
  stats: { v: string; l: [string, string] }[];
};

/** Sample stories (DEMO). Names and figures are invented to show the journey; photos are scenes, not these people. */
const STORIES: Story[] = [
  {
    key: "rahima", initials: "RA", name: ["Rahima Akter", "রহিমা আক্তার"], role: ["Nakshi kantha maker", "নকশিকাঁথা শিল্পী"], place: ["Rajshahi", "রাজশাহী"],
    photo: PHOTOS.handSewing, accent: MODULE_ACCENT.studio.hex,
    quote: ["I used to sell only at the Friday haat. Now a gift shop in Dhaka orders cushion covers every month.", "আগে শুধু শুক্রবারের হাটে বিক্রি করতাম। এখন ঢাকার একটা গিফট শপ প্রতি মাসে কুশন কভার অর্ডার দেয়।"],
    steps: [
      { icon: GraduationCap, wk: 1, t: ["Joined the women's craft cohort", "নারী কারুশিল্প ব্যাচে যোগ"] },
      { icon: Lightbulb, wk: 5, t: ["Capstone became a ৳2,200 offer", "ক্যাপস্টোন থেকে ৳২,২০০-র অফার"] },
      { icon: Rocket, wk: 6, t: ["Listing checked and live", "লিস্টিং যাচাই হয়ে লাইভ"] },
      { icon: Banknote, wk: 7, t: ["First order paid via bKash", "বিকাশে প্রথম অর্ডার পরিশোধ"] },
    ],
    result: { amount: 7050, label: ["first order", "প্রথম অর্ডার"] },
    stats: [{ v: "4.9", l: ["rating", "রেটিং"] }, { v: "12", l: ["orders", "অর্ডার"] }],
  },
  {
    key: "farhan", initials: "FA", name: ["Farhan Ahmed", "ফারহান আহমেদ"], role: ["Logo and brand designer", "লোগো ও ব্র্যান্ড ডিজাইনার"], place: ["Chattogram", "চট্টগ্রাম"],
    photo: PHOTOS.designer, accent: MODULE_ACCENT.academy.hex,
    quote: ["Fixed packages meant I stopped haggling in comments. Buyers pick a package and pay.", "নির্দিষ্ট প্যাকেজ থাকায় কমেন্টে দরদাম বন্ধ। ক্রেতা প্যাকেজ বেছে নিয়ে পরিশোধ করেন।"],
    steps: [
      { icon: GraduationCap, wk: 1, t: ["Joined the Youth Enterprise cohort", "ইয়ুথ এন্টারপ্রাইজ ব্যাচে যোগ"] },
      { icon: Lightbulb, wk: 4, t: ["Built three brand packages", "তিনটি ব্র্যান্ড প্যাকেজ তৈরি"] },
      { icon: Rocket, wk: 5, t: ["Listing approved by ops", "অপস লিস্টিং অনুমোদন করল"] },
      { icon: Banknote, wk: 6, t: ["First order paid by card", "কার্ডে প্রথম অর্ডার পরিশোধ"] },
    ],
    result: { amount: 3500, label: ["first order", "প্রথম অর্ডার"] },
    stats: [{ v: "4.9", l: ["rating", "রেটিং"] }, { v: "86", l: ["reviews", "রিভিউ"] }],
  },
  {
    key: "shapla", initials: "SB", name: ["Shapla Begum", "শাপলা বেগম"], role: ["Bookkeeping for small shops", "ছোট দোকানের হিসাবরক্ষণ"], place: ["Barishal", "বরিশাল"],
    photo: PHOTOS.calculator, accent: MODULE_ACCENT.market.hex,
    quote: ["Three shops on my road now send me their books every month, and they pay through Nagad.", "আমার রাস্তার তিনটা দোকান এখন প্রতি মাসে হিসাব পাঠায়, নগদে পরিশোধ করে।"],
    steps: [
      { icon: GraduationCap, wk: 1, t: ["Joined the small-business finance course", "ছোট ব্যবসার ফিন্যান্স কোর্সে যোগ"] },
      { icon: Lightbulb, wk: 3, t: ["Priced a monthly books package", "মাসিক হিসাব প্যাকেজের দাম ঠিক"] },
      { icon: Rocket, wk: 4, t: ["Listing live in Barishal", "বরিশালে লিস্টিং লাইভ"] },
      { icon: Banknote, wk: 5, t: ["First order paid via Nagad", "নগদে প্রথম অর্ডার পরিশোধ"] },
    ],
    result: { amount: 2500, label: ["per month, repeat", "প্রতি মাসে, নিয়মিত"] },
    stats: [{ v: "3", l: ["regular clients", "নিয়মিত ক্লায়েন্ট"] }, { v: "4.8", l: ["rating", "রেটিং"] }],
  },
  {
    key: "sponsor", initials: "NK", name: ["Nusrat Karim", "নুসরাত করিম"], role: ["Programme lead, cohort sponsor", "প্রোগ্রাম লিড, ব্যাচ স্পনসর"], place: ["Dhaka", "ঢাকা"],
    photo: PHOTOS.meeting, accent: MODULE_ACCENT.inst.hex,
    quote: ["For the first time the report shows paid orders, not just attendance. That is what our board asks about.", "প্রথমবার রিপোর্টে শুধু উপস্থিতি নয়, পরিশোধিত অর্ডার দেখা যায়। বোর্ড ঠিক এটাই জানতে চায়।"],
    steps: [
      { icon: GraduationCap, wk: 1, t: ["Funded a cohort of 40", "৪০ জনের ব্যাচে অর্থায়ন"] },
      { icon: Lightbulb, wk: 6, t: ["28 capstones became offers", "২৮টি ক্যাপস্টোন অফার হলো"] },
      { icon: Banknote, wk: 10, t: ["19 sellers had a paid order", "১৯ জন বিক্রেতার পরিশোধিত অর্ডার"] },
      { icon: LineChart, wk: 12, t: ["Outcome report sent to the board", "ফলাফল রিপোর্ট বোর্ডে গেল"] },
    ],
    result: { amount: 412000, label: ["verified sales by the cohort", "ব্যাচের যাচাইকৃত বিক্রি"] },
    stats: [{ v: "48%", l: ["sold within 12 weeks", "১২ সপ্তাহে বিক্রি"] }, { v: "40", l: ["learners", "শিক্ষার্থী"] }],
  },
];

/** Auto-advancing carousel of sample learner/seller/sponsor stories. Pauses on hover, swipe on touch, still under reduced motion. */
export function LandingStories() {
  const { tx, bdt, num, lang } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-100px 0px" });
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const running = !reduce && inView && !paused;
  const s = STORIES[i];
  const L = (p: [string, string]) => (lang === "bn" ? p[1] : p[0]);

  const go = (n: number, d = n > i ? 1 : -1) => { setDir(d); setI((n + STORIES.length) % STORIES.length); };
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => go(i + 1, 1), DURATION);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, i]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60) go(i + 1, 1);
    else if (info.offset.x > 60) go(i - 1, -1);
  };

  return (
    <section className="overflow-x-clip bg-canvas">
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[13px] font-medium text-brand-600">
              {tx("Stories from the path", "পথের গল্প")} <DemoBadge label={tx("Sample stories. People, names and figures are invented to show the journey; photos show scenes, not these people.", "নমুনা গল্প। মানুষ, নাম ও সংখ্যা যাত্রাটা দেখাতে বানানো; ছবিগুলো দৃশ্য, এই মানুষদের নয়।")} />
            </p>
            <h2 className="mt-2 max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">
              {tx("From first class to", "প্রথম ক্লাস থেকে")} <span className="font-display font-normal text-brand-600 italic">{tx("first order.", "প্রথম অর্ডার।")}</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(i - 1, -1)} aria-label={tx("Previous story", "আগের গল্প")} className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink-800 shadow-[0_4px_12px_-6px_rgba(16,48,42,0.25)] transition hover:-translate-x-0.5 hover:text-brand-600">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => go(i + 1, 1)} aria-label={tx("Next story", "পরের গল্প")} className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-white shadow-[0_8px_20px_-8px_rgba(15,92,77,0.6)] transition hover:translate-x-0.5 hover:bg-brand-700">
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={ref}
          className="relative mt-10"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          aria-roledescription="carousel"
          aria-label={tx("Sample stories", "নমুনা গল্প")}
        >
          {/* soft accent glow behind the card, follows the story colour */}
          <motion.div className="pointer-events-none absolute -inset-x-6 -inset-y-8 -z-0 rounded-[48px] blur-3xl" animate={{ background: `radial-gradient(60% 60% at 30% 40%, ${s.accent}22, transparent 70%)` }} transition={{ duration: 1 }} aria-hidden />

          <div className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_30px_60px_-36px_rgba(16,48,42,0.35),0_2px_6px_rgba(16,24,40,0.04)]">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.div
                key={s.key}
                custom={dir}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 80 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -80 }}
                transition={{ duration: 0.7, ease: EASE }}
                drag={reduce ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={onDragEnd}
                className="grid cursor-grab touch-pan-y active:cursor-grabbing lg:grid-cols-[1.05fr_1fr]"
                aria-live="polite"
              >
                {/* Photo side */}
                <div className="relative min-h-[260px] min-w-0 overflow-hidden sm:min-h-[340px] lg:min-h-[480px]">
                  <motion.div className="absolute inset-0" initial={reduce ? false : { scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: DURATION / 1000, ease: "linear" }}>
                    <Cover hue={155} seed={s.key.length} photo={s.photo} width={900} className="h-full w-full" />
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c2620]/75 via-[#0c2620]/10 to-transparent" aria-hidden />
                  <span className="absolute inset-x-0 top-0 h-1" style={{ background: s.accent }} aria-hidden />

                  {/* persona chip: initials, never a face */}
                  <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6, ease: EASE }} className="absolute bottom-5 left-5 flex items-center gap-3 rounded-2xl bg-white/92 p-2.5 pr-4 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] backdrop-blur">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl text-[14px] font-semibold text-white" style={{ background: s.accent }}>{s.initials}</span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-[14.5px] font-semibold text-ink-900">{L(s.name)} <BadgeCheck className="h-4 w-4 text-market-600" /></span>
                      <span className="block truncate text-[12.5px] text-ink-600">{L(s.role)} · {L(s.place)}</span>
                    </span>
                  </motion.div>

                  {/* result badge */}
                  <motion.div initial={reduce ? false : { opacity: 0, scale: 0.8, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6, ease: EASE }} className="absolute top-5 right-5 rounded-2xl bg-night-900/90 px-4 py-3 text-white shadow-[0_16px_30px_-14px_rgba(0,0,0,0.6)] backdrop-blur">
                    <p className="text-[11px] tracking-wide text-white/65 uppercase">{L(s.result.label)}</p>
                    <p className="mt-0.5 text-[22px] font-semibold tabular text-lime-300">{bdt(s.result.amount)}</p>
                  </motion.div>
                </div>

                {/* Story side */}
                <div className="flex min-w-0 flex-col p-6 sm:p-8 lg:p-10">
                  <Quote className="h-7 w-7" style={{ color: s.accent }} aria-hidden />
                  <motion.blockquote initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 0.15, duration: 0.7, ease: EASE }} className="mt-3 text-[20px] leading-[1.4] font-medium tracking-[-0.01em] text-ink-900 sm:text-[23px]">
                    {L(s.quote)}
                  </motion.blockquote>

                  {/* week-by-week timeline */}
                  <ol className="relative mt-7 space-y-3.5">
                    <span className="absolute top-2 bottom-2 left-[17px] w-[2px] rounded-full bg-ink-100" aria-hidden />
                    <motion.span className="absolute top-2 left-[17px] w-[2px] origin-top rounded-full" style={{ background: s.accent, height: "calc(100% - 1rem)" }} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.3, duration: 1.6, ease: EASE }} aria-hidden />
                    {s.steps.map((st, k) => (
                      <motion.li key={k} initial={reduce ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + k * 0.35, duration: 0.5, ease: EASE }} className="relative flex items-center gap-3">
                        <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_-6px_rgba(16,24,40,0.45)]" style={{ background: k === s.steps.length - 1 ? s.accent : `${s.accent}cc` }}>
                          <st.icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1 text-[14px] text-ink-800">{L(st.t)}</span>
                        <span className="shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium tabular" style={{ background: `${s.accent}14`, color: s.accent }}>{tx("Week", "সপ্তাহ")} {num(st.wk)}</span>
                      </motion.li>
                    ))}
                  </ol>

                  <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-black/[0.06] pt-5 mt-7">
                    {s.stats.map((x, k) => (
                      <div key={k}>
                        <p className="text-[20px] font-semibold tabular text-ink-900">{lang === "bn" ? x.v.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]) : x.v}</p>
                        <p className="text-[12px] text-ink-500">{L(x.l)}</p>
                      </div>
                    ))}
                    <p className="ml-auto text-[11.5px] text-ink-400">{tx("Sample story", "নমুনা গল্প")}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* progress dots: each fills while its story is showing */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5" role="tablist">
            {STORIES.map((st, k) => (
              <button
                key={st.key}
                type="button"
                role="tab"
                aria-selected={k === i}
                aria-label={L(st.name)}
                onClick={() => go(k)}
                className={cn("group flex items-center gap-2 rounded-full border px-2 py-1.5 transition-all duration-300", k === i ? "border-black/[0.08] bg-white pr-3 shadow-[0_6px_16px_-10px_rgba(16,48,42,0.4)]" : "border-transparent hover:bg-white/70")}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white" style={{ background: st.accent, opacity: k === i ? 1 : 0.55 }}>{st.initials}</span>
                {k === i && (
                  <span className="relative h-1.5 w-14 overflow-hidden rounded-full bg-ink-100 sm:w-20">
                    <motion.span
                      key={`${st.key}-${running}`}
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{ background: st.accent }}
                      initial={{ width: reduce ? "100%" : "0%" }}
                      animate={{ width: running || reduce ? "100%" : "0%" }}
                      transition={{ duration: running ? DURATION / 1000 : 0, ease: "linear" }}
                    />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

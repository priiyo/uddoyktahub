"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowUpRight, Banknote, GraduationCap, LineChart, Lightbulb, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Five-step path as a row of cards joined by a line that fills on scroll. No sticky elements. */
export function LandingSteps() {
  const { tx, num } = useI18n();
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const inView = useInView(listRef, { margin: "-80px 0px" });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduce || !inView || paused) return;
    const id = setInterval(() => setActive((a) => (a + 1) % 5), 2400);
    return () => clearInterval(id);
  }, [reduce, inView, paused]);
  const steps = [
    { icon: GraduationCap, c: "#7c5cff", t: tx("Learn", "শিখুন"), b: tx("Join a cohort of 30 to 50, with a trainer from your district. Classes in Bangla.", "৩০–৫০ জনের ব্যাচে যোগ দিন, নিজের জেলার প্রশিক্ষকের সঙ্গে। ক্লাস বাংলায়।"), href: "/programmes" },
    { icon: Lightbulb, c: "#ff6a3d", t: tx("Build", "গড়ুন"), b: tx("Business Studio turns your capstone into an offer: who buys, at what price, how fast.", "বিজনেস স্টুডিও ক্যাপস্টোনকে অফারে রূপ দেয়: কে কিনবে, কত দামে, কত দিনে।"), href: "/register" },
    { icon: Rocket, c: "#1fa57a", t: tx("Launch", "চালু করুন"), b: tx("A person on the ops team checks the listing before it goes live.", "লাইভের আগে অপস টিমের একজন লিস্টিং দেখে নেন।"), href: "/marketplace" },
    { icon: Banknote, c: "#e8a33d", t: tx("Earn", "আয় করুন"), b: tx("Buyers pay by bKash, Nagad or card. Paid only when the provider confirms.", "ক্রেতা বিকাশ, নগদ বা কার্ডে দেন। প্রোভাইডার নিশ্চিত করলেই পরিশোধিত।"), href: "/marketplace" },
    { icon: LineChart, c: "#b04aa0", t: tx("Scale", "বড় হোন"), b: tx("Completed orders reach the sponsor's report, which funds the next cohort.", "সম্পন্ন অর্ডার স্পনসরের রিপোর্টে যায়, যা পরের ব্যাচের অর্থায়ন আনে।"), href: "/institutions" },
  ];
  return (
    <section className="bg-[#eaf2ee]">
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">
            {tx("Five steps,", "পাঁচ ধাপ,")} <span className="font-display font-normal text-brand-600 italic">{tx("one record.", "একটাই রেকর্ড।")}</span>
          </h2>
          <div className="max-w-sm">
          <p className="text-[15px] text-ink-600">{tx("The same account carries a learner from the first class to the first paid order. Nothing is typed twice.", "একই অ্যাকাউন্ট প্রথম ক্লাস থেকে প্রথম পরিশোধিত অর্ডার পর্যন্ত। কিছু দুবার লিখতে হয় না।")}</p>
            <Link href="/register" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-brand-700">{tx("Start with step 1", "ধাপ ১ থেকে শুরু করুন")} <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>

        <div ref={listRef} className="relative mt-12" onMouseLeave={() => setPaused(false)}>
          {/* connecting line (desktop): fills up to the active step */}
          <div className="absolute top-6 right-[10%] left-[10%] hidden h-[3px] -translate-y-1/2 rounded-full bg-ink-100 lg:block" aria-hidden>
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#7c5cff] via-[#1fa57a] to-[#b04aa0]"
              initial={false}
              animate={{ scaleX: reduce ? 1 : inView ? Math.max(active / 4, 0.02) : 0 }}
              transition={{ duration: 0.9, ease: EASE }}
            />
          </div>
          <ol className="grid gap-4 lg:grid-cols-5">
            {steps.map((s, i) => {
              const on = !reduce && i === active;
              const done = !reduce && i < active;
              return (
                <motion.li
                  key={s.href + i}
                  initial={reduce ? false : { opacity: 0, y: 36, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "0px 0px -60px 0px" }}
                  transition={{ duration: 0.7, delay: i * 0.12, ease: EASE }}
                  onMouseEnter={() => { setPaused(true); setActive(i); }}
                  onFocus={() => { setPaused(true); setActive(i); }}
                  className="group relative min-w-0"
                >
                  <div className="flex justify-start lg:justify-center">
                    <motion.span
                      animate={on ? { scale: [1, 1.14, 1], rotate: [0, -6, 0] } : { scale: 1, rotate: 0 }}
                      transition={{ duration: 0.8, ease: EASE }}
                      className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-[0_12px_24px_-10px_rgba(16,24,40,0.45)]"
                      style={{ background: s.c }}
                    >
                      {on && <span className="step-ping absolute inset-0 rounded-2xl" style={{ background: s.c }} aria-hidden />}
                      <span className="absolute -inset-1 rounded-[20px] transition-opacity duration-500" style={{ boxShadow: `0 0 0 3px ${s.c}33`, opacity: on || done ? 1 : 0 }} aria-hidden />
                      <s.icon className="relative h-5 w-5" />
                    </motion.span>
                  </div>
                  <motion.div
                    animate={{ y: on ? -8 : 0 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="mt-4 h-[calc(100%-4rem)]"
                  >
                    <Link
                      href={s.href}
                      className="relative block h-full overflow-hidden rounded-[20px] border bg-white p-5 transition-[box-shadow,border-color] duration-500"
                      style={{
                        borderColor: on ? `${s.c}55` : "rgba(16,48,42,0.08)",
                        boxShadow: on ? `0 26px 50px -22px ${s.c}66, 0 2px 6px rgba(16,24,40,0.06)` : "0 10px 28px -18px rgba(16,48,42,0.28), 0 1px 2px rgba(16,24,40,0.04)",
                      }}
                    >
                      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: s.c }} aria-hidden />
                      <motion.span
                        className="absolute inset-x-0 top-0 h-full origin-top"
                        style={{ background: `linear-gradient(180deg, ${s.c}14, transparent 60%)` }}
                        animate={{ opacity: on ? 1 : 0 }}
                        transition={{ duration: 0.5 }}
                        aria-hidden
                      />
                      <p className="relative text-[12px] font-semibold tabular" style={{ color: s.c }}>{tx("Step", "ধাপ")} {num(i + 1)}</p>
                      <h3 className="relative mt-1 text-[19px] font-semibold tracking-[-0.01em] text-ink-900">{s.t}</h3>
                      <p className="relative mt-2 text-[14px] leading-relaxed text-ink-600">{s.b}</p>
                      <span className="relative mt-4 inline-flex items-center gap-1 text-[13px] font-medium" style={{ color: on ? s.c : undefined }}>
                        {tx("See it", "দেখুন")}
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </Link>
                  </motion.div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, BadgeCheck, Check, Coins, CreditCard, Loader2, ShieldCheck, ShoppingBag, WalletMinimal } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const METHODS = [
  { k: "bKash", bn: "বিকাশ", c: "#e2136e" },
  { k: "Nagad", bn: "নগদ", c: "#f6921e" },
  { k: "Card", bn: "কার্ড", c: "#2563a8" },
];

function useTick(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -40px 0px" });
  const reduce = useReducedMotion();
  const [t, setT] = useState(reduce ? 2 : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const id = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [inView, reduce, ms]);
  return [ref, t, !!reduce] as const;
}

/** Looping sample of one payment: checkout -> provider confirms -> order paid. No wallet in between. */
function PaymentFlow() {
  const { tx, lang } = useI18n();
  const [ref, t, reduce] = useTick(1500);
  const phase = t % 4; // 0 checkout, 1 confirming, 2 paid, 3 hold
  const m = METHODS[Math.floor(t / 4) % METHODS.length];
  const mName = lang === "bn" ? m.bn : m.k;
  const steps = [
    { icon: ShoppingBag, t: tx("Buyer pays at checkout", "ক্রেতা চেকআউটে পরিশোধ করেন"), on: phase >= 0 },
    { icon: ShieldCheck, t: tx(`${m.k} confirms the payment`, `${m.bn} পেমেন্ট নিশ্চিত করে`), on: phase >= 1 },
    { icon: BadgeCheck, t: tx("Order is marked Paid", "অর্ডার পরিশোধিত হয়"), on: phase >= 2 },
  ];
  return (
    <div ref={ref} className="relative overflow-hidden rounded-[24px] bg-night-900 p-5 text-white sm:p-6">
      <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="relative flex items-center justify-between">
        <p className="text-[12px] font-medium text-white/55">{tx("How one payment moves", "একটি পেমেন্ট কীভাবে চলে")}</p>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-semibold text-white/60">{tx("Sample", "নমুনা")}</span>
      </div>

      {/* checkout mini card */}
      <div className="relative mt-4 rounded-2xl bg-white p-4 text-ink-900">
        <div className="flex items-center justify-between"><span className="text-[12px] text-ink-500">{tx("Logo & brand identity", "লোগো ও ব্র্যান্ড পরিচিতি")}</span><b className="text-[18px] font-semibold tabular">৳9,500</b></div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {METHODS.map((x) => {
            const sel = x.k === m.k;
            return (
              <span key={x.k} className={cn("relative flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[12.5px] font-semibold transition-colors duration-300", sel ? "border-transparent text-white" : "border-black/10 text-ink-500")} style={sel ? { background: x.c } : undefined}>
                {x.k === "Card" && <CreditCard className="h-3.5 w-3.5" />}{lang === "bn" ? x.bn : x.k}
              </span>
            );
          })}
        </div>
      </div>

      {/* steps */}
      <ol className="relative mt-5 space-y-3">
        <span className="absolute top-4 bottom-4 left-[17px] w-px bg-white/12" aria-hidden />
        <motion.span className="absolute left-[17px] top-4 w-px origin-top bg-lime-300" animate={{ height: phase === 0 ? "0%" : phase === 1 ? "42%" : "84%" }} transition={{ duration: reduce ? 0 : 0.6, ease: EASE }} aria-hidden />
        {steps.map((s, i) => {
          const active = i === Math.min(phase, 2);
          const done = s.on && !active;
          return (
            <li key={i} className="relative flex items-center gap-3">
              <span className={cn("relative z-10 flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full border transition-colors duration-300", s.on ? (i === 2 ? "border-lime-300 bg-lime-300 text-night-900" : "border-mint-400 bg-night-800 text-mint-400") : "border-white/15 bg-night-900 text-white/35")}>
                {i === 1 && phase === 1 ? <Loader2 className="h-4 w-4 animate-spin" /> : done ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                {active && !reduce && <span className="absolute inset-0 animate-ping rounded-full border border-lime-300/50" />}
              </span>
              <span className={cn("text-[14px] transition-colors duration-300", s.on ? "text-white" : "text-white/40")}>{s.t}</span>
              {i === 2 && (
                <AnimatePresence>
                  {phase >= 2 && <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="ml-auto rounded-full bg-lime-300 px-2.5 py-0.5 text-[11.5px] font-bold text-night-900">{tx("PAID", "পরিশোধিত")}</motion.span>}
                </AnimatePresence>
              )}
            </li>
          );
        })}
      </ol>

      <div className="relative mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10"><WalletMinimal className="h-4 w-4 text-white/60" /><span className="absolute h-px w-6 rotate-[-35deg] bg-[#ff8a7a]" aria-hidden /></span>
        <p className="text-[12.5px] leading-snug text-white/70">{tx(`No wallet in between. UddoyktaHub never holds a balance; ${mName === "Card" ? "the card gateway" : mName} confirms, the order turns Paid.`, `মাঝে কোনো ওয়ালেট নেই। উদ্যোক্তাহাব কোনো ব্যালেন্স রাখে না; ${mName} নিশ্চিত করলে অর্ডার পরিশোধিত হয়।`)}</p>
      </div>
    </div>
  );
}

export function LandingAnswers({ h2, pill }: { h2: string; pill: string }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const qa = [
    { icon: Coins, c: "#c27a12", q: tx("What does it cost me?", "আমার খরচ কত?"), a: tx("Nothing if a sponsor funds your batch. Self-paced courses cost ৳1,800 to ৳3,200, and the freelancing course is free. Selling later has a 10% fee on paid orders (sample rate).", "স্পনসর ব্যাচের খরচ দিলে কিছুই না। নিজের গতিতে কোর্স ৳১,৮০০ থেকে ৳৩,২০০, আর ফ্রিল্যান্সিং কোর্স ফ্রি। পরে বিক্রি করলে পরিশোধিত অর্ডারে ১০% ফি (নমুনা হার)।") },
    { icon: CreditCard, c: "#2563a8", q: tx("How do buyers pay?", "ক্রেতারা কীভাবে পরিশোধ করেন?"), a: tx("With bKash, Nagad or a card, at checkout. The seller sees the order as paid as soon as the provider confirms it.", "চেকআউটে বিকাশ, নগদ বা কার্ডে। প্রোভাইডার নিশ্চিত করলেই বিক্রেতা অর্ডারটি পরিশোধিত দেখেন।") },
    { icon: ShieldCheck, c: "#0f5c4d", q: tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), a: tx("No. There is no wallet. The order is marked paid only when bKash, Nagad or the card gateway confirms it.", "না। কোনো ওয়ালেট নেই। বিকাশ, নগদ বা কার্ড গেটওয়ে নিশ্চিত করলেই অর্ডার পরিশোধিত হয়।") },
  ];
  return (
    <section className="bg-[#eaf2ee]">
      <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-20">
        <div className="min-w-0">
          <h2 className={h2}>{tx("Straight answers", "সোজা উত্তর")}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-600">{tx("Money questions first, because they matter most.", "টাকার প্রশ্ন আগে, কারণ এগুলোই সবচেয়ে জরুরি।")}</p>
          <div className="mt-7"><PaymentFlow /></div>
        </div>
        <dl className="grid content-start gap-3">
          {qa.map((x, i) => (
            <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.08, duration: 0.55, ease: EASE }} className="group flex gap-4 rounded-[20px] border border-black/[0.05] bg-white p-5 shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-18px_rgba(16,48,42,0.18)] transition-transform duration-300 hover:-translate-y-0.5 sm:p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${x.c}14`, color: x.c, boxShadow: `inset 0 0 0 1px ${x.c}24` }}><x.icon className="h-5 w-5" /></span>
              <div className="min-w-0">
                <dt className="text-[17px] font-semibold text-ink-900">{x.q}</dt>
                <dd className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-600">{x.a}</dd>
              </div>
            </motion.div>
          ))}
          <Link href="/plans" className={`mt-1 w-fit ${pill}`}>{tx("See plans and pricing", "প্ল্যান ও মূল্য দেখুন")}<ArrowRight className="h-3.5 w-3.5" /></Link>
        </dl>
      </div>
    </section>
  );
}

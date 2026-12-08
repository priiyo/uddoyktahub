"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpen, Check, Store } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { LangToggle } from "./topbar";
import { useI18n } from "@/i18n";
import { Ring } from "@/components/ent/kit";
import { AuthPanelCtx, IntentPreview, type Intent, type IntentDetails } from "@/components/auth/intent";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Three small product moments that rotate: learn, sell, get paid. Sample data. */
function Story() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((x) => (x + 1) % 3), 3800);
    return () => clearInterval(id);
  }, [reduce]);
  const slides = [
    { h: tx("Learn with a cohort, in Bangla.", "ব্যাচের সঙ্গে বাংলায় শিখুন।") },
    { h: tx("Turn what you learnt into an offer.", "শেখাকে অফারে রূপ দিন।") },
    { h: tx("Get paid by bKash, Nagad or card.", "বিকাশ, নগদ বা কার্ডে টাকা পান।") },
  ];
  return (
    <div className="flex flex-1 flex-col">
      {/* graphic stage */}
      <div className="relative mx-auto my-auto flex h-[300px] w-full max-w-[380px] items-center justify-center">
        <div className="absolute inset-x-6 inset-y-4 rounded-[28px] border border-white/10 bg-white/[0.03]" aria-hidden />
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14, scale: 0.98 }} transition={{ duration: 0.5, ease: EASE }} className="relative w-[290px]">
            {i === 0 && (
              <div className="rounded-[22px] bg-white p-5 text-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center gap-4">
                  <Ring value={72} size={64} stroke={7} color="#0f5c4d" track="#e6efe9"><span className="text-[14px] font-semibold tabular">72%</span></Ring>
                  <div className="min-w-0"><p className="text-[11.5px] text-ink-500">{tx("Business Foundations", "ব্যবসার ভিত্তি")}</p><p className="text-[15px] font-semibold">{tx("Lesson 5 of 9", "পাঠ ৫ / ৯")}</p></div>
                </div>
                <div className="mt-4 flex gap-1">{Array.from({ length: 9 }, (_, k) => <motion.span key={k} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2 + k * 0.05 }} className={`h-1.5 flex-1 origin-left rounded-full ${k < 5 ? "bg-mint-400" : k === 5 ? "bg-night-900" : "bg-ink-100"}`} />)}</div>
                <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-500"><BookOpen className="h-3.5 w-3.5 text-brand-600" />{tx("Next: Check your understanding", "পরের: বোঝাপড়া যাচাই")}</p>
              </div>
            )}
            {i === 1 && (
              <div className="rounded-[22px] bg-white p-5 text-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f3ec] text-market-600"><Store className="h-4 w-4" /></span><motion.span initial={reduce ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="rounded-full bg-[#e8f3ec] px-2.5 py-0.5 text-[11px] font-semibold text-market-600">{tx("Published", "প্রকাশিত")}</motion.span></div>
                <p className="mt-3 text-[15px] leading-snug font-semibold">{tx("Nakshi kantha cushion covers", "নকশিকাঁথা কুশন কভার")}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px]">
                  {[["Basic", "৳1,800"], ["Standard", "৳3,200"], ["Premium", "৳5,500"]].map(([p, v], k) => <motion.span key={p} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + k * 0.1 }} className={`rounded-xl px-1 py-2 ${k === 1 ? "bg-night-900 text-white" : "bg-ink-50 text-ink-700"}`}><span className="block opacity-70">{p}</span><b className="tabular">{v}</b></motion.span>)}
                </div>
              </div>
            )}
            {i === 2 && (
              <div className="rounded-[22px] bg-white p-5 text-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between"><span className="rounded-lg bg-[#e2136e] px-2 py-1 text-[11px] font-bold text-white">bKash</span><span className="text-[11.5px] text-ink-500">ORD-1175</span></div>
                <p className="mt-4 text-[12px] text-ink-500">{tx("Order total", "অর্ডারের মোট")}</p>
                <p className="text-[28px] leading-none font-semibold tabular">৳9,500</p>
                <div className="mt-4 flex items-center gap-2 text-[12px] text-ink-500"><Check className="h-4 w-4 text-success-600" />{tx("Provider confirmed", "প্রোভাইডার নিশ্চিত করেছে")}</div>
                <motion.span initial={reduce ? false : { scale: 1.6, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ delay: 0.45, type: "spring", stiffness: 260, damping: 14 }} className="absolute top-14 right-5 rounded-lg border-2 border-night-900 bg-lime-300 px-2.5 py-1 text-[13px] font-extrabold tracking-wider text-night-900">{tx("PAID", "পরিশোধিত")}</motion.span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div>
        <AnimatePresence mode="wait">
          <motion.p key={i} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease: EASE }} className="max-w-md text-[30px] leading-[1.1] font-semibold tracking-[-0.03em]">{slides[i].h}</motion.p>
        </AnimatePresence>
        <div className="mt-5 flex items-center gap-2">
          {slides.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={tx(`Show slide ${k + 1}`, `স্লাইড ${k + 1}`)} className={`h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-8 bg-lime-300" : "w-3 bg-white/25 hover:bg-white/40"}`} />)}
          <span className="ml-auto text-[11px] text-white/40">{tx("Sample screens", "নমুনা স্ক্রিন")}</span>
        </div>
      </div>
    </div>
  );
}

/** Left-panel preview that follows the sign-up intent form. */
function IntentStage({ intent, d, name }: { intent: Intent; d: IntentDetails; name: string }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const heads: Record<Intent, string> = {
    learn: tx("Your plan builds as you choose.", "আপনি বাছাই করলেই পরিকল্পনা তৈরি হয়।"),
    sell: tx("This is how buyers will see you.", "ক্রেতারা আপনাকে এভাবে দেখবেন।"),
    buy: tx("Your first request, ready to send.", "আপনার প্রথম অনুরোধ, পাঠাতে প্রস্তুত।"),
    institution: tx("Every cohort ends in a report.", "প্রতিটি ব্যাচ শেষ হয় একটি রিপোর্টে।"),
  };
  return (
    <div className="flex flex-1 flex-col">
      <div className="relative mx-auto my-auto flex min-h-[320px] w-full max-w-[380px] items-center justify-center">
        <div className="absolute inset-x-4 inset-y-2 rounded-[28px] border border-white/10 bg-white/[0.03]" aria-hidden />
        <AnimatePresence mode="wait">
          <motion.div key={intent} initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.45, ease: EASE }} className="relative">
            <IntentPreview intent={intent} d={d} name={name} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div>
        <AnimatePresence mode="wait">
          <motion.p key={intent} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease: EASE }} className="max-w-md text-[30px] leading-[1.1] font-semibold tracking-[-0.03em]">{heads[intent]}</motion.p>
        </AnimatePresence>
        <p className="mt-5 text-right text-[11px] text-white/40">{tx("Sample preview", "নমুনা প্রিভিউ")}</p>
      </div>
    </div>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { tx } = useI18n();
  const [panel, setPanel] = useState<{ intent: Intent; d: IntentDetails; name: string } | null>(null);
  return (
    <AuthPanelCtx.Provider value={{ panel, setPanel }}>
    <div className="min-h-dvh bg-[#eaf2ee] p-0 sm:p-3 lg:p-4">
      <div className="grid grid-cols-1 min-h-dvh overflow-hidden bg-surface sm:min-h-[calc(100dvh-24px)] sm:rounded-[28px] sm:shadow-[0_30px_80px_-40px_rgba(16,48,42,0.35)] lg:min-h-[calc(100dvh-32px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <aside className="relative m-2.5 hidden overflow-hidden rounded-[22px] bg-night-900 text-white lg:sticky lg:top-[26px] lg:flex lg:h-[calc(100dvh-52px)] lg:flex-col lg:self-start">
          <div className="spot-dots pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <div className="relative flex flex-1 flex-col p-9 xl:p-11">
            <Link href="/" aria-label="UddoyktaHub home" className="w-fit"><Logo light sub={tx("Bangladesh", "বাংলাদেশ")} /></Link>
            {panel ? <IntentStage {...panel} /> : <Story />}
          </div>
        </aside>
        <div className="flex min-w-0 flex-col">
          <div className="flex h-16 items-center justify-between px-5 sm:px-8">
            <Link href="/" className="lg:invisible" aria-label="UddoyktaHub home"><Logo /></Link>
            <LangToggle />
          </div>
          <main id="main" className="flex flex-1 items-start justify-center px-5 pt-2 pb-14 sm:px-8 lg:items-center">
            <div className="w-full max-w-[440px]">{children}</div>
          </main>
          <p className="px-5 pb-5 text-center text-[11.5px] text-ink-400 sm:px-8">{tx("Prototype · all data is sample data", "প্রোটোটাইপ · সব ডেটা নমুনা")}</p>
        </div>
      </div>
    </div>
    </AuthPanelCtx.Provider>
  );
}

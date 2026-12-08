"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowUpRight, BadgeCheck, CalendarClock, CheckCircle2, Circle, GraduationCap, LineChart, Package, PlayCircle, Store } from "lucide-react";
import { useI18n } from "@/i18n";
import { DemoBadge } from "@/components/ui/demo";
import { MODULE_ACCENT } from "@/lib/modules";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const CYCLE = 6500;

type TabKey = "learner" | "seller" | "sponsor";

/** "See the product": tabs switch a mock app window (sample data). Auto-cycles while in view, pauses on hover. */
export function LandingProduct() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-100px 0px" });
  const [tab, setTab] = useState<TabKey>("learner");
  const [paused, setPaused] = useState(false);
  const tabs: { k: TabKey; icon: typeof GraduationCap; label: string; sub: string; accent: string; href: string }[] = [
    { k: "learner", icon: GraduationCap, label: tx("Learner", "শিক্ষার্থী"), sub: tx("Classes, capstone, next step", "ক্লাস, ক্যাপস্টোন, পরের ধাপ"), accent: MODULE_ACCENT.academy.hex, href: "/programmes" },
    { k: "seller", icon: Store, label: tx("Seller", "বিক্রেতা"), sub: tx("Orders, payments, reviews", "অর্ডার, পেমেন্ট, রিভিউ"), accent: MODULE_ACCENT.market.hex, href: "/marketplace" },
    { k: "sponsor", icon: LineChart, label: tx("Sponsor", "স্পনসর"), sub: tx("Cohort outcomes, reports", "ব্যাচের ফলাফল, রিপোর্ট"), accent: MODULE_ACCENT.inst.hex, href: "/institutions" },
  ];
  const idx = tabs.findIndex((t) => t.k === tab);
  const running = !reduce && inView && !paused;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setTab(tabs[(idx + 1) % 3].k), CYCLE);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, idx]);
  const cur = tabs[idx];

  return (
    <section className="overflow-x-clip">
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">
            {tx("See the product,", "প্রোডাক্টটা দেখুন,")} <span className="font-display font-normal text-brand-600 italic">{tx("from each side.", "প্রতিটি দিক থেকে।")}</span>
          </h2>
          <p className="max-w-sm text-[15px] text-ink-600">{tx("One account, three very different screens. These are sample views of the prototype.", "একটি অ্যাকাউন্ট, তিনটি আলাদা স্ক্রিন। এগুলো প্রোটোটাইপের নমুনা ভিউ।")}</p>
        </div>

        <div ref={ref} className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {/* tabs */}
          <div role="tablist" aria-label={tx("Product views", "প্রোডাক্ট ভিউ")} className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {tabs.map((t) => {
              const on = t.k === tab;
              return (
                <button
                  key={t.k}
                  role="tab"
                  aria-selected={on}
                  type="button"
                  onClick={() => setTab(t.k)}
                  className={cn("relative min-w-[200px] shrink-0 overflow-hidden rounded-2xl border p-4 text-left transition-colors duration-300 lg:min-w-0", on ? "border-black/[0.08] bg-white shadow-[0_18px_36px_-22px_rgba(16,48,42,0.4)]" : "border-transparent bg-white/50 hover:bg-white/80")}
                >
                  {on && <motion.span layoutId="peek-bar" className="absolute inset-y-3 left-0 w-1 rounded-r-full" style={{ background: t.accent }} transition={{ duration: 0.5, ease: EASE }} />}
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white transition-opacity" style={{ background: t.accent, opacity: on ? 1 : 0.6 }}><t.icon className="h-4 w-4" /></span>
                    <span>
                      <span className="block text-[15.5px] font-semibold text-ink-900">{t.label}</span>
                      <span className="block text-[12.5px] text-ink-500">{t.sub}</span>
                    </span>
                  </span>
                  {on && (
                    <span className="absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full bg-ink-100">
                      <motion.span key={`${t.k}-${running}`} className="block h-full" style={{ background: t.accent }} initial={{ width: "0%" }} animate={{ width: running ? "100%" : "0%" }} transition={{ duration: running ? CYCLE / 1000 : 0, ease: "linear" }} />
                    </span>
                  )}
                </button>
              );
            })}
            <Link href={cur.href} className="hidden items-center gap-1 px-2 pt-2 text-[13.5px] font-medium lg:inline-flex" style={{ color: cur.accent }}>
              {tx("Open this side", "এই দিকটা খুলুন")} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* window */}
          <div className="relative min-w-0">
            <motion.div className="pointer-events-none absolute -inset-6 rounded-[40px] blur-3xl" animate={{ background: `radial-gradient(50% 50% at 60% 50%, ${cur.accent}26, transparent 70%)` }} transition={{ duration: 0.8 }} aria-hidden />
            <div className="relative overflow-hidden rounded-[22px] border border-black/[0.07] bg-white shadow-[0_40px_80px_-40px_rgba(16,48,42,0.45)]">
              <div className="flex items-center gap-2 border-b border-black/[0.06] bg-[#f6f8f7] px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" /><span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c941]" />
                <span className="ml-3 truncate rounded-md bg-white px-3 py-1 text-[11.5px] text-ink-500 ring-1 ring-black/[0.05]">uddoyktahub.app/{tab === "learner" ? "learn" : tab === "seller" ? "seller" : "institution"}</span>
                <DemoBadge className="ml-auto" />
              </div>
              <div className="relative min-h-[380px] p-5 sm:p-6">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={tab}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12, filter: "blur(6px)" }}
                    transition={{ duration: 0.45, ease: EASE }}
                  >
                    {tab === "learner" && <LearnerView accent={cur.accent} />}
                    {tab === "seller" && <SellerView accent={cur.accent} />}
                    {tab === "sponsor" && <SponsorView accent={cur.accent} />}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const card = "rounded-2xl border border-black/[0.06] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]";
const pop = (d: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.45, ease: EASE } });

function LearnerView({ accent }: { accent: string }) {
  const { tx, num } = useI18n();
  const lessons = [
    [tx("Who is my buyer?", "আমার ক্রেতা কে?"), true],
    [tx("Pricing a package", "প্যাকেজের দাম ঠিক করা"), true],
    [tx("Photos that sell", "যে ছবি বিক্রি করে"), false],
    [tx("Capstone: your first offer", "ক্যাপস্টোন: প্রথম অফার"), false],
  ] as const;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.3fr_1fr]">
      <motion.div {...pop(0.05)} className={card}>
        <p className="text-[12px] font-medium" style={{ color: accent }}>{tx("Youth Enterprise cohort · week 4", "ইয়ুথ এন্টারপ্রাইজ ব্যাচ · সপ্তাহ ৪")}</p>
        <p className="mt-1 text-[18px] font-semibold text-ink-900">{tx("Start a small business", "ছোট ব্যবসা শুরু")}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink-100">
          <motion.div className="h-full rounded-full" style={{ background: accent }} initial={{ width: "0%" }} animate={{ width: "62%" }} transition={{ delay: 0.25, duration: 1.2, ease: EASE }} />
        </div>
        <p className="mt-1.5 text-[12px] text-ink-500">{num(62)}% {tx("complete", "সম্পন্ন")}</p>
        <ul className="mt-4 space-y-2">
          {lessons.map(([t, done], k) => (
            <motion.li key={k} {...pop(0.3 + k * 0.1)} className="flex items-center gap-2.5 text-[13.5px] text-ink-800">
              {done ? <CheckCircle2 className="h-4 w-4" style={{ color: accent }} /> : <Circle className="h-4 w-4 text-ink-300" />}
              <span className={done ? "text-ink-500 line-through decoration-ink-300" : ""}>{t}</span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
      <div className="grid gap-4">
        <motion.div {...pop(0.15)} className={card}>
          <p className="flex items-center gap-1.5 text-[12px] text-ink-500"><CalendarClock className="h-3.5 w-3.5" /> {tx("Next live class", "পরের লাইভ ক্লাস")}</p>
          <p className="mt-1 text-[15px] font-semibold text-ink-900">{tx("Thu, 7:30 PM", "বৃহঃ, সন্ধ্যা ৭:৩০")}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-white" style={{ background: accent }}><PlayCircle className="h-3.5 w-3.5" /> {tx("Join class", "ক্লাসে যোগ দিন")}</span>
        </motion.div>
        <motion.div {...pop(0.25)} className={card}>
          <p className="text-[12px] text-ink-500">{tx("Trainer feedback", "প্রশিক্ষকের মতামত")}</p>
          <p className="mt-1 text-[13.5px] leading-snug text-ink-800">{tx("“Good price. Add a delivery day to the package.”", "“দাম ভালো। প্যাকেজে ডেলিভারির দিন যোগ করুন।”")}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-500"><span className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold text-white" style={{ background: accent }}>TM</span> {tx("Sample trainer", "নমুনা প্রশিক্ষক")}</p>
        </motion.div>
      </div>
    </div>
  );
}

function SellerView({ accent }: { accent: string }) {
  const { tx, bdt } = useI18n();
  const orders = [
    ["ORD-1175", tx("Cushion covers ×4", "কুশন কভার ×৪"), 7050, tx("Paid · bKash", "পরিশোধিত · বিকাশ"), true],
    ["ORD-1168", tx("Logo package", "লোগো প্যাকেজ"), 3500, tx("Paid · Card", "পরিশোধিত · কার্ড"), true],
    ["ORD-1162", tx("Monthly books", "মাসিক হিসাব"), 2500, tx("Awaiting payment", "পেমেন্টের অপেক্ষায়"), false],
  ] as const;
  const bars = [30, 45, 38, 62, 55, 80, 72];
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1.3fr]">
      <div className="grid gap-4">
        <motion.div {...pop(0.05)} className={card}>
          <p className="text-[12px] text-ink-500">{tx("Paid this month", "এই মাসে পরিশোধিত")}</p>
          <p className="mt-1 text-[26px] font-semibold tabular text-ink-900">{bdt(18450)}</p>
          <div className="mt-3 flex h-16 items-end gap-1.5">
            {bars.map((h, k) => (
              <motion.span key={k} className="flex-1 origin-bottom rounded-t-md" style={{ background: k === bars.length - 2 ? accent : `${accent}40`, height: `${h}%` }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 + k * 0.06, duration: 0.6, ease: EASE }} />
            ))}
          </div>
          <p className="mt-2 text-[11.5px] text-ink-400">{tx("Counted only after the provider confirms", "প্রোভাইডার নিশ্চিত করার পরেই গণনা")}</p>
        </motion.div>
        <motion.div {...pop(0.15)} className={cn(card, "flex items-center gap-3")}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: accent }}><BadgeCheck className="h-4 w-4" /></span>
          <span><span className="block text-[13.5px] font-semibold text-ink-900">{tx("Listing live", "লিস্টিং লাইভ")}</span><span className="block text-[12px] text-ink-500">{tx("Checked by ops on 12 Nov", "১২ নভে. অপস যাচাই করেছে")}</span></span>
        </motion.div>
      </div>
      <motion.div {...pop(0.1)} className={card}>
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-900"><Package className="h-4 w-4" style={{ color: accent }} /> {tx("Recent orders", "সাম্প্রতিক অর্ডার")}</p>
        <ul className="mt-3 divide-y divide-black/[0.05]">
          {orders.map(([id, t, amt, st, paid], k) => (
            <motion.li key={id} {...pop(0.25 + k * 0.12)} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium text-ink-900">{t}</span>
                <span className="block text-[11.5px] text-ink-400 tabular">{id}</span>
              </span>
              <span className="text-right">
                <span className="block text-[13.5px] font-semibold tabular text-ink-900">{bdt(amt)}</span>
                <span className={cn("mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", paid ? "text-white" : "bg-gold-50 text-gold-700")} style={paid ? { background: accent } : undefined}>{st}</span>
              </span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

function SponsorView({ accent }: { accent: string }) {
  const { tx, num } = useI18n();
  const funnel = [
    [tx("Enrolled", "ভর্তি"), 40],
    [tx("Finished capstone", "ক্যাপস্টোন শেষ"), 33],
    [tx("Offer live", "অফার লাইভ"), 28],
    [tx("First paid order", "প্রথম পরিশোধিত অর্ডার"), 19],
  ] as const;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.4fr_1fr]">
      <motion.div {...pop(0.05)} className={card}>
        <p className="text-[12px] font-medium" style={{ color: accent }}>{tx("Women's Craft cohort · Rajshahi", "নারী কারুশিল্প ব্যাচ · রাজশাহী")}</p>
        <p className="mt-1 text-[17px] font-semibold text-ink-900">{tx("From enrolment to first sale", "ভর্তি থেকে প্রথম বিক্রি")}</p>
        <ul className="mt-4 space-y-3">
          {funnel.map(([l, v], k) => (
            <li key={k}>
              <div className="flex justify-between text-[12.5px]"><span className="text-ink-700">{l}</span><span className="font-semibold tabular text-ink-900">{num(v)}</span></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink-100">
                <motion.div className="h-full rounded-full" style={{ background: k === funnel.length - 1 ? accent : `${accent}66` }} initial={{ width: "0%" }} animate={{ width: `${(v / 40) * 100}%` }} transition={{ delay: 0.2 + k * 0.15, duration: 0.9, ease: EASE }} />
              </div>
            </li>
          ))}
        </ul>
      </motion.div>
      <div className="grid gap-4">
        <motion.div {...pop(0.15)} className={card}>
          <p className="text-[12px] text-ink-500">{tx("Sold within 12 weeks", "১২ সপ্তাহে বিক্রি")}</p>
          <p className="mt-1 text-[30px] font-semibold tabular" style={{ color: accent }}>{num(48)}%</p>
          <p className="text-[11.5px] text-ink-400">{tx("Verified by payment provider callbacks", "পেমেন্ট প্রোভাইডারের নিশ্চিতকরণে যাচাইকৃত")}</p>
        </motion.div>
        <motion.div {...pop(0.25)} className={cn(card, "flex items-center justify-between gap-3")}>
          <span><span className="block text-[13.5px] font-semibold text-ink-900">{tx("Outcome report", "ফলাফল রিপোর্ট")}</span><span className="block text-[12px] text-ink-500">{tx("Ready to send to the board", "বোর্ডে পাঠানোর জন্য প্রস্তুত")}</span></span>
          <span className="rounded-full px-3 py-1.5 text-[12px] font-medium text-white" style={{ background: accent }}>PDF</span>
        </motion.div>
      </div>
    </div>
  );
}

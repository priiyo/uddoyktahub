"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Building2, Check, ChevronDown, Minus, Percent, Sparkles, Star } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { ACCELERATOR, PLANS, planPrice } from "@/data/plans";
import { cn } from "@/lib/utils";
import type { Subscription } from "@/data/types";

const EASE = [0.22, 1, 0.36, 1] as const;
type Cycle = Subscription["cycle"];

/** P-06 Public pricing (FR-SUB-001). Sample figures inside the Feasibility Study ranges; tiers are working assumptions (TBD-06). */
export function Pricing() {
  const { tx, L, bdt, num } = useI18n();
  const reduce = useReducedMotion();
  const signedIn = useApp((s) => !!s.session.userId);
  const commission = useApp((s) => s.config.commissionPct);
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [faq, setFaq] = useState<number | null>(0);

  const faqs = [
    [tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), tx("No. UddoyktaHub has no wallet or stored balance. Payments go through a licensed payment provider and an order is marked paid only after the provider confirms.", "না। উদ্যোক্তাহাবের কোনো ওয়ালেট বা জমা ব্যালান্স নেই। পেমেন্ট লাইসেন্সপ্রাপ্ত পেমেন্ট প্রোভাইডারের মাধ্যমে যায় এবং প্রোভাইডার নিশ্চিত করলেই অর্ডার পরিশোধিত হয়।")],
    [tx("What does selling cost?", "বিক্রিতে খরচ কত?"), tx(`A ${commission}% platform fee on paid orders. Listing is free.`, `পরিশোধিত অর্ডারে ${num(commission)}% প্ল্যাটফর্ম ফি। লিস্টিং ফ্রি।`)],
    [tx("Can I pay with bKash or Nagad?", "বিকাশ বা নগদে পরিশোধ করা যাবে?"), tx("The design supports mobile financial services, cards and bank transfer. Which providers go live is pending a decision.", "ডিজাইনে মোবাইল আর্থিক সেবা, কার্ড ও ব্যাংক ট্রান্সফার সমর্থিত। কোন প্রোভাইডার চালু হবে তা সিদ্ধান্তের অপেক্ষায়।")],
    [tx("Can I cancel anytime?", "যেকোনো সময় বাতিল করা যাবে?"), tx("Yes. You keep access until the end of the paid period.", "হ্যাঁ। পরিশোধিত মেয়াদের শেষ পর্যন্ত ব্যবহার করতে পারবেন।")],
  ];

  // Comparison rows, taken from the plan feature lists (higher tiers include lower-tier features).
  const Y = true, N = false;
  const rows: { l: string; v: (string | boolean)[] }[] = [
    { l: tx("Courses included", "অন্তর্ভুক্ত কোর্স"), v: [tx("Free only", "শুধু ফ্রি"), tx("Beginner", "প্রাথমিক"), tx("+ Intermediate", "+ মধ্যম"), tx("All + AI track", "সব + এআই ট্র্যাক")] },
    { l: tx("Live listings", "সক্রিয় লিস্টিং"), v: [num(1), num(5), num(15), tx("Unlimited", "সীমাহীন")] },
    { l: tx("Marketplaces", "মার্কেটপ্লেস"), v: [tx("Services", "সেবা"), tx("Services", "সেবা"), tx("Services", "সেবা"), tx("All three", "তিনটিই")] },
    { l: tx("AI assistant", "এআই সহায়ক"), v: [tx("5 a day", "দিনে ৫"), tx("20 a day", "দিনে ২০"), tx("50 a day", "দিনে ৫০"), tx("200 a day", "দিনে ২০০")] },
    { l: tx("RFQ inbox", "আরএফকিউ ইনবক্স"), v: [N, N, Y, Y] },
    { l: tx("Mentorship", "মেন্টরশিপ"), v: [N, N, N, tx("1 a month", "মাসে ১")] },
    { l: tx("Team members", "টিম সদস্য"), v: [N, N, num(5), num(20)] },
  ];

  return (
    <div className="pb-16">
      {/* Hero */}
      <section className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
        <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
        <div className="glow-pulse pointer-events-none absolute top-[-40%] left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.25),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-3xl px-4 pt-14 pb-40 text-center sm:px-6 sm:pt-20 sm:pb-44">
          <motion.p initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[12.5px] text-white/75"><Sparkles className="h-3.5 w-3.5 text-lime-300" />{tx("Pricing", "মূল্য")}</motion.p>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.7, ease: EASE }} className="mt-4 text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[52px]">
            {tx("Start learning for free.", "শেখা শুরু ফ্রিতে,")} <span className="font-display font-normal text-lime-300 italic">{tx("Grow at your own pace.", "বড় হোন নিজের গতিতে।")}</span>
          </motion.h1>
          <p className="mx-auto mt-4 max-w-lg text-[15.5px] text-white/70">{tx("Start learning and offer one service on the free plan. Move to a bigger plan as your business grows.", "ফ্রি প্ল্যানে শেখা শুরু করুন আর একটি সেবা দিন। ব্যবসা বাড়লে বড় প্ল্যান নিন।")}</p>

          {/* cycle toggle */}
          <div className="mt-7 inline-flex items-center gap-1 rounded-full bg-white/[0.07] p-1 ring-1 ring-white/10" role="radiogroup" aria-label={tx("Billing cycle", "বিলিং চক্র")}>
            {(["monthly", "yearly"] as Cycle[]).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)} className={cn("relative rounded-full px-4 py-2 text-[14px] font-medium transition-colors", cycle === c ? "text-night-900" : "text-white/75 hover:text-white")}>
                {cycle === c && <motion.span layoutId="cycle-pill" className="absolute inset-0 rounded-full bg-lime-300" transition={{ duration: 0.35, ease: EASE }} />}
                <span className="relative flex items-center gap-1.5">
                  {c === "monthly" ? tx("Monthly", "মাসিক") : tx("Yearly", "বার্ষিক")}
                  {c === "yearly" && <span className={cn("rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold", cycle === "yearly" ? "bg-night-900 text-lime-300" : "bg-lime-300/15 text-lime-200")}>{tx("2 months free", "২ মাস ফ্রি")}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Plan cards overlapping the hero */}
      <div className="relative z-10 mx-auto -mt-28 grid grid-cols-1 max-w-[1180px] gap-4 px-4 sm:-mt-32 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => {
          const hot = !!p.popular;
          const price = planPrice(p.id, cycle);
          return (
            <motion.div
              key={p.id}
              initial={reduce ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.08, duration: 0.6, ease: EASE }}
              whileHover={reduce ? undefined : { y: -6 }}
              className={cn(
                "relative flex min-w-0 flex-col overflow-hidden rounded-[24px] p-6 transition-shadow",
                hot ? "featured-plan text-ink-900 lg:-mt-4 lg:mb-4 lg:scale-[1.04]" : "border border-black/[0.06] bg-white shadow-[0_20px_44px_-30px_rgba(16,48,42,0.45)] hover:shadow-[0_26px_50px_-28px_rgba(16,48,42,0.5)]",
              )}
            >
              <div className={cn("relative", hot && "featured-head -mx-6 -mt-6 px-6 pt-6 pb-4 text-white")}>
              <div className="relative flex items-center justify-between">
                <p className={cn("text-[17px] font-semibold", hot ? "text-white" : "text-ink-900")}>{L(p.name)}</p>
                {hot && <span className="inline-flex items-center gap-1 rounded-full bg-gold-300 px-2.5 py-1 text-[11px] font-semibold text-brand-900 shadow-[0_4px_10px_-4px_rgba(7,43,37,0.5)]"><Star className="h-3 w-3 fill-brand-900" strokeWidth={0} aria-hidden />{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
              </div>
              <p className={cn("relative mt-1 min-h-[38px] text-[13px]", hot ? "text-white/80" : "text-ink-500")}>{L(p.tagline)}</p>
              <div className="relative mt-5 flex h-[46px] items-end gap-1 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={`${p.id}-${cycle}`} initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="text-[38px] leading-none font-semibold tracking-tight tabular">
                    {bdt(price)}
                  </motion.span>
                </AnimatePresence>
                <span className={cn("pb-1 text-[13px]", hot ? "text-white/70" : "text-ink-500")}>/{cycle === "yearly" ? tx("year", "বছর") : tx("month", "মাস")}</span>
              </div>
              <p className={cn("relative mt-1 h-4 text-[12px]", hot ? "text-gold-200" : "text-brand-700")}>{cycle === "yearly" && p.monthly > 0 ? tx(`You save ${bdt(p.monthly * 2)} a year`, `বছরে ${bdt(p.monthly * 2)} সাশ্রয়`) : ""}</p>
              </div>
              <Link href={signedIn ? "/app/billing/subscription" : `/register?plan=${p.id}`} className="relative mt-5">
                <Button className="w-full" variant={p.id === "free" ? "secondary" : "primary"}>
                  {p.id === "free" ? tx("Start free", "ফ্রিতে শুরু") : tx(`Get ${p.name.en}`, `${p.name.bn} নিন`)}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <div className={cn("relative my-5 h-px", hot ? "bg-brand-600/15" : "bg-black/[0.06]")} />
              <p className={cn("relative text-[12px] font-semibold tracking-wide uppercase", hot ? "text-brand-700" : "text-ink-400")}>{i === 0 ? tx("Includes", "যা থাকছে") : tx(`Everything in ${PLANS[i - 1].name.en}, plus`, `${PLANS[i - 1].name.bn}-এর সব, সঙ্গে`)}</p>
              <ul className="relative mt-3 space-y-2.5 text-[13.5px]">
                {p.features.map((f, k) => (
                  <li key={k} className="flex gap-2.5">
                    <span className={cn("mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full", hot ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700")}><Check className="h-3 w-3" strokeWidth={3} /></span>
                    <span className={hot ? "font-medium text-ink-900" : "text-ink-700"}>{L(f)}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Accelerator (by application, price range) */}
      <div className="mx-auto mt-8 max-w-[1180px] px-4 sm:px-6">
        <div data-testid="plan-accelerator" className="grid grid-cols-1 gap-5 rounded-[24px] bg-night-900 p-6 text-white sm:p-7 md:grid-cols-[1fr_1.3fr_auto] md:items-center">
          <div className="min-w-0">
            <p className="text-[17px] font-semibold">{L(ACCELERATOR.name)}</p>
            <p className="mt-1 text-[13px] text-white/65">{L(ACCELERATOR.tagline)}</p>
            <p className="mt-3 text-[26px] leading-none font-semibold tabular">{bdt(ACCELERATOR.from)}–{bdt(ACCELERATOR.to)}<span className="ml-1 text-[13px] font-normal text-white/60">/{tx("month", "মাস")}</span></p>
          </div>
          <ul className="min-w-0 space-y-2 text-[13.5px] text-white/85">
            {ACCELERATOR.features.map((f, k) => <li key={k} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" strokeWidth={3} />{L(f)}</li>)}
          </ul>
          <Link href="/contact?topic=institution"><Button variant="lime" className="w-full md:w-auto">{tx("Apply", "আবেদন করুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
        </div>
      </div>

      {/* Seller fee + institutions */}
      <div className="mx-auto mt-8 grid grid-cols-1 max-w-[1180px] gap-4 px-4 sm:px-6 md:grid-cols-2">
        <div className="flex gap-4 rounded-[20px] border border-black/[0.06] bg-white p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d98a1c] text-white"><Percent className="h-5 w-5" /></span>
          <div><p className="font-semibold text-ink-900">{tx(`Sellers: ${commission}% per paid order`, `বিক্রেতা: প্রতি পরিশোধিত অর্ডারে ${num(commission)}%`)}</p><p className="mt-0.5 text-[13px] text-ink-600">{tx("No listing fee. Taken only from orders the payment provider confirms.", "লিস্টিং ফি নেই। শুধু প্রোভাইডার-নিশ্চিত অর্ডার থেকে।")}</p></div>
        </div>
        <div className="flex gap-4 rounded-[20px] border border-black/[0.06] bg-white p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7a3670] text-white"><Building2 className="h-5 w-5" /></span>
          <div className="flex-1"><p className="font-semibold text-ink-900">{tx("Institutions and sponsors", "প্রতিষ্ঠান ও স্পনসর")}</p><p className="mt-0.5 text-[13px] text-ink-600">{tx("Sponsored cohorts on a contract, with outcome reports.", "চুক্তিতে স্পনসর ব্যাচ, ফলাফল রিপোর্টসহ।")}</p><Link href="/contact" className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-[#7a3670] hover:underline">{tx("Talk to us", "যোগাযোগ করুন")} <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        </div>
      </div>

      {/* Comparison */}
      <section className="mx-auto mt-16 max-w-[1180px] px-4 sm:px-6">
        <h2 className="text-center text-[28px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[36px]">{tx("Compare plans", "প্ল্যান তুলনা")}</h2>
        <div className="mt-6 overflow-x-auto rounded-[24px] border border-black/[0.06] bg-white">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="px-5 py-4 font-medium text-ink-500">{tx("Feature", "ফিচার")}</th>
                {PLANS.map((p) => (
                  <th key={p.id} className={cn("px-4 py-4 text-center font-semibold", p.popular ? "bg-night-900 text-lime-300" : "text-ink-900")}>{L(p.name)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <motion.tr key={ri} initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: ri * 0.04 }} className="border-b border-black/[0.04] last:border-0 hover:bg-[#f3f7f4]">
                  <td className="px-5 py-3.5 text-ink-700">{r.l}</td>
                  {r.v.map((v, k) => (
                    <td key={k} className={cn("px-4 py-3.5 text-center", PLANS[k].popular && "bg-night-900/[0.03]")}>
                      {v === true ? <Check className="mx-auto h-4 w-4 text-brand-600" strokeWidth={2.6} /> : v === false ? <Minus className="mx-auto h-4 w-4 text-ink-200" /> : <span className="font-medium text-ink-900">{v}</span>}
                    </td>
                  ))}
                </motion.tr>
              ))}
              <tr>
                <td className="px-5 py-4 text-ink-500">{tx("Price", "দাম")}</td>
                {PLANS.map((p) => (
                  <td key={p.id} className={cn("px-4 py-4 text-center font-semibold tabular text-ink-900", p.popular && "bg-night-900/[0.03]")}>
                    <AnimatePresence mode="wait" initial={false}><motion.span key={cycle} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="inline-block">{bdt(planPrice(p.id, cycle))}</motion.span></AnimatePresence>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-16 grid grid-cols-1 max-w-[1180px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[36px]">{tx("Pricing questions", "মূল্য নিয়ে প্রশ্ন")}</h2>
          <p className="mt-2 text-[14.5px] text-ink-600">{tx("More answers in the help centre.", "আরও উত্তর সহায়তা কেন্দ্রে।")} <Link href="/help" className="font-semibold text-brand-700 hover:underline">{tx("Visit help", "সহায়তা দেখুন")}</Link></p>
        </div>
        <ul className="space-y-3">
          {faqs.map(([q, a], i) => {
            const open = faq === i;
            return (
              <li key={i} className={cn("overflow-hidden rounded-2xl border bg-white transition-shadow", open ? "border-brand-600/30 shadow-[0_16px_36px_-26px_rgba(16,48,42,0.5)]" : "border-black/[0.06]")}>
                <button type="button" className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-[15px] font-semibold text-ink-900" aria-expanded={open} onClick={() => setFaq(open ? null : i)}>
                  {q}
                  <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3, ease: EASE }} className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", open ? "bg-night-900 text-lime-300" : "bg-ink-50 text-ink-500")}><ChevronDown className="h-4 w-4" /></motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                      <p className="px-5 pb-5 text-[14px] leading-relaxed text-ink-600">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-16 max-w-[1180px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-lime-300 via-[#b8ec7a] to-mint-400 px-6 py-10 text-night-900 sm:px-10">
          <span className="cta-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" aria-hidden />
          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <p className="text-[24px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">{tx("Start free today.", "আজই ফ্রিতে শুরু করুন।")} <span className="font-display font-normal italic">{tx("Upgrade any time.", "যেকোনো সময় আপগ্রেড।")}</span></p>
            <Link href={signedIn ? "/app/billing/subscription" : "/register?plan=free"}><Button className="bg-night-900 text-white hover:bg-night-800">{tx("Create a free account", "ফ্রি অ্যাকাউন্ট খুলুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-ink-400">{tx("Sample pricing for the prototype. Final prices, VAT and providers need approval.", "প্রোটোটাইপের নমুনা মূল্য। চূড়ান্ত দাম, ভ্যাট ও প্রোভাইডার অনুমোদন সাপেক্ষ।")}</p>
      </section>
    </div>
  );
}


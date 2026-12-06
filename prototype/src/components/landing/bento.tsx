"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, BadgeCheck, MessageSquareText } from "lucide-react";
import { useI18n } from "@/i18n";
import { ModuleChain } from "@/components/landing/chain";
import { Cover } from "@/components/shared/cards";
import { PHOTOS } from "@/data/photos";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

function Tile({ children, className, i, href, label, accent }: { children: React.ReactNode; className?: string; i: number; href: string; label: string; accent: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 32, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.8, delay: (i % 3) * 0.08, ease: EASE }}
      className={cn("min-w-0", className)}
    >
      <Link href={href} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white p-5 text-ink-900 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-20px_rgba(16,24,40,0.2)]">
        <span className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-15" style={{ background: accent }} aria-hidden />
        <div className="relative flex items-center justify-between">
          <span className="flex items-center gap-2 text-[12.5px] font-medium" style={{ color: accent }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
            {label}
          </span>
          <ArrowUpRight className="h-4 w-4 text-ink-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink-900" />
        </div>
        <div className="relative mt-3 flex flex-1 flex-col">{children}</div>
      </Link>
    </motion.div>
  );
}

/** Bento grid of the platform's real modules, each with a small live-looking preview (sample data). */
export function LandingBento() {
  const { tx, bdt } = useI18n();
  return (
    <section className="relative overflow-hidden bg-[#eaf2ee] pt-6 pb-24">
      <div className="pointer-events-none absolute top-1/3 left-[-10%] h-[500px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.16),transparent)]" aria-hidden />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid gap-6 xl:grid-cols-[520px_1fr_280px] xl:items-end xl:gap-8">
          <h2 className="max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[46px]">
            {tx("Everything a new business needs,", "নতুন ব্যবসার যা যা লাগে,")} <span className="font-display font-normal text-brand-600 italic">{tx("in one place.", "এক জায়গায়।")}</span>
          </h2>
          <ModuleChain className="mb-6 w-full max-w-[380px] xl:mx-auto xl:mb-3" />
          <p className="max-w-sm text-[15px] text-ink-600">{tx("Seven connected modules. The same account moves a learner from class to first order.", "সাতটি যুক্ত মডিউল। একই অ্যাকাউন্টে ক্লাস থেকে প্রথম অর্ডার।")}</p>
        </div>

        <div className="mt-12 grid auto-rows-[minmax(0,auto)] gap-4 md:grid-cols-6">
          <Tile i={0} href="/programmes" label={tx("Academy", "একাডেমি")} accent="#3c4aa8" className="md:col-span-3 md:row-span-2">
            <p className="text-[20px] font-semibold tracking-tight">{tx("Learn in a cohort, in Bangla.", "ব্যাচে শিখুন, বাংলায়।")}</p>
            <p className="mt-1 text-[14px] text-ink-600">{tx("Short lessons, live classes, a trainer who knows your district.", "ছোট পাঠ, লাইভ ক্লাস, জেলা চেনেন এমন প্রশিক্ষক।")}</p>
            <Cover hue={230} photo={PHOTOS.studentsLaptop} width={720} className="mt-5 min-h-[200px] flex-1 rounded-xl" />
          </Tile>

          <Tile i={1} href="/register" label={tx("Business Studio", "বিজনেস স্টুডিও")} accent="#b04a1e" className="md:col-span-3">
            <p className="text-[18px] font-semibold tracking-tight">{tx("Turn the project into an offer.", "প্রজেক্টকে অফারে রূপ দিন।")}</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px]">
              {[[tx("Who buys", "কে কিনবে"), tx("Gift shops", "গিফট শপ")], [tx("Price", "দাম"), bdt(2200)], [tx("Delivery", "ডেলিভারি"), tx("5 days", "৫ দিন")]].map(([a, b]) => (
                <div key={a} className="rounded-lg border border-black/[0.06] bg-[#f6f8f7] px-2 py-2.5">
                  <p className="text-ink-500">{a}</p>
                  <p className="mt-0.5 font-semibold text-ink-900">{b}</p>
                </div>
              ))}
            </div>
          </Tile>

          <Tile i={2} href="/marketplace" label={tx("Marketplace", "মার্কেটপ্লেস")} accent="#1d7340" className="md:col-span-3">
            <div className="flex gap-4">
              <Cover hue={150} photo={PHOTOS.onlineSeller} width={320} className="h-24 w-28 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="text-[18px] font-semibold tracking-tight">{tx("Sell to verified buyers.", "যাচাইকৃত ক্রেতার কাছে বিক্রি।")}</p>
                <p className="mt-1 text-[13.5px] text-ink-600">{tx("Every listing is checked by a person before it goes live.", "প্রতিটি লিস্টিং লাইভের আগে একজন মানুষ দেখেন।")}</p>
              </div>
            </div>
          </Tile>

          <Tile i={3} href="/marketplace" label={tx("Requests for quotes", "কোটেশনের অনুরোধ")} accent="#1d7340" className="md:col-span-2">
            <p className="text-[16px] font-semibold">{tx("SMEs compare quotes", "এসএমই কোটেশন তুলনা করে")}</p>
            <ul className="mt-3 space-y-1.5 text-[12.5px]">
              {[[tx("Shapla Das", "শাপলা দাস"), 68000, true], [tx("Farhan Ahmed", "ফারহান আহমেদ"), 72000, false], [tx("Priya Saha", "প্রিয়া সাহা"), 75500, false]].map(([n, p, best]) => (
                <li key={String(n)} className={cn("flex items-center justify-between rounded-md px-2.5 py-1.5", best ? "bg-market-50 text-market-600 font-medium" : "bg-[#f6f8f7] text-ink-600")}>
                  <span>{n}</span>
                  <span className="font-semibold tabular">{bdt(Number(p))}</span>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile i={4} href="/plans" label={tx("Payments", "পেমেন্ট")} accent="#0f5c4d" className="md:col-span-2">
            <p className="text-[16px] font-semibold">{tx("Paid only when the provider confirms.", "প্রোভাইডার নিশ্চিত করলেই পরিশোধিত।")}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["bKash", tx("Nagad", "নগদ"), tx("Card", "কার্ড")].map((m) => (
                <span key={m} className="rounded-full border border-black/10 px-2.5 py-1 text-[12px] text-ink-700">{m}</span>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] text-ink-500">{tx("No wallet. Money never sits with us.", "কোনো ওয়ালেট নেই। টাকা আমাদের কাছে থাকে না।")}</p>
          </Tile>

          <Tile i={5} href="/institutions" label={tx("Sponsor reports", "স্পনসর রিপোর্ট")} accent="#7a3670" className="md:col-span-2">
            <p className="text-[16px] font-semibold">{tx("Outcomes, not attendance.", "উপস্থিতি নয়, ফলাফল।")}</p>
            <div className="mt-4 flex h-16 items-end gap-1.5">
              {[30, 44, 38, 62, 70, 84].map((h, i) => (
                <span key={i} className="flex-1 rounded-t-sm bg-[#7a3670]/75" style={{ height: `${h}%` }} />
              ))}
            </div>
            <p className="mt-2 text-[11.5px] text-ink-500">{tx("Sellers with a first paid order, by month (sample)", "প্রথম পরিশোধিত অর্ডারসহ বিক্রেতা, মাসভিত্তিক (নমুনা)")}</p>
          </Tile>

          <Tile i={6} href="/programmes" label={tx("Mentoring", "মেন্টরিং")} accent="#3c4aa8" className="md:col-span-6">
            <div className="grid items-center gap-5 md:grid-cols-[1fr_1.2fr]">
              <div>
                <p className="text-[18px] font-semibold tracking-tight">{tx("A mentor reads your work and replies.", "মেন্টর আপনার কাজ পড়ে উত্তর দেন।")}</p>
                <p className="mt-1 text-[14px] text-ink-600">{tx("Feedback on your capstone, offer and first listing, in the same place.", "ক্যাপস্টোন, অফার ও প্রথম লিস্টিংয়ে মতামত, একই জায়গায়।")}</p>
              </div>
              <div className="space-y-2 text-[13px]">
                <div className="flex gap-2.5 rounded-xl bg-[#f6f8f7] p-3">
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-academy-600" />
                  <p className="text-ink-700">{tx("“Your price covers materials but not your time. Try ৳2,400 and offer a set of four.”", "“দামে উপকরণ ধরা আছে, আপনার সময় নয়। ৳২,৪০০ করে চারটির সেট দিন।”")}</p>
                </div>
                <p className="flex items-center gap-1.5 pl-1 text-[12px] text-ink-500"><BadgeCheck className="h-3.5 w-3.5 text-market-600" />{tx("Sample mentor comment (DEMO)", "নমুনা মেন্টর মন্তব্য (ডেমো)")}</p>
              </div>
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}

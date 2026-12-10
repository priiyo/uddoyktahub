"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, MessageSquareText } from "lucide-react";
import { useI18n } from "@/i18n";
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
        <h2 className="max-w-2xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[46px]">
          {tx("Everything you need,", "যা যা লাগবে,")} <span className="font-display font-normal text-brand-600 italic">{tx("in one place.", "সব এক জায়গায়।")}</span>
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-12">
          <Tile i={0} href="/programmes" label={tx("Academy", "একাডেমি")} accent="#3c4aa8" className="md:col-span-6 md:row-span-2">
            <p className="text-[22px] font-semibold tracking-tight">{tx("Lessons, quizzes and trainer feedback, all in Bangla.", "পাঠ, কুইজ আর প্রশিক্ষকের মতামত, সবই বাংলায়।")}</p>
            <Cover hue={230} photo={PHOTOS.studentsLaptop} width={720} className="mt-5 min-h-[220px] flex-1 rounded-xl" />
          </Tile>

          <Tile i={1} href="/register" label={tx("Business Studio", "বিজনেস স্টুডিও")} accent="#b04a1e" className="md:col-span-6">
            <div className="flex items-end justify-between gap-4">
              <p className="text-[19px] font-semibold tracking-tight">{tx("Turn your skill into an offer.", "দক্ষতাকে অফারে রূপ দিন।")}</p>
              <span className="shrink-0 rounded-xl bg-studio-50 px-3 py-2 text-[20px] font-semibold text-studio-600 tabular">{bdt(2200)}</span>
            </div>
          </Tile>

          <Tile i={2} href="/marketplace" label={tx("Marketplace", "মার্কেটপ্লেস")} accent="#1d7340" className="md:col-span-6">
            <div className="flex items-center gap-4">
              <Cover hue={150} photo={PHOTOS.onlineSeller} width={320} className="h-20 w-24 shrink-0 rounded-lg" />
              <p className="text-[19px] font-semibold tracking-tight">{tx("Sell your services to verified buyers.", "যাচাইকৃত ক্রেতার কাছে নিজের সেবা বিক্রি করুন।")}</p>
            </div>
          </Tile>

          <Tile i={3} href="/marketplace" label={tx("Buyer requests", "ক্রেতার অনুরোধ")} accent="#1d7340" className="md:col-span-3">
            <p className="text-[16px] font-semibold">{tx("Quote for real business needs", "ব্যবসার আসল চাহিদায় কোটেশন দিন")}</p>
            <div className="mt-4 flex -space-x-2">
              {["SD", "FA", "PS"].map((x, k) => (
                <span key={x} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white" style={{ background: ["#1d7340", "#3c4aa8", "#b04a1e"][k] }}>{x}</span>
              ))}
            </div>
          </Tile>

          <Tile i={4} href="/plans" label={tx("Payments", "পেমেন্ট")} accent="#0f5c4d" className="md:col-span-3">
            <p className="text-[16px] font-semibold">{tx("Secure payments", "নিরাপদ পেমেন্ট")}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {["bKash", tx("Nagad", "নগদ"), tx("Card", "কার্ড")].map((m) => (
                <span key={m} className="rounded-full border border-black/10 px-2.5 py-1 text-[12px] text-ink-700">{m}</span>
              ))}
            </div>
          </Tile>

          <Tile i={5} href="/institutions" label={tx("Progress", "অগ্রগতি")} accent="#7a3670" className="md:col-span-3">
            <p className="text-[16px] font-semibold">{tx("Your progress, at a glance", "এক নজরে আপনার অগ্রগতি")}</p>
            <div className="mt-4 flex h-10 items-end gap-1.5">
              {[30, 44, 38, 62, 70, 84].map((h, k) => (
                <span key={k} className="flex-1 rounded-t-sm bg-[#7a3670]/75" style={{ height: `${h}%` }} />
              ))}
            </div>
          </Tile>

          <Tile i={6} href="/programmes" label={tx("Mentoring", "মেন্টরিং")} accent="#3c4aa8" className="md:col-span-3">
            <p className="text-[16px] font-semibold">{tx("Advice from a mentor", "মেন্টরের পরামর্শ")}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-academy-600 text-white"><MessageSquareText className="h-4 w-4" /></span>
              <span className="flex gap-1 rounded-full bg-[#f3f5f9] px-3 py-2.5">
                {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-academy-600/60" style={{ animationDelay: `${d * 0.15}s` }} />)}
              </span>
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}

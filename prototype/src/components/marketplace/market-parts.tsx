"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, BadgeCheck, BadgeDollarSign, ClipboardList, PackageCheck, Search, ShieldCheck, Sparkles, Star, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { Cover } from "@/components/shared/cards";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Category, Listing, User } from "@/data/types";

const EASE = [0.22, 1, 0.36, 1] as const;
const from = (l: Listing) => Math.min(...l.packages.map((p) => p.price));

/** Dark hero with a big search and a floating collage of live sample listings. */
export function MarketHero({ q, setQ, listings }: { q: string; setQ: (v: string) => void; listings: Listing[] }) {
  const { tx, L, bdt } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const [toast, setToast] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const id = setInterval(() => setToast((t) => t + 1), 3200);
    return () => clearInterval(id);
  }, [reduce, inView]);
  const picks = [...listings].sort((a, b) => b.rating - a.rating).slice(0, 3);
  const toasts = [tx("New order · paid via bKash", "নতুন অর্ডার · বিকাশে পরিশোধিত"), tx("Listing checked by ops", "অপস লিস্টিং যাচাই করেছে"), tx("Quote accepted", "কোটেশন গৃহীত")];
  const tags = [tx("logo", "লোগো"), tx("nakshi kantha", "নকশিকাঁথা"), tx("bookkeeping", "হিসাবরক্ষণ"), tx("photography", "ফটোগ্রাফি")];

  return (
    <section ref={ref} className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
      <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
      <div className="glow-pulse pointer-events-none absolute top-[-30%] left-[20%] h-[560px] w-[760px] rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.22),transparent)]" aria-hidden />
      <div className="relative mx-auto grid grid-cols-1 max-w-[1240px] items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-20">
        <div>
          <motion.p initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[12.5px] text-white/75"><Sparkles className="h-3.5 w-3.5 text-lime-300" />{tx("Made and run by local entrepreneurs", "স্থানীয় উদ্যোক্তাদের তৈরি ও পরিচালিত")}</motion.p>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 16, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.8, ease: EASE }} className="mt-5 text-[36px] leading-[1.05] font-semibold tracking-[-0.035em] sm:text-[54px]">
            {tx("Hire verified local", "যাচাইকৃত স্থানীয়")} <span className="font-display font-normal text-lime-300 italic">{tx("entrepreneurs.", "উদ্যোক্তাদের কাজে নিন।")}</span>
          </motion.h1>
          <p className="mt-4 max-w-lg text-[16px] text-white/70">{tx("Fixed packages in taka, clear timelines, and payment confirmed only by the provider.", "টাকায় নির্দিষ্ট প্যাকেজ, স্পষ্ট সময়, আর পেমেন্ট শুধু প্রোভাইডার নিশ্চিত করলে।")}</p>
          <motion.form initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: EASE }} onSubmit={(e) => e.preventDefault()} className="mt-7 flex max-w-xl flex-col gap-2 sm:flex-row">
            <label className="group flex h-14 w-full shrink-0 items-center gap-3 rounded-2xl bg-white sm:flex-1 px-4 text-ink-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-2 ring-transparent transition focus-within:ring-lime-300">
              <Search className="h-5 w-5 shrink-0 text-ink-400 group-focus-within:text-brand-600" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Try “logo”, “bookkeeping”, “nakshi kantha”", "লিখুন “লোগো”, “হিসাবরক্ষণ”, “নকশিকাঁথা”")} aria-label={tx("Search marketplace", "মার্কেটপ্লেসে খুঁজুন")} className="min-w-0 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-ink-400" />
              {q && <button type="button" onClick={() => setQ("")} aria-label={tx("Clear search", "খোঁজা মুছুন")} className="rounded-full p-1 text-ink-400 hover:bg-ink-50"><X className="h-4 w-4" /></button>}
            </label>
            <Link href="/app/buy/rfqs/new"><Button size="lg" variant="lime" className="h-14 w-full"><ClipboardList className="h-4 w-4" />{tx("Request quotes", "কোটেশন চান")}</Button></Link>
          </motion.form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="text-white/55">{tx("Popular:", "জনপ্রিয়:")}</span>
            {tags.map((t) => <button key={t} type="button" onClick={() => setQ(t)} className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-white/80 transition hover:border-lime-300/60 hover:text-lime-200">{t}</button>)}
          </div>
        </div>

        {/* floating collage */}
        <div className="relative hidden h-[420px] sm:block" aria-hidden>
          {picks.map((l, i) => {
            const pos = ["top-0 left-[4%] w-[52%] -rotate-3", "top-[60px] right-0 w-[48%] rotate-2", "bottom-0 left-[22%] w-[50%] -rotate-1"][i];
            return (
              <motion.div key={l.id} style={{ y: i === 1 ? y2 : y1 }} initial={reduce ? false : { opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: EASE }} className={cn("absolute", pos)}>
                <div className={cn(!reduce && "card-bob")} style={{ animationDelay: `${-i * 2}s` }}>
                  <div className="overflow-hidden rounded-2xl bg-white text-ink-900 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]">
                    <Cover hue={150} photoId={l.id} src={l.cover} width={420} className="h-28" />
                    <div className="p-3">
                      <p className="line-clamp-1 text-[13px] font-semibold">{L(l.title)}</p>
                      <div className="mt-1 flex items-center justify-between text-[12px]">
                        <span className="flex items-center gap-1 text-ink-600"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{l.rating.toFixed(1)}</span>
                        <span className="font-semibold tabular">{bdt(from(l))}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
          <div className="absolute top-[46%] left-0 z-10">
            <AnimatePresence mode="wait">
              <motion.div key={toast} initial={reduce ? false : { opacity: 0, x: -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.45, ease: EASE }} className="flex items-center gap-2 rounded-full bg-lime-300 px-3.5 py-2 text-[12.5px] font-semibold text-night-900 shadow-[0_14px_30px_-10px_rgba(200,241,105,0.7)]">
                <BadgeCheck className="h-4 w-4" />{toasts[toast % toasts.length]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      {/* promise strip */}
      <div className="relative border-t border-white/8 bg-night-950/50">
        <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-3 px-4 py-4 text-[13px] text-white/75 sm:grid-cols-3 sm:px-6">
          {[[ShieldCheck, tx("Every listing checked by a person", "প্রতিটি লিস্টিং একজন মানুষ দেখেন")], [PackageCheck, tx("Fixed-price packages", "নির্দিষ্ট দামের প্যাকেজ")], [BadgeDollarSign, tx("Paid only on provider confirmation", "প্রোভাইডার নিশ্চিত করলেই পরিশোধিত")]].map(([I, t], k) => {
            const Icon = I as typeof ShieldCheck;
            return <motion.p key={k} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + k * 0.1 }} className="flex items-center gap-2"><Icon className="h-4 w-4 text-lime-300" />{t as string}</motion.p>;
          })}
        </div>
      </div>
    </section>
  );
}

/** Category tiles with a photo from a listing in that category. */
export function CategoryTiles({ cats, listings, active, onPick }: { cats: Category[]; listings: Listing[]; active: string; onPick: (id: string) => void }) {
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  const tiles = cats.map((c) => ({ c, n: listings.filter((l) => l.category === c.id).length, l: listings.find((l) => l.category === c.id) })).filter((t) => t.n > 0);
  return (
    <section className="mx-auto mt-14 max-w-[1240px] px-4 sm:px-6">
      <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[38px]">{tx("Shop by", "বিভাগ দেখে")} <span className="font-display font-normal text-brand-600 italic">{tx("category.", "কিনুন।")}</span></h2>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(({ c, n, l }, i) => {
          const on = active === c.id;
          return (
            <motion.button
              key={c.id}
              type="button"
              onClick={() => onPick(on ? "" : c.id)}
              aria-pressed={on}
              initial={reduce ? false : { opacity: 0, y: 20, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 4) * 0.07, duration: 0.6, ease: EASE }}
              className={cn("group relative aspect-[4/3] min-w-0 overflow-hidden rounded-2xl text-left ring-offset-2 ring-offset-canvas", on && "ring-2 ring-lime-300", i === 0 && "md:col-span-2 md:row-span-2 md:aspect-auto")}
            >
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                <Cover hue={150 + i * 20} photoId={l?.id} src={l?.cover} width={i === 0 ? 800 : 420} className="h-full w-full" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c2620]/85 via-[#0c2620]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
                <span>
                  <span className={cn("block font-semibold", i === 0 ? "text-[15px] md:text-[22px]" : "text-[15px]")}>{L(c.name)}</span>
                  <span className="text-[12px] text-white/70">{tx(`${n} listing${n === 1 ? "" : "s"}`, `${num(n)}টি লিস্টিং`)}</span>
                </span>
                <span className="flex h-8 w-8 shrink-0 translate-y-1 items-center justify-center rounded-full bg-lime-300 text-night-900 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowRight className="h-4 w-4" /></span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/** Top-rated sellers, initials only (sample people). */
export function FeaturedSellers({ listings, users }: { listings: Listing[]; users: User[] }) {
  const { tx, L, num, lang } = useI18n();
  const reduce = useReducedMotion();
  const bySeller = new Map<string, Listing[]>();
  listings.forEach((l) => bySeller.set(l.sellerId, [...(bySeller.get(l.sellerId) ?? []), l]));
  const sellers = [...bySeller.entries()]
    .map(([id, ls]) => ({ u: users.find((u) => u.id === id), ls, rating: Math.max(...ls.map((x) => x.rating)), orders: ls.reduce((s, x) => s + x.orders, 0) }))
    .filter((s) => s.u)
    .sort((a, b) => b.rating - a.rating || b.orders - a.orders)
    .slice(0, 4);
  return (
    <section className="mt-16 bg-[#eaf2ee] py-14">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[38px]">{tx("Featured", "বিশেষ")} <span className="font-display font-normal text-brand-600 italic">{tx("sellers.", "বিক্রেতা।")}</span></h2>
          <p className="text-[13px] text-ink-500">{tx("Sample sellers in this demo", "এই ডেমোর নমুনা বিক্রেতা")}</p>
        </div>
        <div className="mt-6 flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] md:grid md:grid-cols-4 md:overflow-visible">
          {sellers.map((s, i) => {
            const u = s.u!;
            const top = s.ls[0];
            const name = lang === "bn" ? u.nameBn : u.name;
            const initials = u.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
            return (
              <motion.div key={u.id} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6, ease: EASE }} whileHover={reduce ? undefined : { y: -6 }} className="w-[260px] shrink-0 md:w-auto">
                <Link href={`/marketplace/${top.slug}`} className="group block overflow-hidden rounded-2xl border border-black/[0.06] bg-white transition-shadow hover:shadow-[0_24px_48px_-28px_rgba(16,48,42,0.55)]">
                  <div className="relative h-24 overflow-hidden">
                    <Cover hue={u.avatarHue} photoId={top.id} src={top.cover} width={420} className="h-full w-full transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-white/60 to-transparent" />
                  </div>
                  <div className="relative px-4 pb-4">
                    <span className="-mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white text-[15px] font-semibold text-white shadow-md" style={{ background: `hsl(${u.avatarHue} 50% 40%)` }}>{initials}</span>
                    <p className="mt-2 flex items-center gap-1 font-semibold text-ink-900">{name}<BadgeCheck className="h-4 w-4 text-market-600" /></p>
                    <p className="text-[12.5px] text-ink-500">{top.district}</p>
                    <p className="mt-2 line-clamp-1 text-[13px] text-ink-700">{L(top.title)}</p>
                    <div className="mt-3 flex items-center gap-3 border-t border-black/[0.05] pt-3 text-[12.5px] text-ink-600">
                      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{s.rating.toFixed(1)}</span>
                      <span>{tx(`${s.orders} orders`, `${num(s.orders)}টি অর্ডার`)}</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

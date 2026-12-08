"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CalendarDays, Clock, Heart, MapPin, PlayCircle, Search, Star, Users, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { Cover } from "@/components/shared/cards";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Cohort, Course, User } from "@/data/types";

export const EASE = [0.22, 1, 0.36, 1] as const;
const DAY = 86_400_000;
const BN = "০১২৩৪৫৬৭৮৯";

/** Ticks once a second after mount (null on the server, so no hydration mismatch). */
export function useNow(every = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

export function useLevel() {
  const { tx } = useI18n();
  return (l: Course["level"]) => (l === "beginner" ? tx("Beginner", "প্রাথমিক") : l === "intermediate" ? tx("Intermediate", "মধ্যম") : tx("Advanced", "উচ্চতর"));
}

export function useCats() {
  const { tx } = useI18n();
  return [
    ["business", tx("Business", "ব্যবসা")],
    ["marketing", tx("Marketing", "মার্কেটিং")],
    ["finance", tx("Finance", "অর্থ")],
    ["digital", tx("Digital & freelancing", "ডিজিটাল ও ফ্রিল্যান্সিং")],
    ["craft", tx("Craft & brand", "হস্তশিল্প ও ব্র্যান্ড")],
    ["agri", tx("Agri & food", "কৃষি ও খাদ্য")],
  ] as const;
}

const langLabel = (l: Course["language"]) => (l === "both" ? "বাংলা · EN" : l === "bn" ? "বাংলা" : "English");

/* ───────────────────────── Hero ───────────────────────── */

export function AcademyHero({ q, setQ, cat, setCat, counts, total, next, nextCourse, trainer, seats, onGo }: {
  q: string; setQ: (v: string) => void; cat: string; setCat: (v: string) => void; counts: Record<string, number>; total: number;
  next?: Cohort; nextCourse?: Course; trainer?: User; seats: number; onGo: () => void;
}) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const cats = useCats();
  return (
    <section className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
      <div className="spot-dots pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="relative mx-auto grid grid-cols-1 max-w-[1240px] items-center gap-10 px-4 pt-12 pb-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-16 lg:pb-20">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-white/60">{tx("Academy", "একাডেমি")} <span className="mx-1.5 text-white/25">/</span> {tx(`${total} courses, taught in Bangla first`, `${total}টি কোর্স, বাংলা আগে`)}</p>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="mt-4 max-w-[620px] text-[34px] leading-[1.06] font-semibold tracking-[-0.035em] sm:text-[52px]">
            {tx("Courses that end in something", "এমন কোর্স, যার শেষে থাকে")} <span className="font-display font-normal text-lime-300 italic">{tx("you can sell.", "বিক্রি করার মতো কিছু।")}</span>
          </motion.h1>
          <p className="mt-4 max-w-[520px] text-[15.5px] leading-relaxed text-white/70">{tx("Short lessons, a trainer who marks your homework, and a capstone that becomes your first marketplace offer.", "ছোট পাঠ, একজন প্রশিক্ষক যিনি আপনার কাজ দেখে দেন, আর একটি ক্যাপস্টোন যা হয়ে ওঠে আপনার প্রথম মার্কেটপ্লেস অফার।")}</p>
          <form onSubmit={(e) => { e.preventDefault(); onGo(); }} className="mt-7 max-w-xl">
            <label className="group flex h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-ink-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-2 ring-transparent transition focus-within:ring-lime-300">
              <Search className="h-5 w-5 shrink-0 text-ink-400 group-focus-within:text-academy-600" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Pricing, Facebook shop, VAT…", "দাম নির্ধারণ, ফেসবুক শপ, ভ্যাট…")} aria-label={tx("Search courses", "কোর্স খুঁজুন")} className="min-w-0 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-ink-400" />
              {q && <button type="button" onClick={() => setQ("")} aria-label={tx("Clear search", "খোঁজা মুছুন")} className="rounded-full p-1 text-ink-400 hover:bg-ink-50"><X className="h-4 w-4" /></button>}
              <button type="submit" className="hidden h-10 shrink-0 rounded-xl bg-night-900 px-4 text-[13.5px] font-semibold text-white transition hover:bg-night-800 sm:block">{tx("Search", "খুঁজুন")}</button>
            </label>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {[["", tx("All", "সব")] as const, ...cats].map(([k, l]) => {
              const on = cat === k;
              const n = k ? counts[k] ?? 0 : total;
              return (
                <button key={k || "all"} type="button" onClick={() => { setCat(on && k ? "" : k); onGo(); }} aria-pressed={on} className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors", on ? "border-lime-300 bg-lime-300 text-night-900" : "border-white/14 bg-white/[0.05] text-white/80 hover:border-white/35")}>
                  {l} <span className={cn("ml-0.5 tabular", on ? "text-night-900/60" : "text-white/40")}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
        {next && nextCourse && <NextCohortCard h={next} c={nextCourse} trainer={trainer} seats={seats} />}
      </div>
    </section>
  );
}

function Digit({ v, label }: { v: string; label: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="min-w-0 flex-1 rounded-xl bg-white/[0.06] px-1 py-2.5 text-center ring-1 ring-white/10">
      <div className="relative h-[30px] overflow-hidden text-[26px] leading-[30px] font-semibold tabular sm:text-[28px]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={v} initial={reduce ? false : { y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="block">{v}</motion.span>
        </AnimatePresence>
      </div>
      <div className="mt-0.5 text-[10.5px] tracking-wide text-white/50">{label}</div>
    </div>
  );
}

/** Card B (featured): dark cohort card with a live countdown and seat bar. */
function NextCohortCard({ h, c, trainer, seats }: { h: Cohort; c: Course; trainer?: User; seats: number }) {
  const { tx, L, lang, date, num } = useI18n();
  const reduce = useReducedMotion();
  const now = useNow();
  const ms = now === null ? null : Math.max(0, new Date(h.startDate).getTime() - now);
  const pad = (n: number) => { const s = String(n).padStart(2, "0"); return lang === "bn" ? s.replace(/\d/g, (d) => BN[+d]) : s; };
  const parts = ms === null ? ["--", "--", "--", "--"] : [pad(Math.floor(ms / DAY)), pad(Math.floor((ms % DAY) / 3_600_000)), pad(Math.floor((ms % 3_600_000) / 60_000)), pad(Math.floor((ms % 60_000) / 1000))];
  const pct = Math.round((seats / h.capacity) * 100);
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: EASE }} className="min-w-0">
      <Link href={`/programmes/${c.slug}`} className="group block overflow-hidden rounded-[22px] bg-night-950/70 ring-1 ring-white/10 backdrop-blur transition hover:ring-lime-300/50">
        <div className="relative h-36 overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.05]"><Cover hue={130} photoId={c.id} src={c.cover} width={640} className="h-full w-full" priority /></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c2620] via-[#0c2620]/30 to-transparent" />
          <span className="absolute top-3 left-3 rounded-full bg-lime-300 px-2.5 py-1 text-[11.5px] font-semibold text-night-900">{tx("Next cohort", "পরবর্তী ব্যাচ")}</span>
          <p className="absolute right-4 bottom-3 left-4 text-[19px] leading-tight font-semibold">{L(h.name)}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[12.5px] text-white/55">{tx("Starts in", "শুরু হতে বাকি")}</p>
          <div className="mt-2 flex gap-2" aria-live="off">
            <Digit v={parts[0]} label={tx("days", "দিন")} />
            <Digit v={parts[1]} label={tx("hrs", "ঘণ্টা")} />
            <Digit v={parts[2]} label={tx("min", "মিনিট")} />
            <Digit v={parts[3]} label={tx("sec", "সেকেন্ড")} />
          </div>
          <div className="mt-4 grid gap-1.5 text-[13px] text-white/75">
            <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-lime-300" />{date(h.startDate, "medium")} · {L(h.schedule)}</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-lime-300" />{L(h.venue)}</p>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-[12px] text-white/60">
              <span>{seats === 0 ? tx("All seats open", "সব আসন খালি") : tx(`${seats} of ${h.capacity} seats taken`, `${num(h.capacity)}টির মধ্যে ${num(seats)}টি আসন পূর্ণ`)}</span>
              <span className="tabular">{num(h.capacity - seats)} {tx("left", "বাকি")}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-lime-300" initial={{ width: 0 }} animate={{ width: `${Math.max(pct, 3)}%` }} transition={{ delay: 0.6, duration: 1, ease: EASE }} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            {trainer && <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-white/70"><Avatar src={trainer.photo} name={trainer.name} hue={trainer.avatarHue} size={26} /><span className="truncate">{tx("with", "প্রশিক্ষক")} {lang === "bn" ? trainer.nameBn : trainer.name}</span></span>}
            <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-lime-300">{tx("See cohort", "ব্যাচ দেখুন")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/* ───────────────────────── Card B (compact, running cohorts) ───────────────────────── */

export function RunningCohortCard({ h, c, joined, i }: { h: Cohort; c: Course; joined: User[]; i: number }) {
  const { tx, L, lang, num } = useI18n();
  const reduce = useReducedMotion();
  const now = useNow(60_000);
  const s = new Date(h.startDate).getTime();
  const e = new Date(h.endDate).getTime();
  const weeks = Math.max(1, Math.round((e - s) / (7 * DAY)));
  const week = now === null ? 1 : Math.min(weeks, Math.max(1, Math.ceil((now - s) / (7 * DAY))));
  const pct = Math.round((joined.length / h.capacity) * 100);
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: i * 0.08, duration: 0.6, ease: EASE }} whileHover={reduce ? undefined : { y: -4 }} className="min-w-0">
      <Link href={`/programmes/${c.slug}`} className="group flex h-full flex-col rounded-[20px] bg-night-900 p-5 text-white ring-1 ring-black/5 transition-shadow hover:shadow-[0_24px_48px_-24px_rgba(12,38,32,0.6)]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-mint-400"><span className="relative flex h-2 w-2"><span className={cn("absolute inset-0 rounded-full bg-mint-400", !reduce && "animate-ping opacity-60")} /><span className="relative h-2 w-2 rounded-full bg-mint-400" /></span>{tx("Running", "চলছে")}</span>
          <span className="text-[12px] text-white/50 tabular">{tx(`Week ${week} of ${weeks}`, `সপ্তাহ ${num(week)} / ${num(weeks)}`)}</span>
        </div>
        <p className="mt-3 text-[16.5px] leading-snug font-semibold">{L(h.name)}</p>
        <p className="mt-1 line-clamp-1 text-[12.5px] text-white/55">{L(c.title)}</p>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full rounded-full bg-mint-400" initial={{ width: 0 }} whileInView={{ width: `${(week / weeks) * 100}%` }} viewport={{ once: true }} transition={{ delay: 0.3, duration: 1, ease: EASE }} />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-white/65"><Clock className="h-3.5 w-3.5 shrink-0" />{L(h.schedule)}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div className="flex items-center">
            {joined.slice(0, 4).map((u, k) => (
              <motion.span key={u.id} initial={reduce ? false : { opacity: 0, x: -6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.4 + k * 0.08 }} className={cn("rounded-full ring-2 ring-night-900", k > 0 && "-ml-2")}>
                <Avatar src={u.photo} name={lang === "bn" ? u.nameBn : u.name} hue={u.avatarHue} size={28} />
              </motion.span>
            ))}
            {joined.length > 4 && <span className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[10.5px] font-semibold ring-2 ring-night-900">+{num(joined.length - 4)}</span>}
          </div>
          <span className="text-[12px] text-white/55 tabular">{tx(`${joined.length}/${h.capacity} joined`, `${num(joined.length)}/${num(h.capacity)} যোগ দিয়েছেন`)} · {num(pct)}%</span>
        </div>
      </Link>
    </motion.div>
  );
}

/* ───────────────────────── Card C (photo overlay, most joined) ───────────────────────── */

export function SpotlightCard({ c, rank, big }: { c: Course; rank: number; big?: boolean }) {
  const { tx, L, num, dec, bdt } = useI18n();
  const reduce = useReducedMotion();
  const level = useLevel();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: rank * 0.1, duration: 0.7, ease: EASE }} className="min-w-0">
      <Link href={`/programmes/${c.slug}`} className={cn("group relative block overflow-hidden rounded-[22px] text-white", big ? "h-[320px] sm:h-[380px]" : "h-[320px] sm:h-[380px]")}>
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.05]"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={big ? 900 : 600} className="h-full w-full" /></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2620]/95 via-[#0c2620]/35 to-[#0c2620]/5" />
        <div className="absolute top-4 left-4 flex gap-1.5">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-semibold text-night-900">{rank === 0 ? tx("Most joined", "সর্বাধিক ভর্তি") : tx("Learners’ favourite", "শিক্ষার্থীদের প্রিয়")}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          <p className="text-[12.5px] text-white/70">{level(c.level)} · {langLabel(c.language)} · {num(c.hours)} {tx("hrs", "ঘণ্টা")}</p>
          <p className={cn("mt-1.5 max-w-[460px] leading-tight font-semibold", big ? "text-[22px] sm:text-[28px]" : "text-[20px] sm:text-[22px]")}>{L(c.title)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/80">
            <span className="flex items-center gap-1"><Users className="h-4 w-4" />{tx(`${num(c.learners)} learners`, `${num(c.learners)} জন শিক্ষার্থী`)}</span>
            {c.rating > 0 && <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-lime-300 text-lime-300" />{dec(c.rating)}</span>}
            <span className="font-semibold text-lime-300">{c.price === 0 ? tx("Free", "বিনামূল্যে") : bdt(c.price)}</span>
          </div>
          <span className="mt-4 inline-flex h-9 translate-y-1 items-center gap-1.5 rounded-full bg-lime-300 px-4 text-[13px] font-semibold text-night-900 opacity-90 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">{tx("View course", "কোর্স দেখুন")}<ArrowRight className="h-4 w-4" /></span>
        </div>
      </Link>
    </motion.div>
  );
}

/* ───────────────────────── Card A (regular course) ───────────────────────── */

export function CatalogueCard({ c, trainer, saved, onSave }: { c: Course; trainer?: User; saved: boolean; onSave: () => void }) {
  const { tx, L, num, dec, bdt, lang } = useI18n();
  const reduce = useReducedMotion();
  const level = useLevel();
  const cats = useCats();
  const lessons = c.modules.reduce((a, m) => a + m.lessons.length, 0);
  const catName = cats.find(([k]) => k === c.category)?.[1];
  return (
    <motion.div whileHover={reduce ? undefined : { y: -4 }} transition={{ type: "spring", stiffness: 380, damping: 28 }} className="group relative h-full min-w-0">
      <Link href={`/programmes/${c.slug}`} className="relative flex h-full flex-col overflow-hidden rounded-[18px] border border-black/[0.06] bg-surface transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-24px_rgba(16,48,42,0.3)]">
        <div className="relative h-44 overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.05]"><Cover hue={c.hue} seed={c.id.length * 3} photoId={c.id} src={c.cover} width={600} className="h-full w-full" /></div>
          <div className="absolute top-3 left-3 flex gap-1.5">
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-academy-600 backdrop-blur">{level(c.level)}</span>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-ink-700 backdrop-blur">{langLabel(c.language)}</span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[12px] font-medium text-academy-600">{catName}</p>
          <h3 className="mt-1 line-clamp-2 text-[15.5px] leading-snug font-semibold text-ink-900">{L(c.title)}</h3>
          {trainer && <p className="mt-1.5 text-[12.5px] text-ink-500">{tx("with", "প্রশিক্ষক")} {lang === "bn" ? trainer.nameBn : trainer.name}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-500">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{num(c.hours)} {tx("hrs", "ঘণ্টা")} · {num(lessons)} {tx("lessons", "পাঠ")}</span>
            {c.rating > 0 ? <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{dec(c.rating)}</span> : <span className="rounded-full bg-academy-50 px-2 py-0.5 text-[11px] font-semibold text-academy-600">{tx("New", "নতুন")}</span>}
          </div>
          <div className="mt-auto flex items-end justify-between gap-2 pt-4">
            <span className={cn("text-[17px] font-semibold tabular", c.price === 0 ? "text-market-600" : "text-ink-900")}>{c.price === 0 ? tx("Free", "বিনামূল্যে") : bdt(c.price)}</span>
            {c.learners > 0 && <span className="flex items-center gap-1 text-[12px] text-ink-500"><Users className="h-3.5 w-3.5" />{num(c.learners)}</span>}
          </div>
        </div>
        <span className="absolute bottom-0 left-0 h-[3px] w-0 bg-academy-600 transition-all duration-500 ease-out group-hover:w-full" aria-hidden />
      </Link>
      <motion.button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? tx("Remove from saved", "সংরক্ষিত থেকে সরান") : tx("Save course", "কোর্স সংরক্ষণ করুন")}
        whileTap={reduce ? undefined : { scale: 0.85 }}
        className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-sm backdrop-blur transition hover:text-[#c2364a]"
      >
        <motion.span key={String(saved)} initial={reduce || !saved ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 12 }} className="flex">
          <Heart className={cn("h-[18px] w-[18px]", saved && "fill-[#c2364a] text-[#c2364a]")} />
        </motion.span>
      </motion.button>
    </motion.div>
  );
}

/* ───────────────────────── Card D (continue learning) ───────────────────────── */

export function ContinueCard({ c, pct, nextTitle, href, i }: { c: Course; pct: number; nextTitle: string; href: string; i: number }) {
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.6, ease: EASE }} className="min-w-0">
      <Link href={href} className="group flex items-center gap-4 rounded-[18px] border border-black/[0.06] bg-surface p-3 pr-4 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(16,48,42,0.35)]">
        <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:w-28">
          <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.05]"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={240} className="h-full w-full" /></div>
          <span className="absolute inset-0 flex items-center justify-center bg-night-900/25 opacity-0 transition-opacity group-hover:opacity-100"><PlayCircle className="h-8 w-8 text-white" /></span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-[14.5px] font-semibold text-ink-900">{L(c.title)}</p>
          <p className="mt-0.5 line-clamp-1 text-[12.5px] text-ink-500">{tx("Next:", "পরের পাঠ:")} {nextTitle}</p>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
              <motion.div className="h-full rounded-full bg-academy-600" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.3 + i * 0.08, duration: 1, ease: EASE }} />
            </div>
            <span className="text-[12px] font-semibold text-ink-900 tabular">{num(pct)}%</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

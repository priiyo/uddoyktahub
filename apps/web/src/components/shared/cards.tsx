"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { BadgeCheck, Clock, Heart, MapPin, Star, Users } from "lucide-react";
import type { Course, Listing } from "@/data/types";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useHub } from "@/hooks/use-hub";
import { cn } from "@/lib/utils";
import { DISTRICTS_BN } from "@/data/seed/people";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { useState } from "react";
import { photoFor, photoUrl, type Photo } from "@/data/photos";

/**
 * Card cover. Shows a free-licence photo when one is mapped to the entity (photoId or photo),
 * otherwise (or if the image fails) the generated kantha-motif pattern.
 */
export function Cover({ hue, seed = 1, className, label, children, photoId, photo, width = 800, priority, src }: { src?: string; hue: number; seed?: number; className?: string; label?: string; children?: React.ReactNode; photoId?: string; photo?: Photo; width?: number; priority?: boolean }) {
  const ph = photo ?? photoFor(photoId);
  const { lang } = useI18n();
  const [failed, setFailed] = useState(false);
  const r = (n: number) => ((Math.sin(seed * 9301 + n * 49297) + 1) / 2) % 1;
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ background: `linear-gradient(145deg, hsl(${hue} 42% 93%), hsl(${(hue + 25) % 360} 38% 86%))` }} aria-label={ph && !failed ? undefined : label} role={label && !(ph && !failed) ? "img" : undefined}>
      {src ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={label ?? ""} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/25 via-transparent to-transparent" aria-hidden />
        </>
      ) : ph && !failed ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(ph, width)} srcSet={`${photoUrl(ph, Math.round(width / 2))} ${Math.round(width / 2)}w, ${photoUrl(ph, width)} ${width}w, ${photoUrl(ph, width * 2)} ${width * 2}w`} sizes="(max-width: 640px) 100vw, 50vw" alt={label ?? (lang === "bn" && ph.bn ? ph.bn : ph.alt)} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/25 via-transparent to-transparent" aria-hidden />
        </>
      ) : (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <circle cx={150 + r(1) * 30} cy={20 + r(2) * 30} r={44 + r(3) * 18} fill={`hsl(${hue} 45% 78%)`} opacity="0.55" />
          <circle cx={30 + r(4) * 40} cy={110} r={38 + r(5) * 16} fill={`hsl(${(hue + 40) % 360} 50% 82%)`} opacity="0.6" />
          <path d={`M0 ${80 + r(6) * 20} Q 60 ${50 + r(7) * 30} 110 ${78 + r(8) * 10} T 200 ${60 + r(9) * 20}`} fill="none" stroke={`hsl(${hue} 40% 35%)`} strokeWidth="1.2" strokeDasharray="4 5" opacity="0.45" />
          <path d={`M0 ${92 + r(10) * 10} Q 70 ${70 + r(11) * 20} 120 ${90} T 200 ${78 + r(12) * 14}`} fill="none" stroke={`hsl(${(hue + 30) % 360} 60% 45%)`} strokeWidth="1" strokeDasharray="2 6" opacity="0.5" />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={20 + k * 16} y={24} width="6" height="6" rx="1.5" transform={`rotate(45 ${23 + k * 16} 27)`} fill={`hsl(${hue} 45% ${40 + k * 6}%)`} opacity={0.35 + k * 0.08} />
          ))}
        </svg>
      )}
      {children}
    </div>
  );
}

export function WishButton({ listingId, className }: { listingId: string; className?: string }) {
  const userId = useApp((s) => s.session.userId);
  const wishlist = useApp((s) => s.wishlist);
  const setDb = useApp((s) => s.setDb);
  const { tx } = useI18n();
  const on = !!userId && (wishlist[userId] ?? []).includes(listingId);
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!userId) {
          toast.info(tx("Sign in to save services", "সংরক্ষণ করতে সাইন ইন করুন"));
          return;
        }
        const list = wishlist[userId] ?? [];
        setDb({ wishlist: { ...wishlist, [userId]: on ? list.filter((x) => x !== listingId) : [listingId, ...list] } });
        audit(on ? "wishlist.remove" : "wishlist.add", "listing", listingId);
        toast.success(on ? tx("Removed from saved", "সংরক্ষিত থেকে সরানো হয়েছে") : tx("Saved", "সংরক্ষিত হয়েছে"));
      }}
      aria-pressed={on}
      aria-label={on ? tx("Remove from saved", "সংরক্ষিত থেকে সরান") : tx("Save", "সংরক্ষণ করুন")}
      className={cn("flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur transition-colors hover:bg-white", className)}
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        <Heart className={cn("h-4 w-4", on ? "fill-danger-600 text-danger-600" : "text-ink-600")} />
      </motion.span>
    </motion.button>
  );
}

export function ListingCard({ l, compact }: { l: Listing; compact?: boolean }) {
  const hub = useHub();
  const { L, bdt, num, dec, tx, lang } = useI18n();
  const users = useApp((s) => s.users);
  const seller = users.find((u) => u.id === l.sellerId);
  const from = Math.min(...l.packages.map((p) => p.price));
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} className="group h-full">
      <Link href={`${hub.market}/${l.slug}`} className="flex h-full flex-col overflow-hidden rounded-[18px] border border-black/[0.06] bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-24px_rgba(16,24,40,0.25)]">
        <Cover hue={l.hue} seed={l.id.length + l.hue} photoId={l.id} src={l.cover} width={600} className={compact ? "h-32" : "h-44"}>
          <div className="absolute top-2.5 right-2.5">
            <WishButton listingId={l.id} />
          </div>
          <div className="absolute bottom-2.5 left-2.5 flex gap-1.5">

            <span className="rounded-full bg-market-50/95 px-2 py-0.5 text-[10.5px] font-semibold text-market-600 backdrop-blur">{l.kind === "service" ? tx("Service", "সেবা") : l.kind === "product" ? tx("Product · Phase 2", "পণ্য · ধাপ ২") : tx("Digital · Phase 3", "ডিজিটাল · ধাপ ৩")}</span>
          </div>
        </Cover>
        <div className="flex flex-1 flex-col p-3.5">
          <div className="flex items-center gap-1.5 text-[12px] text-ink-500">
            <span className="truncate font-medium text-ink-700">{seller ? (lang === "bn" ? seller.nameBn : seller.name) : ""}</span>
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-market-600" aria-label={tx("Verified", "যাচাইকৃত")} />
          </div>
          <h3 className="mt-1 line-clamp-2 text-[14px] leading-snug font-semibold text-ink-900">{L(l.title)}</h3>
          <div className="mt-2 flex items-center gap-3 text-[12px] text-ink-500">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
              {l.reviews ? <><b className="font-semibold text-ink-800">{dec(l.rating)}</b>({num(l.reviews)})</> : <b className="font-semibold text-brand-700">{tx("New", "নতুন")}</b>}
            </span>
            <span className="flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5" />
              {lang === "bn" ? DISTRICTS_BN[l.district] ?? l.district : l.district}
            </span>
          </div>
          <div className="mt-auto flex items-end justify-between pt-3">
            <span className="text-[11.5px] text-ink-500">{tx("From", "শুরু")}</span>
            <span className="text-[15px] font-semibold text-ink-900 tabular">{bdt(from)}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function CourseCard({ c, href, progress }: { c: Course; href?: string; progress?: number }) {
  const hub = useHub();
  const { L, bdt, num, dec, tx } = useI18n();
  const lessons = c.modules.reduce((a, m) => a + m.lessons.length, 0);
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} className="group h-full">
      <Link href={href ?? `${hub.courses}/${c.slug}`} className="flex h-full flex-col overflow-hidden rounded-[18px] border border-black/[0.06] bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-24px_rgba(16,24,40,0.25)]">
        <Cover hue={c.hue} seed={c.id.length * 3} photoId={c.id} src={c.cover} width={600} className="h-40">
          <div className="absolute top-2.5 left-2.5 flex gap-1.5">
            <span className="rounded-full bg-academy-50/95 px-2 py-0.5 text-[10.5px] font-semibold text-academy-600 backdrop-blur">
              {c.level === "beginner" ? tx("Beginner", "প্রাথমিক") : c.level === "intermediate" ? tx("Intermediate", "মধ্যম") : tx("Advanced", "উচ্চতর")}
            </span>
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] font-semibold text-ink-700 backdrop-blur">{c.language === "both" ? "বাংলা · EN" : c.language === "bn" ? "বাংলা" : "English"}</span>
          </div>
        </Cover>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 text-[14.5px] leading-snug font-semibold text-ink-900">{L(c.title)}</h3>
          <p className="mt-1 line-clamp-2 text-[12.5px] text-ink-500">{L(c.summary)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-500">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {num(c.hours)} {tx("hrs", "ঘণ্টা")} · {num(lessons)} {tx("lessons", "পাঠ")}
            </span>
            {c.rating > 0 && (
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                {dec(c.rating)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {num(c.learners)}
            </span>
          </div>
          {progress !== undefined ? (
            <div className="mt-auto pt-4">
              <div className="mb-1 flex justify-between text-[12px]">
                <span className="text-ink-500">{tx("Progress", "অগ্রগতি")}</span>
                <span className="font-semibold text-ink-900 tabular">{num(progress)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                <motion.div className="h-full rounded-full bg-academy-600" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.9 }} />
              </div>
            </div>
          ) : (
            <div className="mt-auto flex items-end justify-between pt-3">
              <span className="text-[15px] font-semibold text-ink-900 tabular">{c.price ? bdt(c.price) : tx("Free", "বিনামূল্যে")}</span>
              <span className="text-[12px] font-medium text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">{tx("View course →", "কোর্স দেখুন →")}</span>
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, CreditCard, Eye, LifeBuoy, MessageCircle, Search, ShoppingBag, Sparkles, Store, ThumbsUp, UserRound, Wrench, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { Article } from "@/data/types";

const EASE = [0.22, 1, 0.36, 1] as const;
type CatId = Article["category"];

export const CATS: { id: CatId; en: string; bn: string; d: { en: string; bn: string }; icon: typeof UserRound; c: string }[] = [
  { id: "getting-started", en: "Getting started", bn: "শুরু করা", d: { en: "Accounts, roles, first steps", bn: "অ্যাকাউন্ট, ভূমিকা, প্রথম ধাপ" }, icon: UserRound, c: "#0f5c4d" },
  { id: "learning", en: "Learning", bn: "শেখা", d: { en: "Cohorts, courses, certificates", bn: "ব্যাচ, কোর্স, সনদ" }, icon: BookOpen, c: "#3c4aa8" },
  { id: "selling", en: "Selling", bn: "বিক্রি", d: { en: "Studio, listings, orders", bn: "স্টুডিও, লিস্টিং, অর্ডার" }, icon: Store, c: "#b04a1e" },
  { id: "buying", en: "Buying", bn: "কেনা", d: { en: "Ordering, quotes, delivery", bn: "অর্ডার, কোটেশন, ডেলিভারি" }, icon: ShoppingBag, c: "#1d7340" },
  { id: "payments", en: "Payments", bn: "পেমেন্ট", d: { en: "bKash, Nagad, cards, refunds", bn: "বিকাশ, নগদ, কার্ড, রিফান্ড" }, icon: CreditCard, c: "#c27a12" },
  { id: "account", en: "Account", bn: "অ্যাকাউন্ট", d: { en: "Profile, privacy, security", bn: "প্রোফাইল, গোপনীয়তা, নিরাপত্তা" }, icon: Wrench, c: "#475569" },
  { id: "resources", en: "Resources", bn: "রিসোর্স", d: { en: "Guides and templates", bn: "গাইড ও টেমপ্লেট" }, icon: LifeBuoy, c: "#7a3670" },
];
export const catOf = (id: CatId) => CATS.find((c) => c.id === id)!;

/** P-08 Help centre (FR-ADM-006 help pages and FAQs): search, categories, accordion FAQs, article view with helpful vote. */
export function HelpCentre() {
  const { tx, L, num, date } = useI18n();
  const st = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const reduce = useReducedMotion();
  const slug = sp.get("a");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CatId | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [voted, setVoted] = useState<string[]>([]);
  const published = useMemo(() => st.articles.filter((a) => a.status === "published" && a.audience === "public"), [st.articles]);
  const list = useMemo(
    () => published.filter((a) => (cat === "all" || a.category === cat) && (!q || `${a.title.en} ${a.title.bn} ${a.body.en} ${a.body.bn}`.toLowerCase().includes(q.toLowerCase()))),
    [published, cat, q],
  );
  const popular = useMemo(() => [...published].sort((a, b) => b.views - a.views).slice(0, 3), [published]);
  const count = (id: CatId) => published.filter((a) => a.category === id).length;
  const art = slug ? published.find((a) => a.slug === slug) : null;
  const vote = (a: Article) => { st.patch("articles", a.id, { helpful: a.helpful + 1 }); setVoted((v) => [...v, a.id]); toast.success(tx("Thanks for the feedback", "মতামতের জন্য ধন্যবাদ")); };
  const support = st.session.userId ? "/app/support" : "/contact";

  /* ---------- single article ---------- */
  if (slug) {
    const c = art ? catOf(art.category) : null;
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link href="/help" className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[13px] font-medium text-ink-700 transition hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Help centre", "সহায়তা কেন্দ্র")}</Link>
        {art && c ? (
          <motion.article initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mt-5 overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-[0_24px_50px_-34px_rgba(16,48,42,0.4)]">
            <span className="block h-1" style={{ background: c.c }} />
            <div className="p-6 sm:p-10">
              <p className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: `${c.c}14`, color: c.c }}><c.icon className="h-3.5 w-3.5" />{L(c)}</p>
              <h1 className="mt-3 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[34px]">{L(art.title)}</h1>
              <p className="mt-2 flex items-center gap-3 text-[12.5px] text-ink-500"><span>{tx("Updated", "হালনাগাদ")} {date(art.updatedAt)}</span><span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{num(art.views)}</span></p>
              <p className="mt-6 text-[16px] leading-relaxed text-ink-800">{L(art.body)}</p>
              <Helpful a={art} voted={voted.includes(art.id)} onVote={() => vote(art)} support={support} />
            </div>
          </motion.article>
        ) : (
          <div className="mt-10 text-center"><p className="text-ink-700">{tx("We couldn't find that article.", "আর্টিকেলটি পাওয়া যায়নি।")}</p><Button className="mt-4" onClick={() => router.push("/help")}>{tx("Back to help", "সহায়তায় ফিরুন")}</Button></div>
        )}
      </div>
    );
  }

  const quick = [tx("refund", "রিফান্ড"), tx("certificate", "সনদ"), "bKash", tx("quote", "কোটেশন")];

  /* ---------- centre ---------- */
  return (
    <div className="pb-16">
      {/* Hero: dark green like the landing, with a big search */}
      <section className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
        <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
        <div className="glow-pulse pointer-events-none absolute top-[-40%] left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.25),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-3xl px-4 pt-14 pb-24 text-center sm:px-6 sm:pt-20 sm:pb-28">
          <motion.p initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[12.5px] text-white/75"><Sparkles className="h-3.5 w-3.5 text-lime-300" />{tx("Help centre", "সহায়তা কেন্দ্র")}</motion.p>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.7, ease: EASE }} className="mt-4 text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[52px]">
            {tx("Questions?", "প্রশ্ন আছে?")} <span className="font-display font-normal text-lime-300 italic">{tx("We have answers.", "উত্তর এখানে।")}</span>
          </motion.h1>
          <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: EASE }} className="mx-auto mt-7 max-w-xl">
            <label className="group flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-ink-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-2 ring-transparent transition focus-within:ring-lime-300">
              <Search className="h-5 w-5 shrink-0 text-ink-400 group-focus-within:text-brand-600" />
              <input aria-label={tx("Search help", "সহায়তা খুঁজুন")} value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} placeholder={tx("Search: refund, certificate, RFQ…", "খুঁজুন: রিফান্ড, সনদ, আরএফকিউ…")} className="min-w-0 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-ink-400" />
              {q && <button type="button" onClick={() => setQ("")} aria-label={tx("Clear search", "খোঁজা মুছুন")} className="rounded-full p-1 text-ink-400 hover:bg-ink-50 hover:text-ink-700"><X className="h-4 w-4" /></button>}
            </label>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[12.5px]">
              <span className="text-white/55">{tx("Popular:", "জনপ্রিয়:")}</span>
              {quick.map((k) => (
                <button key={k} type="button" onClick={() => setQ(k)} className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-white/80 transition hover:border-lime-300/60 hover:text-lime-200">{k}</button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Category cards, overlapping the hero edge */}
      <div className="relative z-10 mx-auto -mt-14 max-w-[1180px] px-4 sm:px-6">
        <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] lg:grid lg:grid-cols-7 lg:overflow-visible">
          {CATS.map((c, i) => {
            const on = cat === c.id;
            return (
              <motion.button
                key={c.id}
                type="button"
                onClick={() => { setCat(on ? "all" : c.id); setOpen(null); }}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05, duration: 0.5, ease: EASE }}
                whileHover={reduce ? undefined : { y: -4 }}
                aria-pressed={on}
                className={cn("relative min-w-[150px] shrink-0 overflow-hidden rounded-2xl border bg-white p-4 text-left transition-shadow lg:min-w-0", on ? "shadow-[0_18px_40px_-20px_rgba(16,48,42,0.55)]" : "shadow-[0_10px_30px_-22px_rgba(16,48,42,0.45)]")}
                style={{ borderColor: on ? `${c.c}66` : "rgba(0,0,0,0.06)" }}
              >
                {on && <motion.span layoutId="help-cat" className="absolute inset-x-0 top-0 h-1" style={{ background: c.c }} />}
                <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: c.c }}><c.icon className="h-5 w-5" /></span>
                <span className="mt-3 block text-[14.5px] font-semibold text-ink-900">{L(c)}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-ink-500">{L(c.d)}</span>
                <span className="mt-2 block text-[11.5px] font-medium" style={{ color: c.c }}>{tx(`${count(c.id)} article${count(c.id) === 1 ? "" : "s"}`, `${num(count(c.id))}টি আর্টিকেল`)}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Two-column: sidebar + accordion */}
      <div className="mx-auto mt-10 grid grid-cols-1 max-w-[1180px] gap-8 px-4 sm:px-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-black/[0.06] bg-white p-3">
            <p className="px-2 pt-1 pb-2 text-[12px] font-semibold tracking-wide text-ink-400 uppercase">{tx("Topics", "বিষয়")}</p>
            <LayoutGroup id="help-side">
              {[{ id: "all" as const, en: "All questions", bn: "সব প্রশ্ন", icon: MessageCircle, c: "#0f5c4d" }, ...CATS].map((c) => {
                const on = cat === c.id;
                return (
                  <button key={c.id} type="button" onClick={() => { setCat(c.id); setOpen(null); }} className={cn("relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors", on ? "font-semibold text-ink-900" : "text-ink-600 hover:text-ink-900")}>
                    {on && <motion.span layoutId="help-side-bg" className="absolute inset-0 rounded-xl" style={{ background: `${c.c}12` }} transition={{ duration: 0.35, ease: EASE }} />}
                    <c.icon className="relative h-4 w-4" style={{ color: c.c }} />
                    <span className="relative flex-1">{L(c)}</span>
                    <span className="relative text-[12px] text-ink-400 tabular">{num(c.id === "all" ? published.length : count(c.id))}</span>
                  </button>
                );
              })}
            </LayoutGroup>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[30px]">
              {cat === "all" ? tx("Frequently asked", "প্রায়ই জিজ্ঞাসিত") : L(catOf(cat))}
            </h2>
            <p className="text-[13px] text-ink-500">{q ? tx(`${list.length} results for “${q}”`, `“${q}”-এর জন্য ${num(list.length)}টি ফল`) : tx(`${list.length} questions`, `${num(list.length)}টি প্রশ্ন`)}</p>
          </div>
          {cat !== "all" && <button type="button" onClick={() => setCat("all")} className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:underline lg:hidden"><X className="h-3.5 w-3.5" />{tx("Show all topics", "সব বিষয় দেখুন")}</button>}

          <motion.ul layout className="mt-5 space-y-3">
            <AnimatePresence initial={false} mode="popLayout">
              {list.map((a) => {
                const c = catOf(a.category);
                const isOpen = open === a.id;
                return (
                  <motion.li
                    key={a.id}
                    layout
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className={cn("overflow-hidden rounded-2xl border bg-white transition-shadow", isOpen ? "shadow-[0_20px_44px_-28px_rgba(16,48,42,0.5)]" : "hover:shadow-[0_12px_30px_-24px_rgba(16,48,42,0.45)]")}
                    style={{ borderColor: isOpen ? `${c.c}55` : "rgba(0,0,0,0.06)" }}
                  >
                    <button type="button" onClick={() => setOpen(isOpen ? null : a.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors" style={{ background: isOpen ? c.c : `${c.c}14`, color: isOpen ? "#fff" : c.c }}><c.icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-ink-900 sm:text-[16px]">{L(a.title)}</span>
                        <span className="mt-0.5 block text-[12px] text-ink-400">{L(c)}</span>
                      </span>
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.35, ease: EASE }} className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", isOpen ? "bg-night-900 text-lime-300" : "bg-ink-50 text-ink-500")}>
                        <ChevronDown className="h-4 w-4" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                          <div className="border-t border-black/[0.05] px-4 pt-4 pb-5 sm:px-5 sm:pl-[68px]">
                            <p className="text-[14.5px] leading-relaxed text-ink-700">{L(a.body)}</p>
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                              <Link href={`/help?a=${a.slug}`} className="inline-flex items-center gap-1 text-[13px] font-semibold" style={{ color: c.c }}>{tx("Open full article", "পুরো আর্টিকেল")} <ArrowUpRight className="h-3.5 w-3.5" /></Link>
                              <span className="text-ink-200">·</span>
                              <button type="button" disabled={voted.includes(a.id)} onClick={() => vote(a)} className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-2.5 py-1 text-[12.5px] text-ink-600 transition hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"><ThumbsUp className="h-3.5 w-3.5" />{voted.includes(a.id) ? tx("Thanks!", "ধন্যবাদ!") : tx("Helpful", "সহায়ক")}</button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>
          {!list.length && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5 rounded-2xl border border-dashed border-ink-200 bg-white/60 py-12 text-center">
              <Search className="mx-auto h-6 w-6 text-ink-300" />
              <p className="mt-2 text-ink-600">{tx("No articles match. Try another word or contact us.", "কোনো আর্টিকেল মেলেনি। অন্য শব্দ দিন বা যোগাযোগ করুন।")}</p>
            </motion.div>
          )}

          {/* Popular articles */}
          {!q && cat === "all" && popular.length > 0 && (
            <div className="mt-12">
              <h3 className="text-[18px] font-semibold text-ink-900">{tx("Most read", "সবচেয়ে বেশি পড়া")}</h3>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {popular.map((a, i) => {
                  const c = catOf(a.category);
                  return (
                    <motion.div key={a.id} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.5, ease: EASE }} className="min-w-0">
                      <Link href={`/help?a=${a.slug}`} className="group flex h-full flex-col rounded-2xl border border-black/[0.06] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(16,48,42,0.5)]">
                        <span className="text-[30px] leading-none font-semibold text-ink-100 tabular">{num(i + 1).padStart(2, "0")}</span>
                        <span className="mt-2 text-[14.5px] font-semibold text-ink-900">{L(a.title)}</span>
                        <span className="mt-auto flex items-center justify-between pt-3 text-[12px]" style={{ color: c.c }}>{L(c)}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Still need help */}
          <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE }} className="relative mt-12 overflow-hidden rounded-[24px] bg-night-900 p-6 text-white sm:p-8">
            <span className="cta-ring pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full border-[18px] border-lime-300/10" aria-hidden />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lime-300 text-night-900"><LifeBuoy className="h-6 w-6" /></span>
              <div className="flex-1">
                <p className="text-[18px] font-semibold">{tx("Still need help?", "এখনো সাহায্য দরকার?")}</p>
                <p className="mt-1 text-[13.5px] text-white/70">{tx("Signed-in members can open a support ticket. Everyone else can send us a message.", "সাইন-ইন করা সদস্যরা সাপোর্ট টিকিট খুলতে পারেন। অন্যরা আমাদের বার্তা পাঠাতে পারেন।")}</p>
              </div>
              <Link href={support}><Button variant="lime">{st.session.userId ? tx("Open a ticket", "টিকিট খুলুন") : tx("Contact us", "যোগাযোগ করুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function Helpful({ a, voted, onVote, support }: { a: Article; voted: boolean; onVote: () => void; support: string }) {
  const { tx, num } = useI18n();
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3 rounded-2xl bg-[#eaf2ee] p-4">
      <p className="text-[13.5px] font-medium text-ink-800">{tx("Was this helpful?", "এটি কি সহায়ক ছিল?")}</p>
      <Button size="sm" variant="secondary" disabled={voted} onClick={onVote}><ThumbsUp className="h-4 w-4" />{tx("Yes", "হ্যাঁ")}</Button>
      <Link href={support} className="text-[13px] font-medium text-brand-700 hover:underline">{tx("No, contact us", "না, যোগাযোগ করুন")}</Link>
      <span className="ml-auto text-[12px] text-ink-500">{tx(`${a.helpful} found this helpful`, `${num(a.helpful)} জন সহায়ক বলেছেন`)}</span>
    </div>
  );
}

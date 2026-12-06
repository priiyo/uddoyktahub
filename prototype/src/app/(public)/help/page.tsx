"use client";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, BookOpen, CreditCard, LifeBuoy, Search, ShoppingBag, Store, ThumbsUp, UserRound, Wrench } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { Article } from "@/data/types";

const CATS: { id: Article["category"]; en: string; bn: string; icon: React.ReactNode }[] = [
  { id: "getting-started", en: "Getting started", bn: "শুরু করা", icon: <UserRound className="h-4 w-4" /> },
  { id: "learning", en: "Learning", bn: "শেখা", icon: <BookOpen className="h-4 w-4" /> },
  { id: "selling", en: "Selling", bn: "বিক্রি", icon: <Store className="h-4 w-4" /> },
  { id: "buying", en: "Buying", bn: "কেনা", icon: <ShoppingBag className="h-4 w-4" /> },
  { id: "payments", en: "Payments", bn: "পেমেন্ট", icon: <CreditCard className="h-4 w-4" /> },
  { id: "account", en: "Account", bn: "অ্যাকাউন্ট", icon: <Wrench className="h-4 w-4" /> },
  { id: "resources", en: "Resources", bn: "রিসোর্স", icon: <LifeBuoy className="h-4 w-4" /> },
];

function Inner() {
  const { tx, L, num, date } = useI18n();
  const st = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const slug = sp.get("a");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Article["category"] | "all">("all");
  const [voted, setVoted] = useState<string[]>([]);
  const published = st.articles.filter((a) => a.status === "published" && a.audience === "public");
  const list = useMemo(() => published.filter((a) => (cat === "all" || a.category === cat) && (!q || `${a.title.en} ${a.title.bn} ${a.body.en} ${a.body.bn}`.toLowerCase().includes(q.toLowerCase()))), [published, cat, q]);
  const art = slug ? published.find((a) => a.slug === slug) : null;

  if (slug) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/help" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Help centre", "সহায়তা কেন্দ্র")}</Link>
        {art ? (
          <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <p className="text-[12px] font-semibold tracking-wide text-brand-700 uppercase">{L(CATS.find((c) => c.id === art.category) ?? { en: "", bn: "" })}</p>
            <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-ink-900">{L(art.title)}</h1>
            <p className="mt-1 text-[12.5px] text-ink-500">{tx("Updated", "হালনাগাদ")} {date(art.updatedAt)}</p>
            <p className="mt-6 text-[15.5px] leading-relaxed text-ink-800">{L(art.body)}</p>
            <div className="mt-10 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4">
              <p className="text-[13.5px] text-ink-700">{tx("Was this helpful?", "এটি কি সহায়ক ছিল?")}</p>
              <Button size="sm" variant="secondary" disabled={voted.includes(art.id)} onClick={() => { st.patch("articles", art.id, { helpful: art.helpful + 1 }); setVoted([...voted, art.id]); toast.success(tx("Thanks for the feedback", "মতামতের জন্য ধন্যবাদ")); }}><ThumbsUp className="h-4 w-4" />{tx("Yes", "হ্যাঁ")}</Button>
              <Link href="/contact" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("No, contact us", "না, যোগাযোগ করুন")}</Link>
            </div>
          </motion.article>
        ) : (
          <div className="mt-10 text-center"><p className="text-ink-700">{tx("We couldn't find that article.", "আর্টিকেলটি পাওয়া যায়নি।")}</p><Button className="mt-4" onClick={() => router.push("/help")}>{tx("Back to help", "সহায়তায় ফিরুন")}</Button></div>
        )}
      </div>
    );
  }

  return (
    <div>
      <section className="bg-gradient-to-b from-brand-50 to-transparent px-4 pt-14 pb-10 text-center sm:px-6">
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-[30px] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[38px]">{tx("How can we help?", "কীভাবে সাহায্য করতে পারি?")}</motion.h1>
        <div className="mx-auto mt-5 max-w-xl"><Input aria-label={tx("Search help", "সহায়তা খুঁজুন")} leading={<Search className="h-4 w-4" />} placeholder={tx("Search: refund, certificate, RFQ…", "খুঁজুন: রিফান্ড, সনদ, আরএফকিউ…")} value={q} onChange={(e) => setQ(e.target.value)} className="h-12 text-[15px]" /></div>
      </section>
      <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={tx("Categories", "বিভাগ")}>
          {[{ id: "all" as const, en: "All", bn: "সব", icon: null }, ...CATS].map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors", cat === c.id ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-ink-300")}>{c.icon}{L(c)}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {list.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Link href={`/help?a=${a.slug}`} className="block h-full rounded-lg border border-line bg-surface p-4 shadow-card transition-shadow hover:shadow-raised">
                <p className="font-medium text-ink-900">{L(a.title)}</p>
                <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{L(a.body)}</p>
                <p className="mt-2 text-[11.5px] text-ink-400">{tx(`${a.views} views`, `${num(a.views)} বার দেখা`)}</p>
              </Link>
            </motion.div>
          ))}
          {!list.length && <p className="col-span-full py-10 text-center text-ink-500">{tx("No articles match. Try another word or contact us.", "কোনো আর্টিকেল মেলেনি। অন্য শব্দ দিন বা যোগাযোগ করুন।")}</p>}
        </div>
        <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border border-line bg-surface p-6 text-center sm:flex-row sm:text-left">
          <LifeBuoy className="h-8 w-8 text-brand-600" />
          <div className="flex-1"><p className="font-semibold text-ink-900">{tx("Still stuck?", "এখনো সমস্যা?")}</p><p className="text-[13px] text-ink-500">{tx("Signed-in members can open a support ticket. Everyone else can send us a message.", "সাইন-ইন করা সদস্যরা সাপোর্ট টিকিট খুলতে পারেন। অন্যরা আমাদের বার্তা পাঠাতে পারেন।")}</p></div>
          <Link href={st.session.userId ? "/app/support" : "/contact"}><Button>{st.session.userId ? tx("Open a ticket", "টিকিট খুলুন") : tx("Contact us", "যোগাযোগ করুন")}</Button></Link>
        </div>
      </div>
    </div>
  );
}

/** P-08 Help centre (FR-ADM-006 help pages and FAQs): search, categories, article view with helpful vote. */
export default function HelpCentre() {
  return <Suspense><Inner /></Suspense>;
}

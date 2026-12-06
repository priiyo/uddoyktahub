"use client";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ClipboardList, Search, SlidersHorizontal, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { ListingCard } from "@/components/shared/cards";
import { Input, Select, Checkbox } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { Sheet } from "@/components/ui/dialog";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import { cn } from "@/lib/utils";

function Market() {
  const { tx, L, num, lang } = useI18n();
  const sp = useSearchParams();
  const all = useApp((s) => s.listings);
  const cats = useApp((s) => s.categories).filter((c) => c.active);
  const listings = all.filter((l) => l.status === "published");
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [cat, setCat] = useState(sp.get("cat") ?? "");
  const [kind, setKind] = useState("");
  const [district, setDistrict] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [rated, setRated] = useState(false);
  const [fast, setFast] = useState(false);
  const [sort, setSort] = useState("relevance");
  const [sheet, setSheet] = useState(false);
  const list = useMemo(() => {
    const from = (l: (typeof listings)[number]) => Math.min(...l.packages.map((p) => p.price));
    let r = listings.filter((l) => (!cat || l.category === cat) && (!kind || l.kind === kind) && (!district || l.district === district) && (!maxPrice || from(l) <= Number(maxPrice)) && (!rated || l.rating >= 4.5) && (!fast || l.responseHours <= 2));
    if (q) { const s = q.toLowerCase(); r = r.filter((l) => (l.title.en + l.title.bn + l.summary.en + l.summary.bn + l.tags.join(" ")).toLowerCase().includes(s)); }
    return [...r].sort((a, b) => sort === "rating" ? b.rating - a.rating : sort === "low" ? from(a) - from(b) : sort === "high" ? from(b) - from(a) : sort === "new" ? b.createdAt.localeCompare(a.createdAt) : Number(!!b.featured) - Number(!!a.featured) || b.orders - a.orders);
  }, [listings, q, cat, kind, district, maxPrice, rated, fast, sort]);
  const active = [kind, district, maxPrice, rated ? "r" : "", fast ? "f" : ""].filter(Boolean).length;
  const clear = () => { setKind(""); setDistrict(""); setMaxPrice(""); setRated(false); setFast(false); };
  const filters = (
    <div className="space-y-4">
      <div><p className="mb-1.5 text-[12.5px] font-semibold text-ink-700">{tx("Type", "ধরন")}</p><Select aria-label={tx("Type", "ধরন")} value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{tx("All", "সব")}</option><option value="service">{tx("Services", "সেবা")}</option><option value="product">{tx("Products", "পণ্য")}</option><option value="digital">{tx("Digital", "ডিজিটাল")}</option></Select></div>
      <div><p className="mb-1.5 text-[12.5px] font-semibold text-ink-700">{tx("District", "জেলা")}</p><Select aria-label={tx("District", "জেলা")} value={district} onChange={(e) => setDistrict(e.target.value)}><option value="">{tx("Anywhere in Bangladesh", "বাংলাদেশের যেকোনো স্থান")}</option>{DISTRICTS.map((d) => <option key={d} value={d}>{lang === "bn" ? DISTRICTS_BN[d] ?? d : d}</option>)}</Select></div>
      <div><p className="mb-1.5 text-[12.5px] font-semibold text-ink-700">{tx("Budget (starting price)", "বাজেট (শুরুর দাম)")}</p><Select aria-label={tx("Budget", "বাজেট")} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}><option value="">{tx("Any", "যেকোনো")}</option>{[1000, 3000, 5000, 10000, 20000].map((v) => <option key={v} value={v}>≤ ৳{num(v)}</option>)}</Select></div>
      <Checkbox checked={rated} onChange={setRated} label={tx("Rated 4.5 and above", "রেটিং ৪.৫ ও তার বেশি")} />
      <Checkbox checked={fast} onChange={setFast} label={tx("Replies within 2 hours", "২ ঘণ্টার মধ্যে উত্তর")} />
      {active > 0 && <Button size="sm" variant="ghost" onClick={clear}><X className="h-3.5 w-3.5" />{tx("Clear filters", "ফিল্টার মুছুন")}</Button>}
    </div>
  );
  return (
    <div>
      <section className="border-b border-line bg-gradient-to-b from-brand-50/70 to-canvas">
        <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14">
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[13px] font-semibold tracking-[0.08em] text-brand-600 uppercase">{tx("Marketplace", "মার্কেটপ্লেস")}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-2 max-w-2xl text-[30px] leading-tight font-semibold tracking-[-0.02em] sm:text-[38px]">{tx("Hire verified local entrepreneurs", "যাচাইকৃত স্থানীয় উদ্যোক্তাদের কাজে নিন")}</motion.h1>
          <p className="mt-2 max-w-xl text-[15px] text-ink-600">{tx("Fixed packages in BDT, clear timelines, and payment confirmed only by the payment provider.", "টাকায় নির্দিষ্ট প্যাকেজ, স্পষ্ট সময়সীমা, এবং পেমেন্ট শুধু প্রোভাইডার নিশ্চিত করলে।")}</p>
          <form onSubmit={(e) => e.preventDefault()} className="mt-6 flex max-w-2xl gap-2"><Input className="h-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Try “logo”, “bookkeeping”, “nakshi kantha”", "লিখুন “লোগো”, “হিসাবরক্ষণ”, “নকশিকাঁথা”")} leading={<Search className="h-4 w-4" />} aria-label={tx("Search marketplace", "মার্কেটপ্লেসে খুঁজুন")} /><Link href="/app/buy/rfqs/new"><Button size="lg" variant="secondary" className="h-11"><ClipboardList className="h-4 w-4" /><span className="hidden sm:inline">{tx("Request quotes", "কোটেশন চান")}</span></Button></Link></form>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <div className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <button onClick={() => setCat("")} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", !cat ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-line-strong")}>{tx("All", "সব")} <span className="opacity-60">{num(listings.length)}</span></button>
          {cats.map((c) => { const n = listings.filter((l) => l.category === c.id).length; return <button key={c.id} onClick={() => setCat(cat === c.id ? "" : c.id)} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", cat === c.id ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-line-strong")}>{L(c.name)} <span className="opacity-60">{num(n)}</span></button>; })}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[230px_1fr]">
          <aside className="hidden lg:block"><div className="sticky top-24 rounded-lg border border-line bg-surface p-4">{filters}</div></aside>
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[13px] text-ink-500"><SlidersHorizontal className="h-3.5 w-3.5" />{tx(`${list.length} results`, `${num(list.length)}টি ফলাফল`)}</span>
              <div className="flex items-center gap-2"><Button size="sm" variant="secondary" className="lg:hidden" onClick={() => setSheet(true)}>{tx("Filters", "ফিল্টার")}{active > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] text-white">{num(active)}</span>}</Button><Select aria-label={tx("Sort", "সাজান")} className="h-8 w-44 text-[13px]" value={sort} onChange={(e) => setSort(e.target.value)}><option value="relevance">{tx("Recommended", "প্রস্তাবিত")}</option><option value="rating">{tx("Top rated", "সর্বোচ্চ রেটিং")}</option><option value="low">{tx("Price: low to high", "দাম: কম থেকে বেশি")}</option><option value="high">{tx("Price: high to low", "দাম: বেশি থেকে কম")}</option><option value="new">{tx("Newest", "নতুন")}</option></Select></div>
            </div>
            <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">{list.map((l) => <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.22 }}><ListingCard l={l} /></motion.div>)}</AnimatePresence>
            </motion.div>
            {list.length === 0 && <EmptyState kind="search" title={tx("Nothing matches yet", "এখনো কিছু মেলেনি")} body={tx("Remove a filter, or post a request and let sellers come to you.", "একটি ফিল্টার সরান, বা অনুরোধ দিন এবং বিক্রেতারা আপনার কাছে আসবে।")} action={<Link href="/app/buy/rfqs/new"><Button size="sm">{tx("Request quotes", "কোটেশন চান")}</Button></Link>} />}
          </div>
        </div>
      </div>
      <Sheet open={sheet} onOpenChange={setSheet} side="right" title={tx("Filters", "ফিল্টার")}><div className="p-5"><p className="mb-4 text-[16px] font-semibold">{tx("Filters", "ফিল্টার")}</p>{filters}<Button className="mt-6 w-full" onClick={() => setSheet(false)}>{tx(`Show ${list.length} results`, `${num(list.length)}টি ফলাফল দেখুন`)}</Button></div></Sheet>
    </div>
  );
}

/** P-03 Marketplace search & browse (FR-MKT-006/007). */
export default function MarketplacePage() { return <Suspense><Market /></Suspense>; }

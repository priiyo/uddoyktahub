"use client";
import { AfterHydration } from "@/components/shared/after-hydration";
import Loading from "./loading";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Check, Clock, Flag, MapPin, MessageCircle, RefreshCw, ShieldCheck, Star, Truck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useHub } from "@/hooks/use-hub";
import { useSession } from "@/hooks/use-session";
import { Cover, ListingCard, WishButton } from "@/components/shared/cards";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Field, RadioCards, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { placeOrder, reportContent } from "@/services/market";
import { serverError, syncListings, useServerSync } from "@/services/server-sync";
import { DISTRICTS_BN } from "@/data/seed/people";
import { cn } from "@/lib/utils";
import type { Pkg } from "@/data/types";

const BUYER_ROLES = ["BUY", "SME", "INS", "ENT"];

/** P-04 Listing detail with packages and order start (FR-MKT-004/008, FR-ORD-005); M-05 report dialog (FR-MKT-009). */
function ListingDetailInner() {
  const hub = useHub();
  const { listingSlug } = useParams<{ listingSlug: string }>();
  const { tx, L, bdt, num, dec, date, lang } = useI18n();
  const router = useRouter();
  const st = useApp();
  const { user, role, org } = useSession();
  const l = st.listings.find((x) => x.slug === listingSlug);
  const [tier, setTier] = useState<Pkg["tier"]>("standard");
  const [order, setOrder] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState("misleading");
  useServerSync(syncListings, []);
  if (!l || (l.status !== "published" && l.sellerId !== user?.id && role !== "OPS" && role !== "ADM")) return <div className="mx-auto max-w-xl px-4 py-24"><EmptyState kind="search" title={tx("This listing isn't available", "এই লিস্টিং পাওয়া যাচ্ছে না")} action={<Link href={hub.market}><Button size="sm">{tx("Back to marketplace", "মার্কেটপ্লেসে ফিরুন")}</Button></Link>} /></div>;
  const seller = st.users.find((u) => u.id === l.sellerId)!;
  const sellerOrg = st.orgs.find((o) => o.id === l.orgId);
  const p = l.packages.find((x) => x.tier === tier) ?? l.packages[0];
  const reviews = st.reviews.filter((r) => r.listingId === l.id && r.status === "published");
  const dist = [5, 4, 3, 2, 1].map((n) => reviews.filter((r) => Math.round(r.rating) === n).length);
  const similar = st.listings.filter((x) => x.category === l.category && x.id !== l.id && x.status === "published").slice(0, 3);
  const own = user?.id === l.sellerId;
  function start() {
    if (!user) return router.push(`/login?next=/marketplace/${l!.slug}`);
    if (own) return toast.info(tx("This is your own listing", "এটি আপনার নিজের লিস্টিং"));
    if (!role || !BUYER_ROLES.includes(role)) return toast.warning(tx("Switch to a buyer role to order", "অর্ডার করতে ক্রেতা ভূমিকায় যান"), tx("Use the workspace switcher in the app.", "অ্যাপের ওয়ার্কস্পেস সুইচার ব্যবহার করুন।"));
    setOrder(true);
  }
  async function confirm() {
    setBusy(true);
    let o;
    try { o = await placeOrder(l!, tier, user!.id, org?.id ?? "o_platform", note.trim()); } catch (e) { setBusy(false); return toast.error(serverError(e) ?? tx("Couldn't place the order", "অর্ডার করা যায়নি")); }
    setBusy(false);
    router.push(`/app/checkout/${o.id}`);
  }
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <nav className="mb-4 text-[12.5px] text-ink-500"><Link href={hub.market} className="hover:text-ink-900">{tx("Marketplace", "মার্কেটপ্লেস")}</Link> / <Link href={`/marketplace?cat=${l.category}`} className="hover:text-ink-900">{L(st.categories.find((c) => c.id === l.category)?.name ?? { en: l.category, bn: l.category })}</Link></nav>
      {l.status !== "published" && <SimNotice className="mb-4">{tx(`Status: ${l.status}. Only you and marketplace operations can see this.`, `অবস্থা: ${l.status}। শুধু আপনি ও মার্কেটপ্লেস অপারেশনস দেখতে পারেন।`)}</SimNotice>}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <div>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[30px]">{L(l.title)}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-600">
              <Link href={hub.seller(seller.id.replace("u_", ""))} className="flex items-center gap-2 font-medium text-ink-900 hover:underline"><Avatar src={seller.photo} name={seller.name} hue={seller.avatarHue} size={26} />{lang === "bn" ? seller.nameBn : seller.name}<BadgeCheck className="h-4 w-4 text-brand-600" /></Link>
              <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-gold-400 text-gold-400" /><b>{l.reviews ? dec(l.rating) : tx("New", "নতুন")}</b>{l.reviews > 0 && <span className="text-ink-400">({num(l.reviews)})</span>}</span>
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-ink-400" />{lang === "bn" ? DISTRICTS_BN[l.district] ?? l.district : l.district}</span>
              <span>{tx(`${l.orders} orders`, `${num(l.orders)}টি অর্ডার`)}</span>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl"><Cover hue={l.hue} seed={l.id.length + l.hue} photoId={l.id} src={l.cover} width={1200} priority className="aspect-[16/8]" /><div className="absolute top-3 right-3"><WishButton listingId={l.id} /></div></div>
          <Card className="p-5 sm:p-6"><h2 className="mb-2 text-[16px] font-semibold">{tx("About this", "বিস্তারিত")}</h2><p className="text-[14.5px] leading-relaxed text-ink-700">{L(l.description)}</p>{l.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{l.tags.map((t) => <span key={t} className="rounded-full bg-ink-100 px-2.5 py-0.5 text-[12px] text-ink-600">#{t}</span>)}</div>}</Card>
          <Card className="overflow-x-auto p-5"><h2 className="mb-3 text-[16px] font-semibold">{tx("Compare packages", "প্যাকেজ তুলনা")}</h2>
            <table className="w-full min-w-[480px] text-[13px]"><thead><tr><th />{l.packages.map((x) => <th key={x.tier} className="px-2 pb-2 text-left font-semibold">{L(x.name)}<span className="block font-normal text-ink-500 tabular">{bdt(x.price)}</span></th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                <tr><td className="py-2 text-ink-500">{tx("Delivery", "ডেলিভারি")}</td>{l.packages.map((x) => <td key={x.tier} className="px-2">{tx(`${x.days} days`, `${num(x.days)} দিন`)}</td>)}</tr>
                <tr><td className="py-2 text-ink-500">{tx("Revisions", "সংশোধন")}</td>{l.packages.map((x) => <td key={x.tier} className="px-2 tabular">{num(x.revisions)}</td>)}</tr>
                {l.packages[l.packages.length - 1].features.map((f, i) => <tr key={i}><td className="py-2 text-ink-500">{L(f)}</td>{l.packages.map((x) => <td key={x.tier} className="px-2">{x.features[i] ? <Check className="h-4 w-4 text-success-600" /> : <span className="text-ink-300">—</span>}</td>)}</tr>)}
              </tbody>
            </table>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-[16px] font-semibold">{tx("Reviews", "রিভিউ")}</h2>
            {reviews.length === 0 ? <p className="text-[13.5px] text-ink-500">{tx("No reviews yet. Reviews come only from completed, paid orders.", "এখনো রিভিউ নেই। রিভিউ শুধু সম্পন্ন ও পরিশোধিত অর্ডার থেকে আসে।")}</p> : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-[180px_1fr]">
                <div><p className="text-[36px] font-semibold tabular">{dec(l.rating)}</p><div className="mt-2 space-y-1">{dist.map((n, i) => <div key={i} className="flex items-center gap-2 text-[12px]"><span className="w-3 tabular">{num(5 - i)}</span><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-gold-400" initial={{ width: 0 }} whileInView={{ width: `${reviews.length ? (n / reviews.length) * 100 : 0}%` }} viewport={{ once: true }} /></div></div>)}</div></div>
                <ul className="space-y-4">{reviews.map((r) => { const a = st.users.find((u) => u.id === r.authorId)!; return <li key={r.id} className="border-b border-line pb-4 last:border-0"><div className="flex items-center gap-2"><Avatar src={a.photo} name={a.name} hue={a.avatarHue} size={28} /><div className="text-[13px]"><p className="font-medium">{a.name}</p><p className="text-ink-400">{date(r.createdAt)}</p></div><span className="ml-auto flex">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn("h-3.5 w-3.5", i < r.rating ? "fill-gold-400 text-gold-400" : "text-ink-200")} />)}</span></div><p className="mt-2 text-[13.5px] text-ink-700">{r.text}</p>{r.reply && <p className="mt-2 rounded-md bg-ink-50 px-3 py-2 text-[12.5px] text-ink-600"><b>{tx("Seller reply:", "বিক্রেতার উত্তর:")}</b> {r.reply}</p>}<button onClick={() => { if (!user) return toast.info(tx("Sign in to report", "রিপোর্ট করতে সাইন ইন করুন")); reportContent("review", r.id, `Review on ${l.title.en}`, "inappropriate"); toast.success(tx("Review reported", "রিভিউ রিপোর্ট হয়েছে")); }} className="mt-1 text-[11.5px] text-ink-400 hover:text-danger-600">{tx("Report", "রিপোর্ট")}</button></li>; })}</ul>
              </div>
            )}
          </Card>
          {similar.length > 0 && <div><h2 className="mb-3 text-[16px] font-semibold">{tx("Similar", "অনুরূপ")}</h2><div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{similar.map((x) => <ListingCard key={x.id} l={x} compact />)}</div></div>}
        </div>
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <Card className="overflow-hidden">
            <div className="grid grid-cols-3 border-b border-line" role="tablist" aria-label={tx("Packages", "প্যাকেজ")}>
              {l.packages.map((x) => <button key={x.tier} role="tab" aria-selected={tier === x.tier} onClick={() => setTier(x.tier)} className={cn("relative py-3 text-[13px] font-semibold", tier === x.tier ? "text-brand-800" : "text-ink-500 hover:text-ink-800")}>{L(x.name)}{tier === x.tier && <motion.span layoutId="pkg-tab" className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-600" />}</button>)}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={tier} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-4 p-5">
                <p className="text-[30px] font-semibold tracking-[-0.02em] tabular">{bdt(p.price)}</p>
                <div className="flex gap-4 text-[13px] text-ink-600"><span className="flex items-center gap-1"><Clock className="h-4 w-4" />{tx(`${p.days}-day delivery`, `${num(p.days)} দিনে ডেলিভারি`)}</span><span className="flex items-center gap-1"><RefreshCw className="h-4 w-4" />{tx(`${p.revisions} revisions`, `${num(p.revisions)}টি সংশোধন`)}</span></div>
                <ul className="space-y-1.5">{p.features.map((f, i) => <li key={i} className="flex items-center gap-2 text-[13.5px]"><Check className="h-4 w-4 text-success-600" />{L(f)}</li>)}</ul>
                <Button size="lg" className="w-full" onClick={start} disabled={own}>{own ? tx("Your listing", "আপনার লিস্টিং") : tx(`Continue (${bdt(p.price)})`, `এগিয়ে যান (${bdt(p.price)})`)}</Button>
                <Button variant="secondary" className="w-full" onClick={() => { if (!user) return router.push(`/login?next=/marketplace/${l.slug}`); const id = `th_${l.id}_${user.id}`; if (!st.threads.some((t) => t.id === id)) st.add("threads", { id, participants: [user.id, l.sellerId], messages: [{ id: "m1", by: user.id, text: tx(`Hi, I have a question about "${l.title.en}".`, `"${l.title.bn}" নিয়ে একটি প্রশ্ন আছে।`), at: new Date().toISOString() }] }); toast.success(tx("Message sent to seller", "বিক্রেতাকে বার্তা পাঠানো হয়েছে"), tx(`Usually replies within ${l.responseHours}h.`, `সাধারণত ${num(l.responseHours)} ঘণ্টায় উত্তর দেন।`)); }}><MessageCircle className="h-4 w-4" />{tx("Ask the seller", "বিক্রেতাকে জিজ্ঞেস করুন")}</Button>
              </motion.div>
            </AnimatePresence>
            <div className="space-y-2 border-t border-line bg-ink-50/50 px-5 py-4 text-[12.5px] text-ink-600">
              <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-600" />{tx("Paid only after the payment provider confirms. No wallet or escrow.", "পেমেন্ট প্রোভাইডার নিশ্চিত করলেই পরিশোধিত। কোনো ওয়ালেট বা এসক্রো নেই।")}</p>
              <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-ink-400" />{l.delivery === "online" ? tx("Delivered online", "অনলাইনে ডেলিভারি") : l.delivery === "onsite" ? tx("On-site / courier", "সরাসরি / কুরিয়ার") : tx("Online or on-site", "অনলাইন বা সরাসরি")}</p>
              {sellerOrg && <p className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-ink-400" />{L(sellerOrg.name)} · {sellerOrg.verified}</p>}
            </div>
          </Card>
          <button onClick={() => (user ? setReport(true) : router.push(`/login?next=/marketplace/${l.slug}`))} className="mt-3 flex w-full items-center justify-center gap-1.5 text-[12.5px] text-ink-400 hover:text-danger-600"><Flag className="h-3.5 w-3.5" />{tx("Report this listing", "এই লিস্টিং রিপোর্ট করুন")}</button>
        </div>
      </div>
      <Dialog open={order} onOpenChange={setOrder} title={tx("Review your order", "অর্ডার পর্যালোচনা")} footer={<Button loading={busy} onClick={confirm}>{tx("Continue to payment", "পেমেন্টে যান")}</Button>}>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-ink-50 p-4"><div><p className="font-medium">{L(l.title)}</p><p className="text-[12.5px] text-ink-500">{L(p.name)} · {tx(`${p.days} days`, `${num(p.days)} দিন`)}</p></div><p className="text-[18px] font-semibold tabular">{bdt(p.price)}</p></div>
          <Field label={tx("Requirements for the seller", "বিক্রেতার জন্য প্রয়োজনীয়তা")} optional={tx("optional", "ঐচ্ছিক")} htmlFor="req"><Textarea id="req" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("Colours, sizes, deadline, delivery address area…", "রং, মাপ, সময়সীমা, ডেলিভারির এলাকা…")} /></Field>
          <p className="text-[12px] text-ink-500">{tx("The order is created now and becomes paid only after a verified payment confirmation.", "অর্ডার এখনই তৈরি হবে এবং যাচাইকৃত পেমেন্ট নিশ্চিতকরণের পরেই পরিশোধিত হবে।")}</p>
        </div>
      </Dialog>
      <Dialog open={report} onOpenChange={setReport} title={tx("Report listing", "লিস্টিং রিপোর্ট")} footer={<Button variant="danger" onClick={() => { reportContent("listing", l.id, l.title.en, reason); setReport(false); toast.success(tx("Thanks. Our team will review it.", "ধন্যবাদ। আমাদের টিম পর্যালোচনা করবে।")); }}>{tx("Submit report", "রিপোর্ট জমা দিন")}</Button>}>
        <RadioCards name="reason" columns={1} value={reason} onChange={setReason} options={[{ value: "misleading", label: tx("Misleading or false claims", "বিভ্রান্তিকর বা মিথ্যা দাবি") }, { value: "prohibited", label: tx("Prohibited item or service", "নিষিদ্ধ পণ্য বা সেবা") }, { value: "ip", label: tx("Copies someone else's work", "অন্যের কাজ নকল") }, { value: "offplatform", label: tx("Asks for payment outside the platform", "প্ল্যাটফর্মের বাইরে পেমেন্ট চায়") }]} />
      </Dialog>
    </div>
  );
}

export default function ListingDetail() {
  return <AfterHydration fallback={<Loading />}><ListingDetailInner /></AfterHydration>;
}

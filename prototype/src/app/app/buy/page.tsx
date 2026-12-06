"use client";
import Link from "next/link";
import { ClipboardList, Heart, Package, Search, Store, Truck, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { ListingCard } from "@/components/shared/cards";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { isPaidOrder } from "@/services/metrics";
import type { OrderStatus } from "@/data/types";

const STAGES: OrderStatus[] = ["pending_payment", "paid", "in_progress", "delivered", "completed"];

/** D11 Buyer / Corporate Buyer: supplier discovery (A), RFQs (E), quotations (E) pending AP-15, order tracking (A). */
export default function BuyerHome() {
  const { tx, L, num, bdt, date } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  if (!user) return null;
  const orders = st.orders.filter((o) => o.buyerId === user.id);
  const active = orders.filter((o) => ["pending_payment", "paid", "in_progress", "delivered", "revision"].includes(o.status));
  const spend = orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount, 0);
  const rfqs = st.rfqs.filter((r) => r.buyerId === user.id);
  const quotes = st.quotes.filter((q) => rfqs.some((r) => r.id === q.rfqId) && q.status === "submitted");
  const saved = st.wishlist[user.id] ?? [];
  const cats = new Set(orders.map((o) => st.listings.find((l) => l.id === o.listingId)?.category).filter(Boolean));
  const recs = st.listings.filter((l) => l.status === "published" && l.sellerId !== user.id && (cats.size === 0 || cats.has(l.category)) && !orders.some((o) => o.listingId === l.id)).slice(0, 3);
  return (
    <div>
      <DashHeader id="D11" subtitle={tx(`Sourcing for ${org ? L(org.name) : "your organisation"}: find suppliers, compare quotes, track orders.`, `${org ? L(org.name) : "আপনার প্রতিষ্ঠান"}-এর সোর্সিং: সরবরাহকারী খুঁজুন, কোটেশন তুলনা করুন, অর্ডার ট্র্যাক করুন।`)} actions={<><Link href="/app/buy/rfqs/new"><Button variant="secondary"><ClipboardList className="h-4 w-4" />{tx("New RFQ", "নতুন আরএফকিউ")}</Button></Link><Link href="/marketplace"><Button><Search className="h-4 w-4" />{tx("Discover suppliers", "সরবরাহকারী খুঁজুন")}</Button></Link></>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Active orders", "সক্রিয় অর্ডার")} value={active.length} format={num} icon={<Truck />} />
        <StatCard label={tx("Spend (paid orders)", "ব্যয় (পরিশোধিত অর্ডার)")} value={spend} format={bdt} icon={<Wallet />} tone="#2563a8" />
        <StatCard label={tx("Quotes to review", "পর্যালোচনার কোটেশন")} value={quotes.length} format={num} icon={<ClipboardList />} tone="#9a5b00" hint={tx("pending AP-15", "AP-15 বাকি")} />
        <StatCard label={tx("Saved suppliers", "সংরক্ষিত সরবরাহকারী")} value={saved.length} format={num} icon={<Heart />} tone="#b42318" />
      </Stagger>
      <Card className="mt-5">
        <CardHeader title={tx("Order tracking", "অর্ডার ট্র্যাকিং")} action={<Link href="/app/orders" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>} />
        {active.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("No active orders.", "কোনো সক্রিয় অর্ডার নেই।")}</p> : (
          <ul className="divide-y divide-line">{active.map((o) => { const idx = STAGES.indexOf(o.status === "revision" ? "in_progress" : o.status); const s = st.users.find((u) => u.id === o.sellerId); return (
            <li key={o.id}><Link href={o.status === "pending_payment" ? `/app/checkout/${o.id}` : `/app/orders/${o.id}`} className="block px-5 py-3.5 hover:bg-ink-50/60">
              <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{o.code} · {s ? L({ en: s.name, bn: s.nameBn }) : ""} · {tx("due", "নির্ধারিত")} {date(o.dueAt)}</p></div><span className="hidden text-[13px] font-medium tabular sm:block">{bdt(o.amount)}</span><StatusBadge status={o.status} /></div>
              <div className="mt-2.5 flex gap-1" aria-label={tx(`Stage ${idx + 1} of ${STAGES.length}`, `${STAGES.length} ধাপের ${idx + 1}`)}>{STAGES.map((x, i) => <span key={x} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-brand-600" : "bg-ink-100"}`} />)}</div>
            </Link></li>); })}</ul>
        )}
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={<span className="flex items-center gap-2">{tx("RFQs and quotations", "আরএফকিউ ও কোটেশন")}<StatusTag status="E" refs="AP-15" /></span>} action={<Link href="/app/buy/rfqs" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} />
          {rfqs.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("No RFQs yet. Describe a need and let verified sellers quote.", "এখনো আরএফকিউ নেই। প্রয়োজন লিখুন, যাচাইকৃত বিক্রেতারা কোট দেবেন।")}</p> :
            <ul className="divide-y divide-line">{rfqs.slice(0, 4).map((r) => <li key={r.id}><Link href={`/app/buy/rfqs/${r.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-ink-50/60"><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{r.title}</p><p className="text-[12px] text-ink-500">{r.code} · {tx(`${st.quotes.filter((q) => q.rfqId === r.id && q.status !== "withdrawn").length} quotes`, `${num(st.quotes.filter((q) => q.rfqId === r.id && q.status !== "withdrawn").length)}টি কোটেশন`)}</p></div><StatusBadge status={r.status} /></Link></li>)}</ul>}
          <SimNotice tone="info" className="m-5 mt-0">{tx("RFQ and quotation flows run as a working assumption until AP-15 is decided.", "AP-15 সিদ্ধান্ত না হওয়া পর্যন্ত আরএফকিউ ও কোটেশন কার্যকর অনুমান হিসেবে চলে।")}</SimNotice>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Quick links", "দ্রুত লিংক")}</p>
          <div className="mt-3 grid gap-2">
            <Link href="/app/buy/saved"><Button variant="secondary" className="w-full justify-start"><Heart className="h-4 w-4" />{tx(`Saved suppliers (${saved.length})`, `সংরক্ষিত সরবরাহকারী (${num(saved.length)})`)}</Button></Link>
            <Link href="/app/billing/invoices"><Button variant="secondary" className="w-full justify-start"><Package className="h-4 w-4" />{tx("Invoices and receipts", "ইনভয়েস ও রসিদ")}</Button></Link>
            <Link href="/marketplace?sort=rating"><Button variant="secondary" className="w-full justify-start"><Store className="h-4 w-4" />{tx("Top-rated suppliers", "সেরা রেটিংয়ের সরবরাহকারী")}</Button></Link>
          </div>
        </Card>
      </div>
      {recs.length > 0 && <div className="mt-5"><p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Suppliers you may need", "আপনার প্রয়োজন হতে পারে")}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recs.map((l) => <ListingCard key={l.id} l={l} />)}</div></div>}
    </div>
  );
}

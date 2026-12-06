"use client";
import Link from "next/link";
import { ArrowRight, ClipboardList, Package, Store, TrendingUp, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { ListingCard } from "@/components/shared/cards";
import { isPaidOrder } from "@/services/metrics";

/** D08 SME / Business Owner: business operations (C), products (D), sales (A), orders (A), growth (A). */
export default function SmeHome() {
  const { tx, L, num, bdt, date } = useI18n();
  const { user, memberships } = useSession();
  const st = useApp();
  if (!user) return null;
  const orders = st.orders.filter((o) => o.buyerId === user.id);
  const spend = orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount, 0);
  const rfqs = st.rfqs.filter((r) => r.buyerId === user.id && (r.status === "open" || r.status === "quoted"));
  const sales = st.orders.filter((o) => o.sellerId === user.id);
  const isSeller = memberships.some((m) => m.roles.includes("SEL"));
  const sub = st.subscriptions.find((s) => s.userId === user.id);
  const w = st.studios.find((x) => x.ownerId === user.id);
  const readiness = w ? Object.keys(w.readiness).filter((k) => k.startsWith("sme_") && w.readiness[k]).length : 0;
  const recs = st.listings.filter((l) => l.status === "published" && ["design", "finance", "digital", "marketing"].includes(l.category)).slice(0, 3);
  return (
    <div>
      <DashHeader id="D08" subtitle={tx("Buy growth services, track orders and see where your business stands.", "প্রবৃদ্ধি সেবা কিনুন, অর্ডার ট্র্যাক করুন ও ব্যবসার অবস্থা দেখুন।")} actions={<><Link href="/app/buy/rfqs/new"><Button variant="secondary"><ClipboardList className="h-4 w-4" />{tx("Request quotes", "কোটেশন চান")}</Button></Link><Link href="/marketplace"><Button><Store className="h-4 w-4" />{tx("Find providers", "সেবাদাতা খুঁজুন")}</Button></Link></>} />
      {sub?.status === "past_due" && <Link href="/app/billing/subscription" className="mb-4 flex items-center gap-3 rounded-lg border border-warning-600/30 bg-warning-50 px-4 py-3 text-[13px] text-warning-700"><Wallet className="h-4 w-4" />{tx("Your Growth plan payment is overdue. Update payment to keep premium tools.", "গ্রোথ প্ল্যানের পেমেন্ট বকেয়া। প্রিমিয়াম টুল রাখতে পেমেন্ট হালনাগাদ করুন।")}<ArrowRight className="ml-auto h-4 w-4" /></Link>}
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Active orders", "সক্রিয় অর্ডার")} value={orders.filter((o) => ["paid", "in_progress", "delivered", "revision", "pending_payment"].includes(o.status)).length} format={num} icon={<Package />} />
        <StatCard label={tx("Spend on services", "সেবায় ব্যয়")} value={spend} format={bdt} icon={<Wallet />} tone="#2563a8" />
        <StatCard label={tx("Open RFQs", "খোলা আরএফকিউ")} value={rfqs.length} format={num} icon={<ClipboardList />} tone="#9a5b00" hint={tx("pending AP-15", "AP-15 বাকি")} />
        <StatCard label={tx("SME readiness items", "এসএমই প্রস্তুতি")} value={readiness} format={(n) => `${num(n)}/12`} icon={<TrendingUp />} tone="#16794a" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Orders", "অর্ডার")} action={<Link href="/app/orders" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>} />
          <ul className="divide-y divide-line">{orders.slice(0, 5).map((o) => { const s = st.users.find((u) => u.id === o.sellerId); return <li key={o.id}><Link href={`/app/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{o.code} · {s?.name} · {tx("due", "নির্ধারিত")} {date(o.dueAt)}</p></div><span className="text-[13px] font-medium tabular">{bdt(o.amount)}</span><StatusBadge status={o.status} /></Link></li>; })}</ul>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Growth", "প্রবৃদ্ধি")}</p>
          <p className="mt-1 text-[12.5px] text-ink-500">{tx("Self-assess, then get matched services.", "স্ব-মূল্যায়ন করে মানানসই সেবা পান।")}</p>
          <Link href="/app/studio/sme-readiness"><Button size="sm" className="mt-3 w-full" variant="secondary">{tx("SME readiness check", "এসএমই প্রস্তুতি যাচাই")}</Button></Link>
          <Link href="/app/studio/dashboard"><Button size="sm" className="mt-2 w-full" variant="ghost">{tx("Business Studio", "বিজনেস স্টুডিও")}</Button></Link>
          <div className="mt-4 border-t border-line pt-4"><p className="text-[12.5px] font-semibold text-ink-700">{tx("Sales through UddoyktaHub", "উদ্যোক্তাহাবে বিক্রি")}</p>{isSeller ? <p className="text-[13px]">{tx(`${sales.length} orders received`, `${num(sales.length)}টি অর্ডার পেয়েছেন`)}</p> : <p className="text-[12.5px] text-ink-500">{tx("You buy services here. Add the Seller role to sell your own services and see sales.", "আপনি এখানে সেবা কেনেন। নিজের সেবা বিক্রি করে বিক্রি দেখতে বিক্রেতা ভূমিকা যোগ করুন।")}</p>}</div>
        </Card>
      </div>
      <div className="mt-5"><p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Recommended for your business", "আপনার ব্যবসার জন্য প্রস্তাবিত")}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recs.map((l) => <ListingCard key={l.id} l={l} />)}</div></div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Business operations", "ব্যবসা পরিচালনা")} note={tx("Inventory, staff and day-to-day operations tools are not in the SRS (App F only). UI placeholder.", "মজুদ, কর্মী ও দৈনন্দিন পরিচালনা টুল SRS-এ নেই (শুধু App F)। UI প্লেসহোল্ডার।")} />
        <PlaceholderPanel status="D" title={tx("Products", "পণ্য")} note={tx("Physical product listings are gated to a later release (assumption A-04). Service listings work today.", "ভৌত পণ্যের লিস্টিং পরবর্তী রিলিজে (অনুমান A-04)। সেবা লিস্টিং এখন কাজ করে।")} />
      </div>
    </div>
  );
}

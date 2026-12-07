"use client";
import Link from "next/link";
import { BadgeCheck, Eye, Inbox, Package, Plus, Star, Tags, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { BarChart } from "@/components/charts";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { sellerVerification } from "@/services/seller";

/** D10 Seller Dashboard: listings (A), pricing (A), inventory (D), enquiries (E, AP-15), orders (A). */
export default function SellerHome() {
  const { tx, L, num, dec, bdt, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const listings = st.listings.filter((l) => l.sellerId === user.id);
  const live = listings.filter((l) => l.status === "published");
  const orders = st.orders.filter((o) => o.sellerId === user.id);
  const paid = orders.filter((o) => isPaidOrder(o.status));
  const gross = paid.reduce((a, o) => a + o.amount, 0);
  const net = paid.reduce((a, o) => a + o.amount - Math.round((o.amount * o.feePct) / 100), 0);
  const todo = orders.filter((o) => ["paid", "in_progress", "revision"].includes(o.status));
  const reviewed = listings.filter((l) => l.reviews > 0);
  const rating = reviewed.length ? reviewed.reduce((a, l) => a + l.rating * l.reviews, 0) / reviewed.reduce((a, l) => a + l.reviews, 0) : 0;
  const months = lastMonths(6);
  const byMonth = months.map((m) => paid.filter((o) => o.createdAt.slice(0, 7) === m).reduce((a, o) => a + o.amount, 0));
  const ver = sellerVerification(user.id);
  const rfqCats = new Set(listings.map((l) => l.category));
  const openRfqs = st.rfqs.filter((r) => ["open", "quoted"].includes(r.status) && r.buyerId !== user.id && (r.visibility === "invited" ? r.invited.includes(user.id) : rfqCats.has(r.category)));
  return (
    <div>
      <DashHeader id="D10" subtitle={tx("Your listings, prices and orders in one place.", "আপনার লিস্টিং, দাম ও অর্ডার এক জায়গায়।")} actions={<><Link href="/app/orders"><Button variant="secondary"><Package className="h-4 w-4" />{tx("Orders", "অর্ডার")}</Button></Link><Link href="/app/sell/listings?new=1"><Button><Plus className="h-4 w-4" />{tx("New listing", "নতুন লিস্টিং")}</Button></Link></>} />
      {ver?.status !== "approved" && (
        <Link href="/app/sell/onboarding" className="mb-4 flex items-center gap-3 rounded-lg border border-info-600/25 bg-info-50 px-4 py-3 text-[13px] text-info-700">
          <BadgeCheck className="h-4 w-4 shrink-0" />
          <span className="flex-1">{ver?.status === "pending" ? tx("Seller verification is being reviewed by Marketplace Ops.", "বিক্রেতা যাচাই মার্কেটপ্লেস অপস পর্যালোচনা করছে।") : tx("Complete seller verification so buyers see the verified badge.", "যাচাইকৃত ব্যাজ পেতে বিক্রেতা যাচাই সম্পন্ন করুন।")}</span>
          {ver && <StatusBadge status={ver.status} />}
        </Link>
      )}
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Live listings", "সক্রিয় লিস্টিং")} value={live.length} format={(n) => `${num(n)}/${num(listings.length)}`} icon={<Tags />} />
        <StatCard label={tx("Orders to work on", "চলমান অর্ডার")} value={todo.length} format={num} icon={<Package />} tone="#9a5b00" />
        <StatCard label={tx("Paid order value", "পরিশোধিত অর্ডার মূল্য")} value={gross} format={bdt} icon={<Wallet />} tone="#2563a8" hint={tx(`net of fee ${bdt(net)}`, `ফি বাদে ${bdt(net)}`)} />
        <StatCard label={tx("Rating", "রেটিং")} value={rating} format={(n) => (n ? dec(n, 1) : "—")} icon={<Star />} tone="#16794a" hint={tx(`${reviewed.reduce((a, l) => a + l.reviews, 0)} reviews`, `${num(reviewed.reduce((a, l) => a + l.reviews, 0))}টি রিভিউ`)} />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Orders", "অর্ডার")} subtitle={tx("Needs your action first", "প্রথমে যেগুলোতে আপনার কাজ")} action={<Link href="/app/orders" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>} />
          {orders.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("No orders yet. Share your listing link to get the first one.", "এখনো অর্ডার নেই। প্রথম অর্ডার পেতে লিস্টিং লিংক শেয়ার করুন।")}</p> : (
            <ul className="divide-y divide-line">{[...todo, ...orders.filter((o) => !todo.includes(o))].slice(0, 6).map((o) => { const b = st.users.find((u) => u.id === o.buyerId); return <li key={o.id}><Link href={`/app/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{o.code} · {b ? L({ en: b.name, bn: b.nameBn }) : ""} · {tx("due", "নির্ধারিত")} {date(o.dueAt)}</p></div><span className="hidden text-[13px] font-medium tabular sm:block">{bdt(o.amount)}</span><StatusBadge status={o.status} /></Link></li>; })}</ul>
          )}
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Sales, last 6 months", "বিক্রি, গত ৬ মাস")}</p>
          <p className="text-[12px] text-ink-500">{tx("Paid orders only (verified callback)", "শুধু পরিশোধিত অর্ডার (যাচাইকৃত কলব্যাক)")}</p>
          <div className="mt-3"><BarChart labels={months.map((m) => date(`${m}-01`, "month"))} series={[{ name: tx("Sales", "বিক্রি"), values: byMonth }]} height={170} format={bdt} /></div>
          <Link href="/app/sell/earnings"><Button size="sm" variant="secondary" className="mt-3 w-full"><Wallet className="h-4 w-4" />{tx("Earnings records", "আয়ের রেকর্ড")}</Button></Link>
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={tx("Listings and pricing", "লিস্টিং ও মূল্য")} action={<Link href="/app/sell/listings" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>} />
        <ul className="divide-y divide-line border-t border-line md:hidden">
          {listings.map((l) => (
            <li key={l.id} className="px-5 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-[13.5px] font-medium text-ink-900">{L(l.title)}</p>
                <StatusBadge status={l.status} />
              </div>
              <p className="mt-1 text-[12.5px] text-ink-600 tabular">{l.packages.map((p) => bdt(p.price)).join(" / ")}</p>
              <div className="mt-2 flex items-center justify-between text-[12.5px]">
                <span className="text-ink-500">{tx(`${l.orders} orders`, `${num(l.orders)}টি অর্ডার`)}</span>
                <span className="flex items-center gap-3"><Link href={`/app/sell/listings/${l.id}/edit`} className="font-medium text-brand-700">{tx("Edit", "সম্পাদনা")}</Link>{l.status === "published" && <Link href={`/marketplace/${l.slug}`} className="inline-flex text-ink-500" aria-label={tx("View public page", "পাবলিক পেজ দেখুন")}><Eye className="h-4 w-4" /></Link>}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead><tr className="border-y border-line bg-ink-50/60 text-left text-[12px] text-ink-500"><th className="px-5 py-2 font-medium">{tx("Listing", "লিস্টিং")}</th><th className="px-3 py-2 font-medium">{tx("Basic / Standard / Premium", "বেসিক / স্ট্যান্ডার্ড / প্রিমিয়াম")}</th><th className="px-3 py-2 font-medium">{tx("Orders", "অর্ডার")}</th><th className="px-3 py-2 font-medium">{tx("Status", "অবস্থা")}</th><th /></tr></thead>
            <tbody className="divide-y divide-line">{listings.map((l) => <tr key={l.id}><td className="px-5 py-2.5 font-medium text-ink-900">{L(l.title)}</td><td className="px-3 py-2.5 tabular text-ink-700">{l.packages.map((p) => bdt(p.price)).join(" / ")}</td><td className="px-3 py-2.5 tabular">{num(l.orders)}</td><td className="px-3 py-2.5"><StatusBadge status={l.status} /></td><td className="px-3 py-2.5 text-right"><Link href={`/app/sell/listings/${l.id}/edit`} className="text-brand-700 hover:underline">{tx("Edit", "সম্পাদনা")}</Link>{l.status === "published" && <Link href={`/marketplace/${l.slug}`} className="ml-3 inline-flex text-ink-500 hover:text-ink-900" aria-label={tx("View public page", "পাবলিক পেজ দেখুন")}><Eye className="h-4 w-4" /></Link>}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PlaceholderPanel status="E" title={tx("Enquiries", "এনকোয়ারি")} note={tx("Pre-order enquiries need decision AP-15. Until then, buyer RFQs below are the working assumption.", "অর্ডারের আগের এনকোয়ারি AP-15 সিদ্ধান্তের অপেক্ষায়। ততদিন নিচের আরএফকিউ কার্যকর অনুমান।")}>
          <Link href="/app/sell/rfqs"><Button size="sm" variant="secondary"><Inbox className="h-4 w-4" />{tx(`RFQ inbox (${openRfqs.length} open)`, `আরএফকিউ ইনবক্স (${num(openRfqs.length)}টি খোলা)`)}</Button></Link>
        </PlaceholderPanel>
        <PlaceholderPanel status="D" title={tx("Inventory", "মজুদ")} note={tx("Physical product stock is deferred to a later release (assumption A-04). Service listings have no stock.", "ভৌত পণ্যের মজুদ পরবর্তী রিলিজে (অনুমান A-04)। সেবা লিস্টিংয়ে মজুদ নেই।")} />
      </div>
      <SimNotice className="mt-5">{tx("Earnings here are records of verified paid orders. UddoyktaHub holds no wallet or balance and makes no payouts in this release (AP-02).", "এখানে আয় মানে যাচাইকৃত পরিশোধিত অর্ডারের রেকর্ড। এই রিলিজে উদ্যোক্তাহাব কোনো ওয়ালেট বা ব্যালেন্স রাখে না, পেআউটও করে না (AP-02)।")}</SimNotice>
    </div>
  );
}

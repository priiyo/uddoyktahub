"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ClipboardList, Heart, Receipt, Search, Store, Truck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { ListingCard } from "@/components/shared/cards";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { EntHero, Panel, FnFooter, ghostOnDark, useCount, EASE } from "@/components/ent/kit";
import { OrderTrack, OrderTrackMini } from "@/components/market/order-track";

const HUES = ["#0f5c4d", "#3c4aa8", "#b04a1e", "#7a3670", "#1d7340"];
const ini = (n?: string) => (n ?? "?").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();

/** D11 Buyer / Corporate Buyer: supplier discovery (A), RFQs (E), quotations (E) pending AP-15, order tracking (A). */
export function BuyerHome() {
  const { tx, L, num, bdt, date } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const orders = st.orders.filter((o) => o.buyerId === user?.id);
  const paidOrders = orders.filter((o) => isPaidOrder(o.status));
  const spend = paidOrders.reduce((a, o) => a + o.amount, 0);
  const shown = useCount(spend, 1200);
  if (!user) return null;
  const active = orders.filter((o) => ["pending_payment", "paid", "in_progress", "delivered", "revision"].includes(o.status)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const rfqs = st.rfqs.filter((r) => r.buyerId === user.id);
  const quotes = st.quotes.filter((q) => rfqs.some((r) => r.id === q.rfqId) && q.status === "submitted");
  const saved = st.wishlist[user.id] ?? [];
  const due = st.invoices.filter((i) => (i.userId === user.id || i.orgId === org?.id) && (i.status === "issued" || i.status === "overdue"));
  const cats = new Set(orders.map((o) => st.listings.find((l) => l.id === o.listingId)?.category).filter(Boolean));
  const recs = st.listings.filter((l) => l.status === "published" && l.sellerId !== user.id && (cats.size === 0 || cats.has(l.category)) && !orders.some((o) => o.listingId === l.id)).slice(0, 3);
  const months = lastMonths(6);
  const byMonth = months.map((m) => paidOrders.filter((o) => o.createdAt.slice(0, 7) === m).reduce((a, o) => a + o.amount, 0));
  const maxM = Math.max(1, ...byMonth);
  const [lead, ...rest] = active;
  const seller = (id: string) => st.users.find((u) => u.id === id);
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D11</span>{org ? L(org.name) : tx("Buyer dashboard", "ক্রেতা ড্যাশবোর্ড")}</span>}
        title={active.length ? tx(`${active.length} order${active.length === 1 ? "" : "s"} on the way`, `${num(active.length)}টি অর্ডার চলমান`) : tx("Nothing on the way right now", "এখন কোনো অর্ডার চলমান নেই")}
        sub={tx("Find suppliers, compare quotes and follow every order to delivery.", "সরবরাহকারী খুঁজুন, কোটেশন তুলনা করুন, প্রতিটি অর্ডার ডেলিভারি পর্যন্ত দেখুন।")}
        actions={<><Link href="/marketplace"><Button variant="lime"><Search className="h-4 w-4" />{tx("Discover suppliers", "সরবরাহকারী খুঁজুন")}</Button></Link><Link href="/app/buy/rfqs/new"><Button variant="ghost" className={ghostOnDark}><ClipboardList className="h-4 w-4" />{tx("New RFQ", "নতুন আরএফকিউ")}</Button></Link></>}
        art={
          <div className="ml-auto max-w-[400px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <p className="text-[11.5px] text-white/55">{tx("Spent on paid orders", "পরিশোধিত অর্ডারে ব্যয়")}</p>
            <p className="mt-1 text-[30px] leading-none font-semibold text-lime-300 tabular">{bdt(shown)}</p>
            <div className="mt-4 flex h-16 items-end gap-2">
              {byMonth.map((v, i) => (
                <div key={months[i]} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-12 w-full max-w-[22px] items-end"><motion.div initial={reduce ? false : { height: 0 }} animate={{ height: `${Math.max(8, (v / maxM) * 100)}%` }} transition={{ delay: 0.3 + i * 0.08, duration: 0.7, ease: EASE }} className={`w-full rounded-md ${v ? "bg-lime-300" : "bg-white/10"}`} /></div>
                  <span className="text-[10px] text-white/45">{date(`${months[i]}-01`, "month")}</span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Panel icon="truck" tone="#1d7340" title={tx("Live order tracking", "লাইভ অর্ডার ট্র্যাকিং")} action={<Link href="/app/orders" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>}>
            {!lead ? (
              <div className="py-6 text-center"><Truck className="mx-auto h-8 w-8 text-ink-300" /><p className="mt-2 text-[13px] text-ink-500">{tx("No active orders. Place one from the marketplace.", "কোনো সক্রিয় অর্ডার নেই। মার্কেটপ্লেস থেকে অর্ডার দিন।")}</p></div>
            ) : (
              <>
                <Link href={lead.status === "pending_payment" ? `/app/checkout/${lead.id}` : `/app/orders/${lead.id}`} className="block rounded-2xl border border-black/[0.06] bg-[#f3f7f4] p-4 transition hover:border-brand-600/30">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-[15px] font-semibold text-ink-900">{L(lead.title)}</p><p className="text-[12px] text-ink-500">{lead.code} · {seller(lead.sellerId)?.name} · {bdt(lead.amount)}</p></div>
                    <StatusBadge status={lead.status} />
                  </div>
                  <OrderTrack o={lead} />
                </Link>
                {rest.length > 0 && (
                  <ul className="mt-3 divide-y divide-black/[0.05]">
                    {rest.map((o) => (
                      <li key={o.id}><Link href={o.status === "pending_payment" ? `/app/checkout/${o.id}` : `/app/orders/${o.id}`} className="block py-3">
                        <div className="flex items-center justify-between gap-3"><p className="min-w-0 truncate text-[13.5px] font-medium text-ink-900">{L(o.title)}</p><span className="shrink-0 text-[12.5px] font-medium tabular">{bdt(o.amount)}</span></div>
                        <p className="mb-2 text-[12px] text-ink-500">{o.code} · {seller(o.sellerId)?.name} · {tx("due", "নির্ধারিত")} {date(o.dueAt)}</p>
                        <OrderTrackMini o={o} />
                      </Link></li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Panel>

          <Panel icon="file" tone="#1d7340" title={<span className="flex items-center gap-2">{tx("RFQs and quotations", "আরএফকিউ ও কোটেশন")}<StatusTag status="E" refs="AP-15" /></span>} action={<Link href="/app/buy/rfqs" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} delay={0.05}>
            {rfqs.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No RFQs yet. Describe a need and let verified sellers quote.", "এখনো আরএফকিউ নেই। প্রয়োজন লিখুন, যাচাইকৃত বিক্রেতারা কোট দেবেন।")}</p> : (
              <ul className="space-y-2.5">
                {rfqs.slice(0, 4).map((r) => { const qs = st.quotes.filter((q) => q.rfqId === r.id && q.status !== "withdrawn"); return (
                  <li key={r.id}><Link href={`/app/buy/rfqs/${r.id}`} className="flex items-center gap-3 rounded-xl border border-black/[0.06] p-3 transition hover:bg-[#f3f7f4]">
                    <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-semibold text-ink-900">{r.title}</p><p className="text-[12px] text-ink-500">{r.code}</p></div>
                    <span className="flex -space-x-2">{qs.slice(0, 3).map((q, i) => <span key={q.id} className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white" style={{ background: HUES[i % HUES.length] }}>{ini(seller(q.sellerId)?.name)}</span>)}</span>
                    <span className="w-16 text-right text-[12px] text-ink-500">{tx(`${qs.length} quote${qs.length === 1 ? "" : "s"}`, `${num(qs.length)}টি কোট`)}</span>
                    <StatusBadge status={r.status} />
                  </Link></li>); })}
              </ul>
            )}
            <SimNotice tone="info" className="mt-4">{tx("RFQ and quotation flows run as a working assumption until AP-15 is decided.", "AP-15 সিদ্ধান্ত না হওয়া পর্যন্ত আরএফকিউ ও কোটেশন কার্যকর অনুমান হিসেবে চলে।")}</SimNotice>
          </Panel>
        </div>

        <div className="min-w-0 space-y-3">
          {([
            ["/app/buy/rfqs", ClipboardList, tx("Quotes to review", "পর্যালোচনার কোটেশন"), quotes.length, "#c27a12"],
            ["/app/billing/invoices", Receipt, tx("Invoices to pay", "পরিশোধ বাকি ইনভয়েস"), due.length, "#3c4aa8"],
            ["/app/buy/saved", Heart, tx("Saved suppliers", "সংরক্ষিত সরবরাহকারী"), saved.length, "#b42318"],
            ["/marketplace?sort=rating", Store, tx("Top-rated suppliers", "সেরা রেটিংয়ের সরবরাহকারী"), null, "#1d7340"],
          ] as const).map(([href, I, l, n, c], i) => (
            <motion.div key={href} initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.07, duration: 0.45, ease: EASE }}>
              <Link href={href} className="group flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-white p-3.5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(16,48,42,0.5)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `${c}14`, color: c }}><I className="h-5 w-5" /></span>
                <span className="flex-1 text-[13.5px] font-medium text-ink-800">{l}</span>
                {n !== null && <span className="text-[20px] font-semibold text-ink-900 tabular">{num(n)}</span>}
                <ArrowRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {recs.length > 0 && (
        <Panel className="mt-5" icon="store" tone="#1d7340" title={tx("Suppliers you may need", "আপনার প্রয়োজন হতে পারে")} sub={tx("Based on what you ordered before", "আগের অর্ডারের ভিত্তিতে")} delay={0.05}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{recs.map((l) => <ListingCard key={l.id} l={l} />)}</div>
        </Panel>
      )}
      <FnFooter id="D11" />
    </div>
  );
}

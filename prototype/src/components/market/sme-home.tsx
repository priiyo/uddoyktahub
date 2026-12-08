"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ClipboardList, Lightbulb, Package, Store, TrendingUp, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { ListingCard } from "@/components/shared/cards";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { isPaidOrder } from "@/services/metrics";
import { EntHero, Panel, Ring, FnFooter, HeroStats, ghostOnDark, EASE } from "@/components/ent/kit";
import { OrderTrackMini } from "@/components/market/order-track";

/** D08 SME / Business Owner: business operations (C), products (D), sales (A), orders (A), growth (A). */
export function SmeHome() {
  const { tx, L, num, bdt, date, lang } = useI18n();
  const { user, memberships } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  if (!user) return null;
  const orders = st.orders.filter((o) => o.buyerId === user.id);
  const active = orders.filter((o) => ["paid", "in_progress", "delivered", "revision", "pending_payment"].includes(o.status));
  const spend = orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount, 0);
  const rfqs = st.rfqs.filter((r) => r.buyerId === user.id && (r.status === "open" || r.status === "quoted"));
  const sales = st.orders.filter((o) => o.sellerId === user.id);
  const isSeller = memberships.some((m) => m.roles.includes("SEL"));
  const sub = st.subscriptions.find((s) => s.userId === user.id);
  const w = st.studios.find((x) => x.ownerId === user.id);
  const readiness = w ? Object.keys(w.readiness).filter((k) => k.startsWith("sme_") && w.readiness[k]).length : 0;
  const recs = st.listings.filter((l) => l.status === "published" && ["design", "finance", "digital", "marketing"].includes(l.category)).slice(0, 3);
  const first = ((lang === "bn" ? user.nameBn : user.name) || user.name).split(" ")[0];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D08</span>{tx("SME dashboard", "এসএমই ড্যাশবোর্ড")}</span>}
        title={tx(`Hello ${first}, here is your business today`, `হ্যালো ${first}, আজ আপনার ব্যবসা`)}
        sub={tx("Buy growth services, track orders and see where your business stands.", "প্রবৃদ্ধি সেবা কিনুন, অর্ডার ট্র্যাক করুন ও ব্যবসার অবস্থা দেখুন।")}
        actions={<><Link href="/marketplace"><Button variant="lime"><Store className="h-4 w-4" />{tx("Find providers", "সেবাদাতা খুঁজুন")}</Button></Link><Link href="/app/buy/rfqs/new"><Button variant="ghost" className={ghostOnDark}><ClipboardList className="h-4 w-4" />{tx("Request quotes", "কোটেশন চান")}</Button></Link></>}
        art={<HeroStats items={[{ l: tx("Active orders", "সক্রিয় অর্ডার"), v: num(active.length), accent: true }, { l: tx("Spend on services", "সেবায় ব্যয়"), v: bdt(spend) }, { l: tx("Open RFQs", "খোলা আরএফকিউ"), v: num(rfqs.length) }]} />}
      />
      {sub?.status === "past_due" && <Link href="/app/billing/subscription" className="mb-5 flex items-center gap-3 rounded-2xl border border-warning-600/30 bg-warning-50 px-4 py-3 text-[13px] text-warning-700"><Wallet className="h-4 w-4" />{tx("Your Growth plan payment is overdue. Update payment to keep premium tools.", "গ্রোথ প্ল্যানের পেমেন্ট বকেয়া। প্রিমিয়াম টুল রাখতে পেমেন্ট হালনাগাদ করুন।")}<ArrowRight className="ml-auto h-4 w-4" /></Link>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <Panel icon="box" tone="#1d7340" title={tx("Orders", "অর্ডার")} action={<Link href="/app/orders" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>}>
          <ul className="space-y-2.5">
            {orders.slice(0, 5).map((o) => { const s = st.users.find((u) => u.id === o.sellerId); return (
              <li key={o.id}><Link href={o.status === "pending_payment" ? `/app/checkout/${o.id}` : `/app/orders/${o.id}`} className="block rounded-2xl border border-black/[0.06] p-3.5 transition hover:bg-[#f3f7f4]">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-[13.5px] font-semibold text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{s?.name} · {tx("due", "নির্ধারিত")} {date(o.dueAt, "short")}</p></div><span className="shrink-0 text-[13px] font-semibold tabular">{bdt(o.amount)}</span></div>
                <div className="mt-2.5">{["cancelled", "refunded", "disputed"].includes(o.status) ? <StatusBadge status={o.status} /> : <OrderTrackMini o={o} />}</div>
              </Link></li>); })}
            {orders.length === 0 && <li className="text-[13px] text-ink-500">{tx("No orders yet.", "এখনো অর্ডার নেই।")}</li>}
          </ul>
        </Panel>
        <div className="min-w-0 space-y-5">
          <Panel icon="chart" tone="#1d7340" title={tx("Growth", "প্রবৃদ্ধি")} delay={0.05}>
            <div className="flex items-center gap-4">
              <Ring value={(readiness / 12) * 100} size={92} stroke={8}><div className="text-center"><p className="text-[20px] leading-none font-semibold tabular">{num(readiness)}</p><p className="text-[10.5px] text-ink-500">/ {num(12)}</p></div></Ring>
              <div><p className="text-[13.5px] font-semibold text-ink-900">{tx("SME readiness", "এসএমই প্রস্তুতি")}</p><p className="text-[12.5px] text-ink-500">{tx("Self-assess, then get matched services.", "স্ব-মূল্যায়ন করে মানানসই সেবা পান।")}</p></div>
            </div>
            <div className="mt-4 grid gap-2">
              <Link href="/app/studio/sme-readiness"><Button size="sm" className="w-full" variant="secondary"><TrendingUp className="h-4 w-4" />{tx("SME readiness check", "এসএমই প্রস্তুতি যাচাই")}</Button></Link>
              <Link href="/app/studio/dashboard"><Button size="sm" className="w-full" variant="ghost"><Lightbulb className="h-4 w-4" />{tx("Business Studio", "বিজনেস স্টুডিও")}</Button></Link>
            </div>
          </Panel>
          <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, ease: EASE }} className="rounded-[20px] bg-night-900 p-5 text-white">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold"><Package className="h-4 w-4 text-lime-300" />{tx("Sales through UddoyktaHub", "উদ্যোক্তাহাবে বিক্রি")}</p>
            {isSeller ? <p className="mt-1 text-[22px] font-semibold text-lime-300">{tx(`${sales.length} orders received`, `${num(sales.length)}টি অর্ডার পেয়েছেন`)}</p> : <p className="mt-1.5 text-[12.5px] text-white/65">{tx("You buy services here. Add the Seller role to sell your own services and see sales.", "আপনি এখানে সেবা কেনেন। নিজের সেবা বিক্রি করে বিক্রি দেখতে বিক্রেতা ভূমিকা যোগ করুন।")}</p>}
          </motion.div>
        </div>
      </div>

      <Panel className="mt-5" icon="store" tone="#1d7340" title={tx("Recommended for your business", "আপনার ব্যবসার জন্য প্রস্তাবিত")} delay={0.05}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{recs.map((l) => <ListingCard key={l.id} l={l} />)}</div>
      </Panel>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Business operations", "ব্যবসা পরিচালনা")} note={tx("Inventory, staff and day-to-day operations tools are not in the SRS (App F only). UI placeholder.", "মজুদ, কর্মী ও দৈনন্দিন পরিচালনা টুল SRS-এ নেই (শুধু App F)। UI প্লেসহোল্ডার।")} />
        <PlaceholderPanel status="D" title={tx("Products", "পণ্য")} note={tx("Physical product listings are gated to a later release (assumption A-04). Service listings work today.", "ভৌত পণ্যের লিস্টিং পরবর্তী রিলিজে (অনুমান A-04)। সেবা লিস্টিং এখন কাজ করে।")} />
      </div>
      <FnFooter id="D08" />
    </div>
  );
}

"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BadgeCheck, Eye, Inbox, Package, Plus, Star, Tags, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { sellerVerification } from "@/services/seller";
import { EntHero, Panel, FnFooter, ghostOnDark, useCount, EASE } from "@/components/ent/kit";
import { OrderTrackMini } from "@/components/market/order-track";

/** Smooth sales line for the hero; draws itself in. */
function SalesLine({ values, labels }: { values: number[]; labels: string[] }) {
  const reduce = useReducedMotion();
  const W = 320, H = 96, max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 8 - (v / max) * (H - 20)] as const);
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `C${pts[i - 1][0] + W / 15},${pts[i - 1][1]} ${p[0] - W / 15},${p[1]} ${p[0]},${p[1]}`)).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full overflow-visible" aria-hidden>
        <defs><linearGradient id="sl-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c8f169" stopOpacity="0.28" /><stop offset="1" stopColor="#c8f169" stopOpacity="0" /></linearGradient></defs>
        <motion.path d={`${d} L${W},${H} L0,${H} Z`} fill="url(#sl-fill)" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.6 }} />
        <motion.path d={d} fill="none" stroke="#c8f169" strokeWidth="2.5" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: EASE, delay: 0.2 }} />
        {pts.map((p, i) => values[i] > 0 && <motion.circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#10302a" stroke="#c8f169" strokeWidth="2" initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + i * 0.15 }} />)}
      </svg>
      <div className="mt-1 flex justify-between text-[10.5px] text-white/45">{labels.map((l) => <span key={l}>{l}</span>)}</div>
    </div>
  );
}

/** D10 Seller Dashboard: listings (A), pricing (A), inventory (D), enquiries (E, AP-15), orders (A). */
export function SellerHome() {
  const { tx, L, num, dec, bdt, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const orders = st.orders.filter((o) => o.sellerId === user?.id);
  const paid = orders.filter((o) => isPaidOrder(o.status));
  const gross = paid.reduce((a, o) => a + o.amount, 0);
  const shown = useCount(gross, 1200);
  if (!user) return null;
  const listings = st.listings.filter((l) => l.sellerId === user.id);
  const live = listings.filter((l) => l.status === "published");
  const net = paid.reduce((a, o) => a + o.amount - Math.round((o.amount * o.feePct) / 100), 0);
  const todo = orders.filter((o) => ["paid", "in_progress", "revision"].includes(o.status));
  const reviewed = listings.filter((l) => l.reviews > 0);
  const nRev = reviewed.reduce((a, l) => a + l.reviews, 0);
  const rating = nRev ? reviewed.reduce((a, l) => a + l.rating * l.reviews, 0) / nRev : 0;
  const months = lastMonths(6);
  const byMonth = months.map((m) => paid.filter((o) => o.createdAt.slice(0, 7) === m).reduce((a, o) => a + o.amount, 0));
  const ver = sellerVerification(user.id);
  const rfqCats = new Set(listings.map((l) => l.category));
  const openRfqs = st.rfqs.filter((r) => ["open", "quoted"].includes(r.status) && r.buyerId !== user.id && (r.visibility === "invited" ? r.invited.includes(user.id) : rfqCats.has(r.category)));
  const maxOrders = Math.max(1, ...listings.map((l) => l.orders));
  const list = [...todo, ...orders.filter((o) => !todo.includes(o))].slice(0, 5);
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D10</span>{tx("Seller dashboard", "বিক্রেতা ড্যাশবোর্ড")}{ver?.status === "approved" && <span className="inline-flex items-center gap-1 text-lime-300"><BadgeCheck className="h-3.5 w-3.5" />{tx("Verified", "যাচাইকৃত")}</span>}</span>}
        title={todo.length ? tx(`${todo.length} order${todo.length === 1 ? "" : "s"} need${todo.length === 1 ? "s" : ""} you`, `${num(todo.length)}টি অর্ডারে আপনার কাজ`) : tx("You're all caught up", "সব কাজ শেষ")}
        sub={tx(`Net of the platform fee you have earned ${bdt(net)} from paid orders.`, `প্ল্যাটফর্ম ফি বাদে পরিশোধিত অর্ডার থেকে ${bdt(net)} আয়।`)}
        actions={<><Link href="/app/sell/listings?new=1"><Button variant="lime"><Plus className="h-4 w-4" />{tx("New listing", "নতুন লিস্টিং")}</Button></Link><Link href="/app/orders"><Button variant="ghost" className={ghostOnDark}><Package className="h-4 w-4" />{tx("Orders", "অর্ডার")}</Button></Link></>}
        art={
          <div className="ml-auto max-w-[400px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-end justify-between gap-3">
              <div><p className="text-[11.5px] text-white/55">{tx("Paid sales, 6 months", "পরিশোধিত বিক্রি, ৬ মাস")}</p><p className="mt-1 text-[28px] leading-none font-semibold text-lime-300 tabular">{bdt(shown)}</p></div>
              {rating > 0 && <p className="flex items-center gap-1 text-[13px] text-white/80"><Star className="h-4 w-4 fill-gold-400 text-gold-400" />{dec(rating, 1)} <span className="text-white/45">({num(nRev)})</span></p>}
            </div>
            <div className="mt-3"><SalesLine values={byMonth} labels={months.map((m) => date(`${m}-01`, "month"))} /></div>
          </div>
        }
      />

      {ver?.status !== "approved" && (
        <Link href="/app/sell/onboarding" className="mb-5 flex items-center gap-3 rounded-2xl border border-info-600/25 bg-info-50 px-4 py-3 text-[13px] text-info-700">
          <BadgeCheck className="h-4 w-4 shrink-0" />
          <span className="flex-1">{ver?.status === "pending" ? tx("Seller verification is being reviewed by Marketplace Ops.", "বিক্রেতা যাচাই মার্কেটপ্লেস অপস পর্যালোচনা করছে।") : tx("Complete seller verification so buyers see the verified badge.", "যাচাইকৃত ব্যাজ পেতে বিক্রেতা যাচাই সম্পন্ন করুন।")}</span>
          {ver && <StatusBadge status={ver.status} />}
        </Link>
      )}

      <div className="mb-5 grid grid-cols-2 overflow-hidden rounded-[20px] border border-black/[0.06] bg-white lg:grid-cols-4">
        {([
          [Tags, tx("Live listings", "সক্রিয় লিস্টিং"), `${num(live.length)}/${num(listings.length)}`, "/app/sell/listings"],
          [Package, tx("Orders to work on", "চলমান অর্ডার"), num(todo.length), "/app/orders"],
          [Inbox, tx("Open RFQs for you", "আপনার জন্য খোলা আরএফকিউ"), num(openRfqs.length), "/app/sell/rfqs"],
          [Wallet, tx("Earnings records", "আয়ের রেকর্ড"), bdt(net), "/app/sell/earnings"],
        ] as const).map(([I, l, v, href], i) => (
          <motion.div key={href} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06, ease: EASE }} className={`min-w-0 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""} border-black/[0.06]`}>
            <Link href={href} className="group flex h-full items-center gap-3 p-4 transition hover:bg-[#f3f7f4]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf2ee] text-brand-700"><I className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0"><span className="block truncate text-[18px] leading-tight font-semibold text-ink-900 tabular">{v}</span><span className="block truncate text-[12px] text-ink-500">{l}</span></span>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel icon="box" tone="#1d7340" title={tx("Orders", "অর্ডার")} sub={tx("The ones that need you come first", "যেগুলোতে আপনার কাজ, সেগুলো আগে")} action={<Link href="/app/orders" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All orders", "সব অর্ডার")}</Link>}>
          {orders.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No orders yet. Share your listing link to get the first one.", "এখনো অর্ডার নেই। প্রথম অর্ডার পেতে লিস্টিং লিংক শেয়ার করুন।")}</p> : (
            <ul className="space-y-2.5">
              {list.map((o) => { const b = st.users.find((u) => u.id === o.buyerId); const mine = todo.includes(o); return (
                <li key={o.id}><Link href={`/app/orders/${o.id}`} className={`block rounded-2xl border p-3.5 transition hover:shadow-[0_14px_30px_-22px_rgba(16,48,42,0.5)] ${mine ? "border-brand-600/30 bg-brand-50/40" : "border-black/[0.06]"}`}>
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-[13.5px] font-semibold text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{b ? L({ en: b.name, bn: b.nameBn }) : ""} · {tx("due", "নির্ধারিত")} {date(o.dueAt, "short")}</p></div><span className="shrink-0 text-[13px] font-semibold tabular">{bdt(o.amount)}</span></div>
                  <div className="mt-2.5">{["cancelled", "refunded", "disputed"].includes(o.status) ? <StatusBadge status={o.status} /> : <OrderTrackMini o={o} />}</div>
                </Link></li>); })}
            </ul>
          )}
        </Panel>
        <Panel icon="tag" tone="#1d7340" title={tx("Your listings", "আপনার লিস্টিং")} action={<Link href="/app/sell/listings" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>} delay={0.05}>
          <ul className="space-y-3">
            {listings.map((l, i) => (
              <li key={l.id} className="rounded-2xl border border-black/[0.06] p-3.5">
                <div className="flex items-start justify-between gap-2"><p className="min-w-0 text-[13.5px] font-semibold text-ink-900">{L(l.title)}</p><StatusBadge status={l.status} /></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{l.packages.map((p) => <span key={p.tier} className="rounded-lg bg-[#f3f7f4] px-2 py-1 text-[11.5px] text-ink-700"><span className="text-ink-400 capitalize">{p.tier}</span> <b className="font-semibold tabular">{bdt(p.price)}</b></span>)}</div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} whileInView={{ width: `${(l.orders / maxOrders) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.9, ease: EASE }} className="h-full rounded-full bg-market-600" /></div>
                  <span className="text-[11.5px] text-ink-500">{tx(`${l.orders} orders`, `${num(l.orders)}টি অর্ডার`)}</span>
                  <Link href={`/app/sell/listings/${l.id}/edit`} className="text-[12px] font-medium text-brand-700">{tx("Edit", "সম্পাদনা")}</Link>
                  {l.status === "published" && <Link href={`/marketplace/${l.slug}`} className="text-ink-400 hover:text-ink-900" aria-label={tx("View public page", "পাবলিক পেজ দেখুন")}><Eye className="h-4 w-4" /></Link>}
                </div>
              </li>
            ))}
            {listings.length === 0 && <li><Link href="/app/sell/listings?new=1" className="flex items-center justify-between rounded-2xl border border-dashed border-ink-200 p-4 text-[13px] text-ink-600">{tx("Create your first listing", "প্রথম লিস্টিং তৈরি করুন")}<ArrowRight className="h-4 w-4" /></Link></li>}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <PlaceholderPanel status="E" title={tx("Enquiries", "এনকোয়ারি")} note={tx("Pre-order enquiries need decision AP-15. Until then, buyer RFQs are the working assumption.", "অর্ডারের আগের এনকোয়ারি AP-15 সিদ্ধান্তের অপেক্ষায়। ততদিন আরএফকিউ কার্যকর অনুমান।")}>
          <Link href="/app/sell/rfqs"><Button size="sm" variant="secondary"><Inbox className="h-4 w-4" />{tx(`RFQ inbox (${openRfqs.length} open)`, `আরএফকিউ ইনবক্স (${num(openRfqs.length)}টি খোলা)`)}</Button></Link>
        </PlaceholderPanel>
        <PlaceholderPanel status="D" title={tx("Inventory", "মজুদ")} note={tx("Physical product stock is deferred to a later release (assumption A-04). Service listings have no stock.", "ভৌত পণ্যের মজুদ পরবর্তী রিলিজে (অনুমান A-04)। সেবা লিস্টিংয়ে মজুদ নেই।")} />
      </div>
      <SimNotice className="mt-5">{tx("Earnings here are records of verified paid orders. UddoyktaHub holds no wallet or balance and makes no payouts in this release (AP-02).", "এখানে আয় মানে যাচাইকৃত পরিশোধিত অর্ডারের রেকর্ড। এই রিলিজে উদ্যোক্তাহাব কোনো ওয়ালেট বা ব্যালেন্স রাখে না, পেআউটও করে না (AP-02)।")}</SimNotice>
      <FnFooter id="D10" />
    </div>
  );
}

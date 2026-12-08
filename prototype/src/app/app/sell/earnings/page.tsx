"use client";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero } from "@/components/ent/kit";
import { Card, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { SimNotice } from "@/components/ui/demo";
import { isPaidOrder } from "@/services/metrics";

/** F-02 Seller earnings: records of verified paid orders, fees and settlement statements. No wallet, no payouts (BR-012, AP-02). */
export default function Earnings() {
  const { tx, L, bdt, date, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const orders = st.orders.filter((o) => o.sellerId === user.id && (isPaidOrder(o.status) || o.status === "refunded"));
  const paid = orders.filter((o) => isPaidOrder(o.status));
  const gross = paid.reduce((a, o) => a + o.amount, 0);
  const fees = paid.reduce((a, o) => a + Math.round((o.amount * o.feePct) / 100), 0);
  const open = paid.filter((o) => o.status !== "completed").reduce((a, o) => a + o.amount, 0);
  const stmts = st.settlements.filter((s) => s.sellerId === user.id);
  return (
    <div>
      <EntHero
        eyebrow={tx("Earnings", "আয়")}
        title={<>{tx("Net earned ", "নিট আয় ")}<span className="text-lime-300">{bdt(gross - fees)}</span></>}
        sub={tx("What you earned through verified paid orders, and the platform fee on each.", "যাচাইকৃত পরিশোধিত অর্ডার থেকে আপনার আয় ও প্রতিটিতে প্ল্যাটফর্ম ফি।")}
        art={
          <div>
            <div className="flex h-4 overflow-hidden rounded-full bg-white/10">
              <span className="bg-lime-300 transition-all" style={{ width: `${gross ? ((gross - fees) / gross) * 100 : 0}%` }} />
              <span className="bg-gold-300" style={{ width: `${gross ? (fees / gross) * 100 : 0}%` }} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
              <p><span className="block text-white/50">{tx("Gross", "মোট")}</span><b className="text-[16px] font-semibold tabular">{bdt(gross)}</b></p>
              <p><span className="flex items-center gap-1 text-white/50"><span className="h-2 w-2 rounded-full bg-gold-300" />{tx("Platform fee", "প্ল্যাটফর্ম ফি")}</span><b className="text-[16px] font-semibold tabular">{bdt(fees)}</b></p>
              <p><span className="block text-white/50">{tx("Still in progress", "এখনো চলমান")}</span><b className="text-[16px] font-semibold tabular">{bdt(open)}</b></p>
            </div>
          </div>
        }
      />
      <SimNotice className="mb-4">{tx("Records only. UddoyktaHub holds no wallet or balance and does not pay out in this release (BR-012; payouts pending AP-02).", "শুধু রেকর্ড। এই রিলিজে উদ্যোক্তাহাব কোনো ওয়ালেট বা ব্যালান্স রাখে না এবং পেআউট করে না (BR-012; পেআউট AP-02-এর অপেক্ষায়)।")}</SimNotice>
      <Card className="mt-5">
        <CardHeader title={tx("Order earnings", "অর্ডারভিত্তিক আয়")} />
        <div className="px-1 pb-2">
          <DataTable rows={orders} exportName="earnings" search={(o) => `${o.code} ${o.title.en}`} empty={{ title: tx("No paid orders yet", "এখনো পরিশোধিত অর্ডার নেই") }}
            columns={[
              { key: "o", header: tx("Order", "অর্ডার"), cell: (o) => <span><span className="font-medium text-ink-900">{o.code}</span><span className="block text-[11.5px] text-ink-400">{L(o.title)} · {date(o.createdAt)}</span></span>, sort: (o) => o.createdAt },
              { key: "g", header: tx("Amount", "পরিমাণ"), cell: (o) => <span className="tabular">{bdt(o.amount)}</span> },
              { key: "f", header: tx("Fee", "ফি"), cell: (o) => <span className="tabular text-ink-500">−{bdt(Math.round((o.amount * o.feePct) / 100))} ({num(o.feePct)}%)</span>, hideOnMobile: true },
              { key: "n", header: tx("Net", "নিট"), cell: (o) => <span className="tabular font-medium">{o.status === "refunded" ? bdt(0) : bdt(o.amount - Math.round((o.amount * o.feePct) / 100))}</span> },
              { key: "s", header: tx("Status", "অবস্থা"), cell: (o) => <StatusBadge status={o.status} /> },
            ]} />
        </div>
      </Card>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={tx("Settlement statements", "সেটেলমেন্ট বিবরণী")} subtitle={tx("Monthly statements from finance (records)", "ফাইন্যান্সের মাসিক বিবরণী (রেকর্ড)")} />
          {stmts.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("No statements yet.", "এখনো কোনো বিবরণী নেই।")}</p> : <ul className="divide-y divide-line">{stmts.map((s) => <li key={s.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px]"><span className="flex-1"><b className="font-medium text-ink-900">{s.period}</b><span className="block text-[11.5px] text-ink-400">{s.code} · {tx(`${s.orders.length} orders`, `${num(s.orders.length)}টি অর্ডার`)}</span></span><span className="tabular">{bdt(s.net)}</span><StatusBadge status={s.status} /></li>)}</ul>}
        </Card>
        <PlaceholderPanel status="E" title={tx("Payouts", "পেআউট")} note={tx("Moving money to sellers is out of scope for the MVP (BR-012, C-02) and pending AP-02. Statements show what is owed; any transfer happens outside the platform.", "বিক্রেতাদের কাছে টাকা পাঠানো এমভিপির বাইরে (BR-012, C-02) এবং AP-02-এর অপেক্ষায়। বিবরণীতে প্রাপ্য দেখায়; যেকোনো স্থানান্তর প্ল্যাটফর্মের বাইরে হয়।")} />
      </div>
    </div>
  );
}

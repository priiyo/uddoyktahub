"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/store";
import { syncOrders, useServerSync } from "@/services/server-sync";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero } from "@/components/ent/kit";
import { OrderTrackMini } from "@/components/market/order-track";
import { motion } from "motion/react";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Avatar } from "@/components/ui/avatar";
import { Tabs } from "@/components/ui/tabs";
import type { Order } from "@/data/types";

const GROUPS: Record<string, Order["status"][]> = {
  active: ["pending_payment", "paid", "in_progress", "delivered", "revision"],
  done: ["completed"],
  issues: ["disputed", "cancelled", "refunded"],
};

/** Q-07 Orders list for buyers, sellers and back-office roles (FR-ORD-006/009). */
export default function OrdersList() {
  const { tx, L, bdt, date, num } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  const router = useRouter();
  useServerSync(syncOrders, []);
  const [pick, setTab] = useState<"active" | "done" | "issues" | "all" | null>(null);
  if (!user) return null;
  const backOffice = ["OPS", "SUP", "ADM", "FIN", "AUD"].includes(role ?? "");
  const mine = st.orders.filter((o) => backOffice || (role === "SEL" ? o.sellerId === user.id : o.buyerId === user.id));
  const nAct = mine.filter((o) => GROUPS.active.includes(o.status)).length;
  const tab = pick ?? (nAct ? "active" : "all");
  const rows = tab === "all" ? mine : mine.filter((o) => GROUPS[tab].includes(o.status));
  const counter = (o: Order) => st.users.find((u) => u.id === (role === "SEL" ? o.buyerId : o.sellerId));
  return (
    <div>
      <EntHero
        eyebrow={backOffice ? tx("All orders", "সব অর্ডার") : role === "SEL" ? tx("Orders received", "প্রাপ্ত অর্ডার") : tx("My orders", "আমার অর্ডার")}
        title={nAct ? tx(`${nAct} order${nAct === 1 ? "" : "s"} in progress`, `${num(nAct)}টি অর্ডার চলছে`) : tx("Nothing in progress right now", "এখন কোনো অর্ডার চলছে না")}
        sub={backOffice ? tx("Read-only lookup across the marketplace.", "মার্কেটপ্লেসজুড়ে শুধু-দেখার খোঁজ।") : tx("An order counts as paid only after the payment provider confirms it.", "পেমেন্ট প্রোভাইডার নিশ্চিত করলে তবেই অর্ডার পরিশোধিত গণ্য হয়।")}
        art={
          <div className="grid grid-cols-3 gap-2.5">
            {([["active", Clock, tx("In progress", "চলমান"), nAct], ["done", CheckCircle2, tx("Completed", "সম্পন্ন"), mine.filter((o) => o.status === "completed").length], ["issues", AlertTriangle, tx("Cancelled / disputes", "বাতিল / বিরোধ"), mine.filter((o) => GROUPS.issues.includes(o.status)).length]] as const).map(([k, I, l, n], i) => (
              <motion.button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.08, duration: 0.5 }} className={`rounded-2xl border p-3 text-left transition ${tab === k ? "border-lime-300/60 bg-white/[0.1]" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"}`}>
                <I className={`h-4 w-4 ${k === "issues" ? "text-gold-300" : "text-lime-300"}`} />
                <p className="mt-2 text-[24px] leading-none font-semibold tabular">{num(n)}</p>
                <p className="mt-1 text-[11.5px] leading-tight text-white/60">{l}</p>
              </motion.button>
            ))}
          </div>
        }
      />
      <Tabs id="ord" value={tab} onChange={setTab} tabs={[{ value: "active", label: tx("Active", "সক্রিয়"), count: mine.filter((o) => GROUPS.active.includes(o.status)).length }, { value: "done", label: tx("Completed", "সম্পন্ন"), count: mine.filter((o) => o.status === "completed").length }, { value: "issues", label: tx("Cancelled & disputes", "বাতিল ও বিরোধ"), count: mine.filter((o) => GROUPS.issues.includes(o.status)).length }, { value: "all", label: tx("All", "সব"), count: mine.length }]} />
      <div className="mt-4">
        <DataTable rows={rows} onRowClick={(o) => router.push(`/app/orders/${o.id}`)} search={(o) => `${o.code} ${o.title.en} ${o.title.bn} ${counter(o)?.name ?? ""}`} exportName="orders" initialSort={{ key: "c", dir: "desc" }}
          empty={{ title: tx("No orders here", "এখানে কোনো অর্ডার নেই") }}
          columns={[
            { key: "code", header: tx("Order", "অর্ডার"), cell: (o) => <span className="font-mono text-[12.5px]">{<Code v={o.code} />}</span> },
            { key: "t", header: tx("Item", "আইটেম"), cell: (o) => <span className="font-medium text-ink-900">{L(o.title)}</span> },
            { key: "p", header: backOffice ? tx("Buyer → seller", "ক্রেতা → বিক্রেতা") : role === "SEL" ? tx("Buyer", "ক্রেতা") : tx("Seller", "বিক্রেতা"), cell: (o) => backOffice ? <span className="text-[12.5px]">{st.users.find((u) => u.id === o.buyerId)?.name} → {st.users.find((u) => u.id === o.sellerId)?.name}</span> : (() => { const u = counter(o); return u ? <span className="flex items-center gap-2"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={22} />{u.name}</span> : null; })(), hideOnMobile: true },
            { key: "a", header: tx("Amount", "পরিমাণ"), cell: (o) => bdt(o.amount), sort: (o) => o.amount, align: "right" },
            { key: "c", header: tx("Created", "তৈরি"), cell: (o) => date(o.createdAt), sort: (o) => o.createdAt, hideOnMobile: true },
            { key: "tr", header: tx("Progress", "অগ্রগতি"), cell: (o) => <div className="w-[200px]"><OrderTrackMini o={o} /></div> },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (o) => <StatusBadge status={o.status} /> },
          ]} />
      </div>
    </div>
  );
}

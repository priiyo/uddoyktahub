"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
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
  const { tx, L, bdt, date } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "done" | "issues" | "all">("active");
  if (!user) return null;
  const backOffice = ["OPS", "SUP", "ADM", "FIN", "AUD"].includes(role ?? "");
  const mine = st.orders.filter((o) => backOffice || (role === "SEL" ? o.sellerId === user.id : o.buyerId === user.id));
  const rows = tab === "all" ? mine : mine.filter((o) => GROUPS[tab].includes(o.status));
  const counter = (o: Order) => st.users.find((u) => u.id === (role === "SEL" ? o.buyerId : o.sellerId));
  return (
    <div>
      <PageHeader title={backOffice ? tx("All orders", "সব অর্ডার") : role === "SEL" ? tx("Orders received", "প্রাপ্ত অর্ডার") : tx("My orders", "আমার অর্ডার")} subtitle={backOffice ? tx("Read-only lookup across the marketplace.", "মার্কেটপ্লেসজুড়ে শুধু-দেখার খোঁজ।") : undefined} />
      <Tabs id="ord" value={tab} onChange={setTab} tabs={[{ value: "active", label: tx("Active", "সক্রিয়"), count: mine.filter((o) => GROUPS.active.includes(o.status)).length }, { value: "done", label: tx("Completed", "সম্পন্ন"), count: mine.filter((o) => o.status === "completed").length }, { value: "issues", label: tx("Cancelled & disputes", "বাতিল ও বিরোধ"), count: mine.filter((o) => GROUPS.issues.includes(o.status)).length }, { value: "all", label: tx("All", "সব"), count: mine.length }]} />
      <div className="mt-4">
        <DataTable rows={rows} onRowClick={(o) => router.push(`/app/orders/${o.id}`)} search={(o) => `${o.code} ${o.title.en} ${o.title.bn} ${counter(o)?.name ?? ""}`} exportName="orders" initialSort={{ key: "c", dir: "desc" }}
          empty={{ title: tx("No orders here", "এখানে কোনো অর্ডার নেই") }}
          columns={[
            { key: "code", header: tx("Order", "অর্ডার"), cell: (o) => <span className="font-mono text-[12.5px]">{o.code}</span> },
            { key: "t", header: tx("Item", "আইটেম"), cell: (o) => <span className="font-medium text-ink-900">{L(o.title)}</span> },
            { key: "p", header: backOffice ? tx("Buyer → seller", "ক্রেতা → বিক্রেতা") : role === "SEL" ? tx("Buyer", "ক্রেতা") : tx("Seller", "বিক্রেতা"), cell: (o) => backOffice ? <span className="text-[12.5px]">{st.users.find((u) => u.id === o.buyerId)?.name} → {st.users.find((u) => u.id === o.sellerId)?.name}</span> : (() => { const u = counter(o); return u ? <span className="flex items-center gap-2"><Avatar name={u.name} hue={u.avatarHue} size={22} />{u.name}</span> : null; })(), hideOnMobile: true },
            { key: "a", header: tx("Amount", "পরিমাণ"), cell: (o) => bdt(o.amount), sort: (o) => o.amount, align: "right" },
            { key: "c", header: tx("Created", "তৈরি"), cell: (o) => date(o.createdAt), sort: (o) => o.createdAt, hideOnMobile: true },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (o) => <StatusBadge status={o.status} /> },
          ]} />
      </div>
    </div>
  );
}

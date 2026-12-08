"use client";
import { syncTickets, useServerSync } from "@/services/server-sync";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock, ExternalLink } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { TicketThread } from "@/components/support/ticket-thread";
import { setTicket } from "@/services/support";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/data/types";

/** X-17 Support console: queue, customer context, replies, internal notes, status (FR-COM-004). */
function Inner() {
  const { tx, rel, bdt } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const syncRole = useApp((x) => x.session.role);
  useServerSync(syncTickets, [syncRole]);
  const sp = useSearchParams();
  const [tab, setTab] = useState<"mine" | "open" | "pending" | "done">("open");
  const [sel, setSel] = useState<string | null>(sp.get("t"));
  if (!user) return null;
  const order = { urgent: 0, high: 1, normal: 2, low: 3 };
  const groups = {
    mine: st.tickets.filter((t) => t.assignee === user.id && (t.status === "open" || t.status === "pending")),
    open: st.tickets.filter((t) => t.status === "open"),
    pending: st.tickets.filter((t) => t.status === "pending"),
    done: st.tickets.filter((t) => t.status === "resolved" || t.status === "closed"),
  };
  const rows = [...groups[tab]].sort((a, b) => order[a.priority] - order[b.priority] || a.slaDueAt.localeCompare(b.slaDueAt));
  const t = st.tickets.find((x) => x.id === sel) ?? rows[0];
  const cust = t ? st.users.find((u) => u.id === t.userId) : undefined;
  const custOrders = t ? st.orders.filter((o) => o.buyerId === t.userId || o.sellerId === t.userId).slice(0, 4) : [];
  const breached = (x: Ticket) => (x.status === "open" || x.status === "pending") && new Date(x.slaDueAt).getTime() < Date.now();
  return (
    <div>
      <PageHeader title={tx("Ticket console", "টিকিট কনসোল")} subtitle={tx("Sorted by priority, then by SLA due time.", "অগ্রাধিকার ও তারপর SLA সময় অনুযায়ী সাজানো।")} />
      <Tabs id="tc" value={tab} onChange={(v) => { setTab(v); setSel(null); }} tabs={[{ value: "mine", label: tx("Mine", "আমার"), count: groups.mine.length }, { value: "open", label: tx("Open", "খোলা"), count: groups.open.length }, { value: "pending", label: tx("Waiting on customer", "গ্রাহকের অপেক্ষায়"), count: groups.pending.length }, { value: "done", label: tx("Resolved", "সমাধানকৃত") }]} />
      {!t ? <EmptyState title={tx("Queue is empty", "সারি খালি")} /> : (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[300px_1fr_280px]">
          <ul className="space-y-2">{rows.map((x) => <li key={x.id}><button onClick={() => setSel(x.id)} className={cn("w-full rounded-lg border p-3 text-left", t.id === x.id ? "border-brand-500 bg-brand-50/50" : "border-line bg-surface hover:bg-ink-50")}><div className="flex items-center gap-2"><StatusBadge status={x.priority} />{breached(x) && <span className="rounded bg-danger-50 px-1.5 text-[11px] font-semibold text-danger-700">{tx("SLA breached", "SLA অতিক্রান্ত")}</span>}<span className="ml-auto text-[11.5px] text-ink-400">{rel(x.createdAt)}</span></div><p className="mt-1 line-clamp-1 text-[13.5px] font-medium text-ink-900">{x.subject}</p><p className="text-[12px] text-ink-500">{<Code v={x.code} />} · {st.users.find((u) => u.id === x.userId)?.name}</p></button></li>)}</ul>
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2"><p className="text-[16px] font-semibold text-ink-900">{t.subject}</p><StatusBadge status={t.status} /></div>
            <p className="mb-4 flex items-center gap-1.5 text-[12.5px] text-ink-500"><Clock className="h-3.5 w-3.5" />{tx("SLA due", "SLA নির্ধারিত")} {rel(t.slaDueAt)} · {<Code v={t.code} />}</p>
            <TicketThread t={t} staff />
          </Card>
          <div className="space-y-4">
            <Card className="space-y-3 p-4">
              <p className="text-[12.5px] font-semibold text-ink-700">{tx("Ticket", "টিকিট")}</p>
              <label className="block text-[12px] text-ink-500">{tx("Status", "অবস্থা")}<Select value={t.status} onChange={(e) => { setSel(t.id); setTicket(t.id, { status: e.target.value as Ticket["status"] }); }} className="mt-1">{(["open", "pending", "resolved", "closed"] as const).map((s) => <option key={s} value={s}>{s}</option>)}</Select></label>
              <label className="block text-[12px] text-ink-500">{tx("Priority", "অগ্রাধিকার")}<Select value={t.priority} onChange={(e) => { setSel(t.id); setTicket(t.id, { priority: e.target.value as Ticket["priority"] }); }} className="mt-1">{(["low", "normal", "high", "urgent"] as const).map((s) => <option key={s} value={s}>{s}</option>)}</Select></label>
              {t.assignee !== user.id && <Button size="sm" variant="secondary" className="w-full" onClick={() => { setSel(t.id); setTicket(t.id, { assignee: user.id }); }}>{tx("Assign to me", "আমাকে দিন")}</Button>}
              {t.status !== "resolved" && <Button size="sm" className="w-full" onClick={() => { setSel(t.id); setTicket(t.id, { status: "resolved" }); }}>{tx("Mark resolved", "সমাধানকৃত চিহ্নিত")}</Button>}
            </Card>
            {cust && <Card className="p-4"><p className="text-[12.5px] font-semibold text-ink-700">{tx("Customer", "গ্রাহক")}</p><KeyValue cols={1} items={[{ k: tx("Name", "নাম"), v: cust.name }, { k: tx("District", "জেলা"), v: cust.district }, { k: tx("Member since", "সদস্য"), v: rel(cust.createdAt) }]} />
              {custOrders.length > 0 && <><p className="mt-3 text-[12px] font-medium text-ink-600">{tx("Recent orders", "সাম্প্রতিক অর্ডার")}</p><ul className="mt-1 space-y-1">{custOrders.map((o) => <li key={o.id}><Link href={`/app/orders/${o.id}`} className="flex items-center gap-1 text-[12.5px] text-brand-700 hover:underline">{<Code v={o.code} />} · {bdt(o.amount)}<ExternalLink className="h-3 w-3" /></Link></li>)}</ul></>}
            </Card>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SupportConsole() {
  return <Suspense><Inner /></Suspense>;
}

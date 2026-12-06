"use client";
import { useState } from "react";
import { Mail, MessageSquare } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Dialog } from "@/components/ui/dialog";
import { SimNotice } from "@/components/ui/demo";
import type { OutboxMsg } from "@/data/types";

const TEMPLATES = [
  { id: "otp", ch: "sms", en: "Your UddoyktaHub code is {code}. It expires in {minutes} minutes.", bn: "আপনার উদ্যোক্তাহাব কোড {code}। {minutes} মিনিটে মেয়াদ শেষ।" },
  { id: "payment_receipt", ch: "email", en: "Payment for {order} confirmed. Receipt {invoice}.", bn: "{order}-এর পেমেন্ট নিশ্চিত। রসিদ {invoice}।" },
  { id: "invoice_receipt", ch: "email", en: "Thank you. {invoice} is paid.", bn: "ধন্যবাদ। {invoice} পরিশোধিত।" },
  { id: "ticket_received", ch: "email", en: "We got your request {ticket}. We'll reply in the ticket.", bn: "আমরা আপনার অনুরোধ {ticket} পেয়েছি। টিকিটেই উত্তর দেব।" },
  { id: "dispute_resolved", ch: "email", en: "Dispute {dispute} resolved: {note}", bn: "বিরোধ {dispute} নিষ্পত্তি: {note}" },
  { id: "cohort_invite", ch: "email", en: "You're invited to {cohort}. Start date {date}.", bn: "আপনাকে {cohort}-এ আমন্ত্রণ। শুরু {date}।" },
];

/** X-16 Message templates and the simulated outbox (FR-COM-002/004/005, SIM-13). Nothing is ever sent. */
export default function Templates() {
  const { tx, L, dateTime } = useI18n();
  const st = useApp();
  const [tab, setTab] = useState<"outbox" | "templates">("outbox");
  const [open, setOpen] = useState<OutboxMsg | null>(null);
  const rows = [...st.outbox].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <PageHeader title={tx("Messages", "বার্তা")} subtitle={tx("Email and SMS templates, and every message the DEMO would have sent.", "ইমেইল ও এসএমএস টেমপ্লেট, এবং ডেমো যা পাঠাত তার সব।")} />
      <SimNotice className="mb-4">{tx("Simulated outbox: no email or SMS leaves the browser. Delivery states are random for demonstration.", "সিমুলেটেড আউটবক্স: কোনো ইমেইল বা এসএমএস ব্রাউজারের বাইরে যায় না। ডেলিভারি অবস্থা প্রদর্শনের জন্য এলোমেলো।")}</SimNotice>
      <Tabs id="tpl" value={tab} onChange={setTab} tabs={[{ value: "outbox", label: tx("Outbox", "আউটবক্স"), count: rows.length }, { value: "templates", label: tx("Templates", "টেমপ্লেট"), count: TEMPLATES.length }]} />
      <div className="mt-4">
        {tab === "outbox" ? (
          <DataTable rows={rows} onRowClick={setOpen} search={(m) => `${m.to} ${m.subject} ${m.template}`} exportName="outbox" empty={{ title: tx("Nothing queued yet", "এখনো কিছু সারিতে নেই"), body: tx("Pay an order or raise a ticket to see messages here.", "অর্ডার পরিশোধ বা টিকিট খুললে এখানে বার্তা দেখা যাবে।") }}
            columns={[
              { key: "c", header: "", cell: (m) => (m.channel === "sms" ? <MessageSquare className="h-4 w-4 text-ink-400" /> : <Mail className="h-4 w-4 text-ink-400" />) },
              { key: "s", header: tx("Subject", "বিষয়"), cell: (m) => <span><b className="block font-medium text-ink-900">{m.subject}</b><span className="text-[11.5px] text-ink-400">{m.template} · {m.to}</span></span> },
              { key: "t", header: tx("Queued", "সারিতে"), cell: (m) => dateTime(m.createdAt), hideOnMobile: true },
              { key: "st", header: tx("Status", "অবস্থা"), cell: (m) => <StatusBadge status={m.status} /> },
            ]} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{TEMPLATES.map((t) => <Card key={t.id} className="p-4"><div className="flex items-center gap-2">{t.ch === "sms" ? <MessageSquare className="h-4 w-4 text-ink-400" /> : <Mail className="h-4 w-4 text-ink-400" />}<p className="font-mono text-[13px] text-ink-900">{t.id}</p><span className="ml-auto rounded bg-ink-100 px-1.5 text-[11px] uppercase">{t.ch}</span></div><p className="mt-2 text-[13px] text-ink-700">{L({ en: t.en, bn: t.bn })}</p></Card>)}</div>
        )}
      </div>
      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)} title={open?.subject ?? ""} description={open ? `${open.channel.toUpperCase()} · ${open.to}` : undefined}>{open && <pre className="whitespace-pre-wrap rounded-md bg-ink-50 p-3 font-sans text-[13px]">{open.body}</pre>}</Dialog>
    </div>
  );
}

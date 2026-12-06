"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, LifeBuoy, Plus, Search } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { FileDrop } from "@/components/shared/file-drop";
import { toast } from "@/components/ui/toast";
import { TicketThread } from "@/components/support/ticket-thread";
import { createTicket } from "@/services/support";
import type { Ticket } from "@/data/types";

/** S-05 Help and support: search help articles, raise a ticket, follow replies (FR-COM-004, FR-GOV-003). */
export default function Support() {
  const { tx, L, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<"home" | "new" | string>("home");
  const [f, setF] = useState({ subject: "", category: "order" as Ticket["category"], priority: "normal" as Ticket["priority"], text: "", file: "" });
  const [busy, setBusy] = useState(false);
  const arts = useMemo(() => st.articles.filter((a) => a.status === "published" && (!q || (a.title.en + a.title.bn + a.body.en + a.body.bn).toLowerCase().includes(q.toLowerCase()))).slice(0, 6), [st.articles, q]);
  if (!user) return null;
  const mine = st.tickets.filter((t) => t.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = mine.find((t) => t.id === mode);
  if (open) return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => setMode("home")} className="mb-3 flex items-center gap-1 text-[13px] text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Back to support", "সহায়তায় ফিরুন")}</button>
      <PageHeader title={open.subject} meta={<StatusBadge status={open.status} />} subtitle={`${open.code} · ${rel(open.createdAt)}`} />
      <Card className="p-5"><TicketThread t={open} /></Card>
    </div>
  );
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={tx("Help and support", "সহায়তা")} subtitle={tx("Search answers first. If you are stuck, open a ticket and we reply here.", "আগে উত্তর খুঁজুন। আটকে গেলে টিকিট খুলুন, আমরা এখানেই উত্তর দেব।")} actions={mode === "home" && <Button onClick={() => setMode("new")}><Plus className="h-4 w-4" />{tx("New ticket", "নতুন টিকিট")}</Button>} />
      {mode === "new" ? (
        <Card className="space-y-4 p-5">
          <Field label={tx("Subject", "বিষয়")} required><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={120} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tx("Category", "ক্যাটাগরি")}><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Ticket["category"] })}>{([["order", tx("Order", "অর্ডার")], ["payment", tx("Payment", "পেমেন্ট")], ["course", tx("Course", "কোর্স")], ["account", tx("Account", "অ্যাকাউন্ট")], ["technical", tx("Technical", "প্রযুক্তিগত")], ["other", tx("Other", "অন্যান্য")]] as const).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <Field label={tx("How urgent?", "কতটা জরুরি?")}><Select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Ticket["priority"] })}><option value="low">{tx("Low: a question", "কম: একটি প্রশ্ন")}</option><option value="normal">{tx("Normal", "সাধারণ")}</option><option value="high">{tx("High: money or an order is affected", "বেশি: টাকা বা অর্ডার প্রভাবিত")}</option><option value="urgent">{tx("Urgent: account security", "জরুরি: অ্যাকাউন্টের নিরাপত্তা")}</option></Select></Field>
          </div>
          <Field label={tx("What happened?", "কী হয়েছে?")} required hint={tx("Include order or payment codes if you have them. Never share passwords or OTPs.", "অর্ডার বা পেমেন্ট কোড থাকলে দিন। কখনো পাসওয়ার্ড বা ওটিপি দেবেন না।")}><Textarea rows={5} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
          <FileDrop compact onDone={(x) => setF({ ...f, file: x.name })} label={f.file || tx("Attach a screenshot (optional)", "স্ক্রিনশট যুক্ত করুন (ঐচ্ছিক)")} />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setMode("home")}>{tx("Cancel", "বাতিল")}</Button><Button loading={busy} disabled={f.subject.trim().length < 5 || f.text.trim().length < 10} onClick={async () => { setBusy(true); const t = await createTicket(f); setBusy(false); toast.success(tx(`Ticket ${t.code} created`, `টিকিট ${t.code} তৈরি হয়েছে`)); setMode(t.id); }}>{tx("Submit ticket", "টিকিট জমা দিন")}</Button></div>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-[1fr_320px]">
          <div>
            <Input leading={<Search className="h-4 w-4" />} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search help, e.g. payment, certificate, RFQ", "সহায়তা খুঁজুন, যেমন পেমেন্ট, সার্টিফিকেট, আরএফকিউ")} aria-label={tx("Search help", "সহায়তা খুঁজুন")} />
            <ul className="mt-3 space-y-2">{arts.map((a) => <li key={a.id}><Link href={`/help?a=${a.slug}`} className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3.5 hover:bg-ink-50"><BookOpen className="mt-0.5 h-4 w-4 text-brand-600" /><span><b className="block text-[13.5px] font-medium text-ink-900">{L(a.title)}</b><span className="line-clamp-2 text-[12.5px] text-ink-500">{L(a.body)}</span></span></Link></li>)}{arts.length === 0 && <li className="rounded-lg border border-dashed border-line p-4 text-[13px] text-ink-500">{tx("No article matches. Open a ticket and we will help.", "কোনো লেখা মেলেনি। টিকিট খুলুন, আমরা সাহায্য করব।")}</li>}</ul>
          </div>
          <Card>
            <div className="flex items-center gap-2 border-b border-line px-4 py-3"><LifeBuoy className="h-4 w-4 text-ink-500" /><p className="font-semibold text-ink-900">{tx("My tickets", "আমার টিকিট")}</p></div>
            {mine.length === 0 ? <p className="p-4 text-[13px] text-ink-500">{tx("No tickets yet.", "এখনো কোনো টিকিট নেই।")}</p> : <ul className="divide-y divide-line">{mine.map((t) => <li key={t.id}><button onClick={() => setMode(t.id)} className="w-full px-4 py-3 text-left hover:bg-ink-50"><div className="flex items-center justify-between gap-2"><b className="truncate text-[13px] font-medium text-ink-900">{t.subject}</b><StatusBadge status={t.status} /></div><p className="text-[12px] text-ink-400">{t.code} · {rel(t.createdAt)}</p></button></li>)}</ul>}
          </Card>
        </div>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { createCampaign, setCampaignStatus, setLeadStatus } from "@/services/marketing";
import type { Campaign, Lead } from "@/data/types";

const EVENTS = [
  { id: "ev1", en: "Rajshahi demo day", bn: "রাজশাহী ডেমো ডে", days: 9, seats: 120, rsvp: 86 },
  { id: "ev2", en: "Corporate buyer webinar: sourcing local gifts", bn: "কর্পোরেট ক্রেতা ওয়েবিনার: স্থানীয় উপহার সংগ্রহ", days: 10, seats: 300, rsvp: 142 },
  { id: "ev3", en: "Pricing clinic for new sellers", bn: "নতুন বিক্রেতাদের মূল্য নির্ধারণ ক্লিনিক", days: 16, seats: 40, rsvp: 40 },
];

/** X-21 Marketing console: campaigns, leads, events. No FR exists for any of these (App F D17 only) – UI-only proposal, status C. */
export default function MarketingConsole() {
  const { tx, L, num, rel, date } = useI18n();
  const st = useApp();
  const [tab, setTab] = useState<"campaigns" | "leads" | "events">("campaigns");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", channel: "email" as Campaign["channel"], audience: "", startAt: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10) });
  return (
    <div>
      <PageHeader title={tx("Marketing console", "মার্কেটিং কনসোল")} subtitle={tx("Campaigns, enquiries and events.", "ক্যাম্পেইন, জিজ্ঞাসা ও ইভেন্ট।")} actions={<span className="flex items-center gap-2"><StatusTag status="C" /><Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{tx("New campaign", "নতুন ক্যাম্পেইন")}</Button></span>} />
      <SimNotice className="mb-4">{tx("Proposal, not an SRS requirement: the SRS has no FR for campaigns, leads or events (they appear only in Appendix F, D17). Nothing is sent; reach and conversions are generated numbers.", "প্রস্তাব, SRS চাহিদা নয়: ক্যাম্পেইন, লিড বা ইভেন্টের কোনো FR SRS-এ নেই (শুধু পরিশিষ্ট F, D17-এ আছে)। কিছুই পাঠানো হয় না; পৌঁছানো ও রূপান্তর তৈরি করা সংখ্যা।")}</SimNotice>
      <Tabs id="mk" value={tab} onChange={setTab} tabs={[{ value: "campaigns", label: tx("Campaigns", "ক্যাম্পেইন"), count: st.campaigns.length }, { value: "leads", label: tx("Enquiries", "জিজ্ঞাসা"), count: st.leads.filter((l) => l.status === "new").length }, { value: "events", label: tx("Events", "ইভেন্ট"), count: EVENTS.length }]} />
      <div className="mt-4">
        {tab === "campaigns" && <DataTable rows={st.campaigns} exportName="campaigns" search={(c) => `${c.name} ${c.audience}`} columns={[
          { key: "n", header: tx("Campaign", "ক্যাম্পেইন"), cell: (c) => <span className="flex items-center gap-2"><Megaphone className="h-3.5 w-3.5 text-ink-400" /><span><b className="block font-medium text-ink-900">{c.name}</b><span className="text-[11.5px] text-ink-400">{c.audience}</span></span></span>, sort: (c) => c.name },
          { key: "c", header: tx("Channel", "চ্যানেল"), cell: (c) => <Badge>{c.channel}</Badge>, hideOnMobile: true },
          { key: "t", header: tx("Start", "শুরু"), cell: (c) => date(c.startAt), sort: (c) => c.startAt, hideOnMobile: true },
          { key: "r", header: tx("Sent / converted", "পাঠানো / রূপান্তর"), cell: (c) => `${num(c.sent)} / ${num(c.converted)}`, align: "right", hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (c) => <StatusBadge status={c.status} /> },
          { key: "a", header: "", cell: (c) => <span className="flex justify-end gap-1">
            {c.status === "draft" && <Button size="sm" variant="ghost" onClick={() => { setCampaignStatus(c.id, "scheduled"); toast.success(tx("Scheduled (DEMO)", "নির্ধারিত (ডেমো)")); }}>{tx("Schedule", "নির্ধারণ")}</Button>}
            {c.status === "scheduled" && <Button size="sm" variant="ghost" onClick={() => { setCampaignStatus(c.id, "running"); toast.success(tx("Started. Messages written to the outbox, not sent.", "শুরু হয়েছে। বার্তা আউটবক্সে লেখা হয়েছে, পাঠানো হয়নি।")); }}>{tx("Start now", "এখনই শুরু")}</Button>}
            {c.status === "running" && <Button size="sm" variant="ghost" onClick={() => setCampaignStatus(c.id, "completed")}>{tx("Finish", "শেষ")}</Button>}
          </span> },
        ]} />}
        {tab === "leads" && <DataTable<Lead> rows={st.leads} exportName="enquiries" search={(l) => `${l.name} ${l.org ?? ""} ${l.message}`} empty={{ title: tx("No enquiries yet", "এখনো কোনো জিজ্ঞাসা নেই"), body: tx("Messages from the public contact form appear here.", "পাবলিক যোগাযোগ ফর্মের বার্তা এখানে দেখা যাবে।") }}
          filters={[{ key: "s", label: tx("Status", "অবস্থা"), options: ["new", "contacted", "qualified", "closed"].map((v) => ({ value: v, label: v })), test: (l, v) => l.status === v }]}
          columns={[
            { key: "n", header: tx("From", "প্রেরক"), cell: (l) => <span><b className="block font-medium text-ink-900">{l.name}</b><span className="text-[11.5px] text-ink-400">{l.org ?? "—"} · {<Code v={l.code} />}</span></span> },
            { key: "t", header: tx("Topic", "বিষয়"), cell: (l) => <Badge>{l.topic}</Badge> },
            { key: "m", header: tx("Message", "বার্তা"), cell: (l) => <span className="line-clamp-2 max-w-sm text-ink-600">{l.message}</span>, hideOnMobile: true },
            { key: "c", header: tx("Consent", "সম্মতি"), cell: (l) => (l.consent ? tx("Yes", "হ্যাঁ") : tx("No, do not market", "না, মার্কেটিং নয়")), hideOnMobile: true },
            { key: "d", header: tx("Received", "প্রাপ্ত"), cell: (l) => rel(l.createdAt), sort: (l) => l.createdAt, hideOnMobile: true },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (l) => <select aria-label={tx(`Status of ${l.code}`, `${l.code}-এর অবস্থা`)} className="h-8 rounded-md border border-line bg-surface px-2 text-[12.5px]" value={l.status} onChange={(e) => setLeadStatus(l.id, e.target.value as Lead["status"])}>{["new", "contacted", "qualified", "closed"].map((v) => <option key={v} value={v}>{v}</option>)}</select> },
          ]} />}
        {tab === "events" && <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{EVENTS.map((e) => (
          <div key={e.id} className="rounded-lg border border-line bg-surface p-4 shadow-card">
            <p className="text-[12px] font-medium text-brand-700">{date(new Date(Date.now() + e.days * 864e5).toISOString(), "long")}</p>
            <p className="mt-1 font-semibold text-ink-900">{L({ en: e.en, bn: e.bn })}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.round((e.rsvp / e.seats) * 100)}%` }} /></div>
            <p className="mt-1.5 text-[12px] text-ink-500">{tx(`${e.rsvp} of ${e.seats} seats taken`, `${num(e.seats)}টি আসনের ${num(e.rsvp)}টি নেওয়া`)} · <span className="font-semibold text-gold-700">DEMO</span></p>
          </div>))}</div>}
      </div>
      <Dialog open={open} onOpenChange={setOpen} title={tx("New campaign (DEMO)", "নতুন ক্যাম্পেইন (ডেমো)")} description={tx("Saved as a draft. Only people who consented to marketing would be included in production.", "খসড়া হিসেবে সংরক্ষিত। প্রোডাকশনে শুধু মার্কেটিংয়ে সম্মতি দেওয়া ব্যক্তিরা অন্তর্ভুক্ত হবেন।")}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={f.name.trim().length < 3 || f.audience.trim().length < 3} onClick={() => { createCampaign({ ...f, startAt: new Date(f.startAt).toISOString() }); toast.success(tx("Draft saved", "খসড়া সংরক্ষিত")); setOpen(false); setF({ ...f, name: "", audience: "" }); }}>{tx("Save draft", "খসড়া সংরক্ষণ")}</Button></>}>
        <div className="space-y-3">
          <Field label={tx("Name", "নাম")} required><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={tx("Audience", "লক্ষ্য দর্শক")} required><Input value={f.audience} placeholder={tx("e.g. Learners in Khulna without a workspace", "যেমন: খুলনার যেসব শিক্ষার্থীর ওয়ার্কস্পেস নেই")} onChange={(e) => setF({ ...f, audience: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tx("Channel", "চ্যানেল")}><Select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value as Campaign["channel"] })}>{["email", "sms", "push", "in-app"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label={tx("Start date", "শুরুর তারিখ")}><Input type="date" value={f.startAt} onChange={(e) => setF({ ...f, startAt: e.target.value })} /></Field>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

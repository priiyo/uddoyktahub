"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Send, Undo2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { submitQuote } from "@/services/market";
import { audit } from "@/services/core";

/** Q-03 Submit or revise a quotation (FR-ORD-003; pending AP-15). */
export default function QuoteForm() {
  const { rfqId } = useParams<{ rfqId: string }>();
  const { tx, bdt, num, date } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const st = useApp();
  const r = st.rfqs.find((x) => x.id === rfqId);
  const mine = st.quotes.find((q) => q.rfqId === rfqId && q.sellerId === user?.id && q.status !== "withdrawn");
  const [amount, setAmount] = useState(String(mine?.amount ?? ""));
  const [days, setDays] = useState(String(mine?.days ?? "7"));
  const [note, setNote] = useState(mine?.note ?? "");
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  if (!r) return <EmptyState title={tx("RFQ not found", "আরএফকিউ পাওয়া যায়নি")} />;
  const open = ["open", "quoted"].includes(r.status);
  const fee = Math.round(((Number(amount) || 0) * st.config.commissionPct) / 100);
  async function send() {
    const e: Record<string, string> = {};
    if (!(Number(amount) > 0)) e.amount = tx("Enter your price (more than 0)", "আপনার দাম দিন (০-এর বেশি)");
    if (!Number.isInteger(Number(days)) || Number(days) < 1 || Number(days) > 365) e.days = tx("Enter delivery days (1 to 365)", "ডেলিভারির দিন দিন (১ থেকে ৩৬৫)");
    if (note.trim().length < 15) e.note = tx("Explain what's included (15+ characters)", "কী অন্তর্ভুক্ত তা লিখুন (১৫+ অক্ষর)");
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    await submitQuote(r!.id, user!.id, Number(amount), Number(days), note.trim());
    setBusy(false);
    toast.success(mine ? tx("Quote updated", "কোটেশন হালনাগাদ") : tx("Quote sent", "কোটেশন পাঠানো হয়েছে"), tx("The buyer was notified.", "ক্রেতাকে জানানো হয়েছে।"));
    router.push("/app/sell/rfqs");
  }
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader crumbs={[{ label: tx("RFQ inbox", "আরএফকিউ ইনবক্স"), href: "/app/sell/rfqs" }, { label: r.code }]} title={r.title} meta={<StatusBadge status={r.status} />} />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_280px]">
        <Card className="space-y-4 p-5">
          {mine && <div className="flex items-center justify-between rounded-md bg-ink-50 px-3 py-2 text-[13px]"><span>{tx("Your current quote", "আপনার বর্তমান কোটেশন")}: <b>{bdt(mine.amount)}</b></span><StatusBadge status={mine.status} /></div>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={tx("Your price (BDT)", "আপনার দাম (টাকা)")} required error={err.amount} hint={Number(amount) ? tx(`You'd receive ${bdt(Number(amount) - fee)} after the ${st.config.commissionPct}% fee (record only)`, `${num(st.config.commissionPct)}% ফি বাদে ${bdt(Number(amount) - fee)} পাবেন (শুধু রেকর্ড)`) : undefined}><Input disabled={!open} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Field label={tx("Delivery (days)", "ডেলিভারি (দিন)")} required error={err.days}><Input disabled={!open} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          </div>
          <Field label={tx("What's included", "কী অন্তর্ভুক্ত")} required error={err.note}><Textarea disabled={!open} rows={5} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          {open ? <div className="flex justify-end gap-2">{mine && <Button variant="ghost" onClick={() => { st.patch("quotes", mine.id, { status: "withdrawn" }); audit("quote.withdraw", "quote", mine.id); toast.info(tx("Quote withdrawn", "কোটেশন প্রত্যাহার")); router.push("/app/sell/rfqs"); }}><Undo2 className="h-4 w-4" />{tx("Withdraw", "প্রত্যাহার")}</Button>}<Button loading={busy} onClick={send}><Send className="h-4 w-4" />{mine ? tx("Update quote", "কোটেশন হালনাগাদ") : tx("Send quote", "কোটেশন পাঠান")}</Button></div> : <p className="text-[13px] text-ink-500">{tx("This RFQ is closed.", "এই আরএফকিউ বন্ধ।")}</p>}
        </Card>
        <Card className="h-fit p-5"><p className="mb-2 text-[13.5px] text-ink-700">{r.description}</p><KeyValue cols={1} items={[{ k: tx("Buyer", "ক্রেতা"), v: st.users.find((u) => u.id === r.buyerId)?.name }, { k: tx("Budget", "বাজেট"), v: `${bdt(r.budgetMin)} – ${bdt(r.budgetMax)}` }, { k: tx("Closes", "বন্ধ"), v: date(r.deadline) }, { k: tx("District", "জেলা"), v: r.district }]} /></Card>
      </div>
    </div>
  );
}

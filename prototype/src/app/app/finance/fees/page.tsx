"use client";
import { useState } from "react";
import Link from "next/link";
import { Percent } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { proposeFee } from "@/services/billing";
import { isPaidOrder } from "@/services/metrics";

/** F-13 Fee schedule: commission and VAT settings; changes need a second approver (FR-PAY-006, BR-010, maker-checker). */
export default function Fees() {
  const { tx, num, bdt, rel } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const c = st.config;
  const [v, setV] = useState(c.commissionPct);
  const pend = c.pendingFeeChange;
  const gmv = st.orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount, 0);
  const can = role === "FIN" || role === "ADM";
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Fee schedule", "ফি তালিকা")} subtitle={tx("Platform commission on paid orders and tax settings.", "পরিশোধিত অর্ডারে প্ল্যাটফর্ম কমিশন ও কর সেটিং।")} />
      <SimNotice className="mb-4">{tx("10% is a sample within the Feasibility Study range (8–12%). The real rate is pending TBD-06 / AP-11. New rates apply to new orders only.", "১০% সম্ভাব্যতা সমীক্ষার সীমার (৮–১২%) নমুনা। আসল হার TBD-06 / AP-11-এর অপেক্ষায়। নতুন হার শুধু নতুন অর্ডারে প্রযোজ্য।")}</SimNotice>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5"><p className="text-[12.5px] text-ink-500">{tx("Commission (all categories)", "কমিশন (সব ক্যাটাগরি)")}</p><p className="mt-1 text-[30px] font-semibold">{num(c.commissionPct)}%</p></Card>
        <Card className="p-5"><p className="text-[12.5px] text-ink-500">{tx("VAT on subscriptions and programmes", "সাবস্ক্রিপশন ও কর্মসূচিতে ভ্যাট")}</p><p className="mt-1 text-[30px] font-semibold">{num(c.vatPct)}%</p><p className="text-[12px] text-ink-500">{tx("Sample; tax treatment needs advice", "নমুনা; কর বিষয়ে পরামর্শ দরকার")}</p></Card>
      </div>
      {pend ? (
        <Card className="mt-5 border-gold-300 bg-gold-50/50 p-5">
          <p className="font-semibold text-ink-900">{tx(`Proposed: ${pend.value}% (from ${c.commissionPct}%)`, `প্রস্তাবিত: ${num(pend.value)}% (${num(c.commissionPct)}% থেকে)`)}</p>
          <p className="text-[13px] text-ink-600">{tx(`By ${st.users.find((u) => u.id === pend.by)?.name} ${rel(pend.at)}. Waiting for a different approver.`, `${st.users.find((u) => u.id === pend.by)?.nameBn} ${rel(pend.at)}। অন্য অনুমোদনকারীর অপেক্ষায়।`)}</p>
          <Link href="/app/admin/approvals"><Button size="sm" variant="secondary" className="mt-3">{tx("Open approvals", "অনুমোদন খুলুন")}</Button></Link>
        </Card>
      ) : can && (
        <Card className="mt-5 p-5">
          <p className="font-semibold text-ink-900">{tx("Propose a new commission rate", "নতুন কমিশন হার প্রস্তাব")}</p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Field label={tx("New rate (%)", "নতুন হার (%)")} className="w-40"><Input type="number" min={0} max={30} step={0.5} value={v} onChange={(e) => setV(Number(e.target.value))} leading={<Percent className="h-4 w-4" />} /></Field>
            <Button disabled={v === c.commissionPct || v < 0 || v > 30} onClick={() => { proposeFee(v); toast.success(tx("Sent for second approval", "দ্বিতীয় অনুমোদনে পাঠানো হয়েছে")); }}>{tx("Propose change", "পরিবর্তন প্রস্তাব")}</Button>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-500">{tx(`Impact preview: on this period's paid GMV of ${bdt(gmv)}, commission would be ${bdt(Math.round((gmv * v) / 100))} instead of ${bdt(Math.round((gmv * c.commissionPct) / 100))}.`, `প্রভাব: এই সময়ের পরিশোধিত জিএমভি ${bdt(gmv)}-এ কমিশন হবে ${bdt(Math.round((gmv * v) / 100))}, বর্তমানে ${bdt(Math.round((gmv * c.commissionPct) / 100))}।`)}</p>
        </Card>
      )}
    </div>
  );
}

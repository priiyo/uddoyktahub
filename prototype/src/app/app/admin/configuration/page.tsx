"use client";
import { useState } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { updateConfig } from "@/services/admin";

/** X-06 Global configuration (FR-ADM-002, configurable rules). Fee changes go through finance maker-checker instead. */
export default function Configuration() {
  const { tx, num } = useI18n();
  const st = useApp();
  const [c, setC] = useState({ vatPct: st.config.vatPct, otpTtlSec: st.config.otpTtlSec, sessionMinutes: st.config.sessionMinutes, maxUploadMb: st.config.maxUploadMb, aiQuotaPerDay: st.config.aiQuotaPerDay, sellerResponseHours: st.config.sellerResponseHours ?? 48, disputeWindowDays: st.config.disputeWindowDays ?? 7, disputeReplyDays: st.config.disputeReplyDays ?? 3 });
  const DEF: Record<string, number> = { sellerResponseHours: 48, disputeWindowDays: 7, disputeReplyDays: 3 };
  const changed = Object.entries(c).filter(([k, v]) => (st.config[k as keyof typeof c] ?? DEF[k]) !== v);
  const errs = { otp: c.otpTtlSec < 60 || c.otpTtlSec > 900, ses: c.sessionMinutes < 5 || c.sessionMinutes > 240, up: c.maxUploadMb < 1 || c.maxUploadMb > 50, ai: c.aiQuotaPerDay < 0 || c.aiQuotaPerDay > 200, vat: c.vatPct < 0 || c.vatPct > 30, srh: !Number.isInteger(c.sellerResponseHours) || c.sellerResponseHours < 1 || c.sellerResponseHours > 240, dwd: !Number.isInteger(c.disputeWindowDays) || c.disputeWindowDays < 1 || c.disputeWindowDays > 90, drd: !Number.isInteger(c.disputeReplyDays) || c.disputeReplyDays < 1 || c.disputeReplyDays > 30 };
  const num_ = (k: keyof typeof c) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: Number(e.target.value) });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Configuration", "কনফিগারেশন")} subtitle={tx("Platform-wide settings. Every change is audited with before and after values.", "প্ল্যাটফর্মজুড়ে সেটিং। প্রতিটি পরিবর্তন আগের ও পরের মানসহ অডিট হয়।")} actions={<Button disabled={!changed.length || Object.values(errs).some(Boolean)} onClick={() => { updateConfig(c); toast.success(tx(`${changed.length} settings saved`, `${num(changed.length)}টি সেটিং সংরক্ষিত`)); }}><Save className="h-4 w-4" />{tx("Save changes", "পরিবর্তন সংরক্ষণ")}</Button>} />
      <SimNotice className="mb-4">{tx("Default values are blueprint working assumptions (NFR targets are TBD in the SRS).", "ডিফল্ট মানগুলো ব্লুপ্রিন্টের কার্যকর অনুমান (SRS-এ NFR লক্ষ্য TBD)।")}</SimNotice>
      <Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
        <Field label={tx("OTP validity (seconds)", "ওটিপির মেয়াদ (সেকেন্ড)")} error={errs.otp && tx("60–900", "৬০–৯০০")} hint={tx("FR-IAM-002", "FR-IAM-002")}><Input type="number" value={c.otpTtlSec} onChange={num_("otpTtlSec")} /></Field>
        <Field label={tx("Session timeout (minutes)", "সেশন টাইমআউট (মিনিট)")} error={errs.ses && tx("5–240", "৫–২৪০")}><Input type="number" value={c.sessionMinutes} onChange={num_("sessionMinutes")} /></Field>
        <Field label={tx("Max upload size (MB)", "সর্বোচ্চ আপলোড (এমবি)")} error={errs.up && tx("1–50", "১–৫০")}><Input type="number" value={c.maxUploadMb} onChange={num_("maxUploadMb")} /></Field>
        <Field label={tx("AI uses per user per day", "প্রতি ব্যবহারকারীর দৈনিক এআই ব্যবহার")} error={errs.ai && tx("0–200", "০–২০০")}><Input type="number" value={c.aiQuotaPerDay} onChange={num_("aiQuotaPerDay")} /></Field>
        <Field label={tx("VAT on subscriptions and programmes (%)", "সাবস্ক্রিপশন ও কর্মসূচিতে ভ্যাট (%)")} error={errs.vat && tx("0–30", "০–৩০")} hint={tx("Tax treatment needs advice", "কর বিষয়ে পরামর্শ দরকার")}><Input type="number" value={c.vatPct} onChange={num_("vatPct")} /></Field>
        <div className="rounded-lg bg-ink-50 p-3 text-[13px]"><p className="text-ink-600">{tx("Commission", "কমিশন")}: <b>{num(st.config.commissionPct)}%</b></p><p className="mt-1 text-[12px] text-ink-500">{tx("Changed only through finance with a second approver.", "শুধু ফাইন্যান্সে দ্বিতীয় অনুমোদনকারীর মাধ্যমে বদলায়।")}</p><Link href="/app/finance/fees" className="mt-1 inline-block text-[12.5px] font-medium text-brand-700 hover:underline">{tx("Fee schedule", "ফি তালিকা")}</Link></div>
      </Card>
      <Card className="mt-4 p-5">
        <p className="font-semibold text-ink-900">{tx("Order and dispute time limits", "অর্ডার ও বিরোধের সময়সীমা")}</p>
        <p className="mt-0.5 mb-4 text-[12.5px] text-ink-500">{tx("Values decided by the project owner on 08 Dec 2026: 48 hours, 7 days, 3 days.", "প্রকল্প মালিকের সিদ্ধান্ত (০৮ ডিসেম্বর ২০২৬): ৪৮ ঘণ্টা, ৭ দিন, ৩ দিন।")}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label={tx("Seller response window (hours)", "বিক্রেতার সাড়ার সময় (ঘণ্টা)")} error={errs.srh && tx("1–240", "১–২৪০")} hint="FR-ORD-007"><Input id="cfg-srh" type="number" value={c.sellerResponseHours} onChange={num_("sellerResponseHours")} /></Field>
          <Field label={tx("Dispute window after delivery (days)", "ডেলিভারির পর বিরোধের সময় (দিন)")} error={errs.dwd && tx("1–90", "১–৯০")} hint="FR-ORD-012"><Input id="cfg-dwd" type="number" value={c.disputeWindowDays} onChange={num_("disputeWindowDays")} /></Field>
          <Field label={tx("Seller reply to a dispute (days)", "বিরোধে বিক্রেতার উত্তর (দিন)")} error={errs.drd && tx("1–30", "১–৩০")} hint="UC-10"><Input id="cfg-drd" type="number" value={c.disputeReplyDays} onChange={num_("disputeReplyDays")} /></Field>
        </div>
      </Card>
      <Card className="mt-4 p-5 text-[13px]"><p className="font-semibold text-ink-900">{tx("Fixed by scope (not configurable)", "পরিসর অনুযায়ী স্থির (পরিবর্তনযোগ্য নয়)")}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-ink-600"><li>{tx("Currency BDT, time zone Asia/Dhaka", "মুদ্রা টাকা, সময় অঞ্চল এশিয়া/ঢাকা")}</li><li>{tx("No wallet, escrow, stored balance or payouts (BR-012, C-02)", "কোনো ওয়ালেট, এসক্রো, জমা ব্যালান্স বা পেআউট নেই (BR-012, C-02)")}</li><li>{tx("Orders become paid only on a verified provider callback (FR-PAY-003)", "শুধু যাচাইকৃত প্রোভাইডার কলব্যাকে অর্ডার পরিশোধিত হয় (FR-PAY-003)")}</li><li>{tx("AI output is advisory and never auto-publishes", "এআই আউটপুট শুধু পরামর্শ, কখনো নিজে প্রকাশ করে না")}</li></ul></Card>
    </div>
  );
}

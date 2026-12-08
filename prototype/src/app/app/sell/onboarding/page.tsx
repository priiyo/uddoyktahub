"use client";
import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, FileText, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { EntHero, Panel } from "@/components/ent/kit";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { FileDrop, type DroppedFile } from "@/components/shared/file-drop";
import { Stepper } from "@/components/shared/timeline";
import { StatusBadge } from "@/components/shared/status";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { sellerVerification, submitSellerVerification } from "@/services/seller";

/** M-01 Seller onboarding and verification (FR-MKT-001, BR-004). Documents are simulated; nothing leaves the browser. */
export default function SellerOnboarding() {
  const { tx, date, L } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<"individual" | "business">("individual");
  const [files, setFiles] = useState<DroppedFile[]>([]);
  const [payout, setPayout] = useState({ method: "bkash", account: "" });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const v = sellerVerification(user.id);
  const needed = kind === "business" ? 2 : 1;
  if (v && (v.status === "pending" || v.status === "approved")) {
    return (
      <div className="mx-auto max-w-4xl">
        <EntHero
          eyebrow={tx("Seller verification", "বিক্রেতা যাচাই")}
          title={v.status === "approved" ? tx("You are a verified seller", "আপনি যাচাইকৃত বিক্রেতা") : tx("Verification submitted", "যাচাই জমা হয়েছে")}
          sub={v.status === "approved" ? tx("Buyers see the verified badge on your listings and profile.", "ক্রেতারা আপনার লিস্টিং ও প্রোফাইলে যাচাইকৃত ব্যাজ দেখেন।") : tx(`Submitted ${date(v.submittedAt)}. Marketplace Ops reviews within 2 working days (DEMO target).`, `${date(v.submittedAt)} জমা। মার্কেটপ্লেস অপস ২ কর্মদিবসে পর্যালোচনা করে (ডেমো লক্ষ্য)।`)}
          actions={<Link href="/app/sell/listings"><Button variant="lime">{tx("Go to listings", "লিস্টিংয়ে যান")}</Button></Link>}
          art={
            <div className="card-bob mx-auto flex max-w-[300px] items-center gap-3 rounded-2xl bg-white p-4 text-ink-900 lg:mr-0">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-studio-600 text-[14px] font-semibold text-white">{user.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
              <div className="min-w-0"><p className="flex items-center gap-1 truncate text-[14px] font-semibold">{user.name}{v.status === "approved" && <BadgeCheck className="h-4 w-4 text-brand-600" />}</p><p className="text-[12px] text-ink-500">{v.status === "approved" ? tx("Verified seller", "যাচাইকৃত বিক্রেতা") : tx("Verification in review", "যাচাই পর্যালোচনায়")}</p></div>
            </div>
          }
        />
        <ApprovalTracker className="mb-5" state={v.status === "approved" ? "approved" : "waiting"} reviewer={tx("Marketplace ops", "মার্কেটপ্লেস অপস")} outcome={tx("Verified", "যাচাইকৃত")} submittedAt={v.submittedAt} decidedAt={v.decidedAt} decidedBy={v.reviewer} note={v.note}
          title={v.status === "approved" ? tx("Approved: verified badge is live", "অনুমোদিত: যাচাইকৃত ব্যাজ চালু") : tx("Waiting for ops approval", "অপস অনুমোদনের অপেক্ষায়")}
          body={v.status === "approved" ? tx("You can now publish listings.", "এখন লিস্টিং প্রকাশ করতে পারবেন।") : tx("You'll get a notification when it is decided.", "সিদ্ধান্ত হলে নোটিফিকেশন পাবেন।")} />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Panel icon="map" tone="#0f5c4d" title={tx("Where you are", "আপনি কোথায়")}>
            <ol className="space-y-3">
              {[[tx("Documents sent", "ডকুমেন্ট পাঠানো"), true], [tx("Reviewed by Marketplace Ops", "মার্কেটপ্লেস অপস পর্যালোচনা"), v.status === "approved"], [tx("Verified badge live", "যাচাইকৃত ব্যাজ চালু"), v.status === "approved"]].map(([l, on], i) => (
                <li key={i} className="flex items-center gap-3 text-[13.5px]"><span className={`flex h-7 w-7 items-center justify-center rounded-full ${on ? "bg-brand-600 text-white" : i === 1 ? "bg-white text-brand-700 ring-2 ring-brand-600" : "ring-1 ring-ink-200"}`}>{on ? <BadgeCheck className="h-4 w-4" /> : i + 1}</span><span className={on ? "text-ink-900" : "text-ink-500"}>{l as string}</span></li>
              ))}
            </ol>
            <div className="mt-4"><StatusBadge status={v.status} /></div>
          </Panel>
          <Panel icon="file" tone="#0f5c4d" title={tx("Documents", "ডকুমেন্ট")} delay={0.05}>
            <ul className="space-y-2">{v.docs.map((d) => <li key={d} className="flex items-center gap-2.5 rounded-xl bg-[#f3f7f4] px-3 py-2 text-[13px] text-ink-700"><FileText className="h-4 w-4 text-brand-700" />{d}<span className="ml-auto text-[11px] text-ink-400">DEMO</span></li>)}</ul>
          </Panel>
        </div>
      </div>
    );
  }
  const submit = async () => { setBusy(true); await submitSellerVerification(user.id, files.map((f) => f.name)); setBusy(false); toast.success(tx("Submitted for review", "পর্যালোচনায় জমা হয়েছে")); };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={tx("Become a verified seller", "যাচাইকৃত বিক্রেতা হোন")} subtitle={tx("Three short steps. Verification builds buyer trust and is required before your first listing goes live.", "তিনটি ছোট ধাপ। যাচাই ক্রেতার আস্থা বাড়ায় এবং প্রথম লিস্টিং প্রকাশের আগে প্রয়োজন।")} />
      {v?.status === "info_requested" && <ApprovalTracker className="mb-5" state="changes" reviewer={tx("Marketplace ops", "মার্কেটপ্লেস অপস")} submittedAt={v.submittedAt} decidedAt={v.decidedAt} decidedBy={v.reviewer} note={v.note} title={tx("Ops needs more information", "অপস আরও তথ্য চেয়েছে")} body={tx("Add what is asked below and submit again.", "নিচে চাওয়া তথ্য দিয়ে আবার জমা দিন।")} />}
      {v?.status === "rejected" && <ApprovalTracker className="mb-5" state="rejected" reviewer={tx("Marketplace ops", "মার্কেটপ্লেস অপস")} submittedAt={v.submittedAt} decidedAt={v.decidedAt} decidedBy={v.reviewer} note={v.note} title={tx("Previous request was declined", "আগের অনুরোধ নাকচ হয়েছে")} body={tx("You can apply again with clearer documents.", "আরও স্পষ্ট ডকুমেন্ট দিয়ে আবার আবেদন করতে পারেন।")} />}
      <Stepper steps={[tx("Seller type", "বিক্রেতার ধরন"), tx("Documents", "নথি"), tx("Payout details", "পেআউট তথ্য")]} current={step} onStep={(i) => i < step && setStep(i)} />
      <Card className="mt-5 p-5">
        {step === 0 && (
          <div className="space-y-3">
            {(["individual", "business"] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors ${kind === k ? "border-brand-600 bg-brand-50/60" : "border-line hover:bg-ink-50"}`} aria-pressed={kind === k}>
                <span className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${kind === k ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong"}`}>{kind === k && <Check className="h-3 w-3" />}</span>
                <span><b className="block text-[14px] text-ink-900">{k === "individual" ? tx("Individual / freelancer", "ব্যক্তি / ফ্রিল্যান্সার") : tx("Registered business", "নিবন্ধিত ব্যবসা")}</b><span className="text-[12.5px] text-ink-500">{k === "individual" ? tx("National ID needed.", "জাতীয় পরিচয়পত্র লাগবে।") : tx(`National ID and trade licence for ${org ? L(org.name) : "your organisation"}.`, `${org ? L(org.name) : "আপনার প্রতিষ্ঠান"}-এর জন্য জাতীয় পরিচয়পত্র ও ট্রেড লাইসেন্স।`)}</span></span>
              </button>
            ))}
            <div className="flex justify-end"><Button onClick={() => setStep(1)}>{tx("Continue", "এগিয়ে যান")}</Button></div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-[13px] text-ink-600">{kind === "business" ? tx("Upload your National ID and trade licence (at least 2 files).", "জাতীয় পরিচয়পত্র ও ট্রেড লাইসেন্স আপলোড করুন (অন্তত ২টি ফাইল)।") : tx("Upload your National ID (front and back in one file is fine).", "জাতীয় পরিচয়পত্র আপলোড করুন (সামনে ও পেছন এক ফাইলে চলবে)।")}</p>
            <SimNotice>{tx("DEMO: use any file. Only its name is kept; no real identity data is stored. Real NID checks are pending a provider decision.", "ডেমো: যেকোনো ফাইল দিন। শুধু নাম রাখা হয়; কোনো আসল পরিচয় তথ্য সংরক্ষণ হয় না। আসল এনআইডি যাচাই প্রোভাইডার সিদ্ধান্তের অপেক্ষায়।")}</SimNotice>
            <FileDrop onDone={(f) => setFiles((x) => [...x, f])} label={tx("Drop a document or browse", "নথি টেনে আনুন বা খুঁজুন")} />
            <ul className="space-y-1.5">{files.map((f, i) => <li key={i} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-[13px]"><FileText className="h-4 w-4 text-ink-400" /><span className="flex-1 truncate">{f.name}</span><span className="text-ink-400">{f.size}</span><button aria-label={tx("Remove", "সরান")} onClick={() => setFiles(files.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4 text-ink-400 hover:text-danger-600" /></button></li>)}</ul>
            <div className="flex justify-between"><Button variant="ghost" onClick={() => setStep(0)}>{tx("Back", "পেছনে")}</Button><Button disabled={files.length < needed} onClick={() => setStep(2)}>{tx("Continue", "এগিয়ে যান")}</Button></div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <SimNotice tone="info">{tx("Payouts are not part of this release (AP-02). We record where you would like to be paid for later; the platform holds no money for you.", "এই রিলিজে পেআউট নেই (AP-02)। পরে কোথায় টাকা নিতে চান তা শুধু লিখে রাখা হয়; প্ল্যাটফর্ম আপনার কোনো টাকা রাখে না।")}</SimNotice>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={tx("Preferred method", "পছন্দের মাধ্যম")}><Select value={payout.method} onChange={(e) => setPayout({ ...payout, method: e.target.value })}><option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="bank">{tx("Bank account", "ব্যাংক অ্যাকাউন্ট")}</option></Select></Field>
              <Field label={tx("Account (sample only)", "অ্যাকাউন্ট (শুধু নমুনা)")} hint={tx("Use a made-up value like DEMO-1234.", "DEMO-1234 এর মতো বানানো মান দিন।")}><Input value={payout.account} onChange={(e) => setPayout({ ...payout, account: e.target.value })} placeholder="DEMO-1234" /></Field>
            </div>
            <Checkbox checked={agree} onChange={setAgree} label={tx("I agree to the seller terms (v1.0, DEMO) and to keep orders and payments on UddoyktaHub.", "আমি বিক্রেতার শর্তাবলি (v1.0, ডেমো) মেনে নিচ্ছি এবং অর্ডার ও পেমেন্ট উদ্যোক্তাহাবেই রাখব।")} />
            <div className="flex justify-between"><Button variant="ghost" onClick={() => setStep(1)}>{tx("Back", "পেছনে")}</Button><Button disabled={!agree} loading={busy} onClick={submit}>{tx("Submit for verification", "যাচাইয়ের জন্য জমা দিন")}</Button></div>
          </div>
        )}
      </Card>
    </div>
  );
}

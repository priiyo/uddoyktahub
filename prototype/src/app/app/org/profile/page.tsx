"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BadgeCheck, Clock, FileCheck2, Save, ShieldAlert } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit, notify } from "@/services/core";
import { DISTRICTS } from "@/data/seed/people";
import { uid } from "@/lib/utils";

/** O-01 Organization profile & verification (FR-ORG-001/002). */
export default function OrgProfile() {
  const { tx, L, date } = useI18n();
  const { org, role } = useSession();
  const st = useApp();
  const [f, setF] = useState({ en: "", bn: "", district: "Dhaka", tradeLicense: "", tin: "" });
  const [docs, setDocs] = useState<string[]>([]);
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (org) setF({ en: org.name.en, bn: org.name.bn, district: org.district, tradeLicense: org.tradeLicense ?? "", tin: org.tin ?? "" }); }, [org]);
  if (!org) return <EmptyState title={tx("No organization selected", "কোনো প্রতিষ্ঠান নির্বাচিত নয়")} />;
  const ver = st.verifications.filter((v) => v.subjectType === "org" && v.subjectId === org.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  const personal = org.type === "personal";
  function save() {
    const e: Record<string, string> = {};
    if (f.en.trim().length < 2) e.en = tx("Required", "প্রয়োজন");
    if (f.tin && !/^\d{12}$/.test(f.tin)) e.tin = tx("e-TIN is 12 digits", "ই-টিআইএন ১২ অঙ্কের");
    setErr(e);
    if (Object.keys(e).length) return;
    st.patch("orgs", org!.id, { name: { en: f.en.trim(), bn: f.bn.trim() || f.en.trim() }, district: f.district, tradeLicense: f.tradeLicense || undefined, tin: f.tin || undefined });
    audit("org.update", "org", org!.id);
    toast.success(tx("Profile saved", "প্রোফাইল সংরক্ষিত"));
  }
  function submitVerification() {
    if (!f.tradeLicense) return setErr({ tradeLicense: tx("Trade licence number is required for verification", "যাচাইয়ের জন্য ট্রেড লাইসেন্স নম্বর প্রয়োজন") });
    if (docs.length === 0) return toast.error(tx("Upload at least one document", "অন্তত একটি ডকুমেন্ট আপলোড করুন"));
    save();
    const id = uid("vf");
    st.add("verifications", { id, subjectType: "org", subjectId: org!.id, docs, status: "pending", submittedAt: new Date().toISOString() });
    st.patch("orgs", org!.id, { verified: "pending" });
    audit("org.verification_submit", "org", org!.id);
    st.memberships.filter((m) => m.roles.includes("OPS")).forEach((m) => notify(m.userId, { en: "New organization verification", bn: "নতুন প্রতিষ্ঠান যাচাই" }, org!.name, "moderation", "/app/ops/verifications"));
    setDocs([]);
    toast.success(tx("Submitted for verification", "যাচাইয়ের জন্য জমা হয়েছে"), tx("Marketplace operations will review it.", "মার্কেটপ্লেস অপারেশনস পর্যালোচনা করবে।"));
  }
  const vIcon = { verified: BadgeCheck, pending: Clock, unverified: ShieldAlert, rejected: ShieldAlert }[org.verified];
  const VI = vIcon;
  return (
    <div>
      <PageHeader title={tx("Organization profile", "প্রতিষ্ঠানের প্রোফাইল")} subtitle={L(org.name)} actions={role !== "AUD" && <Button onClick={save}><Save className="h-4 w-4" />{tx("Save", "সংরক্ষণ")}</Button>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader title={tx("Details", "বিবরণ")} />
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <Field label={tx("Legal name (English)", "আইনি নাম (ইংরেজি)")} required error={err.en}><Input value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} /></Field>
            <Field label={tx("Name (Bangla)", "নাম (বাংলা)")}><Input lang="bn" value={f.bn} onChange={(e) => setF({ ...f, bn: e.target.value })} /></Field>
            <Field label={tx("Type", "ধরন")}><Input disabled value={org.type} /></Field>
            <Field label={tx("District", "জেলা")}><Select value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
            <Field label={tx("Trade licence no.", "ট্রেড লাইসেন্স নং")} error={err.tradeLicense} optional={personal ? tx("optional", "ঐচ্ছিক") : undefined}><Input value={f.tradeLicense} onChange={(e) => setF({ ...f, tradeLicense: e.target.value })} placeholder="TRAD/DNCC/012345/2026" /></Field>
            <Field label={tx("e-TIN", "ই-টিআইএন")} error={err.tin} optional={tx("optional", "ঐচ্ছিক")}><Input inputMode="numeric" value={f.tin} onChange={(e) => setF({ ...f, tin: e.target.value })} placeholder="123456789012" /></Field>
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-3"><motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={`flex h-10 w-10 items-center justify-center rounded-full ${org.verified === "verified" ? "bg-success-50 text-success-600" : org.verified === "pending" ? "bg-gold-50 text-gold-600" : "bg-danger-50 text-danger-600"}`}><VI className="h-5 w-5" /></motion.span><div><p className="text-[13px] text-ink-500">{tx("Verification", "যাচাই")}</p><StatusBadge status={org.verified} /></div></div>
            {ver && <p className="mt-3 text-[12.5px] text-ink-500">{tx("Last submitted", "সর্বশেষ জমা")} {date(ver.submittedAt)}{ver.note ? ` · ${ver.note}` : ""}</p>}
            {org.verified !== "verified" && org.verified !== "pending" && role !== "AUD" && (
              <div className="mt-4 space-y-3">
                <FileDrop compact label={tx("Trade licence / registration (PDF, JPG)", "ট্রেড লাইসেন্স / নিবন্ধন (PDF, JPG)")} onDone={(d) => setDocs([...docs, d.name])} />
                {docs.map((d) => <p key={d} className="flex items-center gap-1.5 text-[12.5px] text-ink-700"><FileCheck2 className="h-3.5 w-3.5 text-success-600" />{d}</p>)}
                <Button className="w-full" onClick={submitVerification}>{tx("Submit for verification", "যাচাইয়ের জন্য জমা")}</Button>
              </div>
            )}
          </Card>
          <SimNotice tone="info">{tx("Documents are simulated uploads with a simulated malware scan (SIM-15). No file leaves your browser.", "ডকুমেন্ট সিমুলেটেড আপলোড ও সিমুলেটেড ম্যালওয়্যার স্ক্যান (SIM-15)। কোনো ফাইল ব্রাউজারের বাইরে যায় না।")}</SimNotice>
        </div>
      </div>
    </div>
  );
}

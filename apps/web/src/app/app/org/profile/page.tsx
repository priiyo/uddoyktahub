"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BadgeCheck, Clock, FileCheck2, Save, ShieldAlert } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, Panel, Ring } from "@/components/ent/kit";
import Link from "next/link";
import { Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { StatusBadge } from "@/components/shared/status";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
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
  const filled = [f.en.trim(), f.bn.trim(), f.district, f.tradeLicense, f.tin, org.verified === "verified" ? "y" : ""];
  const strength = Math.round((filled.filter(Boolean).length / filled.length) * 100);
  const members = st.memberships.filter((m) => m.orgId === org.id);
  const orgOrders = st.orders.filter((o) => o.buyerOrgId === org.id);
  const vIcon = { verified: BadgeCheck, pending: Clock, unverified: ShieldAlert, rejected: ShieldAlert }[org.verified];
  const VI = vIcon;
  return (
    <div>
      <EntHero
        eyebrow={personal ? tx("Business profile", "ব্যবসার প্রোফাইল") : tx("Company profile", "কোম্পানি প্রোফাইল")}
        title={<span className="flex flex-wrap items-center gap-3">{L(org.name)}<StatusBadge status={org.verified} /></span>}
        sub={`${org.type} · ${org.district}${org.tradeLicense ? ` · ${org.tradeLicense}` : ""}`}
        actions={role !== "AUD" && <Button variant="lime" onClick={save}><Save className="h-4 w-4" />{tx("Save changes", "পরিবর্তন সংরক্ষণ")}</Button>}
        art={
          <div className="flex items-center justify-center gap-6 lg:justify-end">
            <div className="hidden space-y-2 sm:block">
              {[[tx("Submitted", "জমা"), !!ver || org.verified !== "unverified"], [tx("Under review", "পর্যালোচনায়"), org.verified === "pending" || org.verified === "verified"], [tx("Verified", "যাচাইকৃত"), org.verified === "verified"]].map(([l, on], i) => (
                <motion.p key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.12 }} className={`flex items-center gap-2 text-[12.5px] ${on ? "text-white/85" : "text-white/40"}`}><span className={`flex h-5 w-5 items-center justify-center rounded-full ${on ? "bg-lime-300 text-night-900" : "bg-white/10"}`}>{on ? <BadgeCheck className="h-3.5 w-3.5" /> : null}</span>{l as string}</motion.p>
              ))}
            </div>
            <Ring value={strength} size={120} stroke={10} color="#c8f169" track="rgba(255,255,255,0.1)"><div className="text-center"><p className="text-[26px] leading-none font-semibold tabular">{strength}%</p><p className="mt-1 text-[10.5px] text-white/55">{tx("profile", "প্রোফাইল")}</p></div></Ring>
          </div>
        }
      />
      {ver && (() => {
        const state = ver.status === "approved" ? "approved" : ver.status === "rejected" ? "rejected" : ver.status === "info_requested" ? "changes" : "waiting";
        return <ApprovalTracker className="mb-5" state={state} reviewer={tx("Marketplace ops", "মার্কেটপ্লেস অপস")} outcome={tx("Verified", "যাচাইকৃত")} submittedAt={ver.submittedAt} decidedAt={ver.decidedAt} decidedBy={ver.reviewer} note={ver.note}
          title={state === "approved" ? tx("Organization verified", "প্রতিষ্ঠান যাচাইকৃত") : state === "rejected" ? tx("Verification declined", "যাচাই নাকচ") : state === "changes" ? tx("Ops needs more information", "অপস আরও তথ্য চেয়েছে") : tx("Waiting for verification", "যাচাইয়ের অপেক্ষায়")}
          body={state === "approved" ? tx("The verified badge shows on quotes, invoices and your profile.", "কোটেশন, ইনভয়েস ও প্রোফাইলে যাচাইকৃত ব্যাজ দেখায়।") : state === "waiting" ? tx("Trade licence is locked until ops decides.", "অপস সিদ্ধান্ত না নেওয়া পর্যন্ত ট্রেড লাইসেন্স লক।") : tx("Upload clearer documents and submit again.", "আরও স্পষ্ট ডকুমেন্ট দিয়ে আবার জমা দিন।")} />;
      })()}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
        <Panel icon="file" tone="#0f5c4d" title={tx("Details", "বিবরণ")} sub={tx("Shown to sellers on quotes and invoices.", "কোটেশন ও ইনভয়েসে বিক্রেতারা দেখেন।")}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={tx("Legal name (English)", "আইনি নাম (ইংরেজি)")} required error={err.en}><Input value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} /></Field>
            <Field label={tx("Name (Bangla)", "নাম (বাংলা)")}><Input lang="bn" value={f.bn} onChange={(e) => setF({ ...f, bn: e.target.value })} /></Field>
            <Field label={tx("Type", "ধরন")}><Input disabled value={org.type} /></Field>
            <Field label={tx("District", "জেলা")}><Select value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
            <Field label={tx("Trade licence no.", "ট্রেড লাইসেন্স নং")} error={err.tradeLicense} optional={personal ? tx("optional", "ঐচ্ছিক") : undefined}><Input disabled={(org.verified === "pending" && ver?.status !== "info_requested") || org.verified === "verified"} value={f.tradeLicense} onChange={(e) => setF({ ...f, tradeLicense: e.target.value })} placeholder="TRAD/DNCC/012345/2026" /></Field>
            <Field label={tx("e-TIN", "ই-টিআইএন")} error={err.tin} optional={tx("optional", "ঐচ্ছিক")}><Input inputMode="numeric" value={f.tin} onChange={(e) => setF({ ...f, tin: e.target.value })} placeholder="123456789012" /></Field>
          </div>
        </Panel>
        <Panel icon="eye" tone="#0f5c4d" title={tx("At a glance", "এক নজরে")} delay={0.05} action={<Link href="/app/org/members" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Team", "টিম")}</Link>}>
          <div className="grid grid-cols-3 gap-3">
            {[[tx("Team members", "টিম সদস্য"), members.length], [tx("Orders placed", "দেওয়া অর্ডার"), orgOrders.length], [tx("Completed", "সম্পন্ন"), orgOrders.filter((o) => o.status === "completed").length]].map(([l, n], i) => (
              <div key={i} className="rounded-2xl bg-[#f3f7f4] p-3.5"><p className="text-[24px] leading-none font-semibold text-ink-900 tabular">{n as number}</p><p className="mt-1 text-[12px] text-ink-500">{l as string}</p></div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="flex -space-x-2">{members.slice(0, 6).map((m) => { const u = st.users.find((x) => x.id === m.userId); return <span key={m.userId} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-[11px] font-semibold text-white" title={u?.name}>{(u?.name ?? "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>; })}</span>
            <span className="text-[12.5px] text-ink-500"><Users className="mr-1 inline h-3.5 w-3.5" />{members.map((m) => m.roles.join("/")).slice(0, 3).join(" · ")}</span>
          </div>
        </Panel>
        </div>
        <div className="space-y-5">
          <Card className="rounded-[20px] p-5">
            <div className="flex items-center gap-3"><motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={`flex h-10 w-10 items-center justify-center rounded-full ${org.verified === "verified" ? "bg-success-50 text-success-600" : org.verified === "pending" ? "bg-gold-50 text-gold-600" : "bg-danger-50 text-danger-600"}`}><VI className="h-5 w-5" /></motion.span><div><p className="text-[13px] text-ink-500">{tx("Verification", "যাচাই")}</p><StatusBadge status={org.verified} /></div></div>
            {ver && <p className="mt-3 text-[12.5px] text-ink-500">{tx("Last submitted", "সর্বশেষ জমা")} {date(ver.submittedAt)}{ver.note ? ` · ${ver.note}` : ""}</p>}
            {((org.verified !== "verified" && org.verified !== "pending") || ver?.status === "info_requested") && role !== "AUD" && (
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

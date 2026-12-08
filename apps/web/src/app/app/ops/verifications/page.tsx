"use client";
import { useState } from "react";
import { Building2, Check, FileText, HelpCircle, User, X } from "lucide-react";
import { useApp } from "@/store";
import { syncOps, useServerSync } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { DecisionDialog } from "@/components/shared/decision-dialog";
import { toast } from "@/components/ui/toast";
import { decideVerification } from "@/services/ops";
import { isReadOnly } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { Verification } from "@/data/types";

/** X-01 Verification queue: organisations and sellers (FR-ORG-004, FR-MKT-001). */
export default function Verifications() {
  const { tx, L, rel, date } = useI18n();
  const { role } = useSession();
  const st = useApp();
  useServerSync(syncOps, []);
  const ro = isReadOnly(role);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [sel, setSel] = useState<string | null>(null);
  const [act, setAct] = useState<Verification["status"] | null>(null);
  const rows = st.verifications.filter((v) => (tab === "open" ? v.status === "pending" || v.status === "info_requested" : v.status === "approved" || v.status === "rejected")).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const v = rows.find((x) => x.id === sel) ?? rows[0];
  const subject = (x: Verification) => (x.subjectType === "org" ? L(st.orgs.find((o) => o.id === x.subjectId)?.name ?? { en: x.subjectId, bn: x.subjectId }) : st.users.find((u) => u.id === x.subjectId)?.name ?? x.subjectId);
  const org = v?.subjectType === "org" ? st.orgs.find((o) => o.id === v.subjectId) : undefined;
  const user = v?.subjectType !== "org" ? st.users.find((u) => u.id === v?.subjectId) : undefined;
  return (
    <div>
      <PageHeader title={tx("Verifications", "যাচাই")} subtitle={tx("Check documents, then approve, ask for more, or decline.", "নথি দেখে অনুমোদন, আরও তথ্য চাওয়া বা নাকচ করুন।")} />
      <SimNotice className="mb-4">{tx("Documents are file names only (DEMO). Real identity checks (NID, trade licence) need a provider decision.", "নথি শুধু ফাইলের নাম (ডেমো)। আসল পরিচয় যাচাই (এনআইডি, ট্রেড লাইসেন্স) প্রোভাইডার সিদ্ধান্তের অপেক্ষায়।")}</SimNotice>
      <Tabs id="ver" value={tab} onChange={(t) => { setTab(t); setSel(null); }} tabs={[{ value: "open", label: tx("To review", "পর্যালোচনা বাকি"), count: st.verifications.filter((x) => x.status === "pending" || x.status === "info_requested").length }, { value: "done", label: tx("Decided", "সিদ্ধান্ত হয়েছে") }]} />
      {rows.length === 0 ? <EmptyState title={tx("Queue is empty", "সারি খালি")} /> : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
          <ul className="space-y-2">{rows.map((x) => <li key={x.id}><button onClick={() => setSel(x.id)} className={cn("flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors", v?.id === x.id ? "border-brand-500 bg-brand-50/50" : "border-line bg-surface hover:bg-ink-50")}>{x.subjectType === "org" ? <Building2 className="h-4 w-4 text-ink-400" /> : <User className="h-4 w-4 text-ink-400" />}<span className="min-w-0 flex-1"><b className="block truncate text-[13.5px] font-medium text-ink-900">{subject(x)}</b><span className="text-[12px] text-ink-500">{x.subjectType === "org" ? tx("Organisation", "প্রতিষ্ঠান") : tx("Seller", "বিক্রেতা")} · {rel(x.submittedAt)}</span></span><StatusBadge status={x.status} /></button></li>)}</ul>
          {v && (
            <Card className="p-5">
              <div className="flex flex-wrap items-center gap-2"><p className="text-[17px] font-semibold text-ink-900">{subject(v)}</p><StatusBadge status={v.status} /></div>
              <div className="mt-4"><KeyValue items={[
                { k: tx("Type", "ধরন"), v: v.subjectType === "org" ? tx(`Organisation (${org?.type ?? ""})`, `প্রতিষ্ঠান (${org?.type ?? ""})`) : tx("Seller / service provider", "বিক্রেতা / সেবাদাতা") },
                { k: tx("Submitted", "জমা"), v: date(v.submittedAt) },
                { k: tx("District", "জেলা"), v: org?.district ?? user?.district ?? "—" },
                { k: tx("Trade licence / TIN", "ট্রেড লাইসেন্স / টিআইএন"), v: org ? `${org.tradeLicense ?? "—"} / ${org.tin ?? "—"}` : "—" },
                ...(v.reviewer ? [{ k: tx("Reviewer", "পর্যালোচক"), v: st.users.find((u) => u.id === v.reviewer)?.name ?? v.reviewer }] : []),
                ...(v.note ? [{ k: tx("Note", "নোট"), v: v.note }] : []),
              ]} /></div>
              <p className="mt-5 text-[12.5px] font-semibold text-ink-700">{tx("Documents", "নথি")}</p>
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{v.docs.map((d) => <li key={d} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-[13px]"><FileText className="h-4 w-4 text-ink-400" /><span className="flex-1 truncate">{d}</span><span className="rounded bg-success-50 px-1.5 text-[11px] text-success-700">{tx("scan clean", "স্ক্যান পরিষ্কার")}</span></li>)}</ul>
              <div className="mt-5 rounded-md bg-ink-50 p-3 text-[12.5px] text-ink-600"><b className="font-medium text-ink-800">{tx("Checklist: ", "চেকলিস্ট: ")}</b>{tx("name matches documents · licence not expired · no duplicate account · district matches profile", "নাম নথির সাথে মেলে · লাইসেন্সের মেয়াদ আছে · ডুপ্লিকেট অ্যাকাউন্ট নেই · জেলা প্রোফাইলের সাথে মেলে")}</div>
              {!ro && (v.status === "pending" || v.status === "info_requested") && (
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <Button variant="ghost" className="text-danger-600" onClick={() => setAct("rejected")}><X className="h-4 w-4" />{tx("Decline", "নাকচ")}</Button>
                  <Button variant="secondary" onClick={() => setAct("info_requested")}><HelpCircle className="h-4 w-4" />{tx("Ask for more", "আরও চাই")}</Button>
                  <Button onClick={() => setAct("approved")}><Check className="h-4 w-4" />{tx("Approve", "অনুমোদন")}</Button>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
      <DecisionDialog open={!!act} onClose={() => setAct(null)} requireNote={act !== "approved"} tone={act === "rejected" ? "danger" : "primary"}
        title={act === "approved" ? tx("Approve verification?", "যাচাই অনুমোদন?") : act === "rejected" ? tx("Decline verification?", "যাচাই নাকচ?") : tx("Ask for more information", "আরও তথ্য চান")}
        description={tx("The applicant is notified with your note.", "আবেদনকারীকে আপনার নোটসহ জানানো হবে।")}
        confirm={act === "approved" ? tx("Approve", "অনুমোদন") : act === "rejected" ? tx("Decline", "নাকচ") : tx("Send request", "অনুরোধ পাঠান")}
        onConfirm={(n) => { if (v && act) { decideVerification(v.id, act, n); toast.success(tx("Decision saved", "সিদ্ধান্ত সংরক্ষিত")); } setAct(null); setSel(null); }} />
    </div>
  );
}

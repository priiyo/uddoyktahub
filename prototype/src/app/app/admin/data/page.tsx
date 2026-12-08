"use client";
import { useState } from "react";
import { Database, Download, RotateCcw } from "lucide-react";
import { useApp, type Db } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { downloadText, toCsv } from "@/lib/download";

const ENTITIES: (keyof Db)[] = ["users", "orgs", "memberships", "courses", "programmes", "cohorts", "enrollments", "certificates", "studios", "offers", "listings", "rfqs", "quotes", "orders", "payments", "invoices", "refunds", "settlements", "subscriptions", "reviews", "disputes", "tickets", "audit"];

/** X-13 Data management: entity counts, CSV export per entity, full DEMO reset (FR-ADM-008). */
export default function DataAdmin() {
  const { tx, num } = useI18n();
  const st = useApp();
  const [reset, setReset] = useState(false);
  const exportCsv = (k: keyof Db) => {
    const rows = st[k] as unknown as Record<string, unknown>[];
    if (!Array.isArray(rows) || !rows.length) { toast.info(tx("Nothing to export", "রপ্তানির কিছু নেই")); return; }
    const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter((c) => c !== "pw");
    downloadText(`${String(k)}.csv`, toCsv([cols, ...rows.map((r) => cols.map((c) => { const v = r[c]; return typeof v === "object" && v !== null ? JSON.stringify(v) : (v as string | number) ?? ""; }))]));
    audit("data.export", "entity", String(k), { severity: "notice" });
  };
  return (
    <div>
      <PageHeader title={tx("Data", "ডেটা")} subtitle={tx("What the DEMO holds, with exports for review.", "ডেমোতে কী আছে, পর্যালোচনার জন্য রপ্তানিসহ।")} actions={<Button variant="secondary" className="text-danger-600" onClick={() => setReset(true)}><RotateCcw className="h-4 w-4" />{tx("Reset demo data", "ডেমো ডেটা রিসেট")}</Button>} />
      <SimNotice className="mb-4">{tx("All data is sample data stored in this browser. Password hashes are never exported. Production data management needs the retention policy (AP pending).", "সব ডেটা এই ব্রাউজারে রাখা নমুনা ডেটা। পাসওয়ার্ড হ্যাশ কখনো রপ্তানি হয় না। প্রোডাকশন ডেটা ব্যবস্থাপনায় সংরক্ষণ নীতিমালা দরকার (সিদ্ধান্ত বাকি)।")}</SimNotice>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{ENTITIES.map((k) => { const n = (st[k] as unknown[]).length; return (
        <Card key={String(k)} className="flex items-center gap-3 p-4"><Database className="h-4 w-4 text-ink-400" /><div className="flex-1"><p className="font-mono text-[13px] text-ink-900">{String(k)}</p><p className="text-[12px] text-ink-500">{tx(`${n} records`, `${num(n)}টি রেকর্ড`)}</p></div><Button size="sm" variant="ghost" onClick={() => exportCsv(k)} aria-label={tx(`Export ${String(k)}`, `${String(k)} রপ্তানি`)}><Download className="h-4 w-4" />CSV</Button></Card>); })}</div>
      <Dialog open={reset} onOpenChange={setReset} size="sm" title={tx("Reset all demo data?", "সব ডেমো ডেটা রিসেট করবেন?")} description={tx("Everything returns to the original sample data. You stay signed in.", "সবকিছু মূল নমুনা ডেটায় ফিরবে। আপনি সাইন ইন থাকবেন।")}
        footer={<><Button variant="ghost" onClick={() => setReset(false)}>{tx("Cancel", "বাতিল")}</Button><Button variant="danger" onClick={() => { st.resetDemo(); audit("data.reset", "demo", "all", { severity: "critical" }); setReset(false); toast.success(tx("Demo data reset", "ডেমো ডেটা রিসেট হয়েছে")); }}>{tx("Reset", "রিসেট")}</Button></>} />
    </div>
  );
}

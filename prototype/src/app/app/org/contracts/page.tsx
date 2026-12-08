"use client";
import { useState } from "react";
import { FileText, Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { toast } from "@/components/ui/toast";
import { audit, nextCode } from "@/services/core";
import { uid, daysFromNow } from "@/lib/utils";

/** O-04 Sponsor contracts (FR-ORG-004; FS: 12–15 institutional contracts in Y1 target). */
export default function OrgContracts() {
  const { tx, L, bdt, date } = useI18n();
  const { org, role } = useSession();
  const st = useApp();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", value: "", programmeId: "", file: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  if (!org) return null;
  const rows = st.contracts.filter((c) => c.orgId === org.id || role === "ADM");
  function add() {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 3) e.title = tx("Enter a title", "শিরোনাম লিখুন");
    if (!Number(f.value)) e.value = tx("Enter the contract value", "চুক্তির মূল্য লিখুন");
    setErr(e);
    if (Object.keys(e).length) return;
    const code = nextCode("CT-2026", st.contracts);
    st.add("contracts", { id: uid("ct"), code, orgId: org!.id, title: { en: f.title, bn: f.title }, counterparty: "eHut Limited", value: Number(f.value), startDate: daysFromNow(0), endDate: daysFromNow(365), status: "draft", file: f.file || undefined, programmeId: f.programmeId || undefined });
    audit("contract.create", "contract", code);
    toast.success(tx("Contract added as draft", "চুক্তি খসড়া হিসেবে যোগ হয়েছে"));
    setOpen(false); setF({ title: "", value: "", programmeId: "", file: "" });
  }
  return (
    <div>
      <PageHeader title={tx("Contracts", "চুক্তি")} subtitle={L(org.name)} actions={role === "INS" && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{tx("Add contract", "চুক্তি যোগ")}</Button>} />
      <DataTable rows={rows} search={(c) => `${c.code} ${c.title.en}`} exportName="contracts"
        columns={[
          { key: "c", header: tx("Code", "কোড"), cell: (c) => <span className="font-mono text-[12.5px]">{<Code v={c.code} />}</span> },
          { key: "t", header: tx("Contract", "চুক্তি"), cell: (c) => <span className="font-medium text-ink-900">{L(c.title)}{c.file && <span className="flex items-center gap-1 text-[11.5px] font-normal text-ink-400"><FileText className="h-3 w-3" />{c.file}</span>}</span> },
          { key: "v", header: tx("Value (sample)", "মূল্য (নমুনা)"), cell: (c) => bdt(c.value), sort: (c) => c.value, align: "right" },
          { key: "d", header: tx("Term", "মেয়াদ"), cell: (c) => `${date(c.startDate)} – ${date(c.endDate)}`, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (c) => <StatusBadge status={c.status} /> },
        ]} />
      <Dialog open={open} onOpenChange={setOpen} title={tx("Add contract", "চুক্তি যোগ")} footer={<Button onClick={add}>{tx("Save draft", "খসড়া সংরক্ষণ")}</Button>}>
        <div className="space-y-4">
          <Field label={tx("Title", "শিরোনাম")} required error={err.title}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label={tx("Value (BDT)", "মূল্য (টাকা)")} required error={err.value}><Input inputMode="numeric" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>
          <Field label={tx("Linked programme", "সংযুক্ত কর্মসূচি")}><Select value={f.programmeId} onChange={(e) => setF({ ...f, programmeId: e.target.value })}><option value="">—</option>{st.programmes.filter((p) => p.orgId === org.id).map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}</Select></Field>
          <Field label={tx("Signed copy", "স্বাক্ষরিত কপি")} optional={tx("optional", "ঐচ্ছিক")}>{f.file ? <p className="text-[13px]">📎 {f.file}</p> : <FileDrop compact onDone={(d) => setF({ ...f, file: d.name })} />}</Field>
        </div>
      </Dialog>
    </div>
  );
}

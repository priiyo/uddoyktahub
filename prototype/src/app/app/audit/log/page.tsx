"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { downloadText, toCsv } from "@/lib/download";
import { ROLES } from "@/lib/rbac";
import type { AuditEvent, RoleCode } from "@/data/types";

const SEV_TONE = { info: "neutral", notice: "info", warning: "warning", critical: "danger" } as const;

/** X-10 Audit log (FR-ADM-005, FR-GOV-001): append-only, filterable, exports need a reason and are themselves audited (FR-GOV-005). */
export default function AuditLog() {
  const { tx, L, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState("");
  const [sel, setSel] = useState<AuditEvent | null>(null);
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? (id === "SYSTEM" ? tx("System", "সিস্টেম") : id);
  const doExport = () => {
    const cols = ["at", "actorId", "role", "action", "entity", "entityId", "orgId", "severity", "ip", "detail"] as const;
    downloadText("audit-log-DEMO.csv", toCsv([[`# DEMO export by ${user?.name ?? "?"} at ${new Date().toISOString()} – reason: ${why}`], [...cols], ...st.audit.map((e) => cols.map((c) => (e[c] as string) ?? ""))]));
    audit("audit.export", "audit_log", "all", { severity: "notice", detail: `Reason: ${why}` });
    toast.success(tx("Exported. The export itself is now in the log.", "রপ্তানি হয়েছে। রপ্তানিটিও এখন লগে আছে।"));
    setOpen(false); setWhy("");
  };
  return (
    <div>
      <PageHeader title={tx("Audit log", "অডিট লগ")} subtitle={tx("Append-only record of sensitive actions. Nobody can edit or delete entries here.", "সংবেদনশীল কাজের শুধু-সংযোজনযোগ্য রেকর্ড। এখানে কেউ এন্ট্রি বদলাতে বা মুছতে পারে না।")} actions={<Button variant="secondary" onClick={() => setOpen(true)}><Download className="h-4 w-4" />{tx("Export with reason", "কারণসহ রপ্তানি")}</Button>} />
      <SimNotice className="mb-4">{tx("Sample events plus everything you do in this demo. IP addresses are masked samples.", "নমুনা ইভেন্ট এবং এই ডেমোতে আপনার সব কাজ। আইপি ঠিকানাগুলো আড়াল করা নমুনা।")}</SimNotice>
      <DataTable rows={st.audit} pageSize={15} initialSort={{ key: "t", dir: "desc" }} onRowClick={setSel} search={(e) => `${e.action} ${e.entity} ${e.entityId} ${name(e.actorId)} ${e.detail ?? ""}`}
        filters={[
          { key: "sev", label: tx("Severity", "তীব্রতা"), options: ["info", "notice", "warning", "critical"].map((v) => ({ value: v, label: v })), test: (e, v) => e.severity === v },
          { key: "role", label: tx("Role", "ভূমিকা"), options: [...(Object.keys(ROLES) as RoleCode[]).map((r) => ({ value: r, label: L(ROLES[r].short) })), { value: "SYSTEM", label: tx("System", "সিস্টেম") }], test: (e, v) => e.role === v },
        ]}
        columns={[
          { key: "t", header: tx("When", "কখন"), cell: (e) => <span className="tabular text-[12.5px]">{dateTime(e.at)}</span>, sort: (e) => e.at },
          { key: "w", header: tx("Who", "কে"), cell: (e) => <span><b className="block font-medium text-ink-900">{name(e.actorId)}</b><span className="text-[11.5px] text-ink-400">{e.role === "SYSTEM" ? "SYSTEM" : L(ROLES[e.role].short)}</span></span> },
          { key: "a", header: tx("Action", "কাজ"), cell: (e) => <code className="rounded bg-ink-50 px-1.5 py-0.5 text-[12px] text-ink-800">{e.action}</code> },
          { key: "e", header: tx("Record", "রেকর্ড"), cell: (e) => <span className="font-mono text-[12px] text-ink-500">{e.entity}/{e.entityId}</span>, hideOnMobile: true },
          { key: "s", header: tx("Severity", "তীব্রতা"), cell: (e) => <Badge tone={SEV_TONE[e.severity]}>{e.severity}</Badge> },
        ]} />
      <Dialog open={!!sel} onOpenChange={(v) => !v && setSel(null)} title={sel?.action ?? ""} description={sel ? dateTime(sel.at) : undefined}>
        {sel && <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-[13px]">
          {([[tx("Actor", "কর্তা"), `${name(sel.actorId)} (${sel.role})`], [tx("Record", "রেকর্ড"), `${sel.entity}/${sel.entityId}`], [tx("Organisation", "প্রতিষ্ঠান"), sel.orgId ?? "—"], [tx("Severity", "তীব্রতা"), sel.severity], ["IP", sel.ip], [tx("Detail", "বিস্তারিত"), sel.detail ?? "—"]] as const).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-500">{k}</dt><dd className="break-words text-ink-900">{v}</dd></div>)}
        </dl>}
      </Dialog>
      <Dialog open={open} onOpenChange={setOpen} size="sm" title={tx("Export the audit log", "অডিট লগ রপ্তানি")} description={tx("Exports are recorded and repeated exports raise an alert (FR-GOV-005).", "রপ্তানি রেকর্ড করা হয় এবং বারবার রপ্তানিতে সতর্কতা ওঠে (FR-GOV-005)।")}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={why.trim().length < 5} onClick={doExport}>{tx("Export CSV", "CSV রপ্তানি")}</Button></>}>
        <Field label={tx("Reason for export", "রপ্তানির কারণ")} required><Textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
      </Dialog>
    </div>
  );
}

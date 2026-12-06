"use client";
import { useState } from "react";
import { AlertTriangle, DatabaseBackup, Plus, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { backups, deployments, incidentsSeed, type Incident } from "@/data/seed/devops";

/** X-20 DevOps console (UI only, status C): deployments, backups, incidents. SRS §9.3/§9.4/§13.2 and NFR-DR-001…003 describe these without FRs. */
export default function DevopsConsole() {
  const { tx, dateTime, rel, dec } = useI18n();
  const [tab, setTab] = useState<"deploy" | "backup" | "incident">("deploy");
  const [incidents, setIncidents] = useState<Incident[]>(incidentsSeed);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", severity: "SEV3" as Incident["severity"], service: "web", note: "" });
  const create = () => {
    const code = `INC-2026-${String(8 + incidents.length - 2).padStart(3, "0")}`;
    setIncidents([{ id: `inc_${Date.now()}`, code, title: form.title, severity: form.severity, status: "open", openedAt: new Date().toISOString(), service: form.service, note: form.note }, ...incidents]);
    audit("incident.open", "incident", code, { severity: form.severity === "SEV1" ? "critical" : "warning", detail: form.title });
    toast.success(tx(`${code} opened (DEMO)`, `${code} খোলা হয়েছে (ডেমো)`));
    setOpen(false); setForm({ title: "", severity: "SEV3", service: "web", note: "" });
  };
  const advance = (i: Incident) => {
    const next = i.status === "open" ? "mitigated" : "resolved";
    setIncidents(incidents.map((x) => (x.id === i.id ? { ...x, status: next } : x)));
    audit(`incident.${next}`, "incident", i.code, { severity: "notice" });
  };
  return (
    <div>
      <PageHeader title={tx("DevOps console", "ডেভঅপস কনসোল")} subtitle={tx("Deployments, backups and incidents. Nothing here touches real infrastructure.", "ডিপ্লয়মেন্ট, ব্যাকআপ ও ইনসিডেন্ট। এখানকার কিছুই আসল অবকাঠামোতে হাত দেয় না।")} actions={<span className="flex items-center gap-2"><StatusTag status="C" /><Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{tx("Open incident", "ইনসিডেন্ট খুলুন")}</Button></span>} />
      <SimNotice className="mb-4">{tx("UI only (status C). The SRS describes environments, CI/CD, monitoring and backups in §9.3, §9.4, §13.2 and NFR-DR-001…003 but has no functional requirement for a console. Incidents you open live only on this page until reload.", "শুধু ইন্টারফেস (স্ট্যাটাস C)। SRS §৯.৩, §৯.৪, §১৩.২ ও NFR-DR-001…003-এ পরিবেশ, CI/CD, পর্যবেক্ষণ ও ব্যাকআপের বর্ণনা আছে, কিন্তু কনসোলের কোনো কার্যকরী চাহিদা নেই। আপনি যে ইনসিডেন্ট খুলবেন তা রিলোড পর্যন্ত শুধু এই পাতায় থাকবে।")}</SimNotice>
      <Tabs id="dv" value={tab} onChange={setTab} tabs={[{ value: "deploy", label: tx("Deployments", "ডিপ্লয়মেন্ট"), count: deployments.length }, { value: "backup", label: tx("Backups", "ব্যাকআপ"), count: backups.length }, { value: "incident", label: tx("Incidents", "ইনসিডেন্ট"), count: incidents.filter((i) => i.status !== "resolved").length }]} />
      <div className="mt-4">
        {tab === "deploy" && <DataTable rows={deployments} exportName="deployments" columns={[
          { key: "v", header: tx("Version", "ভার্সন"), cell: (d) => <span className="flex items-center gap-2"><Rocket className="h-3.5 w-3.5 text-ink-400" /><b className="font-mono text-[12.5px] font-medium text-ink-900">{d.version}</b></span> },
          { key: "e", header: tx("Environment", "পরিবেশ"), cell: (d) => <Badge tone={d.env === "production" ? "brand" : "neutral"}>{d.env}</Badge> },
          { key: "n", header: tx("Change", "পরিবর্তন"), cell: (d) => d.note, hideOnMobile: true },
          { key: "t", header: tx("When", "কখন"), cell: (d) => rel(d.at), sort: (d) => d.at, hideOnMobile: true },
          { key: "s", header: tx("Result", "ফলাফল"), cell: (d) => <StatusBadge status={d.status} /> },
        ]} />}
        {tab === "backup" && <DataTable rows={backups} columns={[
          { key: "k", header: tx("Backup", "ব্যাকআপ"), cell: (b) => <span className="flex items-center gap-2"><DatabaseBackup className="h-3.5 w-3.5 text-ink-400" />{b.kind === "database" ? tx("Database snapshot", "ডেটাবেস স্ন্যাপশট") : tx("File storage", "ফাইল স্টোরেজ")}</span> },
          { key: "t", header: tx("Taken", "নেওয়া হয়েছে"), cell: (b) => dateTime(b.at), sort: (b) => b.at },
          { key: "z", header: tx("Size", "আকার"), cell: (b) => `${dec(b.sizeGb, 1)} GB`, hideOnMobile: true },
          { key: "r", header: tx("Restore tested", "রিস্টোর পরীক্ষিত"), cell: (b) => (b.restoreTested ? tx("Yes", "হ্যাঁ") : tx("No", "না")), hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (b) => <StatusBadge status={b.status === "ok" ? "succeeded" : "failed"} /> },
          { key: "a", header: "", cell: (b) => <Button size="sm" variant="ghost" onClick={() => { audit("backup.restore_test", "backup", b.id, { severity: "notice", detail: "Simulated restore test" }); toast.info(tx("Restore test simulated. RPO/RTO targets are TBD in the SRS.", "রিস্টোর পরীক্ষা সিমুলেট হয়েছে। RPO/RTO লক্ষ্য SRS-এ এখনো ঠিক হয়নি।")); }}>{tx("Test restore", "রিস্টোর পরীক্ষা")}</Button> },
        ]} />}
        {tab === "incident" && <DataTable rows={incidents} empty={{ title: tx("No incidents", "কোনো ইনসিডেন্ট নেই") }} columns={[
          { key: "c", header: tx("Incident", "ইনসিডেন্ট"), cell: (i) => <span><b className="block font-medium text-ink-900">{i.title}</b><span className="font-mono text-[11.5px] text-ink-400">{i.code} · {i.service}</span></span> },
          { key: "v", header: tx("Severity", "তীব্রতা"), cell: (i) => <Badge tone={i.severity === "SEV1" ? "danger" : i.severity === "SEV2" ? "warning" : "neutral"}><AlertTriangle className="h-3 w-3" />{i.severity}</Badge> },
          { key: "t", header: tx("Opened", "খোলা হয়েছে"), cell: (i) => rel(i.openedAt), sort: (i) => i.openedAt, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (i) => <StatusBadge status={i.status} /> },
          { key: "a", header: "", cell: (i) => (i.status === "resolved" ? null : <Button size="sm" variant="ghost" onClick={() => advance(i)}>{i.status === "open" ? tx("Mark mitigated", "প্রশমিত চিহ্নিত") : tx("Resolve", "সমাধান")}</Button>) },
        ]} />}
      </div>
      <Dialog open={open} onOpenChange={setOpen} title={tx("Open an incident (DEMO)", "ইনসিডেন্ট খুলুন (ডেমো)")}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={form.title.trim().length < 4} onClick={create}>{tx("Open incident", "ইনসিডেন্ট খুলুন")}</Button></>}>
        <div className="space-y-3">
          <Field label={tx("What is happening?", "কী ঘটছে?")} required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tx("Severity", "তীব্রতা")}><Select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Incident["severity"] })}><option>SEV1</option><option>SEV2</option><option>SEV3</option></Select></Field>
            <Field label={tx("Service", "সেবা")}><Select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>{["web", "api", "psp", "sms", "email", "storage", "ai"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
          </div>
          <Field label={tx("Notes", "নোট")} optional={tx("optional", "ঐচ্ছিক")}><Textarea rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        </div>
      </Dialog>
    </div>
  );
}

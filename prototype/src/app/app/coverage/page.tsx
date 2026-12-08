"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleDashed, Layers, ListChecks, MonitorSmartphone, Scale } from "lucide-react";
import { useI18n } from "@/i18n";
import { Lock } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { allowedRoles } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { DASHBOARDS, DASH_ADDITIONS, dashName } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { APPROVALS, REQS, ROUTE_COUNT, SCREENS, statusLetter, type Approval, type Req, type Screen } from "@/components/coverage/trace";

const LETTERS = ["A", "B", "C", "D", "E"] as const;

/** Prototype coverage: SRS requirements, the 20 dashboards (91 App F functions + 3 blueprint additions), screens and open decisions. */
export default function Coverage() {
  const { tx, num, lang } = useI18n();
  const [tab, setTab] = useState<"dash" | "req" | "screens" | "ap">("dash");
  const { contexts } = useSession();
  /** Only link to pages one of my workspaces can open; others show a lock instead of a dead end. */
  const open = (route: string) => { const a = allowedRoles(route); return a === "any" || contexts.some((c) => a.includes(c.role)); };
  const fnCount = DASHBOARDS.reduce((a, d) => a + d.functions.length, 0);
  const byStatus = (list: { s: string }[]) => LETTERS.map((l) => list.filter((x) => x.s === l).length);
  const fnStatus = byStatus(DASHBOARDS.flatMap((d) => d.functions.map((f) => ({ s: f.status }))));
  const reqStatus = byStatus(REQS.map((r) => ({ s: statusLetter(r.status) })));
  const pr = (p: string) => REQS.filter((r) => r.priority === p).length;
  const built = SCREENS.filter((s) => s.built !== "missing").length;
  const legend = { A: tx("Interactive", "ইন্টারঅ্যাকটিভ"), B: tx("Simulated (DEMO)", "সিমুলেটেড (ডেমো)"), C: tx("UI / architecture only", "শুধু ইন্টারফেস / স্থাপত্য"), D: tx("Deferred", "পিছিয়ে রাখা"), E: tx("Needs decision", "সিদ্ধান্ত দরকার") };
  return (
    <div>
      <PageHeader title={tx("Prototype coverage", "প্রোটোটাইপ কভারেজ")} subtitle={tx("What this prototype covers, how, and what is still open. Priorities (P0/P1/P2) come from the SRS; statuses (A–E) describe the prototype only.", "এই প্রোটোটাইপ কী কভার করে, কীভাবে, আর কী বাকি। অগ্রাধিকার (P0/P1/P2) SRS থেকে; স্ট্যাটাস (A–E) শুধু প্রোটোটাইপ বোঝায়।")} />
      <SimNotice className="mb-4">{tx("This page does not claim SRS compliance. Statuses are the blueprint plan checked against what was built; the written test report lists what was actually exercised. The SRS itself is not yet approved.", "এই পাতা SRS সম্মতির দাবি করে না। স্ট্যাটাসগুলো ব্লুপ্রিন্ট পরিকল্পনা, যা তৈরি হয়েছে তার সাথে মেলানো; লিখিত টেস্ট রিপোর্টে আসলে কী পরীক্ষা হয়েছে তা আছে। SRS নিজেও এখনো অনুমোদিত নয়।")}</SimNotice>
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Dashboard functions", "ড্যাশবোর্ড ফাংশন")} value={fnCount + DASH_ADDITIONS.length} format={(n) => `${num(n)}`} hint={tx(`${fnCount} from App F + ${DASH_ADDITIONS.length} blueprint additions`, `পরিশিষ্ট F থেকে ${num(fnCount)} + ${num(DASH_ADDITIONS.length)}টি ব্লুপ্রিন্ট সংযোজন`)} icon={<Layers />} />
        <StatCard label={tx("SRS items traced", "ট্রেস করা SRS আইটেম")} value={REQS.length} format={num} hint={`P0 ${num(pr("P0"))} · P1 ${num(pr("P1"))} · P2 ${num(pr("P2"))} · BR ${num(pr("—"))}`} icon={<ListChecks />} tone="#2563a8" />
        <StatCard label={tx("Blueprint screens with a page", "পেজসহ ব্লুপ্রিন্ট স্ক্রিন")} value={built} format={(n) => `${num(n)}/${num(SCREENS.length)}`} hint={tx(`${ROUTE_COUNT} routes in the app`, `অ্যাপে ${num(ROUTE_COUNT)}টি রুট`)} icon={<MonitorSmartphone />} tone="#1d7a65" />
        <StatCard label={tx("Decisions still open", "এখনো খোলা সিদ্ধান্ত")} value={APPROVALS.filter((a) => a.id !== "AP-20").length} format={(n) => `${num(n)}/${num(APPROVALS.length)}`} icon={<Scale />} tone="#9a5b00" />
      </Stagger>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        {[{ t: tx("Dashboard functions by status", "স্ট্যাটাস অনুযায়ী ড্যাশবোর্ড ফাংশন"), v: fnStatus, total: fnCount, note: tx("91 App F functions only; the 3 additions are listed separately below.", "শুধু পরিশিষ্ট F-এর ৯১টি ফাংশন; ৩টি সংযোজন নিচে আলাদা দেখানো।") }, { t: tx("SRS items by status", "স্ট্যাটাস অনুযায়ী SRS আইটেম"), v: reqStatus, total: REQS.length, note: tx("FRs, business rules and NFRs from the traceability matrix.", "ট্রেসেবিলিটি ম্যাট্রিক্সের FR, ব্যবসায়িক নিয়ম ও NFR।") }].map((c) => (
          <Card key={c.t} className="p-5">
            <p className="font-semibold text-ink-900">{c.t}</p><p className="text-[12px] text-ink-500">{c.note}</p>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-ink-100">{c.v.map((n, i) => n ? <div key={i} title={`${LETTERS[i]}: ${n}`} style={{ width: `${(n / c.total) * 100}%`, background: ["#1d7a65", "#d9a441", "#6b7c93", "#a3b1c2", "#b42318"][i] }} /> : null)}</div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] sm:grid-cols-3">{c.v.map((n, i) => <li key={i} className="flex items-center gap-1.5"><StatusTag status={LETTERS[i]} /><span className="tabular text-ink-700">{num(n)}</span></li>)}</ul>
          </Card>
        ))}
      </div>
      <div className="mt-6"><Tabs id="cov" value={tab} onChange={setTab} tabs={[{ value: "dash", label: tx("20 dashboards", "২০টি ড্যাশবোর্ড") }, { value: "req", label: tx("SRS items", "SRS আইটেম"), count: REQS.length }, { value: "screens", label: tx("Screens", "স্ক্রিন"), count: SCREENS.length }, { value: "ap", label: tx("Decisions", "সিদ্ধান্ত"), count: APPROVALS.length }]} /></div>
      <div className="mt-4">
        {tab === "dash" && <div className="space-y-3">
          {DASHBOARDS.map((d) => (
            <Card key={d.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-ink-900 px-1.5 py-px text-[11px] font-bold text-white tabular">{d.id}</span>
                {open(d.route) ? <Link href={d.route} className="font-semibold text-ink-900 hover:text-brand-700 hover:underline">{dashName(d.id, lang)}</Link> : <span className="font-semibold text-ink-900" title={tx("Open it from a role that has this dashboard", "যে রোলের এই ড্যাশবোর্ড আছে সেখান থেকে খুলুন")}>{dashName(d.id, lang)} <Lock className="inline h-3 w-3 text-ink-400" /></span>}
                <span className="text-[12px] text-ink-400">{d.route}</span>
              </div>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[12.5px] md:grid-cols-2">
                {d.functions.map((f) => <li key={f.name} className="flex items-start gap-2"><StatusTag status={f.status} /><span className="text-ink-700">{f.name}<span className="text-ink-400"> · {f.refs}</span></span></li>)}
                {DASH_ADDITIONS.filter((a) => a.dashboard === d.id).map((a) => <li key={a.name} className="flex items-start gap-2 rounded bg-gold-50 px-1.5 py-0.5"><StatusTag status={a.status} /><span className="text-ink-700">{a.name} <Badge tone="gold">{tx("Blueprint addition, not SRS", "ব্লুপ্রিন্ট সংযোজন, SRS নয়")}</Badge></span></li>)}
              </ul>
            </Card>
          ))}
        </div>}
        {tab === "req" && <DataTable<Req & { id: string }> rows={REQS} pageSize={15} exportName="srs-coverage" search={(r) => `${r.id} ${r.text} ${r.module} ${r.screen}`}
          filters={[
            { key: "p", label: tx("Priority", "অগ্রাধিকার"), options: ["P0", "P1", "P2", "—"].map((v) => ({ value: v, label: v === "—" ? tx("Business rule / NFR", "ব্যবসায়িক নিয়ম / NFR") : v })), test: (r, v) => r.priority === v },
            { key: "s", label: tx("Status", "স্ট্যাটাস"), options: LETTERS.map((l) => ({ value: l, label: `${l} – ${legend[l]}` })), test: (r, v) => statusLetter(r.status) === v },
            { key: "m", label: tx("Module", "মডিউল"), options: Array.from(new Set(REQS.map((r) => r.module.split(" / ")[0]))).map((m) => ({ value: m, label: m })), test: (r, v) => r.module.startsWith(v) },
          ]}
          columns={[
            { key: "id", header: "ID", cell: (r) => <span className="font-mono text-[12px] font-medium text-ink-900">{r.id}</span>, sort: (r) => r.id },
            { key: "p", header: tx("Priority", "অগ্রাধিকার"), cell: (r) => <Badge tone={r.priority === "P0" ? "dark" : "outline"}>{r.priority}</Badge> },
            { key: "t", header: tx("Requirement (SRS text)", "চাহিদা (SRS পাঠ)"), cell: (r) => <span className="block max-w-xl text-[12.5px] text-ink-700">{r.text}<span className="mt-0.5 block text-[11px] text-ink-400">§{r.section} p.{r.page} · {r.module}</span></span> },
            { key: "sc", header: tx("Where", "কোথায়"), cell: (r) => <span className="text-[12px] text-ink-500">{r.screen}</span>, hideOnMobile: true },
            { key: "s", header: tx("Status", "স্ট্যাটাস"), cell: (r) => <StatusTag status={statusLetter(r.status)} />, sort: (r) => r.status },
          ]} />}
        {tab === "screens" && <DataTable<Screen> rows={SCREENS} pageSize={20} search={(s) => `${s.code} ${s.route} ${s.workspace}`}
          filters={[{ key: "b", label: tx("Build", "তৈরি"), options: [{ value: "page", label: tx("Page exists", "পেজ আছে") }, { value: "embedded", label: tx("Dialog / layout part", "ডায়ালগ / লেআউট অংশ") }, { value: "missing", label: tx("Not built", "তৈরি হয়নি") }], test: (s, v) => s.built === v }]}
          columns={[
            { key: "c", header: tx("Code", "কোড"), cell: (s) => <span className="font-mono text-[12px] font-medium">{s.code}</span>, sort: (s) => s.code },
            { key: "r", header: tx("Route", "রুট"), cell: (s) => (s.built === "page" && !s.route.includes("[") && open(s.route) ? <Link href={s.route} className="font-mono text-[12px] text-brand-700 hover:underline">{s.route}</Link> : <span className="font-mono text-[12px] text-ink-600">{s.route}</span>) },
            { key: "w", header: tx("Workspace", "ওয়ার্কস্পেস"), cell: (s) => s.workspace, hideOnMobile: true },
            { key: "b", header: tx("Build", "তৈরি"), cell: (s) => (s.built === "missing" ? <span className="inline-flex items-center gap-1 text-[12px] text-danger-600"><CircleDashed className="h-3.5 w-3.5" />{tx("Not built", "তৈরি হয়নি")}</span> : <span className="inline-flex items-center gap-1 text-[12px] text-success-600"><CheckCircle2 className="h-3.5 w-3.5" />{s.built === "page" ? tx("Page", "পেজ") : tx("In parent page", "মূল পেজে")}</span>) },
          ]} />}
        {tab === "ap" && <DataTable<Approval> rows={APPROVALS} pageSize={25} columns={[
          { key: "i", header: "ID", cell: (a) => <span className="font-mono text-[12px] font-medium">{a.id}</span> },
          { key: "t", header: tx("Decision", "সিদ্ধান্ত"), cell: (a) => <span className="block max-w-xl text-[12.5px] text-ink-700">{a.title}</span> },
          { key: "g", header: tx("Gate", "গেট"), cell: (a) => <span className="text-[12px] text-ink-500">{a.gate}</span>, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (a) => <Badge tone={a.id === "AP-20" ? "success" : "warning"}>{a.id === "AP-20" ? tx("Go-ahead for prototype", "প্রোটোটাইপের অনুমতি") : tx("Open", "খোলা")}</Badge> },
        ]} />}
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { UploadCloud, UserMinus, UserPlus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit, outbox } from "@/services/core";
import { attendanceRate, coursePct } from "@/services/academy";
import { BD_PHONE, maskPhone, normalizeBdPhone } from "@/lib/utils";

/** L-31 Cohort learners / beneficiaries: invite (single or CSV, simulated SMS), withdraw. */
export default function CohortLearners() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const { tx, L, num } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const [inv, setInv] = useState(false);
  const [mode, setMode] = useState<"one" | "csv">("one");
  const [phone, setPhone] = useState("");
  const [csv, setCsv] = useState("Name,Phone\nShirin Akter,01711000111\nRubel Mia,01811000222\nBad Row,12345");
  const [err, setErr] = useState<string | false>(false);
  const c = st.cohorts.find((x) => x.id === cohortId);
  if (!c) return <EmptyState title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} />;
  const course = st.courses.find((x) => x.id === c.courseId)!;
  const rows = st.enrollments.filter((e) => e.cohortId === c.id);
  const can = role === "INS";
  function invite(list: string[]) {
    list.forEach((p) => outbox("sms", normalizeBdPhone(p), "cohort_invite", "", `You're invited to ${c!.name.en} on UddoyktaHub. Register to join. (DEMO, not sent)`));
    audit("cohort.invite", "cohort", c!.id, { detail: `${list.length} invitations` });
  }
  function submit() {
    if (mode === "one") {
      if (!BD_PHONE.test(phone.replace(/[\s-]/g, ""))) return setErr(tx("Enter a valid Bangladeshi mobile number (01XXXXXXXXX).", "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।"));
      invite([phone]);
      toast.success(tx("Invitation queued", "আমন্ত্রণ সারিতে"), tx("SMS simulated, see the outbox in Admin › Templates.", "SMS সিমুলেটেড, অ্যাডমিন › টেমপ্লেটে আউটবক্স দেখুন।"), true);
    } else {
      const lines = csv.trim().split("\n").slice(1).map((l) => l.split(",")[1]?.trim() ?? "");
      const ok = lines.filter((p) => BD_PHONE.test(p));
      invite(ok);
      toast.success(tx(`${ok.length} invited, ${lines.length - ok.length} rejected`, `${num(ok.length)} জন আমন্ত্রিত, ${num(lines.length - ok.length)}টি বাতিল`), tx("Rows with invalid phone numbers were skipped.", "ভুল ফোন নম্বরের সারি বাদ দেওয়া হয়েছে।"));
    }
    setInv(false); setPhone(""); setErr(false);
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Programmes", "কর্মসূচি"), href: "/app/institution/programmes" }, { label: L(c.name), href: `/app/institution/cohorts/${c.id}` }, { label: tx("Learners", "শিক্ষার্থী") }]} title={tx("Beneficiaries", "উপকারভোগী")} subtitle={L(c.name)} actions={can && <Button onClick={() => setInv(true)}><UserPlus className="h-4 w-4" />{tx("Invite learners", "শিক্ষার্থী আমন্ত্রণ")}</Button>} />
      <DataTable rows={rows} exportName={`cohort-${c.id}-learners`} search={(e) => st.users.find((u) => u.id === e.userId)?.name ?? ""}
        filters={[{ key: "s", label: tx("Status", "অবস্থা"), options: ["active", "completed", "withdrawn", "waitlist"].map((v) => ({ value: v, label: v })), test: (r, v) => r.status === v }]}
        columns={[
          { key: "n", header: tx("Learner", "শিক্ষার্থী"), cell: (e) => { const u = st.users.find((x) => x.id === e.userId)!; return <span className="flex items-center gap-2"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={26} /><span>{L({ en: u.name, bn: u.nameBn })}<span className="block text-[11.5px] text-ink-400">{maskPhone(u.phone)} · {u.district}</span></span></span>; }, sort: (e) => e.userId },
          { key: "p", header: tx("Progress", "অগ্রগতি"), cell: (e) => { const v = coursePct(course, e.completedLessons); return <div className="w-28"><ProgressBar value={v} size="sm" label={tx("Progress", "অগ্রগতি")} /><span className="text-[11.5px] tabular">{num(v)}%</span></div>; }, sort: (e) => coursePct(course, e.completedLessons) },
          { key: "a", header: tx("Attendance", "উপস্থিতি"), cell: (e) => `${num(attendanceRate(e.attendance))}%`, sort: (e) => attendanceRate(e.attendance), align: "right", hideOnMobile: true },
          { key: "sc", header: tx("Score", "স্কোর"), cell: (e) => (e.score !== undefined ? num(e.score) : "—"), align: "right", hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (e) => <StatusBadge status={e.status} /> },
          { key: "x", header: "", cell: (e) => can && e.status === "active" ? <Button size="xs" variant="danger-ghost" onClick={(ev) => { ev.stopPropagation(); st.patch("enrollments", e.id, { status: "withdrawn" }); audit("enrolment.withdraw", "enrollment", e.id, { severity: "notice" }); toast.info(tx("Learner withdrawn", "শিক্ষার্থী প্রত্যাহার")); }}><UserMinus className="h-3.5 w-3.5" />{tx("Withdraw", "প্রত্যাহার")}</Button> : null },
        ]} />
      <Dialog open={inv} onOpenChange={setInv} title={tx("Invite learners", "শিক্ষার্থী আমন্ত্রণ")} footer={<Button onClick={submit}>{tx("Send invitations", "আমন্ত্রণ পাঠান")}</Button>}>
        <div className="space-y-4">
          <div className="flex gap-2"><Button size="sm" variant={mode === "one" ? "primary" : "secondary"} onClick={() => setMode("one")}>{tx("One person", "একজন")}</Button><Button size="sm" variant={mode === "csv" ? "primary" : "secondary"} onClick={() => setMode("csv")}><UploadCloud className="h-3.5 w-3.5" />{tx("CSV list", "CSV তালিকা")}</Button></div>
          {mode === "one" ? <Field label={tx("Mobile number", "মোবাইল নম্বর")} error={err} htmlFor="ph"><Input id="ph" inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            : <Field label={tx("Paste CSV (Name,Phone)", "CSV পেস্ট করুন (নাম,ফোন)")} hint={tx("Sample rows included; one has an invalid number to show validation.", "নমুনা সারি দেওয়া আছে; যাচাই দেখাতে একটিতে ভুল নম্বর।")}><Textarea rows={6} className="font-mono text-[12.5px]" value={csv} onChange={(e) => setCsv(e.target.value)} /></Field>}
          <SimNotice>{tx("Invitations are written to the simulated SMS outbox. Nothing is sent.", "আমন্ত্রণ সিমুলেটেড SMS আউটবক্সে লেখা হয়। কিছুই পাঠানো হয় না।")}</SimNotice>
        </div>
      </Dialog>
    </div>
  );
}

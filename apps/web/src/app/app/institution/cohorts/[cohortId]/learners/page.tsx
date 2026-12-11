"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, MailCheck, UploadCloud, UserMinus, UserPlus, X } from "lucide-react";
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
import { canSeeCohort } from "@/lib/access";
import { SwitchToOrg } from "@/components/shared/switch-to-org";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit, notify, outbox, actor } from "@/services/core";
import { renderTemplate } from "@/services/templates";
import { attendanceRate, coursePct } from "@/services/academy";
import { BD_PHONE, maskPhone, normalizeBdPhone, uid } from "@/lib/utils";
import type { Cohort, Enrollment } from "@/data/types";

type Inv = NonNullable<Cohort["invites"]>[number];
type Row = { id: string; e?: Enrollment; i?: Inv };

/** L-31 Cohort learners / beneficiaries: invite (single or CSV, simulated SMS), withdraw. */
export default function CohortLearners() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const { tx, L, num } = useI18n();
  const { role, user, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const st = useApp();
  const [inv, setInv] = useState(false);
  const [mode, setMode] = useState<"one" | "csv">("one");
  const [phone, setPhone] = useState("");
  const [csv, setCsv] = useState("Name,Phone\nShirin Akter,01711000111\nRubel Mia,01811000222\nBad Row,12345");
  const [err, setErr] = useState<string | false>(false);
  const [last, setLast] = useState<string[]>([]);
  const c = st.cohorts.find((x) => x.id === cohortId);
  if (!c) return <EmptyState title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} />;
  if (!canSeeCohort(st, cohortId, who)) return <EmptyState kind="lock" title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} body={tx("This cohort belongs to another organization or trainer. Switch workspace if it is yours.", "এই ব্যাচ অন্য প্রতিষ্ঠান বা প্রশিক্ষকের। আপনার হলে ওয়ার্কস্পেস বদলান।")} action={<SwitchToOrg orgId={st.cohorts.find((x) => x.id === cohortId)?.orgId} roles={["INS"]} />} />;
  const course = st.courses.find((x) => x.id === c.courseId)!;
  const invites = c.invites ?? [];
  const rows: Row[] = [
    ...invites.map((i) => ({ id: i.id, i })),
    ...st.enrollments.filter((e) => e.cohortId === c.id).map((e) => ({ id: e.id, e })),
  ];
  const can = role === "INS";
  /** Invite = record on the cohort (status Invited) + simulated SMS + in-app notice for existing users + audit. */
  function invite(list: { phone: string; name?: string }[]) {
    const cur = useApp.getState().cohorts.find((x) => x.id === c!.id)?.invites ?? [];
    const enrolledPhones = new Set(st.enrollments.filter((e) => e.cohortId === c!.id).map((e) => normalizeBdPhone(st.users.find((u) => u.id === e.userId)?.phone ?? "")));
    const seen = new Set(cur.map((i) => i.phone));
    const added: Inv[] = [];
    let dup = 0;
    list.forEach(({ phone, name }) => {
      const ph = normalizeBdPhone(phone);
      if (seen.has(ph) || enrolledPhones.has(ph)) { dup++; return; }
      seen.add(ph);
      const u = st.users.find((x) => normalizeBdPhone(x.phone) === ph);
      const inv: Inv = { id: uid("ci"), phone: ph, name: name || u?.name, userId: u?.id, at: new Date().toISOString(), by: actor().id };
      added.push(inv);
      const vars = { cohort: c!.name.en, date: new Date(c!.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" }) };
      outbox("sms", ph, "cohort_invite", "", `${renderTemplate("cohort_invite", vars, "en").body} (DEMO, not sent)`);
      if (u) notify(u.id, { en: `Invitation: ${c!.name.en}`, bn: `আমন্ত্রণ: ${c!.name.bn}` }, { en: renderTemplate("cohort_invite", vars, "en").body, bn: renderTemplate("cohort_invite", { ...vars, cohort: c!.name.bn }, "bn").body }, "learning", "/app/courses");
      audit("cohort.invite", "cohort", c!.id, { detail: `Invited ${maskPhone(ph)}${u ? ` (${u.name})` : ""}` });
    });
    if (added.length) st.patch("cohorts", c!.id, { invites: [...added, ...cur] });
    setLast(added.map((a) => a.id));
    return { added: added.length, dup };
  }
  function cancelInvite(i: Inv) {
    st.patch("cohorts", c!.id, { invites: (c!.invites ?? []).filter((x) => x.id !== i.id) });
    audit("cohort.invite_cancel", "cohort", c!.id, { detail: `Cancelled invite ${maskPhone(i.phone)}`, severity: "notice" });
    toast.info(tx("Invitation cancelled", "আমন্ত্রণ বাতিল"));
  }
  function submit() {
    if (mode === "one") {
      if (!BD_PHONE.test(phone.replace(/[\s-]/g, ""))) return setErr(tx("Enter a valid Bangladeshi mobile number (01XXXXXXXXX).", "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।"));
      const r = invite([{ phone }]);
      if (!r.added) return setErr(tx("This number is already invited or enrolled in this cohort.", "এই নম্বর আগেই এই ব্যাচে আমন্ত্রিত বা ভর্তি।"));
      toast.success(tx("Invitation sent", "আমন্ত্রণ পাঠানো হয়েছে"), tx("Added to the learner list as Invited. SMS is simulated (DEMO).", "শিক্ষার্থী তালিকায় আমন্ত্রিত হিসেবে যোগ হয়েছে। SMS সিমুলেটেড (DEMO)।"), true);
    } else {
      const lines = csv.trim().split("\n").slice(1).map((l) => { const [n, p] = l.split(","); return { name: n?.trim(), phone: p?.trim() ?? "" }; });
      const ok = lines.filter((p) => BD_PHONE.test(p.phone));
      const r = invite(ok);
      toast.success(tx(`${r.added} invited, ${lines.length - ok.length} invalid, ${r.dup} already in cohort`, `${num(r.added)} জন আমন্ত্রিত, ${num(lines.length - ok.length)}টি ভুল, ${num(r.dup)} জন আগেই আছেন`), tx("New invitees appear at the top of the list as Invited.", "নতুন আমন্ত্রিতরা তালিকার উপরে আমন্ত্রিত হিসেবে দেখাবে।"), true);
    }
    setInv(false); setPhone(""); setErr(false);
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Programmes", "কর্মসূচি"), href: "/app/institution/programmes" }, { label: L(c.name), href: `/app/institution/cohorts/${c.id}` }, { label: tx("Learners", "শিক্ষার্থী") }]} title={tx("Beneficiaries", "উপকারভোগী")} subtitle={L(c.name)} actions={can && <Button onClick={() => setInv(true)}><UserPlus className="h-4 w-4" />{tx("Invite learners", "শিক্ষার্থী আমন্ত্রণ")}</Button>} />
      {last.length > 0 && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-[13.5px] text-emerald-900" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1"><b>{tx(`${last.length} invitation${last.length > 1 ? "s" : ""} sent`, `${num(last.length)}টি আমন্ত্রণ পাঠানো হয়েছে`)}</b><p className="text-emerald-800/80">{tx("They are listed below as Invited. Registered users also got an in-app notification; the action is in the audit log.", "নিচে আমন্ত্রিত হিসেবে দেখানো হচ্ছে। নিবন্ধিত ব্যবহারকারীরা অ্যাপে নোটিফিকেশনও পেয়েছেন; কাজটি অডিট লগে আছে।")}</p></div>
          <button aria-label={tx("Close", "বন্ধ")} onClick={() => setLast([])} className="rounded-lg p-1 hover:bg-emerald-100"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2 text-[12.5px]">
        <span className="rounded-full bg-white px-3 py-1 ring-1 ring-ink-100">{tx("Enrolled", "ভর্তি")} <b className="tabular">{num(rows.length - invites.length)}</b></span>
        <span className="rounded-full bg-sky-50 px-3 py-1 text-sky-800 ring-1 ring-sky-100"><MailCheck className="mr-1 inline h-3.5 w-3.5" />{tx("Invited", "আমন্ত্রিত")} <b className="tabular">{num(invites.length)}</b></span>
        {(c.offRoster ?? 0) > 0 && <span className="rounded-full bg-white px-3 py-1 text-ink-500 ring-1 ring-ink-100">{tx("Not listed in demo", "ডেমোতে তালিকাভুক্ত নয়")} <b className="tabular">{num(c.offRoster!)}</b></span>}
        <span className="rounded-full bg-white px-3 py-1 ring-1 ring-ink-100">{tx("Seats", "আসন")} <b className="tabular">{num(c.capacity)}</b></span>
      </div>
      <DataTable rows={rows} exportName={`cohort-${c.id}-learners`} search={(r) => r.e ? st.users.find((u) => u.id === r.e!.userId)?.name ?? "" : `${r.i!.name ?? ""} ${r.i!.phone}`}
        filters={[{ key: "s", label: tx("Status", "অবস্থা"), options: ["invited", "active", "completed", "withdrawn", "waitlist"].map((v) => ({ value: v, label: v })), test: (r, v) => (r.e ? r.e.status : "invited") === v }]}
        columns={[
          { key: "n", header: tx("Learner", "শিক্ষার্থী"), cell: (r) => {
            if (r.i) { const u = r.i.userId ? st.users.find((x) => x.id === r.i!.userId) : undefined; return <span className={`flex items-center gap-2 ${last.includes(r.i.id) ? "-m-1 rounded-lg bg-emerald-50 p-1" : ""}`}><Avatar src={u?.photo} name={r.i.name ?? r.i.phone} hue={u?.avatarHue ?? 200} size={26} /><span>{r.i.name ?? tx("Not registered yet", "এখনো নিবন্ধিত নয়")}<span className="block text-[11.5px] text-ink-400">{maskPhone(r.i.phone)} · {tx("invited", "আমন্ত্রিত")} {new Date(r.i.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })}</span></span></span>; }
            const u = st.users.find((x) => x.id === r.e!.userId)!; return <span className="flex items-center gap-2"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={26} /><span>{L({ en: u.name, bn: u.nameBn })}<span className="block text-[11.5px] text-ink-400">{maskPhone(u.phone)} · {u.district}</span></span></span>; }, sort: (r) => r.e?.userId ?? r.i!.phone },
          { key: "p", header: tx("Progress", "অগ্রগতি"), cell: (r) => { if (!r.e) return <span className="text-[12px] text-ink-400">{tx("Not joined yet", "এখনো যোগ দেননি")}</span>; const v = coursePct(course, r.e.completedLessons); return <div className="w-28"><ProgressBar value={v} size="sm" label={tx("Progress", "অগ্রগতি")} /><span className="text-[11.5px] tabular">{num(v)}%</span></div>; }, sort: (r) => (r.e ? coursePct(course, r.e.completedLessons) : -1) },
          { key: "a", header: tx("Attendance", "উপস্থিতি"), cell: (r) => (r.e ? `${num(attendanceRate(r.e.attendance))}%` : "—"), sort: (r) => (r.e ? attendanceRate(r.e.attendance) : -1), align: "right", hideOnMobile: true },
          { key: "sc", header: tx("Score", "স্কোর"), cell: (r) => (r.e?.score !== undefined ? num(r.e.score) : "—"), align: "right", hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (r) => <StatusBadge status={r.e ? r.e.status : "invited"} /> },
          { key: "x", header: "", cell: (r) => {
            if (!can) return null;
            if (r.i) return <Button size="xs" variant="ghost" onClick={(ev) => { ev.stopPropagation(); cancelInvite(r.i!); }}><X className="h-3.5 w-3.5" />{tx("Cancel invite", "আমন্ত্রণ বাতিল")}</Button>;
            const e = r.e!;
            return e.status === "active" ? <Button size="xs" variant="danger-ghost" onClick={(ev) => { ev.stopPropagation(); st.patch("enrollments", e.id, { status: "withdrawn" }); audit("enrolment.withdraw", "enrollment", e.id, { severity: "notice" }); toast.info(tx("Learner withdrawn", "শিক্ষার্থী প্রত্যাহার")); }}><UserMinus className="h-3.5 w-3.5" />{tx("Withdraw", "প্রত্যাহার")}</Button> : null; } },
        ]} />
      <Dialog open={inv} onOpenChange={setInv} title={tx("Invite learners", "শিক্ষার্থী আমন্ত্রণ")} footer={<Button onClick={submit}>{tx("Send invitations", "আমন্ত্রণ পাঠান")}</Button>}>
        <div className="space-y-4">
          <div className="flex gap-2"><Button size="sm" variant={mode === "one" ? "primary" : "secondary"} onClick={() => setMode("one")}>{tx("One person", "একজন")}</Button><Button size="sm" variant={mode === "csv" ? "primary" : "secondary"} onClick={() => setMode("csv")}><UploadCloud className="h-3.5 w-3.5" />{tx("CSV list", "CSV তালিকা")}</Button></div>
          {mode === "one" ? <Field label={tx("Mobile number", "মোবাইল নম্বর")} error={err} htmlFor="ph"><Input id="ph" inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            : <Field label={tx("Paste CSV (Name,Phone)", "CSV পেস্ট করুন (নাম,ফোন)")} hint={tx("Sample rows included; one has an invalid number to show validation.", "নমুনা সারি দেওয়া আছে; যাচাই দেখাতে একটিতে ভুল নম্বর।")}><Textarea rows={6} className="font-mono text-[12.5px]" value={csv} onChange={(e) => setCsv(e.target.value)} /></Field>}
          <SimNotice>{tx("Invitees appear in the list as Invited. SMS goes to the simulated outbox (nothing is sent); registered users also get an in-app notification.", "আমন্ত্রিতরা তালিকায় আমন্ত্রিত হিসেবে দেখাবে। SMS সিমুলেটেড আউটবক্সে যায় (কিছুই পাঠানো হয় না); নিবন্ধিত ব্যবহারকারীরা অ্যাপে নোটিফিকেশন পাবেন।")}</SimNotice>
        </div>
      </Dialog>
    </div>
  );
}

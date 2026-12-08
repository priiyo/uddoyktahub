"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { gradeSubmission, lessonsOf } from "@/services/academy";
import type { Submission } from "@/data/types";

function Marking() {
  const { tx, L, num, rel } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  const sp = useSearchParams();
  const [tab, setTab] = useState<"submitted" | "graded" | "returned">("submitted");
  const [open, setOpen] = useState<Submission | null>(null);
  const [score, setScore] = useState("80");
  const [fb, setFb] = useState("");
  const [err, setErr] = useState<string | false>(false);
  const cohort = sp.get("cohort");
  const mineCourses = st.courses.filter((c) => role !== "TRN" || c.trainerId === user?.id).map((c) => c.id);
  const rows = st.submissions.filter((s) => s.kind !== "quiz" && mineCourses.includes(s.courseId) && (!cohort || st.enrollments.some((e) => e.userId === s.userId && e.cohortId === cohort)));
  useEffect(() => { const id = sp.get("open"); if (id) { const s = st.submissions.find((x) => x.id === id); if (s) setOpen(s); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setScore(String(open?.score ?? 80)); setFb(open?.feedback ?? ""); setErr(false); }, [open]);
  function save(returned: boolean) {
    const n = Number(score);
    if (!Number.isFinite(n) || n < 0 || n > 100) return setErr(tx("Enter a score from 0 to 100.", "০ থেকে ১০০ এর মধ্যে স্কোর দিন।"));
    if (fb.trim().length < 5) return setErr(tx("Add short written feedback.", "সংক্ষিপ্ত লিখিত মতামত দিন।"));
    gradeSubmission(open!.id, n, fb.trim(), returned);
    toast.success(returned ? tx("Returned to learner for changes", "পরিবর্তনের জন্য শিক্ষার্থীকে ফেরত") : tx("Graded and learner notified", "মূল্যায়ন সম্পন্ন, শিক্ষার্থীকে জানানো হয়েছে"));
    setOpen(null);
  }
  const lessonTitle = (s: Submission) => { const c = st.courses.find((x) => x.id === s.courseId)!; return s.lessonId === "capstone" ? tx("Capstone", "ক্যাপস্টোন") : L(lessonsOf(c).find((l) => l.id === s.lessonId)?.title ?? { en: s.lessonId, bn: s.lessonId }); };
  return (
    <div>
      <PageHeader title={tx("Marking queue", "মূল্যায়ন সারি")} subtitle={tx("Assignments and capstones submitted by your learners.", "আপনার শিক্ষার্থীদের জমা দেওয়া অ্যাসাইনমেন্ট ও ক্যাপস্টোন।")} meta={cohort ? <Link href="/app/train/marking" className="text-[12.5px] text-brand-700 underline">{tx("Clear cohort filter", "ব্যাচ ফিল্টার সরান")}</Link> : undefined} />
      <Tabs id="mark" value={tab} onChange={setTab} tabs={(["submitted", "graded", "returned"] as const).map((v) => ({ value: v, label: { submitted: tx("To mark", "মূল্যায়ন বাকি"), graded: tx("Graded", "মূল্যায়িত"), returned: tx("Returned", "ফেরত") }[v], count: rows.filter((r) => r.status === v).length }))} />
      <div className="mt-4">
        <DataTable rows={rows.filter((r) => r.status === tab)} search={(r) => st.users.find((u) => u.id === r.userId)?.name ?? ""} onRowClick={(r) => (r.kind === "capstone" ? (window.location.href = `/app/train/capstones/${r.id}`) : setOpen(r))}
          empty={{ title: tx("Nothing here", "এখানে কিছু নেই") }} initialSort={{ key: "at", dir: "desc" }}
          columns={[
            { key: "who", header: tx("Learner", "শিক্ষার্থী"), cell: (r) => { const u = st.users.find((x) => x.id === r.userId)!; return <span className="flex items-center gap-2"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={26} />{u.name}</span>; } },
            { key: "what", header: tx("Work", "কাজ"), cell: (r) => <span>{lessonTitle(r)}<span className="block text-[11.5px] text-ink-400">{L(st.courses.find((c) => c.id === r.courseId)!.title)}</span></span> },
            { key: "kind", header: tx("Type", "ধরন"), cell: (r) => (r.kind === "capstone" ? tx("Capstone", "ক্যাপস্টোন") : tx("Assignment", "অ্যাসাইনমেন্ট")), hideOnMobile: true },
            { key: "at", header: tx("Submitted", "জমা"), cell: (r) => rel(r.submittedAt), sort: (r) => r.submittedAt },
            { key: "score", header: tx("Score", "স্কোর"), cell: (r) => (r.score !== undefined ? num(r.score) : "—"), align: "right" },
            { key: "st", header: tx("Status", "অবস্থা"), cell: (r) => <StatusBadge status={r.status} /> },
          ]} />
      </div>
      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)} size="lg" title={open ? `${st.users.find((u) => u.id === open.userId)?.name} · ${lessonTitle(open)}` : ""}
        footer={role === "AUD" ? undefined : <><Button variant="ghost" onClick={() => save(true)}>{tx("Return for changes", "পরিবর্তনের জন্য ফেরত")}</Button><Button onClick={() => save(false)}>{tx("Save grade", "গ্রেড সংরক্ষণ")}</Button></>}>
        {open && (
          <div className="space-y-4">
            <div className="rounded-md bg-ink-50 p-4 text-[13.5px] leading-relaxed text-ink-800">{open.text ?? tx("(no text)", "(লেখা নেই)")}{open.fileName && <p className="mt-2 text-[12.5px] text-brand-700">📎 {open.fileName} <span className="text-ink-400">(DEMO file)</span></p>}</div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[140px_1fr]">
              <Field label={tx("Score /100", "স্কোর /১০০")} htmlFor="sc"><Input id="sc" inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} /></Field>
              <Field label={tx("Feedback to learner", "শিক্ষার্থীর জন্য মতামত")} error={err} htmlFor="fbk"><Textarea id="fbk" rows={3} value={fb} onChange={(e) => setFb(e.target.value)} /></Field>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

/** L-11 Marking queue (FR-LMS-011). */
export default function MarkingPage() { return <Suspense><Marking /></Suspense>; }

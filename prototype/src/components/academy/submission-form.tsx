"use client";
import { useState } from "react";

import { motion } from "motion/react";
import { FileText, Send } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { submitWork } from "@/services/academy";

/** Shared submission form for assignments (L-04) and the capstone (L-05). */
export function SubmissionForm({ courseId, lessonId, kind, brief, title }: { courseId: string; lessonId: string; kind: "assignment" | "capstone"; brief: string; title: string }) {
  const { tx, dateTime, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | undefined>();
  const [err, setErr] = useState<string | false>(false);
  const [busy, setBusy] = useState(false);
  const mine = st.submissions.filter((s) => s.userId === user?.id && s.courseId === courseId && s.lessonId === lessonId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const latest = mine[0];
  const canSubmit = !latest || latest.status === "returned";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 20) return setErr(tx("Write at least 20 characters describing your work.", "আপনার কাজ বর্ণনা করে অন্তত ২০ অক্ষর লিখুন।"));
    if (!user) return;
    setErr(false);
    setBusy(true);
    await submitWork(user.id, courseId, lessonId, kind, { text: text.trim(), fileName: file });
    setBusy(false);
    setText(""); setFile(undefined);
    toast.success(tx("Submitted for marking", "মূল্যায়নের জন্য জমা হয়েছে"), tx("Your trainer has been notified.", "প্রশিক্ষককে জানানো হয়েছে।"));
  }
  return (
    <div className="space-y-5">
      <div><p className="text-[12px] font-medium text-ink-500">{kind === "capstone" ? tx("Capstone project", "ক্যাপস্টোন প্রকল্প") : tx("Assignment", "অ্যাসাইনমেন্ট")}</p><h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink-900">{title}</h1></div>
      <Card className="p-5"><p className="text-[13px] font-semibold text-ink-900">{tx("Brief", "নির্দেশনা")}</p><p className="mt-1 text-[14px] leading-relaxed text-ink-700">{brief}</p></Card>
      {mine.length > 0 && (
        <Card className="divide-y divide-line">
          {mine.map((s, k) => (
            <motion.div key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:gap-4">
              <FileText className="hidden h-5 w-5 text-ink-400 sm:block" />
              <div className="flex-1">
                <p className="text-[13px] font-semibold text-ink-900">{tx(`Attempt ${mine.length - k}`, `চেষ্টা ${num(mine.length - k)}`)} · <span className="font-normal text-ink-500">{dateTime(s.submittedAt)}</span></p>
                {s.text && <p className="mt-1 line-clamp-2 text-[13px] text-ink-600">{s.text}</p>}
                {s.fileName && <p className="mt-1 text-[12px] text-ink-500">📎 {s.fileName}</p>}
                {s.feedback && <p className="mt-2 rounded-md bg-ink-50 px-3 py-2 text-[12.5px] text-ink-700"><strong>{tx("Trainer feedback:", "প্রশিক্ষকের মতামত:")}</strong> {s.feedback}</p>}
              </div>
              <div className="flex items-center gap-2">{s.score !== undefined && <span className="text-[13px] font-semibold tabular">{num(s.score)}/{num(100)}</span>}<StatusBadge status={s.status} /></div>
            </motion.div>
          ))}
        </Card>
      )}
      {canSubmit ? (
        <Card className="p-5">
          <form onSubmit={submit} className="space-y-4" noValidate>
            {latest?.status === "returned" && <SimNotice tone="info">{tx("Your trainer returned this for changes. Submit an updated version.", "প্রশিক্ষক পরিবর্তনের জন্য ফেরত দিয়েছেন। হালনাগাদ সংস্করণ জমা দিন।")}</SimNotice>}
            <Field label={tx("Describe your work", "আপনার কাজ বর্ণনা করুন")} required error={err} htmlFor="sub-text"><Textarea id="sub-text" rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!err} /></Field>
            <Field label={tx("Attachment", "সংযুক্তি")} optional={tx("optional", "ঐচ্ছিক")}>{file ? <div className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-[13px]"><span>📎 {file}</span><button type="button" className="text-danger-600 hover:underline" onClick={() => setFile(undefined)}>{tx("Remove", "সরান")}</button></div> : <FileDrop compact onDone={(f) => setFile(f.name)} />}</Field>
            <div className="flex justify-end"><Button type="submit" loading={busy}><Send className="h-4 w-4" />{tx("Submit", "জমা দিন")}</Button></div>
          </form>
        </Card>
      ) : (
        <SimNotice tone="info">{latest.status === "graded" ? tx("Graded. Well done!", "মূল্যায়ন সম্পন্ন। চমৎকার!") : tx("Waiting for your trainer to mark this submission.", "প্রশিক্ষকের মূল্যায়নের অপেক্ষায়।")}</SimNotice>
      )}
    </div>
  );
}


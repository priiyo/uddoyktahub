"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Rocket } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
import { ProgressRing } from "@/components/ui/progress";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { daysFromNow, uid } from "@/lib/utils";
import { apiActive } from "@/services/api";
import { isServerId, serverApplyIncubation, serverError, serverProgrammes, syncIncubation, useServerSync, type ServerProgramme } from "@/services/server-sync";

const PROGRAMMES = [
  { en: "North Bengal Craft Accelerator (DEMO, appendix feature)", bn: "উত্তরবঙ্গ হস্তশিল্প অ্যাক্সেলারেটর (ডেমো, পরিশিষ্ট ফিচার)" },
  { en: "Women-led Food Business Incubator (DEMO)", bn: "নারী-নেতৃত্বাধীন খাদ্য ব্যবসা ইনকিউবেটর (ডেমো)" },
];

/** I-01 Incubation application (status C: SRS appendix only, no FR; pending AP-05). Saves locally as a DEMO. */
export default function Incubation() {
  const { tx, L, date, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [prog, setProg] = useState(0);
  const [pitch, setPitch] = useState("");
  // Server sign-in: programmes and applications come from the server (still an appendix-only feature, AP-05).
  const [server] = useState(apiActive);
  const [progs, setProgs] = useState<ServerProgramme[]>([]);
  const [busy, setBusy] = useState(false);
  useServerSync(syncIncubation, []);
  useEffect(() => { if (server) void serverProgrammes().then(setProgs).catch(() => undefined); }, [server]);
  if (!user) return null;
  const app = st.incubation.find((a) => a.userId === user.id && (!server || isServerId(a.id)));
  const w = st.studios.find((s) => s.ownerId === user.id);
  const readiness = w ? Math.round((Object.values(w.readiness).filter(Boolean).length / Math.max(1, Object.keys(w.readiness).length)) * 100) : 20;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Incubation", "ইনকিউবেশন")} subtitle={tx("Structured support for businesses ready to grow.", "বাড়তে প্রস্তুত ব্যবসার জন্য কাঠামোবদ্ধ সহায়তা।")} />
      <SimNotice tone="info" className="mb-4">{tx("Incubation is listed only in the SRS appendix with no functional requirement. This screen is a UI prototype pending decision AP-05; nothing here is an approved feature.", "ইনকিউবেশন শুধু SRS পরিশিষ্টে আছে, কোনো কার্যকরী চাহিদা নেই। এই স্ক্রিন AP-05 সিদ্ধান্তের অপেক্ষায় থাকা UI প্রোটোটাইপ; এখানে কিছুই অনুমোদিত ফিচার নয়।")}</SimNotice>
      {app && app.status !== "draft" && <ApprovalTracker className="mb-4" state={app.status === "accepted" ? "approved" : app.status === "rejected" ? "rejected" : "waiting"} reviewer={tx("Programme team", "কর্মসূচি টিম")} outcome={tx("Accepted", "গৃহীত")} submittedAt={app.submittedAt} decidedAt={app.status === "accepted" || app.status === "rejected" ? app.decidedAt : undefined} decidedBy={app.status === "accepted" || app.status === "rejected" ? app.decidedBy : undefined} note={app.reviewNote}
        title={app.status === "accepted" ? tx("You're accepted into the programme", "আপনি কর্মসূচিতে গৃহীত") : app.status === "rejected" ? tx("Not selected this round", "এই দফায় নির্বাচিত হননি") : app.status === "shortlisted" ? tx("Shortlisted: waiting for the final decision", "সংক্ষিপ্ত তালিকায়: চূড়ান্ত সিদ্ধান্তের অপেক্ষায়") : tx("Application received: waiting for review", "আবেদন পাওয়া গেছে: পর্যালোচনার অপেক্ষায়")}
        body={app.status === "shortlisted" ? tx("You will be notified of the final decision.", "চূড়ান্ত সিদ্ধান্ত নোটিফিকেশনে জানানো হবে।") : app.status === "submitted" ? tx("You will get a notification when they decide.", "সিদ্ধান্ত হলে নোটিফিকেশন পাবেন।") : undefined} />}
      {app ? (
        <Card className="flex flex-wrap items-center gap-5 p-5">
          <ProgressRing value={app.readinessScore} size={76}><span className="text-[15px] font-semibold">{num(app.readinessScore)}</span></ProgressRing>
          <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{L(app.programme)}</p><p className="text-[12.5px] text-ink-500">{app.submittedAt ? tx(`Applied ${date(app.submittedAt)}`, `${date(app.submittedAt)} আবেদন`) : ""} · {tx(`${app.milestones.filter((m) => m.done).length}/${app.milestones.length} milestones`, `${num(app.milestones.filter((m) => m.done).length)}/${num(app.milestones.length)} মাইলফলক`)}</p><div className="mt-2"><StatusBadge status={app.status} /></div></div>
          <Link href="/app/incubation/progress"><Button>{tx("View progress", "অগ্রগতি দেখুন")}</Button></Link>
        </Card>
      ) : (
        <Card className="space-y-4 p-5">
          <p className="flex items-center gap-2 font-semibold text-ink-900"><Rocket className="h-4 w-4 text-brand-600" />{tx("Apply to a programme", "কর্মসূচিতে আবেদন")}</p>
          <p className="text-[13px] text-ink-600">{tx(`Your readiness from Business Studio: ${readiness}%.`, `বিজনেস স্টুডিও থেকে আপনার প্রস্তুতি: ${num(readiness)}%।`)}</p>
          <Field label={tx("Programme", "কর্মসূচি")}><Select value={prog} onChange={(e) => setProg(Number(e.target.value))}>{server ? progs.map((p, i) => <option key={p.id} value={i}>{p.name}</option>) : PROGRAMMES.map((p, i) => <option key={i} value={i}>{L(p)}</option>)}</Select></Field>
          <Field label={tx("Why now? (short pitch)", "কেন এখন? (সংক্ষিপ্ত পিচ)")} required><Textarea rows={4} value={pitch} onChange={(e) => setPitch(e.target.value)} /></Field>
          <div className="flex justify-end"><Button loading={busy} disabled={pitch.trim().length < 20 || (server && !progs[prog])} onClick={async () => { if (server) { setBusy(true); try { await serverApplyIncubation(progs[prog].id, pitch.trim()); toast.success(tx("Application sent to the programme team", "আবেদন কর্মসূচি টিমে পাঠানো হয়েছে")); } catch (e) { toast.error(serverError(e) ?? tx("Couldn't send the application", "আবেদন পাঠানো যায়নি")); } setBusy(false); return; } st.add("incubation", { id: uid("inc"), userId: user.id, programme: PROGRAMMES[prog], status: "submitted", readinessScore: readiness, submittedAt: new Date().toISOString(), pitch: pitch.trim(), milestones: [{ id: uid("ms"), title: { en: "Complete business plan", bn: "ব্যবসায়িক পরিকল্পনা সম্পন্ন" }, due: daysFromNow(14), done: false }, { id: uid("ms"), title: { en: "First verified sale", bn: "প্রথম যাচাইকৃত বিক্রি" }, due: daysFromNow(30), done: false }] }); audit("incubation.apply", "incubation", user.id); toast.success(tx("Application saved (DEMO)", "আবেদন সংরক্ষিত (ডেমো)")); }}>{tx("Submit application", "আবেদন জমা দিন")}</Button></div>
        </Card>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { Check, Clock, Plus, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty";
import { canSeeCohort } from "@/lib/access";
import { SwitchToOrg } from "@/components/shared/switch-to-org";
import { toast } from "@/components/ui/toast";
import { attendanceRate, markAttendance } from "@/services/academy";
import { audit } from "@/services/core";
import { isReadOnly } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const OPTS = [
  { v: "present" as const, icon: Check, cls: "bg-success-600 text-white border-success-600" },
  { v: "late" as const, icon: Clock, cls: "bg-gold-400 text-ink-900 border-gold-400" },
  { v: "absent" as const, icon: X, cls: "bg-danger-600 text-white border-danger-600" },
];

/** L-10 Attendance register (FR-LMS-005). */
export default function Attendance() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const { tx, L, num } = useI18n();
  const { role, user, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const st = useApp();
  const c = st.cohorts.find((x) => x.id === cohortId);
  const es = st.enrollments.filter((e) => e.cohortId === cohortId && e.status !== "withdrawn");
  const maxS = Math.max(1, ...es.map((e) => Object.keys(e.attendance).length));
  const [extra, setExtra] = useState(0);
  const sessions = Array.from({ length: maxS + extra }, (_, i) => `s${i + 1}`);
  const [cur, setCur] = useState(sessions[sessions.length - 1]);
  const ro = isReadOnly(role);
  if (!c) return <EmptyState title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} />;
  if (!canSeeCohort(st, cohortId, who)) return <EmptyState kind="lock" title={tx("Cohort not found", "ব্যাচ পাওয়া যায়নি")} body={tx("This cohort belongs to another organization or trainer.", "এই ব্যাচ অন্য প্রতিষ্ঠান বা প্রশিক্ষকের।")} action={<SwitchToOrg orgId={st.cohorts.find((x) => x.id === cohortId)?.orgId} roles={["INS"]} />} />;
  const label = { present: tx("Present", "উপস্থিত"), late: tx("Late", "দেরি"), absent: tx("Absent", "অনুপস্থিত") };
  function allPresent() {
    es.forEach((e) => !e.attendance[cur] && markAttendance(e.id, cur, "present"));
    toast.success(tx("Unmarked learners set to present", "চিহ্নহীন সবাইকে উপস্থিত করা হয়েছে"));
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Cohorts", "ব্যাচ"), href: "/app/train/cohorts" }, { label: L(c.name) }]} title={tx("Attendance", "উপস্থিতি")} subtitle={`${L(c.name)} · ${L(c.schedule)}`}
        actions={!ro && <><Button variant="secondary" onClick={() => { setExtra(extra + 1); setCur(`s${sessions.length + 1}`); }}><Plus className="h-4 w-4" />{tx("New session", "নতুন সেশন")}</Button><Button onClick={allPresent}>{tx("Mark rest present", "বাকিদের উপস্থিত করুন")}</Button></>} />
      <div className="scrollbar-thin mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label={tx("Sessions", "সেশন")}>
        {sessions.map((s, i) => (
          <button key={s} role="tab" aria-selected={cur === s} onClick={() => setCur(s)} className={cn("relative shrink-0 rounded-md px-3 py-1.5 text-[12.5px] font-medium", cur === s ? "text-white" : "bg-surface text-ink-600 ring-1 ring-line hover:bg-ink-50")}>
            {cur === s && <motion.span layoutId="sess" className="absolute inset-0 rounded-md bg-ink-900" />}<span className="relative">{tx(`Session ${i + 1}`, `সেশন ${num(i + 1)}`)}</span>
          </button>
        ))}
      </div>
      <Card className="divide-y divide-line">
        {es.map((e) => {
          const u = st.users.find((x) => x.id === e.userId)!;
          const v = e.attendance[cur];
          return (
            <div key={e.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-3"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={32} /><div><p className="text-[13.5px] font-medium text-ink-900">{L({ en: u.name, bn: u.nameBn })}</p><p className="text-[12px] text-ink-500 tabular">{tx(`Overall ${attendanceRate(e.attendance)}%`, `মোট ${num(attendanceRate(e.attendance))}%`)}</p></div></div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={tx(`Attendance for ${u.name}`, `${u.nameBn}-এর উপস্থিতি`)}>
                {OPTS.map((o) => (
                  <motion.button key={o.v} role="radio" aria-checked={v === o.v} disabled={ro} whileTap={{ scale: 0.92 }} onClick={() => { markAttendance(e.id, cur, o.v); audit("attendance.mark", "enrollment", e.id, { detail: `${cur}=${o.v}` }); }}
                    className={cn("flex h-8 items-center gap-1 rounded-md border px-2.5 text-[12px] font-medium transition-colors disabled:opacity-60", v === o.v ? o.cls : "border-line bg-surface text-ink-600 hover:bg-ink-50")}>
                    <o.icon className="h-3.5 w-3.5" />{label[o.v]}
                  </motion.button>
                ))}
              </div>
            </div>
          );
        })}
        {es.length === 0 && <EmptyState kind="inbox" title={tx("No learners in this cohort yet", "এই ব্যাচে এখনো শিক্ষার্থী নেই")} />}
      </Card>
      <p className="mt-3 text-[12px] text-ink-500">{tx("Changes save instantly and are written to the audit log.", "পরিবর্তন সঙ্গে সঙ্গে সংরক্ষিত হয় ও অডিট লগে লেখা হয়।")}</p>
    </div>
  );
}

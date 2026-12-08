"use client";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canEditCourse } from "@/lib/access";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";

/** L-21 Course version history (FR-LMS-003). Restoring is recorded as a new audit event; content snapshots are summarised. */
export default function CourseVersions() {
  const { courseId } = useParams<{ courseId: string }>();
  const { tx, L, num, dateTime } = useI18n();
  const { role, user, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const st = useApp();
  const c = st.courses.find((x) => x.id === courseId);
  if (!c) return <EmptyState title={tx("Course not found", "কোর্স পাওয়া যায়নি")} />;
  if (!canEditCourse(st, courseId, who)) return <EmptyState kind="lock" title={tx("Course not found", "কোর্স পাওয়া যায়নি")} body={tx("You can only see versions of courses you teach.", "শুধু নিজের কোর্সের সংস্করণ দেখতে পারবেন।")} />;
  const vs = st.courseVersions.filter((v) => v.courseId === c.id).sort((a, b) => b.version - a.version);
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Content", "কনটেন্ট"), href: "/app/content" }, { label: L(c.title), href: `/app/content/courses/${c.id}/edit` }, { label: tx("Versions", "সংস্করণ") }]} title={tx("Version history", "সংস্করণ ইতিহাস")} subtitle={L(c.title)} />
      <Card className="p-5">
        <ol className="relative space-y-5 border-l-2 border-line pl-6">
          {vs.map((v, i) => {
            const u = st.users.find((x) => x.id === v.by);
            return (
              <motion.li key={v.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative">
                <span className={`absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-surface ${v.version === c.version ? "bg-brand-600" : "bg-ink-300"}`} />
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink-900">v{num(v.version)}</p>{v.version === c.version && <span className="rounded bg-brand-50 px-1.5 text-[11px] font-semibold text-brand-700">{tx("Current", "বর্তমান")}</span>}<StatusBadge status={v.status} /></div>
                <p className="text-[13px] text-ink-700">{v.note}</p>
                <p className="text-[12px] text-ink-500">{u?.name} · {dateTime(v.at)} · {tx(`${v.lessons} lessons`, `${num(v.lessons)}টি পাঠ`)}</p>
                {v.version !== c.version && role === "ADM" && <Button size="xs" variant="secondary" className="mt-2" onClick={() => { audit("course.restore_request", "course", c.id, { detail: `v${v.version}` }); toast.info(tx(`Restore of v${v.version} requested`, `v${num(v.version)} পুনরুদ্ধারের অনুরোধ`), tx("In the prototype only metadata is versioned; content is not rolled back.", "প্রোটোটাইপে শুধু মেটাডেটা সংস্করণ হয়; কনটেন্ট ফেরত যায় না।"), true); }}><RotateCcw className="h-3 w-3" />{tx("Restore", "পুনরুদ্ধার")}</Button>}
              </motion.li>
            );
          })}
          {vs.length === 0 && <p className="text-ink-500">{tx("Not published yet.", "এখনো প্রকাশিত হয়নি।")}</p>}
        </ol>
      </Card>
    </div>
  );
}

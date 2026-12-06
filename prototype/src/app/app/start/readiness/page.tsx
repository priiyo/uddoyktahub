"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { SimNotice } from "@/components/ui/demo";
import { READINESS, readiness } from "@/services/ent";
import { cn } from "@/lib/utils";

/** E-03 readiness score & action plan (FR-ENT-003/004). */
export default function Readiness() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const r = readiness(st, user.id);
  const tasks = st.tasks.filter((t) => t.userId === user.id && !t.done);
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Home", "হোম"), href: "/app/start" }, { label: tx("Readiness", "প্রস্তুতি") }]} title={tx("Business readiness", "ব্যবসায়িক প্রস্তুতি")} subtitle={tx("Each criterion links to where you can complete it. The score updates as you work.", "প্রতিটি মানদণ্ড যেখানে পূরণ করবেন সেখানে নিয়ে যায়। কাজ করলে স্কোর হালনাগাদ হয়।")} />
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card className="p-6 text-center">
          <ProgressRing value={r.score} size={160} stroke={12}><div><p className="text-[40px] leading-none font-semibold tabular">{num(r.score)}</p><p className="mt-1 text-[12px] text-ink-500">{tx("of 100", "১০০-এর মধ্যে")}</p></div></ProgressRing>
          <p className="mt-4 text-[14px] font-medium">{tx(`Core course progress: ${r.coursePct}%`, `মূল কোর্সের অগ্রগতি: ${num(r.coursePct)}%`)}</p>
          <SimNotice className="mt-4 text-left">{tx("Criteria and weights are a working assumption for the DEMO. Approved assessment criteria are still pending (FR-ENT-003).", "মানদণ্ড ও ওজন ডেমোর জন্য কার্যকরী অনুমান। অনুমোদিত মূল্যায়ন মানদণ্ড এখনো অপেক্ষমাণ (FR-ENT-003)।")}</SimNotice>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title={tx("Criteria", "মানদণ্ড")} />
            <ul className="divide-y divide-line">
              {READINESS.map((c, i) => {
                const ok = r.done[c.key];
                return (
                  <motion.li key={c.key} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 px-5 py-3">
                    {ok ? <CheckCircle2 className="h-5 w-5 text-success-600" /> : <Circle className="h-5 w-5 text-ink-300" />}
                    <span className={cn("flex-1 text-[13.5px]", ok ? "text-ink-500" : "font-medium text-ink-900")}>{L(c.label)}</span>
                    <span className="text-[12px] text-ink-400 tabular">+{num(c.weight)}</span>
                    {!ok && <Link href={c.href}><Button size="xs" variant="secondary">{tx("Do it", "করুন")}<ArrowRight className="h-3 w-3" /></Button></Link>}
                  </motion.li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <CardHeader title={tx("Open tasks", "বাকি কাজ")} />
            <CardBody>
              {tasks.length === 0 ? <p className="text-[13px] text-ink-500">{tx("All tasks done.", "সব কাজ শেষ।")}</p> : (
                <ul className="space-y-2">{tasks.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 text-[13.5px]"><span>{L(t.title)}</span><span className="shrink-0 text-[12px] text-ink-400">{date(t.due, "short")}</span></li>)}</ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

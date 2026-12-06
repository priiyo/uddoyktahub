"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { CheckCircle2, Circle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { audit } from "@/services/core";

/** I-02 Incubation milestones (status C, pending AP-05). */
export default function IncubationProgress() {
  const { tx, L, date, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const app = st.incubation.find((a) => a.userId === user.id);
  if (!app) return <EmptyState title={tx("No incubation application", "কোনো ইনকিউবেশন আবেদন নেই")} action={<Link href="/app/incubation"><Button size="sm">{tx("Apply", "আবেদন")}</Button></Link>} />;
  const done = app.milestones.filter((m) => m.done).length;
  const toggle = (id: string) => { st.patch("incubation", app.id, { milestones: app.milestones.map((m) => (m.id === id ? { ...m, done: !m.done } : m)) }); audit("incubation.milestone", "incubation", id); };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Incubation", "ইনকিউবেশন"), href: "/app/incubation" }, { label: tx("Progress", "অগ্রগতি") }]} title={L(app.programme)} meta={<StatusTag status="C" refs="AP-05" />} />
      <Card className="p-5">
        <div className="mb-2 flex justify-between text-[13px]"><span className="text-ink-600">{tx("Milestones", "মাইলফলক")}</span><span className="font-medium">{done}/{app.milestones.length}</span></div>
        <ProgressBar value={(done / app.milestones.length) * 100} />
        <ul className="mt-5 space-y-2">{[...app.milestones].sort((a, b) => a.due.localeCompare(b.due)).map((m) => (
          <motion.li key={m.id} layout><button onClick={() => toggle(m.id)} className="flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-left hover:bg-ink-50" aria-pressed={m.done}>
            {m.done ? <CheckCircle2 className="h-5 w-5 text-success-600" /> : <Circle className="h-5 w-5 text-ink-300" />}
            <span className="flex-1"><span className={m.done ? "text-ink-500 line-through" : "text-ink-900"}>{L(m.title)}</span><span className="block text-[12px] text-ink-400">{tx("due", "নির্ধারিত")} {date(m.due)} · {rel(m.due)}</span></span>
          </button></motion.li>))}</ul>
      </Card>
      <SimNotice className="mt-4">{tx("UI prototype only. Programme rules, panels and funding links are not defined in the SRS.", "শুধু UI প্রোটোটাইপ। কর্মসূচির নিয়ম, প্যানেল ও অর্থায়ন সংযোগ SRS-এ সংজ্ঞায়িত নয়।")}</SimNotice>
    </div>
  );
}

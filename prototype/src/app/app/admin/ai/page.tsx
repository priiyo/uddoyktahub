"use client";
import { Bot, Flag, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/shared/data-table";
import { Switch } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { toggleFlag } from "@/services/admin";

/** X-15 AI governance: usage log, acceptance, kill switch, quota (FR-AI-001…004). AI is advisory and never auto-publishes. */
export default function AiGovernance() {
  const { tx, num, rel, pct } = useI18n();
  const st = useApp();
  const flag = st.flags.find((f) => f.key === "ai.assistant");
  const logs = [...st.aiLogs].sort((a, b) => b.at.localeCompare(a.at));
  const accepted = logs.filter((l) => l.accepted).length;
  const reported = logs.filter((l) => l.reported).length;
  return (
    <div>
      <PageHeader title={tx("AI governance", "এআই শাসন")} subtitle={tx("Every AI suggestion is labelled, logged and needs a person to accept it.", "প্রতিটি এআই পরামর্শ লেবেলযুক্ত, লগ করা এবং মানুষকে গ্রহণ করতে হয়।")} />
      <SimNotice className="mb-4">{tx("Replies are canned DEMO text; no AI model is called. The provider and data-sharing terms are pending decision.", "উত্তরগুলো আগে থেকে লেখা ডেমো টেক্সট; কোনো এআই মডেল কল হয় না। প্রোভাইডার ও ডেটা-শেয়ারিং শর্ত সিদ্ধান্তের অপেক্ষায়।")}</SimNotice>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-4 p-4"><Bot className="h-6 w-6 text-brand-600" /><div className="flex-1"><p className="text-[13px] font-medium text-ink-900">{tx("AI assistant", "এআই সহকারী")}</p><p className="text-[12px] text-ink-500">{tx("Kill switch for all AI features", "সব এআই ফিচারের কিল সুইচ")}</p></div><Switch checked={!!flag?.enabled} onChange={(v) => { toggleFlag("ai.assistant", v); toast.success(v ? tx("AI on", "এআই চালু") : tx("AI off for everyone", "সবার জন্য এআই বন্ধ")); }} label={tx("AI assistant", "এআই সহকারী")} /></Card>
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("Suggestions logged", "লগ করা পরামর্শ")}</p><p className="text-[22px] font-semibold">{num(logs.length)}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("Accepted by users", "ব্যবহারকারী গ্রহণ করেছেন")}</p><p className="text-[22px] font-semibold">{logs.length ? pct(accepted / logs.length) : "—"}</p><p className="text-[12px] text-ink-500">{tx(`Quota ${st.config.aiQuotaPerDay} per user per day`, `প্রতি ব্যবহারকারী দিনে ${num(st.config.aiQuotaPerDay)}`)}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("Reported by users", "ব্যবহারকারীর রিপোর্ট")}</p><p className="text-[22px] font-semibold">{num(reported)}</p><p className="text-[12px] text-ink-500">{tx("Unsafe or wrong answers to review (FR-AI-008)", "পর্যালোচনার জন্য অনিরাপদ বা ভুল উত্তর (FR-AI-008)")}</p></Card>
      </div>
      <div className="mt-5">
        <DataTable rows={logs} search={(l) => `${l.feature} ${l.prompt} ${l.output}`} exportName="ai-log"
          columns={[
            { key: "f", header: tx("Feature", "ফিচার"), cell: (l) => <span className="font-mono text-[12.5px]">{l.feature}</span> },
            { key: "u", header: tx("User", "ব্যবহারকারী"), cell: (l) => st.users.find((u) => u.id === l.userId)?.name ?? l.userId, hideOnMobile: true },
            { key: "p", header: tx("Prompt → output", "প্রম্পট → আউটপুট"), cell: (l) => <span className="block max-w-[420px]"><span className="block truncate text-ink-900">{l.prompt}</span><span className="block truncate text-[12px] text-ink-500">{l.output}</span></span> },
            { key: "a", header: tx("Accepted", "গৃহীত"), cell: (l) => (l.accepted ? <ThumbsUp className="h-4 w-4 text-success-600" aria-label={tx("Accepted", "গৃহীত")} /> : <ThumbsDown className="h-4 w-4 text-ink-400" aria-label={tx("Not accepted", "গৃহীত নয়")} />) },
            { key: "r", header: tx("Report", "রিপোর্ট"), cell: (l) => (l.reported ? <span className="inline-flex items-center gap-1 rounded-full bg-danger-50 px-2 py-0.5 text-[12px] font-medium text-danger-600"><Flag className="h-3 w-3" />{l.reported}</span> : <span className="text-ink-300">—</span>), sort: (l) => (l.reported ? 0 : 1) },
            { key: "t", header: tx("When", "কখন"), cell: (l) => rel(l.at), sort: (l) => l.at, hideOnMobile: true },
          ]} />
      </div>
    </div>
  );
}

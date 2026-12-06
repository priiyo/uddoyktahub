"use client";
import { Lock } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { toggleFlag } from "@/services/admin";

/** X-12 Feature flags (FR-ADM-007). Wallet/escrow is locked off: outside MVP scope (BR-012, C-02). */
export default function Flags() {
  const { tx, L } = useI18n();
  const st = useApp();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Feature flags", "ফিচার ফ্ল্যাগ")} subtitle={tx("Turn features on for everyone or for a pilot group. Flags for pending decisions say which decision.", "সবার জন্য বা পাইলট গ্রুপের জন্য ফিচার চালু করুন। বাকি সিদ্ধান্তের ফ্ল্যাগে সিদ্ধান্তের নাম আছে।")} />
      <Card className="divide-y divide-line">{st.flags.map((f) => { const locked = f.key === "wallet"; return (
        <div key={f.key} className="flex items-center gap-4 px-5 py-4">
          <div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-[14px] font-medium text-ink-900">{L(f.label)}{locked && <Lock className="h-3.5 w-3.5 text-ink-400" />}</p><p className="text-[12.5px] text-ink-500"><span className="font-mono">{f.key}</span> · {f.scope === "pilot" ? tx("pilot", "পাইলট") : tx("everyone", "সবাই")} · {f.note}</p></div>
          <Switch checked={f.enabled} disabled={locked} onChange={(v) => { toggleFlag(f.key, v); toast.success(v ? tx("Enabled", "চালু") : tx("Disabled", "বন্ধ")); }} label={L(f.label)} />
        </div>); })}</Card>
    </div>
  );
}

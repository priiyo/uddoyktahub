"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, ShieldCheck, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { saveStudio } from "@/services/studio";
import { audit } from "@/services/core";
import { uid } from "@/lib/utils";
import type { StudioDoc } from "@/data/types";

/** B-07 Documents vault (FR-BIZ-005; uploads simulated with malware scan, SIM-15). */
export default function DocumentsPage() {
  const { tx, date } = useI18n();
  const [kind, setKind] = useState<StudioDoc["kind"]>("trade-license");
  const kinds: Record<StudioDoc["kind"], string> = { "trade-license": tx("Trade licence", "ট্রেড লাইসেন্স"), tin: "e-TIN", nid: tx("National ID", "জাতীয় পরিচয়পত্র"), plan: tx("Business plan", "ব্যবসায়িক পরিকল্পনা"), brand: tx("Brand asset", "ব্র্যান্ড উপকরণ"), other: tx("Other", "অন্যান্য") };
  return (
    <StudioShell>
      {({ w }) => (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <Card className="h-fit space-y-3 p-5">
            <p className="font-semibold text-ink-900">{tx("Upload a document", "ডকুমেন্ট আপলোড")}</p>
            <Select aria-label={tx("Document type", "ডকুমেন্টের ধরন")} value={kind} onChange={(e) => setKind(e.target.value as StudioDoc["kind"])}>{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            <FileDrop onDone={(f) => { const d: StudioDoc = { id: uid("doc"), name: f.name, kind, size: f.size, uploadedAt: new Date().toISOString(), scan: "clean" }; saveStudio(w.id, (x) => ({ documents: [d, ...x.documents] })); audit("document.upload", "studio", w.id, { detail: f.name }); toast.success(tx("Uploaded and scanned", "আপলোড ও স্ক্যান সম্পন্ন"), undefined, true); }} />
            <p className="flex items-start gap-1.5 text-[12px] text-ink-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 text-success-600" />{tx("Private to you. Shared with marketplace operations only when you submit for verification.", "শুধু আপনার জন্য। যাচাইয়ে জমা দিলে কেবল মার্কেটপ্লেস অপারেশনস দেখতে পারে।")}</p>
          </Card>
          <Card>
            {w.documents.length === 0 ? <EmptyState kind="box" title={tx("No documents yet", "এখনো কোনো ডকুমেন্ট নেই")} /> : (
              <ul className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {w.documents.map((d) => (
                    <motion.li key={d.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="flex items-center gap-3 px-5 py-3">
                      <FileText className="h-8 w-8 shrink-0 text-ink-400" />
                      <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{d.name}</p><p className="text-[12px] text-ink-500">{kinds[d.kind]} · {d.size} · {date(d.uploadedAt)}</p></div>
                      <StatusBadge status={d.scan} />
                      <Button size="icon-sm" variant="danger-ghost" aria-label={tx(`Delete ${d.name}`, `${d.name} মুছুন`)} onClick={() => { saveStudio(w.id, (x) => ({ documents: x.documents.filter((y) => y.id !== d.id) })); audit("document.delete", "studio", w.id, { detail: d.name }); }}><Trash2 className="h-4 w-4" /></Button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Card>
        </div>
      )}
    </StudioShell>
  );
}

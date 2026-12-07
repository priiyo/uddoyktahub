"use client";
import { AiMark } from "@/components/shared/ai-mark";
import { useState } from "react";
import { motion } from "motion/react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { aiSuggest, saveStudio } from "@/services/studio";
import { cn } from "@/lib/utils";

const BLOCKS = [
  { k: "partners", en: "Key partners", bn: "মূল অংশীদার", area: "lg:col-start-1 lg:row-start-1 lg:row-span-2", q: { en: "Who helps you deliver?", bn: "কে আপনাকে সেবা দিতে সাহায্য করে?" } },
  { k: "activities", en: "Key activities", bn: "মূল কার্যক্রম", area: "lg:col-start-2 lg:row-start-1", q: { en: "What must you do well?", bn: "কী ভালোভাবে করতে হবে?" } },
  { k: "resources", en: "Key resources", bn: "মূল সম্পদ", area: "lg:col-start-2 lg:row-start-2", q: { en: "What do you need?", bn: "কী দরকার?" } },
  { k: "value", en: "Value proposition", bn: "মূল্য প্রস্তাব", area: "lg:col-start-3 lg:row-start-1 lg:row-span-2", q: { en: "Why do customers pick you?", bn: "গ্রাহক কেন আপনাকে বাছবে?" } },
  { k: "relationships", en: "Customer relationships", bn: "গ্রাহক সম্পর্ক", area: "lg:col-start-4 lg:row-start-1", q: { en: "How do you keep them?", bn: "কীভাবে ধরে রাখবেন?" } },
  { k: "channels", en: "Channels", bn: "চ্যানেল", area: "lg:col-start-4 lg:row-start-2", q: { en: "How do you reach them?", bn: "কীভাবে পৌঁছাবেন?" } },
  { k: "segments", en: "Customer segments", bn: "গ্রাহক শ্রেণি", area: "lg:col-start-5 lg:row-start-1 lg:row-span-2", q: { en: "Who exactly are they?", bn: "তারা ঠিক কারা?" } },
  { k: "costs", en: "Cost structure", bn: "খরচের কাঠামো", area: "lg:col-start-1 lg:col-span-2 lg:row-start-3", q: { en: "Biggest costs?", bn: "বড় খরচগুলো?" } },
  { k: "revenue", en: "Revenue streams", bn: "আয়ের উৎস", area: "lg:col-start-3 lg:col-span-3 lg:row-start-3", q: { en: "How do you earn?", bn: "কীভাবে আয় করবেন?" } },
];

/** B-02 Business model canvas with autosave (FR-BIZ-002) and labelled AI suggestions (SIM-13). */
export default function CanvasPage() {
  const { tx, L, lang } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <StudioShell>
      {({ w, aiOn }) => {
        const filled = BLOCKS.filter((b) => w.canvas[b.k]?.trim()).length;
        return (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-[20px] font-semibold text-ink-900">{tx("Business model canvas", "বিজনেস মডেল ক্যানভাস")}</h1><p className="text-[13px] text-ink-500">{tx(`${filled} of 9 blocks filled · saves automatically`, `৯টির মধ্যে ${filled}টি পূরণ · স্বয়ংক্রিয় সংরক্ষণ`)}</p></div></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:grid-rows-[repeat(3,minmax(170px,auto))]">
              {BLOCKS.map((b, i) => {
                const v = w.canvas[b.k] ?? "";
                return (
                  <motion.div key={b.k} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} className={cn("group flex flex-col rounded-lg border bg-surface p-3 shadow-card transition-colors focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100", v.trim() ? "border-line" : "border-dashed border-line-strong", b.area)}>
                    <div className="mb-1.5 flex items-center justify-between gap-2"><label htmlFor={`cv-${b.k}`} className="text-[12.5px] font-semibold text-ink-900">{L(b)}</label>
                      {aiOn && (b.k === "segments" || b.k === "value") && <Button size="xs" variant="ghost" loading={busy === b.k} onClick={async () => { setBusy(b.k); const r = await aiSuggest(w.ownerId, b.k, w.canvas[b.k] ?? "", lang); setBusy(null); saveStudio(w.id, (x) => ({ canvas: { ...x.canvas, [b.k]: (x.canvas[b.k] ? x.canvas[b.k] + "\n" : "") + r.out } })); toast.info(tx("AI suggestion added", "এআই পরামর্শ যোগ হয়েছে"), tx("Review and edit it. It's a sample, not advice you must follow.", "পর্যালোচনা ও সম্পাদনা করুন। এটি নমুনা, বাধ্যতামূলক পরামর্শ নয়।"), true); }}><AiMark className="h-3 w-3 text-[#6b4ab0]" />AI</Button>}
                    </div>
                    <Textarea id={`cv-${b.k}`} value={v} placeholder={L(b.q)} onChange={(e) => saveStudio(w.id, (x) => ({ canvas: { ...x.canvas, [b.k]: e.target.value } }))} className="min-h-[110px] flex-1 resize-none border-0 bg-transparent p-0 text-[13px] shadow-none focus:ring-0" />
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      }}
    </StudioShell>
  );
}

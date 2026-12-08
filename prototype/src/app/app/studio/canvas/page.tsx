"use client";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { useState } from "react";
import { motion } from "motion/react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Boxes, Coins, Handshake, Heart, Megaphone, Target, Users, Wallet, Wrench, X } from "lucide-react";
import { toChips } from "@/components/studio/visuals";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { aiSuggest, saveStudio } from "@/services/studio";
import { cn } from "@/lib/utils";

const BLOCKS = [
  { k: "partners", icon: Handshake, color: "#7a3670", en: "Key partners", bn: "মূল অংশীদার", area: "lg:col-start-1 lg:row-start-1 lg:row-span-2", q: { en: "Who helps you deliver?", bn: "কে আপনাকে সেবা দিতে সাহায্য করে?" } },
  { k: "activities", icon: Wrench, color: "#b04a1e", en: "Key activities", bn: "মূল কার্যক্রম", area: "lg:col-start-2 lg:row-start-1", q: { en: "What must you do well?", bn: "কী ভালোভাবে করতে হবে?" } },
  { k: "resources", icon: Boxes, color: "#9a5b00", en: "Key resources", bn: "মূল সম্পদ", area: "lg:col-start-2 lg:row-start-2", q: { en: "What do you need?", bn: "কী দরকার?" } },
  { k: "value", icon: Heart, color: "#c2362f", en: "Value proposition", bn: "মূল্য প্রস্তাব", area: "lg:col-start-3 lg:row-start-1 lg:row-span-2", q: { en: "Why do customers pick you?", bn: "গ্রাহক কেন আপনাকে বাছবে?" } },
  { k: "relationships", icon: Users, color: "#3c4aa8", en: "Customer relationships", bn: "গ্রাহক সম্পর্ক", area: "lg:col-start-4 lg:row-start-1", q: { en: "How do you keep them?", bn: "কীভাবে ধরে রাখবেন?" } },
  { k: "channels", icon: Megaphone, color: "#2563a8", en: "Channels", bn: "চ্যানেল", area: "lg:col-start-4 lg:row-start-2", q: { en: "How do you reach them?", bn: "কীভাবে পৌঁছাবেন?" } },
  { k: "segments", icon: Target, color: "#1d7340", en: "Customer segments", bn: "গ্রাহক শ্রেণি", area: "lg:col-start-5 lg:row-start-1 lg:row-span-2", q: { en: "Who exactly are they?", bn: "তারা ঠিক কারা?" } },
  { k: "costs", icon: Wallet, color: "#5a6178", en: "Cost structure", bn: "খরচের কাঠামো", area: "lg:col-start-1 lg:col-span-2 lg:row-start-3", q: { en: "Biggest costs?", bn: "বড় খরচগুলো?" } },
  { k: "revenue", icon: Coins, color: "#0f5c4d", en: "Revenue streams", bn: "আয়ের উৎস", area: "lg:col-start-3 lg:col-span-3 lg:row-start-3", q: { en: "How do you earn?", bn: "কীভাবে আয় করবেন?" } },
];

function ChipBlock({ value, onChange, placeholder, color }: { value: string; onChange: (v: string) => void; placeholder: string; color: string }) {
  const { tx } = useI18n();
  const [draft, setDraft] = useState("");
  const chips = toChips(value);
  const commit = () => { const t = draft.trim(); if (!t) return; onChange([...chips, t].join(", ")); setDraft(""); };
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c, i) => (
          <motion.span key={c + i} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} className="group/chip inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] leading-snug font-medium" style={{ background: `${color}12`, color }}>
            <span className="min-w-0 break-words">{c}</span>
            <button type="button" aria-label={tx(`Remove ${c}`, `${c} সরান`)} onClick={() => onChange(chips.filter((_, j) => j !== i).join(", "))} className="rounded p-0.5 opacity-40 hover:bg-white hover:opacity-100"><X className="h-3 w-3" /></button>
          </motion.span>
        ))}
      </div>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); commit(); } }} onBlur={commit} placeholder={chips.length ? tx("+ add", "+ যোগ") : placeholder} className="mt-2 w-full rounded-lg border border-dashed border-transparent bg-transparent px-1.5 py-1 text-[12.5px] outline-none placeholder:text-ink-400 hover:border-line focus:border-line focus:bg-white" />
    </div>
  );
}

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
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-[20px] font-semibold text-ink-900">{tx("Business model canvas", "বিজনেস মডেল ক্যানভাস")}</h1><div className="flex items-center gap-2"><div className="flex gap-1" aria-label={tx(`${filled} of 9 filled`, `৯টির ${filled}টি পূরণ`)}>{BLOCKS.map((b) => <span key={b.k} className="h-2.5 w-5 rounded-full transition-colors" style={{ background: w.canvas[b.k]?.trim() ? b.color : "#e3e7ea" }} />)}</div><span className="text-[12.5px] font-semibold tabular text-ink-700">{filled}/9</span></div></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:grid-rows-[repeat(3,minmax(150px,auto))]">
              {BLOCKS.map((b, i) => {
                const v = w.canvas[b.k] ?? "";
                return (
                  <motion.div key={b.k} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} className={cn("group relative flex flex-col overflow-hidden rounded-2xl border bg-surface p-3.5 pt-4 transition-shadow focus-within:shadow-[0_12px_28px_-18px_rgba(16,24,40,0.4)]", v.trim() ? "border-black/[0.06]" : "border-dashed border-line-strong", b.area)}>
                    <span className="absolute inset-x-0 top-0 h-1" style={{ background: b.color }} />
                    <div className="mb-2.5 flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${b.color}14`, color: b.color }}><b.icon className="h-4 w-4" /></span><span className="text-[12.5px] leading-tight font-semibold text-ink-900">{L(b)}</span></span>
                      {aiOn && (b.k === "segments" || b.k === "value") && <Button size="xs" variant="ghost" loading={busy === b.k} onClick={async () => { setBusy(b.k); const r = await aiSuggest(w.ownerId, b.k, w.canvas[b.k] ?? "", lang); setBusy(null); if (!r) return quotaToast(); saveStudio(w.id, (x) => ({ canvas: { ...x.canvas, [b.k]: (x.canvas[b.k] ? x.canvas[b.k] + "\n" : "") + r.out } })); toast.info(tx("AI suggestion added", "এআই পরামর্শ যোগ হয়েছে"), tx("Review and edit it. It's a sample, not advice you must follow.", "পর্যালোচনা ও সম্পাদনা করুন। এটি নমুনা, বাধ্যতামূলক পরামর্শ নয়।"), true); }}><AiMark className="h-3 w-3 text-[#6b4ab0]" />AI</Button>}
                    </div>
                    <ChipBlock value={v} color={b.color} placeholder={L(b.q)} onChange={(nv) => saveStudio(w.id, (x) => ({ canvas: { ...x.canvas, [b.k]: nv } }))} />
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

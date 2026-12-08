"use client";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/form";
import { DemoBadge } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { aiSuggest } from "@/services/studio";
import type { StudioWorkspace } from "@/data/types";

/** SIM-13 AI business assistant (advisory, labelled, logged; suggestions are copied by the user, never auto-applied). */
export function AiPanel({ w }: { w: StudioWorkspace }) {
  const { tx, lang } = useI18n();
  const st = useApp();
  const [feature, setFeature] = useState("plan");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ id: string; out: string; rated?: boolean }[]>([]);
  async function go() {
    setBusy(true);
    const r = await aiSuggest(w.ownerId, feature, prompt || feature, lang);
    if (!r) { setBusy(false); return quotaToast(); }
    setOut([r, ...out]);
    setBusy(false);
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3"><AiMark className="h-4 w-4 text-[#6b4ab0]" /><p className="font-semibold text-ink-900">{tx("AI business assistant", "এআই ব্যবসা সহকারী")}</p><DemoBadge className="ml-auto" label="AI · DEMO" /></div>
      <p className="border-b border-line bg-ink-50/60 px-4 py-2 text-[11.5px] text-ink-500">{tx("Simulated: returns fixed sample text. Suggestions are advice only. You decide what to copy into your studio. Every request is logged for AI governance.", "সিমুলেটেড: নির্দিষ্ট নমুনা লেখা দেয়। পরামর্শ মাত্র; কী কপি করবেন তা আপনি ঠিক করবেন। প্রতিটি অনুরোধ AI তদারকির জন্য লগ হয়।")}</p>
      <div className="space-y-3 p-4">
        <Select aria-label={tx("What do you need?", "কী দরকার?")} value={feature} onChange={(e) => setFeature(e.target.value)}>
          <option value="segments">{tx("Suggest customer segments", "গ্রাহক শ্রেণি প্রস্তাব")}</option>
          <option value="value">{tx("Sharpen my value proposition", "মূল্য প্রস্তাব শাণিত করুন")}</option>
          <option value="summary">{tx("Draft an offer description", "অফারের বিবরণ খসড়া")}</option>
          <option value="plan">{tx("90-day plan idea", "৯০ দিনের পরিকল্পনা")}</option>
        </Select>
        <Textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={tx(`Context about ${w.businessName} (optional)`, `${w.businessName} সম্পর্কে প্রসঙ্গ (ঐচ্ছিক)`)} aria-label={tx("Context", "প্রসঙ্গ")} />
        <Button className="w-full" loading={busy} onClick={go}><AiMark className="h-4 w-4" />{tx("Generate suggestion", "পরামর্শ তৈরি")}</Button>
      </div>
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        <AnimatePresence initial={false}>
          {out.map((o) => (
            <motion.div key={o.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-[#6b4ab0]/20 bg-[#6b4ab0]/[0.04] p-3 text-[13px] text-ink-800">
              <p className="mb-1 text-[10.5px] font-bold text-[#6b4ab0]">AI · DEMO</p>{o.out}
              <div className="mt-2 flex items-center gap-1">
                <Button size="xs" variant="ghost" onClick={() => { navigator.clipboard?.writeText(o.out).catch(() => {}); st.patch("aiLogs", o.id, { accepted: true }); toast.success(tx("Copied", "কপি হয়েছে")); }}><Copy className="h-3 w-3" />{tx("Copy", "কপি")}</Button>
                {!o.rated && <><button aria-label={tx("Helpful", "সহায়ক")} className="rounded p-1 text-ink-400 hover:text-success-600" onClick={() => { st.patch("aiLogs", o.id, { accepted: true }); setOut(out.map((x) => (x.id === o.id ? { ...x, rated: true } : x))); }}><ThumbsUp className="h-3.5 w-3.5" /></button><button aria-label={tx("Not helpful", "সহায়ক নয়")} className="rounded p-1 text-ink-400 hover:text-danger-600" onClick={() => setOut(out.map((x) => (x.id === o.id ? { ...x, rated: true } : x)))}><ThumbsDown className="h-3.5 w-3.5" /></button></>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

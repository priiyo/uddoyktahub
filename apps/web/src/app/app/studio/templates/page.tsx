"use client";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, FileDown, LayoutTemplate } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { aiSuggest, saveStudio } from "@/services/studio";
import { audit } from "@/services/core";
import { cn } from "@/lib/utils";
import { MiniRing } from "@/components/studio/visuals";

const TEMPLATES = [
  { id: "lean", en: "One-page lean plan", bn: "এক পাতার লিন পরিকল্পনা", d: { en: "For idea-stage businesses. Short answers per section.", bn: "ধারণা পর্যায়ের ব্যবসার জন্য। প্রতিটি অংশে সংক্ষিপ্ত উত্তর।" } },
  { id: "grant", en: "Grant / sponsor application", bn: "অনুদান / স্পনসর আবেদন", d: { en: "Adds impact and budget prompts for programmes.", bn: "কর্মসূচির জন্য প্রভাব ও বাজেট প্রশ্ন যোগ করে।" } },
  { id: "bank", en: "Bank loan outline", bn: "ব্যাংক ঋণ রূপরেখা", d: { en: "Structure only. UddoyktaHub does not offer loans.", bn: "শুধু কাঠামো। উদ্যোক্তাহাব ঋণ দেয় না।" } },
];

/** B-06 Plan builder with templates and autosave (FR-BIZ-003). */
export default function PlanBuilder() {
  const { tx, L, lang, num } = useI18n();
  const [active, setActive] = useState<string | null>(null);
  const [tpl, setTpl] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <StudioShell>
      {({ w, aiOn }) => {
        const sec = w.plan.find((p) => p.id === active) ?? w.plan[0];
        const done = w.plan.filter((p) => p.body.trim()).length;
        const setBody = (body: string) => saveStudio(w.id, (x) => ({ plan: x.plan.map((p) => (p.id === sec.id ? { ...p, body, done: body.trim().length > 20 } : p)) }));
        if (!sec) return null;
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
            <aside className="lg:sticky lg:top-20 lg:h-fit">
              <div className="relative overflow-hidden rounded-[22px] bg-night-900 p-4 text-white">
                <div className="spot-dots pointer-events-none absolute inset-0 opacity-40" aria-hidden />
                <div className="relative mb-4 flex items-center gap-3">
                  <MiniRing value={done / Math.max(1, w.plan.length)} color="#c8f169" size={48}><span className="text-[11px] font-bold tabular">{num(done)}/{num(w.plan.length)}</span></MiniRing>
                  <div><p className="text-[11px] text-white/50">{tx("Business plan", "ব্যবসায়িক পরিকল্পনা")}</p><p className="text-[14px] font-semibold">{tx(`${w.plan.length - done} sections left`, `${num(w.plan.length - done)}টি অংশ বাকি`)}</p></div>
                </div>
                <ol className="relative space-y-0.5">
                  <span className="absolute top-3 bottom-3 left-[17px] w-px bg-white/10" aria-hidden />
                  {w.plan.map((p, i) => {
                    const on = sec.id === p.id, ok = !!p.body.trim();
                    return (
                      <li key={p.id}><button onClick={() => setActive(p.id)} aria-current={on ? "true" : undefined} className={cn("relative flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left text-[13px] transition-colors", on ? "bg-white/10 text-white" : "text-white/65 hover:text-white")}>
                        <span className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", ok ? "bg-lime-300 text-night-900" : on ? "bg-night-950 text-lime-300 ring-2 ring-lime-300" : "bg-night-800 text-white/50 ring-1 ring-white/15")}>{ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : num(i + 1)}</span>
                        <span className="min-w-0 truncate">{L(p.title)}</span>
                      </button></li>
                    );
                  })}
                </ol>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2"><Button size="sm" variant="secondary" onClick={() => setTpl(true)}><LayoutTemplate className="h-3.5 w-3.5" />{tx("Templates", "টেমপ্লেট")}</Button><Button size="sm" variant="secondary" onClick={() => { audit("plan.export", "studio", w.id); window.print(); }}><FileDown className="h-3.5 w-3.5" />PDF</Button></div>
            </aside>
            <Card className="min-h-[60vh] rounded-[22px] p-6 sm:p-10">
              <AnimatePresence mode="wait">
                <motion.div key={sec.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                  <p className="text-[12px] font-semibold tracking-wide text-studio-600 uppercase">{tx("Section", "অংশ")} {num(w.plan.findIndex((p) => p.id === sec.id) + 1)} / {num(w.plan.length)}</p>
                  <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.02em] text-ink-900">{L(sec.title)}</h1>
                  <div className="mt-3 mb-4 flex gap-1">{w.plan.map((p) => <span key={p.id} className={cn("h-1.5 flex-1 rounded-full", p.id === sec.id ? "bg-studio-600" : p.body.trim() ? "bg-studio-600/35" : "bg-ink-100")} />)}</div>
                  {aiOn && <div className="mt-1 mb-6 flex items-center gap-2"><Button size="xs" variant="ghost" loading={busy} onClick={async () => { setBusy(true); const r = await aiSuggest(w.ownerId, "plan", sec.title.en, lang); setBusy(false); if (!r) return quotaToast(); setBody((sec.body ? sec.body + "\n\n" : "") + r.out); toast.info(tx("AI draft inserted. Edit it in your own words.", "এআই খসড়া যোগ হয়েছে। নিজের ভাষায় সম্পাদনা করুন।"), undefined, true); }}><AiMark className="h-3 w-3 text-[#6b4ab0]" />{tx("Draft with AI (DEMO)", "এআই দিয়ে খসড়া (DEMO)")}</Button></div>}
                  <textarea aria-label={L(sec.title)} value={sec.body} onChange={(e) => setBody(e.target.value)} placeholder={tx("Start writing… Your work saves automatically.", "লেখা শুরু করুন… স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।")} className="min-h-[50vh] w-full resize-none border-0 bg-transparent text-[15.5px] leading-[1.8] text-ink-800 outline-none placeholder:text-ink-300" />
                </motion.div>
              </AnimatePresence>
            </Card>
            <Dialog open={tpl} onOpenChange={setTpl} title={tx("Plan templates", "পরিকল্পনা টেমপ্লেট")} description={tx("A template fills empty sections with guiding questions. Your existing text is kept.", "টেমপ্লেট খালি অংশে নির্দেশক প্রশ্ন দেয়। আপনার লেখা থাকবে।")}>
              <div className="space-y-2">{TEMPLATES.map((t) => <button key={t.id} onClick={() => { saveStudio(w.id, (x) => ({ plan: x.plan.map((p) => (p.body.trim() ? p : { ...p, body: `• ${tx("Guiding question", "নির্দেশক প্রশ্ন")} (${L(t)}): ${L(p.title)}?\n` })) })); audit("plan.template", "studio", w.id, { detail: t.id }); setTpl(false); toast.success(tx("Template applied", "টেমপ্লেট প্রয়োগ হয়েছে")); }} className="w-full rounded-lg border border-line p-3 text-left hover:border-brand-400 hover:bg-brand-50/40"><p className="font-medium text-ink-900">{L(t)}</p><p className="text-[12.5px] text-ink-500">{L(t.d)}</p></button>)}</div>
            </Dialog>
          </div>
        );
      }}
    </StudioShell>
  );
}

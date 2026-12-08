"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, MessageSquarePlus, RotateCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/form";
import { STEP_ICON, STEP_SHORT, MiniRing } from "@/components/studio/visuals";
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty";
import { audit } from "@/services/core";
import { uid } from "@/lib/utils";

const SECS = ["general", "canvas", "persona", "pricing", "plan", "documents", "offer"] as const;
const SEC_COLOR: Record<string, string> = { general: "#0f5c4d", canvas: "#b04a1e", persona: "#3c4aa8", pricing: "#1d7340", plan: "#7a3670", documents: "#9a5b00", offer: "#2563a8" };

/** B-10 Feedback from trainers and mentors on studio work (FR-BIZ-007). */
export default function StudioFeedbackPage() {
  const { tx, rel, lang, num } = useI18n();
  const [filter, setFilter] = useState<string | null>(null);
  const secName = (k: string) => (k === "general" ? tx("General", "সাধারণ") : STEP_SHORT[k]?.[lang === "bn" ? 1 : 0] ?? k);
  const SecIcon = ({ k, className }: { k: string; className?: string }) => { const I = STEP_ICON[k] ?? MessageCircle; return <I className={className} />; };
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [text, setText] = useState("");
  const [section, setSection] = useState("general");
  return (
    <StudioShell>
      {({ w }) => {
        const all = st.studioFeedback.filter((f) => f.workspaceId === w.id);
        const list = all.filter((f) => (tab === "open" ? !f.resolved : f.resolved) && (!filter || f.section === filter));
        const openN = all.filter((f) => !f.resolved).length;
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-4 rounded-[20px] border border-black/[0.06] bg-surface p-4">
                <MiniRing value={all.length ? (all.length - openN) / all.length : 0} color="#1d7340" size={56}><span className="text-[12px] font-bold tabular">{num(all.length - openN)}/{num(all.length)}</span></MiniRing>
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {SECS.map((k) => { const n = all.filter((f) => f.section === k && !f.resolved).length; const on = filter === k; return (
                    <button key={k} onClick={() => setFilter(on ? null : k)} className={cn("relative flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[12px] font-medium transition-colors", on ? "text-white" : "border-line bg-white text-ink-700 hover:border-ink-200")} style={on ? { background: SEC_COLOR[k], borderColor: SEC_COLOR[k] } : undefined}>
                      <SecIcon k={k} className="h-3.5 w-3.5" />{secName(k)}
                      {n > 0 && <span className={cn("ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold", on ? "bg-white text-ink-900" : "text-white")} style={on ? undefined : { background: SEC_COLOR[k] }}>{num(n)}</span>}
                    </button>
                  ); })}
                </div>
              </div>
              <Tabs id="sfb" value={tab} onChange={setTab} tabs={[{ value: "open", label: tx("Open", "খোলা"), count: all.filter((f) => !f.resolved).length }, { value: "resolved", label: tx("Resolved", "সমাধানকৃত"), count: all.filter((f) => f.resolved).length }]} />
              <div className="mt-4 space-y-3">
                <AnimatePresence initial={false}>
                  {list.map((f) => { const u = st.users.find((x) => x.id === f.by)!; return (
                    <motion.div key={f.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                      <div className="flex gap-3"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={36} /><div className="relative min-w-0 flex-1 rounded-2xl rounded-tl-md border border-black/[0.06] bg-surface p-4"><p className="flex flex-wrap items-center gap-2 text-[12.5px]"><span className="font-semibold text-ink-900">{u.name}</span><span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: `${SEC_COLOR[f.section] ?? "#5a6178"}14`, color: SEC_COLOR[f.section] ?? "#5a6178" }}><SecIcon k={f.section} className="h-3 w-3" />{secName(f.section)}</span><span className="text-ink-400">{rel(f.at)}</span></p><p className="mt-1.5 text-[14px] leading-relaxed text-ink-800">{f.text}</p><div className="mt-2 flex justify-end">
                        <Button size="sm" variant="ghost" onClick={() => { st.patch("studioFeedback", f.id, { resolved: !f.resolved }); audit(f.resolved ? "feedback.reopen" : "feedback.resolve", "studio", w.id); }}>{f.resolved ? <><RotateCcw className="h-3.5 w-3.5" />{tx("Reopen", "আবার খুলুন")}</> : <><Check className="h-3.5 w-3.5" />{tx("Resolve", "সমাধান")}</>}</Button></div></div></div>
                    </motion.div>
                  ); })}
                </AnimatePresence>
                {list.length === 0 && <Card><EmptyState kind="inbox" title={tx("No feedback here", "এখানে কোনো মতামত নেই")} /></Card>}
              </div>
            </div>
            <Card className="h-fit space-y-3 p-4">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900"><MessageSquarePlus className="h-4 w-4" />{tx("Note to self or ask for feedback", "নিজের নোট বা মতামত চান")}</p>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={tx("Section", "অংশ")}>{SECS.map((k) => <button key={k} role="radio" aria-checked={section === k} onClick={() => setSection(k)} className={cn("flex items-center gap-1 rounded-lg border px-2 py-1 text-[11.5px] font-medium", section === k ? "text-white" : "border-line text-ink-600")} style={section === k ? { background: SEC_COLOR[k], borderColor: SEC_COLOR[k] } : undefined}><SecIcon k={k} className="h-3 w-3" />{secName(k)}</button>)}</div>
              <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={tx("Note", "নোট")} />
              <Button className="w-full" disabled={text.trim().length < 3} onClick={() => { st.add("studioFeedback", { id: uid("sf"), workspaceId: w.id, by: user!.id, section, text: text.trim(), at: new Date().toISOString(), resolved: false }); setText(""); setTab("open"); }}>{tx("Add", "যোগ")}</Button>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}

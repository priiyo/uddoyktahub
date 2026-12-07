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
import { Select, Textarea } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty";
import { audit } from "@/services/core";
import { uid } from "@/lib/utils";

/** B-10 Feedback from trainers and mentors on studio work (FR-BIZ-007). */
export default function StudioFeedbackPage() {
  const { tx, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [text, setText] = useState("");
  const [section, setSection] = useState("general");
  return (
    <StudioShell>
      {({ w }) => {
        const all = st.studioFeedback.filter((f) => f.workspaceId === w.id);
        const list = all.filter((f) => (tab === "open" ? !f.resolved : f.resolved));
        return (
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <div>
              <Tabs id="sfb" value={tab} onChange={setTab} tabs={[{ value: "open", label: tx("Open", "খোলা"), count: all.filter((f) => !f.resolved).length }, { value: "resolved", label: tx("Resolved", "সমাধানকৃত"), count: all.filter((f) => f.resolved).length }]} />
              <div className="mt-4 space-y-3">
                <AnimatePresence initial={false}>
                  {list.map((f) => { const u = st.users.find((x) => x.id === f.by)!; return (
                    <motion.div key={f.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                      <Card className="flex gap-3 p-4"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={34} /><div className="flex-1"><p className="text-[13px]"><span className="font-semibold text-ink-900">{u.name}</span> <span className="text-ink-500">· {f.section} · {rel(f.at)}</span></p><p className="mt-1 text-[13.5px] text-ink-700">{f.text}</p></div>
                        <Button size="sm" variant="ghost" onClick={() => { st.patch("studioFeedback", f.id, { resolved: !f.resolved }); audit(f.resolved ? "feedback.reopen" : "feedback.resolve", "studio", w.id); }}>{f.resolved ? <><RotateCcw className="h-3.5 w-3.5" />{tx("Reopen", "আবার খুলুন")}</> : <><Check className="h-3.5 w-3.5" />{tx("Resolve", "সমাধান")}</>}</Button></Card>
                    </motion.div>
                  ); })}
                </AnimatePresence>
                {list.length === 0 && <Card><EmptyState kind="inbox" title={tx("No feedback here", "এখানে কোনো মতামত নেই")} /></Card>}
              </div>
            </div>
            <Card className="h-fit space-y-3 p-4">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900"><MessageSquarePlus className="h-4 w-4" />{tx("Note to self or ask for feedback", "নিজের নোট বা মতামত চান")}</p>
              <Select aria-label={tx("Section", "অংশ")} value={section} onChange={(e) => setSection(e.target.value)}>{["general", "canvas", "persona", "pricing", "plan", "documents", "offer"].map((s) => <option key={s}>{s}</option>)}</Select>
              <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={tx("Note", "নোট")} />
              <Button className="w-full" disabled={text.trim().length < 3} onClick={() => { st.add("studioFeedback", { id: uid("sf"), workspaceId: w.id, by: user!.id, section, text: text.trim(), at: new Date().toISOString(), resolved: false }); setText(""); setTab("open"); }}>{tx("Add", "যোগ")}</Button>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}

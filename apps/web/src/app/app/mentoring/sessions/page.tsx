"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, Check, MessageSquare, NotebookPen, X } from "lucide-react";
import { useApp } from "@/store";
import { syncMentoring, useServerSync } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Tabs } from "@/components/ui/tabs";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { completeSession, respondSession } from "@/services/mentor";
import type { MentorRequest } from "@/data/types";

/** N-03 Mentoring sessions for mentors (appendix feature; AP-05 working assumption). */
export default function MentorSessions() {
  const { tx, num, dateTime, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  useServerSync(syncMentoring, []);
  const [tab, setTab] = useState<"requested" | "accepted" | "completed">("requested");
  const [noteFor, setNoteFor] = useState<MentorRequest | null>(null);
  const [notes, setNotes] = useState("");
  const [follow, setFollow] = useState("");
  const mentor = st.mentors.find((m) => m.userId === user?.id);
  if (!user) return null;
  if (!mentor) return <EmptyState title={tx("You don't have a mentor profile yet", "আপনার মেন্টর প্রোফাইল নেই")} />;
  const all = st.mentorRequests.filter((r) => r.mentorId === mentor.id);
  const list = all.filter((r) => r.status === tab).sort((a, b) => (tab === "completed" ? b.slot.localeCompare(a.slot) : a.slot.localeCompare(b.slot)));
  const mentees = Array.from(new Set(all.filter((r) => r.status !== "declined").map((r) => r.menteeId)));
  return (
    <div>
      <PageHeader title={tx("Mentoring sessions", "মেন্টরিং সেশন")} subtitle={tx(`${num(mentor.sessions)} sessions delivered · rating ${mentor.rating}`, `${num(mentor.sessions)}টি সেশন · রেটিং ${num(mentor.rating)}`)} />
      <SimNotice tone="info" className="mb-4">{tx("Mentorship appears in the SRS appendices only; this flow is a labelled working assumption (AP-05). Video calls are not part of the prototype.", "মেন্টরশিপ শুধু SRS পরিশিষ্টে আছে; এই প্রবাহটি চিহ্নিত কার্যকর অনুমান (AP-05)। ভিডিও কল প্রোটোটাইপে নেই।")}</SimNotice>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <Tabs id="ms" value={tab} onChange={setTab} tabs={[{ value: "requested", label: tx("Requests", "অনুরোধ"), count: all.filter((r) => r.status === "requested").length }, { value: "accepted", label: tx("Upcoming", "আসন্ন"), count: all.filter((r) => r.status === "accepted").length }, { value: "completed", label: tx("Past", "অতীত"), count: all.filter((r) => r.status === "completed").length }]} />
          <div className="mt-4 space-y-3">
            <AnimatePresence initial={false}>
              {list.map((r) => {
                const u = st.users.find((x) => x.id === r.menteeId)!;
                return (
                  <motion.div key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
                    <Card className="p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                        <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={38} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink-900">{r.topic}</p><StatusBadge status={r.status} /></div>
                          <p className="text-[12.5px] text-ink-500">{u.name} · {u.district} · {tx("requested", "অনুরোধ")} {rel(r.createdAt)}</p>
                          <p className="mt-2 flex items-start gap-1.5 text-[13px] text-ink-700"><MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />{r.message}</p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-800"><CalendarClock className="h-3.5 w-3.5 text-brand-600" />{dateTime(r.slot)}</p>
                          {r.notes && <p className="mt-2 rounded-md bg-ink-50 px-3 py-2 text-[12.5px] text-ink-700"><strong>{tx("Notes:", "নোট:")}</strong> {r.notes}</p>}
                        </div>
                        <div className="flex gap-2">
                          {r.status === "requested" && <><Button size="sm" variant="secondary" onClick={() => { respondSession(r.id, false); toast.info(tx("Request declined", "অনুরোধ প্রত্যাখ্যাত")); }}><X className="h-3.5 w-3.5" />{tx("Decline", "প্রত্যাখ্যান")}</Button><Button size="sm" onClick={() => { respondSession(r.id, true); toast.success(tx("Session accepted", "সেশন গৃহীত"), tx("Mentee notified (SMS simulated).", "মেন্টিকে জানানো হয়েছে (SMS সিমুলেটেড)।")); }}><Check className="h-3.5 w-3.5" />{tx("Accept", "গ্রহণ")}</Button></>}
                          {r.status === "accepted" && <Button size="sm" onClick={() => { setNoteFor(r); setNotes(""); setFollow(""); }}><NotebookPen className="h-3.5 w-3.5" />{tx("Complete & add notes", "সম্পন্ন ও নোট")}</Button>}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {list.length === 0 && <Card><EmptyState kind="inbox" title={tx("Nothing here right now", "এখন কিছু নেই")} /></Card>}
          </div>
        </div>
        <Card className="h-fit p-4">
          <p className="mb-3 text-[13.5px] font-semibold text-ink-900">{tx("My mentees", "আমার মেন্টি")}</p>
          <ul className="space-y-2.5">{mentees.map((id) => { const u = st.users.find((x) => x.id === id)!; const open = st.tasks.filter((t) => t.userId === id && t.source === "mentor" && !t.done).length; return <li key={id} className="flex items-center gap-2.5"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={28} /><div className="text-[12.5px]"><p className="font-medium text-ink-900">{u.name}</p><p className="text-ink-500">{tx(`${open} open follow-ups`, `${num(open)}টি খোলা ফলো-আপ`)}</p></div></li>; })}</ul>
        </Card>
      </div>
      <Dialog open={!!noteFor} onOpenChange={(v) => !v && setNoteFor(null)} title={tx("Complete session", "সেশন সম্পন্ন")} footer={<Button disabled={notes.trim().length < 5} onClick={() => { completeSession(noteFor!.id, notes.trim(), follow.trim() || undefined); setNoteFor(null); toast.success(tx("Notes shared with mentee", "নোট মেন্টির সঙ্গে শেয়ার হয়েছে")); }}>{tx("Save & share", "সংরক্ষণ ও শেয়ার")}</Button>}>
        <div className="space-y-4">
          <Field label={tx("Session notes", "সেশন নোট")} htmlFor="sn"><Textarea id="sn" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <Field label={tx("Follow-up task for mentee", "মেন্টির জন্য ফলো-আপ কাজ")} optional={tx("optional", "ঐচ্ছিক")} hint={tx("Added to their action plan with a 14-day due date.", "১৪ দিনের সময়সীমাসহ তাদের কর্মপরিকল্পনায় যোগ হবে।")} htmlFor="fu"><Input id="fu" value={follow} onChange={(e) => setFollow(e.target.value)} /></Field>
        </div>
      </Dialog>
    </div>
  );
}

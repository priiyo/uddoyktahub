"use client";
import { useState } from "react";
import { Lock, Send } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Switch, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { replyTicket } from "@/services/support";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/data/types";

/** Conversation view for a ticket. Staff can add internal notes that the customer never sees. */
export function TicketThread({ t, staff, readOnly }: { t: Ticket; staff?: boolean; readOnly?: boolean }) {
  const { tx, dateTime } = useI18n();
  const users = useApp((s) => s.users);
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(false);
  const msgs = staff ? t.messages : t.messages.filter((m) => !m.internal);
  return (
    <div>
      <ol className="space-y-3">
        {msgs.map((m, i) => { const u = users.find((x) => x.id === m.by); const mine = m.by === t.userId; return (
          <li key={i} className={cn("flex gap-2.5", !mine && "flex-row-reverse")}>
            <Avatar src={u?.photo} name={u?.name ?? "?"} hue={u?.avatarHue} size={28} />
            <div className={cn("max-w-[80%] rounded-xl px-3.5 py-2.5 text-[13.5px]", m.internal ? "border border-dashed border-gold-400 bg-gold-50" : mine ? "bg-ink-100" : "bg-brand-50")}>
              {m.internal && <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-gold-700"><Lock className="h-3 w-3" />{tx("Internal note", "অভ্যন্তরীণ নোট")}</p>}
              <p className="whitespace-pre-wrap text-ink-900">{m.text}</p>
              <p className="mt-1 text-[11px] text-ink-400">{u?.name} · {dateTime(m.at)}</p>
            </div>
          </li>); })}
      </ol>
      {!readOnly && t.status !== "closed" && (
        <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); if (text.trim().length < 2) return; replyTicket(t.id, text.trim(), staff && internal); setText(""); toast.success(internal ? tx("Note added", "নোট যোগ হয়েছে") : tx("Reply sent", "উত্তর পাঠানো হয়েছে")); }}>
          <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={staff ? tx("Reply to the customer…", "গ্রাহককে উত্তর দিন…") : tx("Write a reply…", "উত্তর লিখুন…")} aria-label={tx("Message", "বার্তা")} />
          <div className="flex items-center justify-between gap-2">
            {staff ? <span className="flex items-center gap-2 text-[12.5px] text-ink-600"><Switch checked={internal} onChange={setInternal} label={tx("Internal note", "অভ্যন্তরীণ নোট")} size="sm" />{tx("Internal note (customer can't see)", "অভ্যন্তরীণ নোট (গ্রাহক দেখবেন না)")}</span> : <span />}
            <Button type="submit" size="sm" disabled={text.trim().length < 2}><Send className="h-4 w-4" />{internal ? tx("Add note", "নোট যোগ") : tx("Send", "পাঠান")}</Button>
          </div>
        </form>
      )}
    </div>
  );
}

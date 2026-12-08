"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Paperclip, Send, ShieldAlert } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/form";
import { canViewOrder } from "@/services/market";
import { EmptyState } from "@/components/ui/empty";
import { notify, audit } from "@/services/core";
import { uid, cn } from "@/lib/utils";

const OFF_PLATFORM = /(01[3-9]\d{8}|bkash|nagad|whatsapp|@gmail|send money)/i;

/** S-04 Order messages (FR-COM-006/007). Warns about off-platform payment requests. */
export default function OrderMessages() {
  const { orderId } = useParams<{ orderId: string }>();
  const { tx, L, dateTime } = useI18n();
  const { user, role, session } = useSession();
  const st = useApp();
  const o = st.orders.find((x) => x.id === orderId);
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | undefined>();
  const end = useRef<HTMLDivElement>(null);
  const th = st.threads.find((t) => t.orderId === orderId);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [th?.messages.length]);
  if (!o || !user) return <EmptyState title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} />;
  if (!canViewOrder(o, user.id, role, session.orgId)) return <EmptyState kind="lock" title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} />;
  const party = user.id === o.buyerId || user.id === o.sellerId;
  const other = st.users.find((u) => u.id === (user.id === o.buyerId ? o.sellerId : o.buyerId))!;
  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() && !file) return;
    const msg = { id: uid("m"), by: user!.id, text: text.trim(), at: new Date().toISOString(), file };
    if (th) st.patch("threads", th.id, { messages: [...th.messages, msg] });
    else st.add("threads", { id: uid("th"), orderId: o!.id, participants: [o!.buyerId, o!.sellerId], messages: [msg] });
    if (OFF_PLATFORM.test(text)) audit("message.flag_offplatform", "order", o!.code, { severity: "warning" });
    notify(other.id, { en: `New message on ${o!.code}`, bn: `${o!.code}-এ নতুন বার্তা` }, { en: text.slice(0, 60), bn: text.slice(0, 60) }, "order", `/app/orders/${o!.id}/messages`);
    setText(""); setFile(undefined);
  }
  const warn = OFF_PLATFORM.test(text);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: tx("Messages", "বার্তা") }]} title={other.name} subtitle={L(o.title)} />
      <Card className="flex h-[calc(100dvh-240px)] min-h-[420px] flex-col">
        <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {!th?.messages.length && <p className="py-10 text-center text-[13px] text-ink-400">{tx("No messages yet. Keep all order communication here so support can help if needed.", "এখনো বার্তা নেই। প্রয়োজনে সাপোর্ট সাহায্য করতে পারে, তাই সব যোগাযোগ এখানে রাখুন।")}</p>}
          <AnimatePresence initial={false}>
            {th?.messages.map((m) => { const mine = m.by === user.id; const u = st.users.find((x) => x.id === m.by); return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
                {!mine && u && <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={26} />}
                <div className={cn("max-w-[75%] rounded-2xl px-3.5 py-2 text-[13.5px]", mine ? "rounded-br-sm bg-brand-600 text-white" : "rounded-bl-sm bg-ink-100 text-ink-900")}>{m.text}{m.file && <p className={cn("mt-1 text-[12px]", mine ? "text-white/80" : "text-ink-500")}>📎 {m.file}</p>}<p className={cn("mt-0.5 text-[10.5px]", mine ? "text-white/60" : "text-ink-400")}>{dateTime(m.at)}</p></div>
              </motion.div>
            ); })}
          </AnimatePresence>
          <div ref={end} />
        </div>
        {party ? (
          <form onSubmit={send} className="border-t border-line p-3">
            <AnimatePresence>{warn && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-2 flex items-center gap-1.5 rounded-md bg-warning-50 px-3 py-1.5 text-[12px] text-warning-700"><ShieldAlert className="h-3.5 w-3.5" />{tx("Paying outside UddoyktaHub removes dispute support. Phone numbers and payment requests are flagged.", "উদ্যোক্তাহাবের বাইরে পেমেন্টে বিরোধ সহায়তা থাকে না। ফোন নম্বর ও পেমেন্ট অনুরোধ চিহ্নিত হয়।")}</motion.p>}</AnimatePresence>
            {file && <p className="mb-2 text-[12.5px]">📎 {file} <button type="button" className="text-danger-600" onClick={() => setFile(undefined)}>×</button></p>}
            <div className="flex gap-2"><Button type="button" size="icon" variant="ghost" aria-label={tx("Attach file (DEMO)", "ফাইল সংযুক্ত (DEMO)")} onClick={() => setFile(`attachment-${Math.floor(Math.random() * 900 + 100)}.pdf`)}><Paperclip className="h-4 w-4" /></Button><Input value={text} onChange={(e) => setText(e.target.value)} placeholder={tx("Write a message…", "বার্তা লিখুন…")} aria-label={tx("Message", "বার্তা")} /><Button type="submit" size="icon" aria-label={tx("Send", "পাঠান")}><Send className="h-4 w-4" /></Button></div>
          </form>
        ) : <p className="border-t border-line p-3 text-center text-[12.5px] text-ink-500">{tx("Read-only view for support and operations.", "সাপোর্ট ও অপারেশনসের জন্য শুধু-দেখা।")}</p>}
      </Card>
    </div>
  );
}

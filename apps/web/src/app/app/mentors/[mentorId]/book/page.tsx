"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useApp } from "@/store";
import { syncMentoring, useServerSync } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { requestSession } from "@/services/mentor";
import { cn } from "@/lib/utils";

/** N-02 Book a mentor session (pending AP-05). The mentor accepts or declines in their sessions screen. */
export default function BookMentor() {
  const { mentorId } = useParams<{ mentorId: string }>();
  const { tx, L, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  useServerSync(syncMentoring, []);
  const router = useRouter();
  const m = st.mentors.find((x) => x.id === mentorId);
  const [slot, setSlot] = useState("");
  const [topic, setTopic] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  if (!m) return <EmptyState title={tx("Mentor not found", "মেন্টর পাওয়া যায়নি")} action={<Link href="/app/mentors"><Button size="sm">{tx("All mentors", "সব মেন্টর")}</Button></Link>} />;
  const u = st.users.find((x) => x.id === m.userId)!;
  const taken = new Set(st.mentorRequests.filter((r) => r.mentorId === m.id && r.status !== "declined").map((r) => r.slot));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Mentors", "মেন্টর"), href: "/app/mentors" }, { label: u.name }]} title={tx("Book a session", "সেশন বুক করুন")} />
      <Card className="p-5">
        <div className="flex items-center gap-3"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={44} /><div><p className="font-semibold text-ink-900">{L({ en: u.name, bn: u.nameBn })}</p><p className="text-[12.5px] text-ink-500">{m.expertise.join(" · ")}</p></div></div>
        <p className="mt-5 text-[13px] font-medium text-ink-800">{tx("Pick a time (30 minutes, online)", "সময় বাছুন (৩০ মিনিট, অনলাইন)")}</p>
        <div role="radiogroup" className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">{m.slots.map((s) => { const busySlot = taken.has(s); return <button key={s} role="radio" aria-checked={slot === s} disabled={busySlot} onClick={() => setSlot(s)} className={cn("rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors", slot === s ? "border-brand-600 bg-brand-50" : "border-line hover:bg-ink-50", busySlot && "cursor-not-allowed opacity-40")}>{dateTime(s)}{busySlot && <span className="block text-[11px]">{tx("booked", "বুকড")}</span>}{slot === s && <Check className="float-right h-4 w-4 text-brand-700" />}</button>; })}</div>
        <div className="mt-5 space-y-4">
          <Field label={tx("Topic", "বিষয়")} required><Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={tx("e.g. Pricing my corporate hampers", "যেমন কর্পোরেট হ্যাম্পারের দাম")} maxLength={80} /></Field>
          <Field label={tx("What would you like help with?", "কোন বিষয়ে সাহায্য চান?")} hint={tx("Share context so the mentor can prepare. Do not share contact details; the session link appears here.", "প্রস্তুতির জন্য প্রেক্ষাপট দিন। যোগাযোগের তথ্য দেবেন না; সেশন লিংক এখানেই আসবে।")}><Textarea rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
        </div>
        <SimNotice className="mt-4">{tx("Video calls are not built. In the DEMO a session is a booking with notes.", "ভিডিও কল তৈরি হয়নি। ডেমোতে সেশন মানে নোটসহ বুকিং।")}</SimNotice>
        <div className="mt-5 flex justify-end"><Button loading={busy} disabled={!slot || topic.trim().length < 4} onClick={async () => { setBusy(true); const r = await requestSession(m.id, user.id, topic.trim(), msg.trim(), slot); try { sessionStorage.setItem("uh-booked", r.id); } catch {} setBusy(false); toast.success(tx("Request sent. You'll be notified when the mentor replies.", "অনুরোধ পাঠানো হয়েছে। মেন্টর উত্তর দিলে জানানো হবে।")); router.push("/app/mentors"); }}>{tx("Request session", "সেশনের অনুরোধ")}</Button></div>
      </Card>
    </div>
  );
}

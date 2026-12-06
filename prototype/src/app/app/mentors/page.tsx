"use client";
import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, Languages, Search, Star } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { Stagger, StaggerItem } from "@/components/shared/motion";

/** N-01 Mentor directory and my sessions. Mentorship is an SRS appendix feature with no FR (pending AP-05). */
export default function Mentors() {
  const { tx, L, num, dec, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [q, setQ] = useState("");
  if (!user) return null;
  const list = st.mentors.filter((m) => m.userId !== user.id && (!q || (m.expertise.join(" ") + st.users.find((u) => u.id === m.userId)?.name).toLowerCase().includes(q.toLowerCase())));
  const mine = st.mentorRequests.filter((r) => r.menteeId === user.id).sort((a, b) => b.slot.localeCompare(a.slot));
  return (
    <div>
      <PageHeader title={tx("Mentors and advisors", "মেন্টর ও উপদেষ্টা")} subtitle={tx("Book a short session with someone who has done it before.", "যিনি আগে করেছেন, তাঁর সাথে ছোট সেশন বুক করুন।")} meta={<StatusTag status="B" refs="AP-05" />} />
      <SimNotice tone="info" className="mb-4">{tx("Mentorship appears only in the SRS appendix (no functional requirement). Shown as a working assumption pending AP-05. Sessions are free in the DEMO.", "মেন্টরশিপ শুধু SRS পরিশিষ্টে আছে (কোনো কার্যকরী চাহিদা নেই)। AP-05 পর্যন্ত কার্যকর অনুমান হিসেবে দেখানো। ডেমোতে সেশন ফ্রি।")}</SimNotice>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div>
          <Input leading={<Search className="h-4 w-4" />} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search by skill, e.g. pricing, VAT, branding", "দক্ষতা দিয়ে খুঁজুন, যেমন দাম, ভ্যাট, ব্র্যান্ডিং")} aria-label={tx("Search mentors", "মেন্টর খুঁজুন")} />
          <Stagger className="mt-4 grid gap-4 sm:grid-cols-2">
            {list.map((m) => { const u = st.users.find((x) => x.id === m.userId)!; return (
              <StaggerItem key={m.id}><Card className="flex h-full flex-col p-5">
                <div className="flex items-center gap-3"><Avatar name={u.name} hue={u.avatarHue} size={44} /><div><p className="font-semibold text-ink-900">{L({ en: u.name, bn: u.nameBn })}</p><p className="flex items-center gap-2 text-[12px] text-ink-500"><span className="flex items-center gap-0.5"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{dec(m.rating, 1)}</span>· {tx(`${m.sessions} sessions`, `${num(m.sessions)}টি সেশন`)}</p></div></div>
                <p className="mt-3 flex-1 text-[13px] text-ink-700">{L(m.bio)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{m.expertise.map((e) => <span key={e} className="rounded-full bg-ink-100 px-2 py-0.5 text-[11.5px] text-ink-700">{e}</span>)}</div>
                <p className="mt-2 flex items-center gap-1 text-[12px] text-ink-500"><Languages className="h-3.5 w-3.5" />{m.languages.map((l) => (l === "bn" ? "বাংলা" : "English")).join(" · ")}</p>
                <Link href={`/app/mentors/${m.id}/book`} className="mt-4"><Button className="w-full" variant="secondary"><CalendarCheck className="h-4 w-4" />{tx("Book a session", "সেশন বুক করুন")}</Button></Link>
              </Card></StaggerItem>); })}
          </Stagger>
        </div>
        <Card className="h-fit">
          <p className="border-b border-line px-4 py-3 font-semibold text-ink-900">{tx("My sessions", "আমার সেশন")}</p>
          {mine.length === 0 ? <p className="p-4 text-[13px] text-ink-500">{tx("No sessions yet.", "এখনো কোনো সেশন নেই।")}</p> : <ul className="divide-y divide-line">{mine.map((r) => { const mu = st.users.find((u) => u.id === st.mentors.find((m) => m.id === r.mentorId)?.userId); return <li key={r.id} className="px-4 py-3"><div className="flex items-center justify-between gap-2"><b className="text-[13px] font-medium text-ink-900">{r.topic}</b><StatusBadge status={r.status} /></div><p className="text-[12px] text-ink-500">{mu?.name} · {dateTime(r.slot)}</p>{r.notes && <p className="mt-1 rounded bg-ink-50 px-2 py-1 text-[12px] text-ink-600">{r.notes}</p>}</li>; })}</ul>}
        </Card>
      </div>
    </div>
  );
}

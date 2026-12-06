"use client";
import { useState } from "react";
import Link from "next/link";
import { Briefcase, FolderKanban, Package, Plus, Sparkles, Star, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { isPaidOrder } from "@/services/metrics";
import { uid } from "@/lib/utils";

/** D07 Freelancer Dashboard: skills (A), portfolio (A), service packages (A), client opportunities (E, AP-15). */
export default function FreelancerHome() {
  const { tx, L, num, dec, bdt } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [skill, setSkill] = useState("");
  if (!user) return null;
  const items = st.portfolio.filter((p) => p.userId === user.id);
  const skills = items.filter((p) => p.kind === "skill");
  const work = items.filter((p) => p.kind !== "skill");
  const listings = st.listings.filter((l) => l.sellerId === user.id);
  const orders = st.orders.filter((o) => o.sellerId === user.id);
  const done = orders.filter((o) => o.status === "completed").length;
  const repeat = new Set(orders.map((o) => o.buyerId)).size;
  const reviewed = listings.filter((l) => l.reviews);
  const rating = reviewed.length ? reviewed.reduce((a, l) => a + l.rating * l.reviews, 0) / reviewed.reduce((a, l) => a + l.reviews, 0) : 0;
  const addSkill = () => {
    const t = skill.trim();
    if (!t) return;
    if (skills.some((s) => s.title.toLowerCase() === t.toLowerCase())) { toast.info(tx("Already listed", "আগেই আছে")); return; }
    st.add("portfolio", { id: uid("pf"), userId: user.id, kind: "skill", title: t, detail: "", createdAt: new Date().toISOString() });
    audit("portfolio.add", "skill", t);
    setSkill("");
  };
  return (
    <div>
      <DashHeader id="D07" subtitle={tx("Your skills, work samples and service packages, as clients see them.", "আপনার দক্ষতা, কাজের নমুনা ও সেবা প্যাকেজ, যেভাবে ক্লায়েন্ট দেখেন।")} actions={<Link href={`/sellers/${user.id.replace(/^u_/, "")}`}><Button variant="secondary"><Briefcase className="h-4 w-4" />{tx("Public profile", "পাবলিক প্রোফাইল")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Skills listed", "তালিকাভুক্ত দক্ষতা")} value={skills.length} format={num} icon={<Sparkles />} />
        <StatCard label={tx("Portfolio items", "পোর্টফোলিও আইটেম")} value={work.length} format={num} icon={<FolderKanban />} tone="#2563a8" />
        <StatCard label={tx("Completed jobs", "সম্পন্ন কাজ")} value={done} format={num} icon={<Package />} tone="#16794a" hint={tx(`${repeat} clients`, `${num(repeat)} জন ক্লায়েন্ট`)} />
        <StatCard label={tx("Rating", "রেটিং")} value={rating} format={(n) => (n ? dec(n, 1) : "—")} icon={<Star />} tone="#9a5b00" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Skills", "দক্ষতা")}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {skills.length === 0 && <p className="text-[13px] text-ink-500">{tx("Add the skills clients search for.", "ক্লায়েন্ট যে দক্ষতা খোঁজে তা যোগ করুন।")}</p>}
            {skills.map((s) => <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[12.5px] font-medium text-brand-800">{s.title}<button aria-label={tx(`Remove ${s.title}`, `${s.title} সরান`)} onClick={() => { st.remove("portfolio", s.id); audit("portfolio.remove", "skill", s.title); }}><X className="h-3 w-3" /></button></span>)}
          </div>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addSkill(); }}><Input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder={tx("e.g. Packaging design", "যেমন প্যাকেজিং ডিজাইন")} aria-label={tx("New skill", "নতুন দক্ষতা")} /><Button type="submit" variant="secondary"><Plus className="h-4 w-4" />{tx("Add", "যোগ")}</Button></form>
        </Card>
        <Card>
          <CardHeader title={tx("Portfolio", "পোর্টফোলিও")} action={<Link href="/app/portfolio" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>} />
          {work.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("No samples yet. Add a past project or work sample.", "এখনো কোনো নমুনা নেই। আগের প্রজেক্ট বা কাজের নমুনা যোগ করুন।")}</p> :
            <ul className="divide-y divide-line">{work.slice(0, 5).map((p) => <li key={p.id} className="px-5 py-2.5"><p className="text-[13.5px] font-medium text-ink-900">{p.title}</p><p className="line-clamp-1 text-[12px] text-ink-500">{p.detail || p.file}</p></li>)}</ul>}
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={tx("Service packages", "সেবা প্যাকেজ")} action={<Link href="/app/sell/listings" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Edit listings", "লিস্টিং সম্পাদনা")}</Link>} />
        <div className="grid gap-3 px-5 pb-5 md:grid-cols-2">
          {listings.length === 0 && <p className="text-[13px] text-ink-500">{tx("No services yet.", "এখনো কোনো সেবা নেই।")}</p>}
          {listings.map((l) => (
            <div key={l.id} className="rounded-lg border border-line p-3">
              <div className="flex items-start justify-between gap-2"><p className="text-[13.5px] font-semibold text-ink-900">{L(l.title)}</p><StatusBadge status={l.status} /></div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">{l.packages.map((p) => <div key={p.tier} className="rounded-md bg-ink-50 px-2 py-1.5"><p className="text-[11px] text-ink-500">{L(p.name)}</p><p className="text-[13px] font-semibold tabular">{bdt(p.price)}</p><p className="text-[11px] text-ink-400">{tx(`${p.days} days`, `${num(p.days)} দিন`)}</p></div>)}</div>
            </div>
          ))}
        </div>
      </Card>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PlaceholderPanel status="E" title={tx("Client opportunities", "ক্লায়েন্টের সুযোগ")} note={tx("A job board for freelancers is not in the SRS body and depends on decision AP-15. Matching RFQs are shown as the working assumption.", "ফ্রিল্যান্সারদের জব বোর্ড SRS মূল অংশে নেই এবং AP-15 সিদ্ধান্তের ওপর নির্ভর করে। মিলে যাওয়া আরএফকিউ কার্যকর অনুমান হিসেবে দেখানো।")}>
          <Link href="/app/sell/rfqs"><Button size="sm" variant="secondary">{tx("Open RFQ inbox", "আরএফকিউ ইনবক্স খুলুন")}</Button></Link>
        </PlaceholderPanel>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Earned through the platform", "প্ল্যাটফর্মে আয়")}</p>
          <p className="mt-1 text-[22px] font-semibold tabular">{bdt(orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount - Math.round((o.amount * o.feePct) / 100), 0))}</p>
          <p className="text-[12px] text-ink-500">{tx("Net of platform fee, from verified paid orders. Records only, no payouts held.", "প্ল্যাটফর্ম ফি বাদে, যাচাইকৃত পরিশোধিত অর্ডার থেকে। শুধু রেকর্ড, কোনো টাকা রাখা হয় না।")}</p>
        </Card>
      </div>
    </div>
  );
}

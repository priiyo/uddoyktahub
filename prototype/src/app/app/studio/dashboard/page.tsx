"use client";
import Link from "next/link";
import { ArrowRight, Calculator, FileText, LayoutGrid, Palette, Sparkles, UserRound } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { EntHero, Ring, FnFooter, ghostOnDark } from "@/components/ent/kit";
import { DemoBadge } from "@/components/ui/demo";
import { StudioShell, SavedPill } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { StatusBadge } from "@/components/shared/status";
import { studioChecklist } from "@/services/studio";

/** D09 Business Studio dashboard: business model (A), AI assistant (B), branding (C), financial planning (A, worksheet only). */
export default function StudioDashboard() {
  const { tx, L, num, bdt } = useI18n();
  const aiLogs = useApp((s) => s.aiLogs);
  const commission = useApp((s) => s.config.commissionPct);
  return (
    <StudioShell hideTabs>
      {({ w, offers, openAi }) => {
        const list = studioChecklist(w, offers);
        const pct = Math.round((list.filter((x) => x.done).length / list.length) * 100);
        const canvasN = Object.values(w.canvas).filter((v) => v?.trim()).length;
        const price = Math.round(((w.pricing.cost + w.pricing.hours * 150) * (1 + w.pricing.margin / 100)) / 10) * 10;
        const myAi = aiLogs.filter((a) => a.userId === w.ownerId && a.feature.startsWith("studio"));
        const tiles = [
          { href: "/app/studio/canvas", icon: LayoutGrid, t: tx("Business model", "ব্যবসায়িক মডেল"), v: tx(`${canvasN}/9 blocks`, `${num(canvasN)}/৯ ব্লক`), p: (canvasN / 9) * 100 },
          { href: "/app/studio/persona", icon: UserRound, t: tx("Customer persona", "গ্রাহক পারসোনা"), v: w.persona.name || tx("Not started", "শুরু হয়নি"), p: (Object.values(w.persona).filter(Boolean).length / 6) * 100 },
          { href: "/app/studio/pricing", icon: Calculator, t: tx("Financial planning", "আর্থিক পরিকল্পনা"), v: tx(`Suggested ${bdt(price)}`, `প্রস্তাবিত ${bdt(price)}`), p: w.pricing.cost ? 100 : 0 },
          { href: "/app/studio/templates", icon: FileText, t: tx("Business plan", "ব্যবসায়িক পরিকল্পনা"), v: tx(`${w.plan.filter((p) => p.body.trim()).length}/${w.plan.length} sections`, `${num(w.plan.filter((p) => p.body.trim()).length)}/${num(w.plan.length)} অংশ`), p: w.plan.length ? (w.plan.filter((p) => p.body.trim()).length / w.plan.length) * 100 : 0 },
        ];
        return (
          <div>
            <EntHero
              eyebrow={<span className="flex items-center gap-2">{tx("Business Studio", "বিজনেস স্টুডিও")} · <SavedPill at={w.savedAt} dark /></span>}
              title={w.businessName}
              sub={tx(`${list.filter((x) => x.done).length} of ${list.length} launch steps done. Each tile below opens the part to work on.`, `${num(list.length)}টির মধ্যে ${num(list.filter((x) => x.done).length)}টি চালুর ধাপ শেষ। নিচের প্রতিটি টাইল কাজের অংশ খোলে।`)}
              actions={<><Link href="/app/studio"><Button variant="lime">{tx("Open studio", "স্টুডিও খুলুন")}<ArrowRight className="h-4 w-4" /></Button></Link><Button variant="ghost" className={ghostOnDark} onClick={openAi}><Sparkles className="h-4 w-4 text-lime-300" />{tx("AI assistant", "এআই সহকারী")}<DemoBadge label="DEMO" /></Button></>}
              art={
                <Link href="/app/studio/launch" className="group flex items-center justify-center gap-5 lg:justify-end">
                  <div className="hidden text-right sm:block">
                    <p className="text-[12px] text-white/55">{tx("Launch readiness", "চালুর প্রস্তুতি")}</p>
                    <ul className="mt-2 space-y-1">{list.slice(0, 5).map((x, i) => <li key={i} className={`flex items-center justify-end gap-2 text-[12px] ${x.done ? "text-white/75" : "text-white/40"}`}><span className="max-w-[200px] truncate">{L(x)}</span><span className={`h-1.5 w-1.5 rounded-full ${x.done ? "bg-lime-300" : "bg-white/20"}`} /></li>)}</ul>
                    <p className="mt-2 text-[12px] font-medium text-lime-300 group-hover:underline">{tx("See checklist", "চেকলিস্ট দেখুন")}</p>
                  </div>
                  <Ring value={pct} size={130} stroke={11} color="#c8f169" track="rgba(255,255,255,0.1)"><span className="text-[28px] font-semibold tabular">{num(pct)}%</span></Ring>
                </Link>
              }
            />
            <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tiles.map((t) => (
                <StaggerItem key={t.href}><Link href={t.href} className="group flex h-full flex-col gap-3 rounded-[20px] border border-black/[0.06] bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(16,48,42,0.5)]"><div className="flex items-center justify-between"><Ring value={t.p} size={52} stroke={5} color="#b04a1e" track="#f3e6df"><t.icon className="h-4 w-4 text-studio-600" /></Ring><ArrowRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5" /></div><div className="min-w-0"><p className="font-semibold text-ink-900">{t.t}</p><p className="truncate text-[12.5px] text-ink-500">{t.v}</p></div></Link></StaggerItem>
              ))}
            </Stagger>
            <div className="mt-5 grid gap-5 lg:grid-cols-3">
              <Card className="rounded-[20px] p-5 lg:col-span-2"><p className="mb-3 font-semibold text-ink-900">{tx("Offers", "অফার")}</p><ul className="divide-y divide-line">{offers.map((o) => <li key={o.id}><Link href={`/app/studio/offers/${o.id}`} className="flex items-center gap-3 py-2.5"><span className="flex-1 text-[13.5px] font-medium">{L(o.title)}</span><span className="text-[12.5px] text-ink-500 tabular">{bdt(o.packages[0]?.price ?? 0)}+</span><StatusBadge status={o.status} /></Link></li>)}{offers.length === 0 && <li className="py-4 text-[13px] text-ink-500">{tx("No offers yet.", "এখনো কোনো অফার নেই।")}</li>}</ul><p className="mt-3 text-[12px] text-ink-400">{tx(`Pricing uses a ${commission}% platform fee from configuration (sample; pending approval).`, `দামে কনফিগারেশন থেকে ${num(commission)}% প্ল্যাটফর্ম ফি (নমুনা; অনুমোদন বাকি)।`)}</p></Card>
              <Card className="rounded-[20px] p-5"><p className="flex items-center gap-1.5 font-semibold text-ink-900"><Sparkles className="h-4 w-4 text-[#6b4ab0]" />{tx("AI assistant", "এআই সহকারী")} <span className="rounded bg-gold-50 px-1 text-[10px] font-bold text-gold-700">B · DEMO</span></p><p className="mt-1 text-[12.5px] text-ink-500">{tx(`${myAi.length} suggestions requested · ${myAi.filter((a) => a.accepted).length} used`, `${num(myAi.length)}টি পরামর্শ চাওয়া · ${num(myAi.filter((a) => a.accepted).length)}টি ব্যবহৃত`)}</p><p className="mt-3 text-[12px] text-ink-400">{tx("Simulated replies, labelled and logged. Provider not chosen (TBD-11).", "সিমুলেটেড উত্তর, চিহ্নিত ও লগকৃত। প্রোভাইডার নির্ধারিত হয়নি (TBD-11)।")}</p></Card>
            </div>
            <div className="mt-5"><PlaceholderPanel status="C" title={tx("Branding kit", "ব্র্যান্ডিং কিট")} note={tx("Logo, colours and brand guidelines appear only in SRS appendices (no FR), so this is UI-only. Upload brand files under Documents.", "লোগো, রং ও ব্র্যান্ড নির্দেশিকা শুধু SRS পরিশিষ্টে আছে (FR নেই), তাই এটি শুধু UI। ব্র্যান্ড ফাইল ডকুমেন্টে আপলোড করুন।")}><div className="flex gap-2">{["#0F5C4D", "#E8A33D", "#14213D", "#F7F7F4"].map((c) => <span key={c} className="flex h-10 w-16 items-end rounded-md p-1 text-[9px] font-mono text-white ring-1 ring-line" style={{ background: c, color: c === "#F7F7F4" ? "#14213D" : "#fff" }}>{c}</span>)}<Palette className="ml-2 h-5 w-5 self-center text-ink-300" /></div></PlaceholderPanel></div>
            <FnFooter id="D09" />
          </div>
        );
      }}
    </StudioShell>
  );
}

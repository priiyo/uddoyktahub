"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Plus } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { Cover } from "@/components/shared/cards";
import { Ring } from "@/components/ent/kit";
import { LaunchPath, MiniRing, STEP_ICON } from "@/components/studio/visuals";
import { createOffer, studioChecklist } from "@/services/studio";

/** B-01 Studio overview (FR-BIZ-001): launch path, one tile per part, offers. */
export default function StudioHome() {
  const { tx, L, num, bdt } = useI18n();
  const router = useRouter();
  return (
    <StudioShell>
      {({ w, offers }) => {
        const list = studioChecklist(w, offers);
        const done = list.filter((x) => x.done).length;
        const pct = Math.round((done / list.length) * 100);
        const next = list.find((x) => !x.done);
        const canvasN = Object.values(w.canvas).filter((v) => v?.trim()).length;
        const personaN = Object.values(w.persona).filter(Boolean).length;
        const planN = w.plan.filter((p) => p.body.trim()).length;
        const tiles = [
          { k: "canvas", href: "/app/studio/canvas", t: tx("Canvas", "ক্যানভাস"), v: canvasN / 9, s: `${num(canvasN)}/9`, c: "#b04a1e" },
          { k: "persona", href: "/app/studio/persona", t: tx("Persona", "পারসোনা"), v: personaN / 6, s: w.persona.name || "—", c: "#3c4aa8" },
          { k: "pricing", href: "/app/studio/pricing", t: tx("Pricing", "দাম"), v: w.pricing.cost > 0 && w.pricing.margin > 0 ? 1 : 0.2, s: `${num(w.pricing.margin)}% ${tx("margin", "মার্জিন")}`, c: "#1d7340" },
          { k: "plan", href: "/app/studio/templates", t: tx("Plan", "পরিকল্পনা"), v: planN / Math.max(1, w.plan.length), s: `${num(planN)}/${num(w.plan.length)}`, c: "#7a3670" },
          { k: "documents", href: "/app/studio/documents", t: tx("Documents", "ডকুমেন্ট"), v: Math.min(1, w.documents.length / 2), s: `${num(w.documents.length)} ${tx("files", "ফাইল")}`, c: "#9a5b00" },
          { k: "offer", href: "/app/studio/publish", t: tx("Offers", "অফার"), v: offers.length ? 1 : 0, s: `${num(offers.length)}`, c: "#0f5c4d" },
        ];
        return (
          <div className="space-y-5">
            <Card className="overflow-hidden rounded-[22px] p-0">
              <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center">
                <div className="flex items-center gap-5">
                  <Ring value={pct} size={104} stroke={10} color="#b04a1e" track="#fbefe8"><span className="text-[22px] font-semibold tabular">{num(pct)}%</span></Ring>
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold tracking-wide text-studio-600 uppercase">{pct === 100 ? tx("Ready", "প্রস্তুত") : tx("Next step", "পরের ধাপ")}</p>
                    <p className="mt-0.5 text-[18px] leading-snug font-semibold text-ink-900">{next ? L(next) : tx("Publish your offer", "অফার প্রকাশ করুন")}</p>
                    <Link href={(next ?? list[list.length - 1]).href}><Button className="mt-3" size="sm">{tx("Continue", "চালিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button></Link>
                  </div>
                </div>
                <div className="min-w-0 rounded-2xl bg-[#faf6f3] px-3 pt-4 pb-3 sm:px-5"><LaunchPath steps={list} /></div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {tiles.map((t, i) => {
                const I = STEP_ICON[t.k];
                return (
                  <motion.div key={t.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="min-w-0">
                    <Link href={t.href} className="group flex h-full flex-col items-start rounded-[18px] border border-black/[0.06] bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgba(16,24,40,0.35)]">
                      <MiniRing value={t.v} color={t.c}><I className="h-4 w-4" style={{ color: t.c }} /></MiniRing>
                      <p className="mt-3 text-[14px] font-semibold text-ink-900">{t.t}</p>
                      <p className="truncate text-[12px] text-ink-500">{t.s}</p>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            <Card className="rounded-[22px] p-0">
              <div className="flex items-center justify-between px-5 pt-5"><p className="text-[15px] font-semibold text-ink-900">{tx("Your offers", "আপনার অফার")}</p><Button size="sm" variant="secondary" onClick={() => { const o = createOffer(w, tx("New offer", "নতুন অফার")); router.push(`/app/studio/offers/${o.id}`); }}><Plus className="h-3.5 w-3.5" />{tx("New offer", "নতুন অফার")}</Button></div>
              <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {offers.map((o) => (
                  <Link key={o.id} href={`/app/studio/offers/${o.id}`} className="group overflow-hidden rounded-2xl border border-line transition-shadow hover:shadow-[0_16px_32px_-20px_rgba(16,24,40,0.35)]">
                    <Cover hue={30} photoId={o.id} src={o.cover} width={400} className="h-28"><span className="absolute top-2 right-2"><StatusBadge status={o.status} /></span></Cover>
                    <div className="p-3.5"><p className="truncate text-[14px] font-semibold text-ink-900">{L(o.title)}</p><div className="mt-2 flex gap-1">{o.packages.map((p) => <span key={p.tier} className="flex-1 rounded-lg bg-ink-50 py-1 text-center text-[11.5px] font-semibold tabular text-ink-700">{bdt(p.price)}</span>)}</div></div>
                  </Link>
                ))}
                {offers.length === 0 && <p className="text-[13px] text-ink-500">{tx("No offers yet.", "এখনো কোনো অফার নেই।")}</p>}
              </div>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}

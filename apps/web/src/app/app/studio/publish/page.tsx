"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, FileText, Send, Store } from "lucide-react";
import { useApp } from "@/store";
import { serverError } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { Cover } from "@/components/shared/cards";
import { EmptyState } from "@/components/ui/empty";
import { Celebrate } from "@/components/academy/celebrate";
import { toast } from "@/components/ui/toast";
import { studioChecklist, submitOffer } from "@/services/studio";
import { cn } from "@/lib/utils";

function Publish() {
  const { tx, L, bdt, num, dateTime } = useI18n();
  const sp = useSearchParams();
  const st = useApp();
  const [sel, setSel] = useState<string | null>(sp.get("offer"));
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [party, setParty] = useState(false);
  return (
    <StudioShell>
      {({ w, offers }) => {
        const o = offers.find((x) => x.id === sel) ?? offers.find((x) => x.status === "draft" || x.status === "changes") ?? offers[0];
        if (!o) return <Card><EmptyState kind="growth" title={tx("Create an offer first", "আগে একটি অফার তৈরি করুন")} action={<Link href="/app/studio"><Button size="sm">{tx("Back to overview", "সারসংক্ষেপে ফিরুন")}</Button></Link>} /></Card>;
        const checks = studioChecklist(w, offers);
        const issues = [
          !o.summary.en.trim() && !o.summary.bn.trim() ? tx("Add a description", "বিবরণ যোগ করুন") : null,
          o.packages.some((p) => p.price <= 0) ? tx("Every package needs a price", "প্রতিটি প্যাকেজে দাম লাগবে") : null,
          !o.title.bn.trim() ? tx("Add a Bangla title", "বাংলা শিরোনাম যোগ করুন") : null,
        ].filter(Boolean) as string[];
        const listing = st.listings.find((l) => l.slug === o.id || l.id === `l_${o.id}`);
        const mod = st.moderation.find((m) => m.refId === o.id);
        const can = (o.status === "draft" || o.status === "changes") && issues.length === 0 && agree;
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
            <Celebrate show={party} label={tx("Sent for review 🚀", "পর্যালোচনায় পাঠানো হয়েছে 🚀")} />
            <Card className="h-fit p-2">{offers.map((x) => <button key={x.id} onClick={() => setSel(x.id)} className={cn("flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13px]", x.id === o.id ? "bg-brand-50 text-brand-800" : "hover:bg-ink-50")}><span className="flex-1 truncate">{L(x.title)}</span><StatusBadge status={x.status} /></button>)}</Card>
            <div className="space-y-5">
              <Card className="overflow-hidden rounded-[22px] p-0">
                <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr]">
                  <Cover hue={30} photoId={o.id} src={o.cover} width={500} className="h-40 sm:h-full"><span className="absolute top-3 left-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink-700">{tx("Preview", "প্রিভিউ")}</span></Cover>
                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-[18px] font-semibold text-ink-900">{L(o.title)}</h1><StatusBadge status={o.status} /></div>
                    <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{L(o.summary) || "—"}</p>
                    <div className="mt-4 grid grid-cols-3 gap-2">{o.packages.map((p, i) => <div key={p.tier} className={cn("rounded-2xl p-3", i === 1 ? "bg-night-900 text-white" : "bg-ink-50 text-ink-900")}><p className={cn("text-[10.5px] font-bold uppercase", i === 1 ? "text-lime-300" : "text-ink-400")}>{p.tier}</p><p className="text-[16px] font-semibold tabular">{bdt(p.price)}</p><p className={cn("text-[11px]", i === 1 ? "text-white/55" : "text-ink-500")}>{num(p.days)} {tx("days", "দিন")}</p></div>)}</div>
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <p className="mb-3 font-semibold text-ink-900">{tx("Before you submit", "জমার আগে")}</p>
                <ul className="space-y-1.5 text-[13px]">
                  {issues.map((i) => <li key={i} className="flex items-center gap-2 text-danger-600"><AlertTriangle className="h-4 w-4" />{i}</li>)}
                  {checks.filter((c) => !c.done).map((c) => <li key={c.k} className="flex items-center gap-2 text-warning-600"><AlertTriangle className="h-4 w-4" />{L(c)} <span className="text-ink-400">({tx("recommended", "প্রস্তাবিত")})</span></li>)}
                  {issues.length === 0 && <li className="flex items-center gap-2 text-success-600"><CheckCircle2 className="h-4 w-4" />{tx("Offer is complete", "অফার সম্পূর্ণ")}</li>}
                </ul>
                {(o.status === "draft" || o.status === "changes") && <div className="mt-4 space-y-3 border-t border-line pt-4">
                  <Checkbox checked={agree} onChange={setAgree} label={tx("I confirm the description is accurate and I can deliver these packages.", "আমি নিশ্চিত করছি বিবরণ সঠিক এবং আমি এই প্যাকেজগুলো দিতে পারব।")} description={tx("Seller terms v1.0 (sample). Marketplace operations review every new offer.", "বিক্রেতার শর্ত v1.0 (নমুনা)। মার্কেটপ্লেস অপারেশনস প্রতিটি নতুন অফার পর্যালোচনা করে।")} />
                  <Button disabled={!can} loading={busy} onClick={async () => { setBusy(true); try { await submitOffer(o.id); } catch (e) { setBusy(false); return toast.error(serverError(e) ?? tx("Couldn't submit the offer", "অফার জমা দেওয়া যায়নি")); } setBusy(false); setParty(true); setTimeout(() => setParty(false), 1500); toast.success(tx("Submitted for review", "পর্যালোচনায় জমা")); }}><Send className="h-4 w-4" />{tx("Submit for review", "পর্যালোচনায় জমা দিন")}</Button>
                </div>}
              </Card>
              <Card className="p-5">
                <p className="mb-3 font-semibold text-ink-900">{tx("Publication status", "প্রকাশের অবস্থা")}</p>
                {(() => {
                  const stage = o.status === "draft" ? 0 : o.status === "submitted" || o.status === "changes" ? 1 : 2;
                  const nodes = [
                    { t: tx("Draft", "খসড়া"), i: FileText },
                    { t: o.status === "changes" ? tx("Changes asked", "পরিবর্তন চাওয়া") : tx("In review", "পর্যালোচনায়"), i: o.status === "changes" ? AlertTriangle : Clock, m: mod ? dateTime(mod.createdAt) : undefined },
                    { t: tx("Live on marketplace", "মার্কেটপ্লেসে চালু"), i: Store },
                  ];
                  return (
                    <div>
                      <div className="relative grid grid-cols-3">
                        <div className="absolute top-[22px] right-[16%] left-[16%] h-1 rounded-full bg-ink-100" />
                        <motion.div className="absolute top-[22px] left-[16%] h-1 w-[68%] origin-left rounded-full bg-studio-600" initial={false} animate={{ scaleX: stage / 2 }} transition={{ duration: 0.8 }} />
                        {nodes.map((n, i) => (
                          <div key={i} className="relative flex flex-col items-center text-center">
                            <span className={cn("flex h-11 w-11 items-center justify-center rounded-2xl", i < stage || (i === 2 && stage === 2) ? "bg-studio-600 text-white" : i === stage ? (o.status === "changes" ? "bg-warning-50 text-warning-700 ring-2 ring-warning-600" : "bg-white text-studio-600 ring-2 ring-studio-600") : "bg-white text-ink-300 ring-1 ring-ink-200")}><n.i className="h-5 w-5" /></span>
                            <span className={cn("mt-2 text-[12px] font-medium", i <= stage ? "text-ink-900" : "text-ink-400")}>{n.t}</span>
                            {n.m && i === 1 && stage >= 1 && <span className="text-[11px] text-ink-400">{n.m}</span>}
                          </div>
                        ))}
                      </div>
                      {o.status === "changes" && <p className="mt-4 rounded-xl bg-warning-50 px-3 py-2 text-[12.5px] text-warning-700">{tx("Changes requested by marketplace operations. Edit and resubmit.", "মার্কেটপ্লেস অপারেশনস পরিবর্তনের অনুরোধ করেছে। সম্পাদনা করে আবার জমা দিন।")}</p>}
                      {listing && <Link className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 underline" href={`/app/marketplace/${listing.slug}`}>{tx("View listing", "লিস্টিং দেখুন")}<ExternalLink className="h-3 w-3" /></Link>}
                    </div>
                  );
                })()}
                <AnimatePresence>{o.status === "submitted" && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-[12.5px] text-ink-500">{tx("Tip: sign in as Arif (Marketplace ops) to approve it and see it go live.", "টিপ: অনুমোদন দেখতে আরিফ (মার্কেটপ্লেস অপস) হিসেবে সাইন ইন করুন।")}</motion.p>}</AnimatePresence>
              </Card>
            </div>
          </div>
        );
      }}
    </StudioShell>
  );
}

/** B-11 Publish to marketplace via moderation (FR-BIZ-006, FR-MKT-003). */
export default function PublishPage() { return <Suspense><Publish /></Suspense>; }

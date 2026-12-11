"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ExternalLink, PencilLine, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { syncOps, useServerSync } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { DecisionDialog } from "@/components/shared/decision-dialog";
import { toast } from "@/components/ui/toast";
import { decideModeration, moderationOwnerUnverified } from "@/services/ops";
import { isReadOnly } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { ModerationItem } from "@/data/types";

type Act = Extract<ModerationItem["status"], "approved" | "changes" | "rejected" | "removed">;

/** Shared queue for X-02 moderation and X-03 reports. Every decision needs a note except plain approval, and is audited. */
export function ModerationQueue({ kinds }: { kinds: ModerationItem["kind"][] }) {
  const { tx, L, bdt, rel, num } = useI18n();
  const { role } = useSession();
  const st = useApp();
  useServerSync(syncOps, []);
  // Support sees disputes/complaints to route escalations (App F D14); decisions stay with Operations (UC-10).
  const ro = isReadOnly(role) || role === "SUP";
  const [tab, setTab] = useState<"pending" | "done">("pending");
  const [sel, setSel] = useState<string | null>(null);
  const [act, setAct] = useState<Act | null>(null);
  const all = st.moderation.filter((m) => kinds.includes(m.kind));
  const rows = all.filter((m) => (tab === "pending" ? m.status === "pending" : m.status !== "pending")).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const m = rows.find((x) => x.id === sel) ?? rows[0];
  const listing = m && (m.kind === "listing" || m.kind === "report") ? st.listings.find((l) => l.id === m.refId) : undefined;
  const unverified = m ? moderationOwnerUnverified(m) : null;
  const offer = m?.kind === "offer" ? st.offers.find((o) => o.id === m.refId) : undefined;
  const review = m?.kind === "review" ? st.reviews.find((r) => r.id === m.refId) : undefined;
  const kindLabel = (k: ModerationItem["kind"]) => ({ listing: tx("Listing", "লিস্টিং"), offer: tx("Studio offer", "স্টুডিও অফার"), review: tx("Review", "রিভিউ"), report: tx("Report", "রিপোর্ট") })[k];
  const canChange = m && (m.kind === "listing" || m.kind === "offer");
  return (
    <>
      <Tabs id={`mq-${kinds.join("")}`} value={tab} onChange={(t) => { setTab(t); setSel(null); }} tabs={[{ value: "pending", label: tx("Pending", "অপেক্ষমাণ"), count: all.filter((x) => x.status === "pending").length }, { value: "done", label: tx("Decided", "সিদ্ধান্ত হয়েছে") }]} />
      {rows.length === 0 ? <EmptyState title={tx("Nothing to review", "পর্যালোচনার কিছু নেই")} /> : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
          <ul className="space-y-2">{rows.map((x) => <li key={x.id}><button onClick={() => setSel(x.id)} className={cn("w-full rounded-lg border p-3 text-left transition-colors", m?.id === x.id ? "border-brand-500 bg-brand-50/50" : "border-line bg-surface hover:bg-ink-50")}><div className="flex items-center gap-2"><span className="text-[11px] font-semibold text-ink-500 uppercase">{kindLabel(x.kind)}</span>{x.aiFlag && <AlertTriangle className="h-3.5 w-3.5 text-warning-600" aria-label={tx("AI flag", "এআই ফ্ল্যাগ")} />}<span className="ml-auto"><StatusBadge status={x.status} /></span></div><p className="mt-1 line-clamp-2 text-[13.5px] font-medium text-ink-900">{x.title}</p><p className="text-[12px] text-ink-500">{x.reason} · {rel(x.createdAt)}</p></button></li>)}</ul>
          {m && (
            <Card className="p-5">
              <div className="flex flex-wrap items-center gap-2"><span className="text-[11.5px] font-semibold text-ink-500 uppercase">{kindLabel(m.kind)}</span><StatusBadge status={m.status} /></div>
              <p className="mt-1 text-[17px] font-semibold text-ink-900">{m.title}</p>
              <p className="text-[13px] text-ink-600">{m.reason}{m.reporter ? ` · ${tx("reported by", "রিপোর্টকারী")} ${m.reporter === "SYSTEM" ? tx("automatic check", "স্বয়ংক্রিয় যাচাই") : st.users.find((u) => u.id === m.reporter)?.name ?? m.reporter}` : ""}</p>
              {m.aiFlag && <div className="mt-3 flex items-start gap-2 rounded-md border border-warning-600/30 bg-warning-50 px-3 py-2 text-[12.5px] text-warning-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{tx("AI flag (advisory only, a person decides): ", "এআই ফ্ল্যাগ (শুধু পরামর্শ, সিদ্ধান্ত মানুষের): ")}{m.aiFlag}</span></div>}
              <div className="mt-4 rounded-lg border border-line p-4">
                {listing && <><div className="flex items-start justify-between gap-2"><div><p className="font-semibold text-ink-900">{L(listing.title)}</p><p className="text-[12.5px] text-ink-500">{st.users.find((u) => u.id === listing.sellerId)?.name} · {L(st.categories.find((c) => c.id === listing.category)?.name ?? { en: listing.category, bn: listing.category })}</p></div><StatusBadge status={listing.status} /></div><p className="mt-2 text-[13px] text-ink-700">{L(listing.summary)}</p><p className="mt-1 line-clamp-4 text-[12.5px] text-ink-500">{L(listing.description)}</p><p className="mt-2 text-[12.5px] tabular text-ink-700">{listing.packages.map((p) => `${L(p.name)} ${bdt(p.price)}`).join(" · ")}</p>{listing.status === "published" && <Link href={`/app/marketplace/${listing.slug}`} target="_blank" className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-brand-700 hover:underline">{tx("Open public page", "পাবলিক পেজ খুলুন")}<ExternalLink className="h-3 w-3" /></Link>}</>}
                {offer && <><p className="font-semibold text-ink-900">{L(offer.title)}</p><p className="text-[12.5px] text-ink-500">{st.users.find((u) => u.id === offer.ownerId)?.name}{offer.aiAssisted ? ` · ${tx("AI-assisted draft", "এআই-সহায়িত খসড়া")}` : ""}</p><p className="mt-2 text-[13px] text-ink-700">{L(offer.summary)}</p><p className="mt-2 text-[12.5px] tabular text-ink-700">{offer.packages.map((p) => `${L(p.name)} ${bdt(p.price)} / ${num(p.days)}d`).join(" · ")}</p><p className="mt-2 text-[12px] text-ink-500">{tx("Approving publishes it as a marketplace listing.", "অনুমোদন করলে এটি মার্কেটপ্লেস লিস্টিং হিসেবে প্রকাশ হবে।")}</p></>}
                {review && <><p className="text-[13px] text-ink-500">{tx(`${review.rating}★ by`, `${num(review.rating)}★ লিখেছেন`)} {st.users.find((u) => u.id === review.authorId)?.name}</p><p className="mt-1 text-[14px] text-ink-900">“{review.text}”</p></>}
                {!listing && !offer && !review && <p className="text-[13px] text-ink-500">{tx("Referenced item no longer exists.", "সংশ্লিষ্ট আইটেম আর নেই।")}</p>}
              </div>
              {m.status === "pending" && unverified && <p className="mt-4 rounded-lg bg-warning-50 px-3 py-2 text-[12.5px] text-warning-700" role="status">{tx("Seller verification is not complete. It must be approved before this can go public (BR-003).", "বিক্রেতার যাচাই সম্পন্ন হয়নি। প্রকাশের আগে তা অনুমোদন করতে হবে (BR-003)।")} <a className="font-medium underline" href="/app/ops/verifications">{tx("Open verifications", "যাচাই দেখুন")}</a></p>}
              {!ro && m.status === "pending" && (
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <Button variant="ghost" className="text-danger-600" onClick={() => setAct(m.kind === "report" || m.kind === "review" ? "removed" : "rejected")}><Trash2 className="h-4 w-4" />{m.kind === "report" || m.kind === "review" ? tx("Remove content", "কনটেন্ট সরান") : tx("Reject", "নাকচ")}</Button>
                  {canChange && <Button variant="secondary" onClick={() => setAct("changes")}><PencilLine className="h-4 w-4" />{tx("Request changes", "পরিবর্তন চান")}</Button>}
                  <Button onClick={() => setAct("approved")}><Check className="h-4 w-4" />{m.kind === "report" ? tx("No violation", "লঙ্ঘন নেই") : tx("Approve", "অনুমোদন")}</Button>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
      <DecisionDialog open={!!act} onClose={() => setAct(null)} requireNote={act !== "approved"} tone={act === "removed" || act === "rejected" ? "danger" : "primary"}
        title={act === "approved" ? tx("Approve?", "অনুমোদন?") : act === "changes" ? tx("Request changes", "পরিবর্তন চান") : tx("Remove or reject?", "সরাবেন বা নাকচ করবেন?")}
        description={tx("The owner is notified. Decisions can be appealed through support (working assumption).", "মালিককে জানানো হবে। সাপোর্টের মাধ্যমে আপিল করা যায় (কার্যকর অনুমান)।")}
        confirm={tx("Confirm", "নিশ্চিত")}
        onConfirm={(n) => { if (m && act) { try { decideModeration(m.id, act, n); toast.success(tx("Decision saved", "সিদ্ধান্ত সংরক্ষিত")); } catch { toast.error(tx("Seller is not verified yet", "বিক্রেতা এখনো যাচাইকৃত নন"), tx("Approve the seller's verification first (BR-003). You can still request changes.", "আগে বিক্রেতার যাচাই অনুমোদন করুন (BR-003)। পরিবর্তনও চাইতে পারেন।")); setAct(null); return; } } setAct(null); setSel(null); }} />
    </>
  );
}

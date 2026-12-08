"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Play, X } from "lucide-react";
import { useApp } from "@/store";
import { syncRefunds, useServerSync } from "@/services/server-sync";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { decideRefund, processRefund } from "@/services/billing";
import type { Refund } from "@/data/types";

/** F-12 Refunds with maker-checker: requester cannot approve their own refund; approved refunds run through the simulated PSP (FR-PAY-008). */
export default function Refunds() {
  const { tx, bdt, rel } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  useServerSync(syncRefunds, []);
  // Reconcile and refund decisions are Finance-only (guarded in services/billing); Admin and Auditor view only.
  const ro = role !== "FIN";
  const [tab, setTab] = useState<"requested" | "approved" | "done">("requested");
  const [act, setAct] = useState<{ r: Refund; approve: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  if (!user) return null;
  const groups = { requested: st.refunds.filter((r) => r.status === "requested"), approved: st.refunds.filter((r) => r.status === "approved"), done: st.refunds.filter((r) => r.status === "processed" || r.status === "rejected") };
  const name = (id?: string) => (id ? st.users.find((u) => u.id === id)?.name ?? id : "—");
  return (
    <div>
      <PageHeader title={tx("Refunds", "রিফান্ড")} subtitle={tx("Two people are needed: one requests, a different finance user approves.", "দুজন লাগে: একজন অনুরোধ করেন, অন্য একজন ফাইন্যান্স ব্যবহারকারী অনুমোদন দেন।")} />
      <SimNotice className="mb-4">{tx("Tip: sign in as Finance (Shirin) to approve refunds requested by Ops (Arif). Provider refunds are simulated.", "টিপ: অপস (আরিফ)-এর অনুরোধ করা রিফান্ড অনুমোদনে ফাইন্যান্স (শিরিন) হিসেবে সাইন ইন করুন। প্রোভাইডার রিফান্ড অনুকরণ।")}</SimNotice>
      <Tabs id="rf" value={tab} onChange={setTab} tabs={[{ value: "requested", label: tx("To approve", "অনুমোদন বাকি"), count: groups.requested.length }, { value: "approved", label: tx("To process", "প্রক্রিয়া বাকি"), count: groups.approved.length }, { value: "done", label: tx("Closed", "বন্ধ"), count: groups.done.length }]} />
      <div className="mt-4 space-y-3">
        {groups[tab].length === 0 && <EmptyState compact title={tx("Nothing here", "এখানে কিছু নেই")} />}
        {groups[tab].map((r) => {
          const p = st.payments.find((x) => x.id === r.paymentId);
          const o = st.orders.find((x) => x.id === r.orderId);
          const own = r.requestedBy === user.id;
          return (
            <Card key={r.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink-900">{<Code v={r.code} />}</p><StatusBadge status={r.status} /></div>
                <p className="text-[13px] text-ink-700">{r.reason}</p>
                <p className="text-[12px] text-ink-500">{tx("Requested by", "অনুরোধকারী")} {name(r.requestedBy)} · {rel(r.createdAt)}{r.approvedBy ? ` · ${tx("checked by", "যাচাইকারী")} ${name(r.approvedBy)}` : ""} · {p && <Link href={`/app/payments/${p.id}`} className="text-brand-700 hover:underline">{<Code v={p.code} />}</Link>}{o ? ` · ${o.code}` : ""}</p>
              </div>
              <p className="text-[18px] font-semibold tabular">{bdt(r.amount)}{p && r.amount < p.amount && <span className="block text-right text-[11px] font-normal text-ink-500">{tx("partial", "আংশিক")}</span>}</p>
              {r.status === "requested" && !ro && (own ? <span className="rounded bg-ink-100 px-2 py-1 text-[12px] text-ink-600">{tx("You requested this. Another approver is needed.", "আপনি অনুরোধ করেছেন। অন্য অনুমোদনকারী দরকার।")}</span> : <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => { setAct({ r, approve: false }); setNote(""); }}><X className="h-4 w-4" />{tx("Reject", "নাকচ")}</Button><Button size="sm" onClick={() => { setAct({ r, approve: true }); setNote(""); }}><Check className="h-4 w-4" />{tx("Approve", "অনুমোদন")}</Button></div>)}
              {r.status === "approved" && !ro && <Button size="sm" loading={busy === r.id} onClick={async () => { setBusy(r.id); await processRefund(r.id); setBusy(null); toast.success(tx("Refund sent to provider (DEMO)", "রিফান্ড প্রোভাইডারে পাঠানো হয়েছে (ডেমো)")); }}><Play className="h-4 w-4" />{tx("Run provider refund", "প্রোভাইডার রিফান্ড চালান")}</Button>}
            </Card>
          );
        })}
      </div>
      <Dialog open={!!act} onOpenChange={(v) => !v && setAct(null)} size="sm" title={act?.approve ? tx("Approve refund?", "রিফান্ড অনুমোদন?") : tx("Reject refund?", "রিফান্ড নাকচ?")} description={act ? `${act.r.code} · ${bdt(act.r.amount)}` : undefined}
        footer={<><Button variant="ghost" onClick={() => setAct(null)}>{tx("Cancel", "বাতিল")}</Button><Button variant={act?.approve ? "primary" : "danger"} disabled={note.trim().length < 3} onClick={() => { if (!act) return; decideRefund(act.r.id, act.approve, note); toast.success(act.approve ? tx("Approved", "অনুমোদিত") : tx("Rejected", "নাকচ")); setAct(null); }}>{act?.approve ? tx("Approve", "অনুমোদন") : tx("Reject", "নাকচ")}</Button></>}>
        <Field label={tx("Note for the audit log", "অডিট লগের জন্য নোট")} required><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </Dialog>
    </div>
  );
}

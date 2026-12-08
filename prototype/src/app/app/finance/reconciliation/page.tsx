"use client";
import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, RefreshCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { StatusBadge } from "@/components/shared/status";
import { toast } from "@/components/ui/toast";
import { METHOD_LABEL } from "@/components/shared/payment-bits";
import { reconcile } from "@/services/billing";

/** F-11 Reconciliation: match verified payments to the provider settlement file (SIM). Mismatches are flagged, not auto-fixed. */
export default function Reconciliation() {
  const { tx, L, bdt, date, num } = useI18n();
  const { role } = useSession();
  const st = useApp();
  // Reconcile and refund decisions are Finance-only (guarded in services/billing); Admin and Auditor view only.
  const ro = role !== "FIN";
  const [sel, setSel] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const open = st.payments.filter((p) => p.status === "succeeded" && !p.reconciled);
  const dupes = st.payments.filter((p) => p.callbacks.some((c) => c.duplicate));
  // DEMO provider file: every unreconciled payment appears, except one with a 1-taka difference to show a mismatch.
  const file = open.map((p, i) => ({ id: p.id, amount: i === 1 ? p.amount - 1 : p.amount }));
  const match = (id: string) => { const p = open.find((x) => x.id === id)!; const f = file.find((x) => x.id === id); return f && f.amount === p.amount; };
  const matchable = open.filter((p) => match(p.id)).map((p) => p.id);
  return (
    <div>
      <PageHeader title={tx("Reconciliation", "রিকনসিলিয়েশন")} subtitle={tx("Match verified payments with what the provider settled. Differences are flagged for review.", "যাচাইকৃত পেমেন্ট প্রোভাইডারের সেটেলমেন্টের সাথে মেলান। পার্থক্য পর্যালোচনার জন্য চিহ্নিত হয়।")}
        actions={<Button variant="secondary" onClick={() => { setLoaded(true); toast.success(tx("Provider file loaded (DEMO)", "প্রোভাইডার ফাইল লোড হয়েছে (ডেমো)")); }}><FileSpreadsheet className="h-4 w-4" />{tx("Load provider file", "প্রোভাইডার ফাইল লোড")}</Button>} />
      <SimNotice className="mb-4">{tx("The provider settlement file is generated in the browser. One line has a deliberate ৳1 difference to show mismatch handling.", "প্রোভাইডার সেটেলমেন্ট ফাইল ব্রাউজারে তৈরি। অমিল দেখাতে একটি লাইনে ইচ্ছাকৃত ৳১ পার্থক্য রাখা হয়েছে।")}</SimNotice>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("To reconcile", "রিকনসাইল বাকি")}</p><p className="text-[22px] font-semibold tabular">{num(open.length)}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("Reconciled", "রিকনসাইলড")}</p><p className="text-[22px] font-semibold tabular">{num(st.payments.filter((p) => p.reconciled).length)}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-ink-500">{tx("Duplicate callbacks ignored", "উপেক্ষিত ডুপ্লিকেট কলব্যাক")}</p><p className="text-[22px] font-semibold tabular">{num(dupes.length)}</p></Card>
      </div>
      <Card className="mt-5">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
          <p className="flex-1 font-semibold text-ink-900">{tx("Unreconciled payments", "রিকনসাইল-বাকি পেমেন্ট")}</p>
          {loaded && <Button size="sm" variant="ghost" disabled={ro} onClick={() => setSel(matchable)}>{tx("Select all matched", "মিলে যাওয়া সব বাছুন")}</Button>}
          <Button size="sm" disabled={ro || sel.length === 0} onClick={() => { reconcile(sel); toast.success(tx(`${sel.length} payments reconciled`, `${num(sel.length)}টি পেমেন্ট রিকনসাইলড`)); setSel([]); }}><RefreshCcw className="h-4 w-4" />{tx(`Mark reconciled (${sel.length})`, `রিকনসাইলড চিহ্নিত (${num(sel.length)})`)}</Button>
        </div>
        {open.length === 0 ? <p className="flex items-center gap-2 px-5 py-6 text-[13px] text-success-700"><CheckCircle2 className="h-4 w-4" />{tx("Everything is reconciled.", "সব রিকনসাইলড।")}</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-[13px]">
            <thead><tr className="bg-ink-50/60 text-left text-[12px] text-ink-500"><th className="w-10 px-5 py-2" /><th className="px-3 py-2 font-medium">{tx("Payment", "পেমেন্ট")}</th><th className="px-3 py-2 font-medium">{tx("Our amount", "আমাদের পরিমাণ")}</th><th className="px-3 py-2 font-medium">{tx("Provider file", "প্রোভাইডার ফাইল")}</th><th className="px-3 py-2 font-medium">{tx("Result", "ফলাফল")}</th></tr></thead>
            <tbody className="divide-y divide-line">{open.map((p) => { const f = file.find((x) => x.id === p.id)!; const m = match(p.id); return (
              <tr key={p.id}>
                <td className="px-5 py-2.5"><Checkbox checked={sel.includes(p.id)} disabled={ro || !loaded || !m} onChange={(v) => setSel(v ? [...sel, p.id] : sel.filter((x) => x !== p.id))} /></td>
                <td className="px-3 py-2.5"><b className="font-medium text-ink-900">{p.code}</b><span className="block text-[11.5px] text-ink-400">{L(METHOD_LABEL[p.method])} · {date(p.createdAt)}</span></td>
                <td className="px-3 py-2.5 tabular">{bdt(p.amount)}</td>
                <td className="px-3 py-2.5 tabular">{loaded ? bdt(f.amount) : "—"}</td>
                <td className="px-3 py-2.5">{!loaded ? <span className="text-ink-400">{tx("Load file", "ফাইল লোড করুন")}</span> : m ? <StatusBadge status="matched" /> : <span className="rounded bg-danger-50 px-1.5 py-0.5 text-[12px] font-medium text-danger-700">{tx(`Mismatch ${bdt(p.amount - f.amount)} · raise with provider`, `অমিল ${bdt(p.amount - f.amount)} · প্রোভাইডারকে জানান`)}</span>}</td>
              </tr>); })}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}

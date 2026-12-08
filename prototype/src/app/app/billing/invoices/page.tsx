"use client";
import { useState } from "react";
import { CreditCard, Printer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, Panel, EASE } from "@/components/ent/kit";
import { motion } from "motion/react";
import { lastMonths } from "@/services/metrics";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { PaymentSimulator } from "@/components/shared/payment-simulator";
import { InvoiceDoc, orderReceipt } from "@/components/shared/payment-bits";
import { payInvoice } from "@/services/billing";
import type { Invoice } from "@/data/types";

/** F-03 Invoices and receipts for me and the organisations I belong to (FR-PAY-005, FR-SUB-003). */
export default function Invoices() {
  const { tx, L, bdt, date, num } = useI18n();
  const { user, memberships } = useSession();
  const st = useApp();
  const [open, setOpen] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState(false);
  const [pick, setTab] = useState<"due" | "paid" | "all" | null>(null);
  if (!user) return null;
  const orgIds = new Set(memberships.filter((m) => m.roles.some((r) => ["INS", "SME", "BUY"].includes(r))).map((m) => m.orgId));
  const billed = st.invoices.filter((i) => i.status !== "draft" && (i.userId === user.id || orgIds.has(i.orgId))).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const receipts = st.orders.filter((o) => o.buyerId === user.id && !st.payments.some((p) => p.orderId === o.id && p.invoiceId)).map((o) => orderReceipt(st, o.id)).filter((x): x is NonNullable<typeof x> => !!x);
  const mine = [...billed, ...receipts.map((r) => r.inv)].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const groups = { due: mine.filter((i) => i.status === "issued" || i.status === "overdue"), paid: mine.filter((i) => i.status === "paid"), all: mine };
  const tab = pick ?? (groups.due.length ? "due" : "all");
  const dueSum = groups.due.reduce((a, i) => a + i.amount + i.vat, 0);
  const paidSum = groups.paid.reduce((a, i) => a + i.amount + i.vat, 0);
  const months = lastMonths(6);
  const byMonth = months.map((m) => groups.paid.filter((i) => i.issuedAt.slice(0, 7) === m).reduce((a, i) => a + i.amount + i.vat, 0));
  const maxM = Math.max(1, ...byMonth);
  const KINDS = [["subscription", tx("Subscription", "সাবস্ক্রিপশন"), "#0f5c4d"], ["order", tx("Orders", "অর্ডার"), "#1d7340"], ["cohort", tx("Programmes", "কর্মসূচি"), "#3c4aa8"], ["package", tx("Packages", "প্যাকেজ"), "#c27a12"]] as const;
  const byKind = KINDS.map(([k]) => mine.filter((i) => i.kind === k).reduce((a, i) => a + i.amount + i.vat, 0));
  const allSum = Math.max(1, byKind.reduce((a, b) => a + b, 0));
  const live = open ? st.invoices.find((i) => i.id === open.id) ?? open : null;
  return (
    <div>
      <EntHero
        eyebrow={tx("Invoices and receipts", "ইনভয়েস ও রসিদ")}
        title={groups.due.length ? tx(`${bdt(dueSum)} to pay`, `${bdt(dueSum)} পরিশোধ বাকি`) : tx("You're all paid up", "সব পরিশোধিত")}
        sub={tx("Subscriptions, programme fees and order receipts. Tap any row to see the full invoice.", "সাবস্ক্রিপশন, কর্মসূচি ফি ও অর্ডারের রসিদ। পুরো ইনভয়েস দেখতে যেকোনো সারিতে চাপুন।")}
        art={
          <div className="grid grid-cols-2 gap-2.5">
            {([[tx("To pay", "পরিশোধ বাকি"), dueSum, groups.due.length, "due"], [tx("Paid so far", "এ পর্যন্ত পরিশোধিত"), paidSum, groups.paid.length, "paid"]] as const).map(([l, v, n, k]) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`rounded-2xl border p-3.5 text-left transition ${tab === k ? "border-lime-300/60 bg-white/[0.1]" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"}`}>
                <p className="text-[11.5px] text-white/60">{l}</p>
                <p className="mt-1.5 text-[20px] leading-none font-semibold tabular">{bdt(v)}</p>
                <p className="mt-1 text-[11.5px] text-white/45">{tx(`${n} invoice${n === 1 ? "" : "s"}`, `${num(n)}টি ইনভয়েস`)}</p>
              </button>
            ))}
          </div>
        }
      />
      {mine.length > 0 && (
        <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <Panel icon="chart" tone="#0f5c4d" title={tx("Paid by month", "মাস অনুযায়ী পরিশোধ")} sub={tx("Last six months", "গত ছয় মাস")}>
            <div className="flex h-28 items-end gap-2">
              {byMonth.map((v, i) => (
                <div key={months[i]} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="relative flex h-20 w-full max-w-[34px] items-end overflow-hidden rounded-lg bg-[#eaf2ee]">
                    <motion.div initial={{ height: 0 }} whileInView={{ height: `${(v / maxM) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.07, duration: 0.7, ease: EASE }} className="w-full rounded-lg bg-brand-600" title={bdt(v)} />
                  </div>
                  <span className="text-[11px] text-ink-500">{date(`${months[i]}-01`, "month")}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel icon="pie" tone="#7a3670" title={tx("Where it goes", "কোথায় খরচ")} sub={tx("All invoices by type", "ধরন অনুযায়ী সব ইনভয়েস")} delay={0.05}>
            <div className="flex h-3 overflow-hidden rounded-full bg-ink-100">
              {KINDS.map(([k, , c], i) => byKind[i] > 0 && <motion.span key={k} initial={{ width: 0 }} whileInView={{ width: `${(byKind[i] / allSum) * 100}%` }} viewport={{ once: true }} transition={{ delay: 0.1 + i * 0.1, duration: 0.7, ease: EASE }} style={{ background: c }} />)}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2.5">
              {KINDS.map(([k, l, c], i) => <li key={k} className="flex items-center gap-2 text-[12.5px]"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} /><span className="flex-1 text-ink-600">{l}</span><span className="font-medium text-ink-900 tabular">{bdt(byKind[i])}</span></li>)}
            </ul>
          </Panel>
        </div>
      )}
      <Tabs id="inv" value={tab} onChange={setTab} tabs={[{ value: "due", label: tx("To pay", "পরিশোধ বাকি"), count: groups.due.length }, { value: "paid", label: tx("Paid", "পরিশোধিত"), count: groups.paid.length }, { value: "all", label: tx("All", "সব"), count: mine.length }]} />
      <div className="mt-4">
        <DataTable rows={groups[tab]} onRowClick={(i) => { setOpen(i); setPaying(false); }} search={(i) => `${i.code} ${i.description.en} ${i.description.bn}`} exportName="invoices" empty={{ title: tab === "due" ? tx("Nothing to pay", "পরিশোধের কিছু নেই") : tx("No invoices", "কোনো ইনভয়েস নেই") }}
          rowClassName={(i) => (i.status === "overdue" ? "bg-danger-50/40" : undefined)}
          columns={[
            { key: "c", header: tx("Invoice", "ইনভয়েস"), cell: (i) => <span><span className="font-medium text-ink-900">{i.code}</span><span className="block text-[11.5px] text-ink-400">{L(i.description)}</span></span> },
            { key: "k", header: tx("Type", "ধরন"), cell: (i) => ({ subscription: tx("Subscription", "সাবস্ক্রিপশন"), cohort: tx("Programme", "কর্মসূচি"), order: tx("Order", "অর্ডার"), package: tx("Package", "প্যাকেজ") })[i.kind], hideOnMobile: true },
            { key: "a", header: tx("Total", "মোট"), cell: (i) => <span className="tabular">{bdt(i.amount + i.vat)}</span>, sort: (i) => i.amount + i.vat },
            { key: "d", header: tx("Due", "নির্ধারিত"), cell: (i) => date(i.dueAt), sort: (i) => i.dueAt, hideOnMobile: true },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (i) => <StatusBadge status={i.status} /> },
          ]} />
      </div>
      <Dialog open={!!live} onOpenChange={(v) => !v && setOpen(null)} size="lg" title={live ? live.code : ""}
        footer={live && !paying ? <><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />{tx("Print / PDF", "প্রিন্ট / পিডিএফ")}</Button>{(live.status === "issued" || live.status === "overdue") && <Button onClick={() => setPaying(true)}><CreditCard className="h-4 w-4" />{tx(`Pay ${bdt(live.amount + live.vat)}`, `${bdt(live.amount + live.vat)} পরিশোধ`)}</Button>}</> : undefined}>
        {live && (paying ? <PaymentSimulator amount={live.amount + live.vat} onCancel={() => setPaying(false)} onResult={async (m, o) => { await payInvoice(live.id, m, o); if (o === "succeeded") { toast.success(tx("Paid. Receipt is ready.", "পরিশোধিত। রসিদ প্রস্তুত।")); setPaying(false); } }} /> : <InvoiceDoc inv={live} payment={receipts.find((r) => r.inv.id === live.id)?.pay} />)}
      </Dialog>
    </div>
  );
}

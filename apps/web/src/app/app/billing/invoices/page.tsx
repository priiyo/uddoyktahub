"use client";
import { useState } from "react";
import { CreditCard, Printer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero } from "@/components/ent/kit";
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
  const live = open ? st.invoices.find((i) => i.id === open.id) ?? open : null;
  return (
    <div>
      <EntHero
        eyebrow={tx("Invoices and receipts", "ইনভয়েস ও রসিদ")}
        title={groups.due.length ? tx(`${bdt(dueSum)} to pay`, `${bdt(dueSum)} পরিশোধ বাকি`) : tx("You're all paid up", "সব পরিশোধিত")}
        sub={tx("Subscriptions, programme fees and order receipts.", "সাবস্ক্রিপশন, কর্মসূচি ফি ও অর্ডারের রসিদ।")}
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
      <Tabs id="inv" value={tab} onChange={setTab} tabs={[{ value: "due", label: tx("To pay", "পরিশোধ বাকি"), count: groups.due.length }, { value: "paid", label: tx("Paid", "পরিশোধিত"), count: groups.paid.length }, { value: "all", label: tx("All", "সব"), count: mine.length }]} />
      <div className="mt-4">
        <DataTable rows={groups[tab]} onRowClick={(i) => { setOpen(i); setPaying(false); }} search={(i) => `${i.code} ${i.description.en} ${i.description.bn}`} exportName="invoices" empty={{ title: tab === "due" ? tx("Nothing to pay", "পরিশোধের কিছু নেই") : tx("No invoices", "কোনো ইনভয়েস নেই") }}
          rowClassName={(i) => (i.status === "overdue" ? "bg-danger-50/40" : undefined)}
          columns={[
            { key: "c", header: tx("Invoice", "ইনভয়েস"), cell: (i) => <span><span className="font-medium text-ink-900">{<Code v={i.code} />}</span><span className="block text-[11.5px] text-ink-400">{L(i.description)}</span></span> },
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

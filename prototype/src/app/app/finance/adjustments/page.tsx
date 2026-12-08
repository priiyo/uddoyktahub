"use client";
import { useState } from "react";
import { FileDown, PauseCircle, PlayCircle, PlusCircle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { addAdjustment, setSettlementStatus } from "@/services/billing";
import { downloadText, toCsv } from "@/lib/download";
import type { Settlement } from "@/data/types";

/** F-14 Settlement statements and adjustments (FR-PAY-007). Statements are records; no payout is executed here (BR-012, AP-02). */
export default function Adjustments() {
  const { tx, bdt, date, num } = useI18n();
  const { role } = useSession();
  const st = useApp();
  // Settlement holds, statements and adjustments are Finance actions (services/billing guard); Admin and Auditor view only.
  const canAct = role === "FIN";
  const [adj, setAdj] = useState<Settlement | null>(null);
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? id;
  const statement = (s: Settlement) => downloadText(`${s.code}.csv`, toCsv([["Statement", s.code], ["Seller", name(s.sellerId)], ["Period", s.period], ["Gross", s.gross], ["Platform fee", s.fee], ["Net owed", s.net], ["Orders", s.orders.join(" ")], ["Note", "DEMO record. No payout executed by the platform."]]), "text/csv");
  return (
    <div>
      <PageHeader title={tx("Settlements and adjustments", "সেটেলমেন্ট ও সমন্বয়")} subtitle={tx("Monthly statements of what each seller earned, with holds and audited adjustments.", "প্রতি বিক্রেতার মাসিক আয়ের বিবরণী, হোল্ড ও অডিটকৃত সমন্বয়সহ।")} />
      <SimNotice className="mb-4">{tx("A statement is a record. Marking it settled means the provider or bank confirmed the transfer outside UddoyktaHub. The platform holds no balance.", "বিবরণী একটি রেকর্ড। নিষ্পত্তি চিহ্নিত করা মানে প্রোভাইডার বা ব্যাংক উদ্যোক্তাহাবের বাইরে স্থানান্তর নিশ্চিত করেছে। প্ল্যাটফর্ম কোনো ব্যালান্স রাখে না।")}</SimNotice>
      <DataTable rows={st.settlements} search={(s) => `${s.code} ${name(s.sellerId)} ${s.period}`} exportName="settlements"
        filters={[{ key: "s", label: tx("Status", "অবস্থা"), options: ["scheduled", "processing", "settled", "on_hold"].map((v) => ({ value: v, label: v })), test: (s, v) => s.status === v }]}
        columns={[
          { key: "c", header: tx("Statement", "বিবরণী"), cell: (s) => <span><span className="font-medium text-ink-900">{<Code v={s.code} />}</span><span className="block text-[11.5px] text-ink-400">{name(s.sellerId)} · {s.period} · {tx(`${s.orders.length} orders`, `${num(s.orders.length)}টি অর্ডার`)}</span></span> },
          { key: "g", header: tx("Gross", "মোট"), cell: (s) => <span className="tabular">{bdt(s.gross)}</span>, hideOnMobile: true },
          { key: "f", header: tx("Fee", "ফি"), cell: (s) => <span className="tabular text-ink-500">{bdt(s.fee)}</span>, hideOnMobile: true },
          { key: "n", header: tx("Net owed", "নিট প্রাপ্য"), cell: (s) => <span className="tabular font-medium">{bdt(s.net)}</span>, sort: (s) => s.net },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (s) => <span><StatusBadge status={s.status} />{s.settledAt && <span className="block text-[11px] text-ink-400">{date(s.settledAt)}</span>}</span> },
          { key: "a", header: "", cell: (s) => (
            <span className="flex justify-end gap-1">
              <Button size="sm" variant="ghost" aria-label={tx("Download statement", "বিবরণী ডাউনলোড")} onClick={() => statement(s)}><FileDown className="h-4 w-4" /></Button>
              {canAct && s.status !== "settled" && <>
                <Button size="sm" variant="ghost" aria-label={tx("Adjust", "সমন্বয়")} onClick={() => { setAdj(s); setAmount(0); setNote(""); }}><PlusCircle className="h-4 w-4" /></Button>
                {s.status === "on_hold" ? <Button size="sm" variant="ghost" onClick={() => { setSettlementStatus(s.id, "scheduled", "Hold released"); toast.success(tx("Hold released", "হোল্ড তোলা হয়েছে")); }}><PlayCircle className="h-4 w-4" />{tx("Release", "ছাড়ুন")}</Button>
                  : <Button size="sm" variant="ghost" onClick={() => { setSettlementStatus(s.id, "on_hold", "Placed on hold by finance"); toast.info(tx("Placed on hold", "হোল্ডে রাখা হয়েছে")); }}><PauseCircle className="h-4 w-4" />{tx("Hold", "হোল্ড")}</Button>}
                {s.status === "processing" && <Button size="sm" variant="secondary" onClick={() => { setSettlementStatus(s.id, "settled", "External transfer confirmed (DEMO evidence ref)"); toast.success(tx("Marked settled", "নিষ্পত্তি চিহ্নিত")); }}>{tx("Confirm settled", "নিষ্পত্তি নিশ্চিত")}</Button>}
                {s.status === "scheduled" && <Button size="sm" variant="secondary" onClick={() => { setSettlementStatus(s.id, "processing", "Statement issued"); toast.success(tx("Statement issued", "বিবরণী ইস্যু হয়েছে")); }}>{tx("Issue", "ইস্যু")}</Button>}
              </>}
            </span>) },
        ]} />
      <div className="mt-5"><PlaceholderPanel status="E" title={tx("Payout execution", "পেআউট সম্পাদন")} note={tx("Sending money to sellers is not built (BR-012, C-02; pending AP-02). Only an external evidence reference is recorded when a statement is settled.", "বিক্রেতাদের টাকা পাঠানো তৈরি হয়নি (BR-012, C-02; AP-02-এর অপেক্ষায়)। বিবরণী নিষ্পত্তি হলে শুধু বাইরের প্রমাণের রেফারেন্স রাখা হয়।")} /></div>
      <Dialog open={!!adj} onOpenChange={(v) => !v && setAdj(null)} size="sm" title={tx(`Adjust ${adj?.code ?? ""}`, `সমন্বয় ${adj?.code ?? ""}`)} description={tx("Positive adds to net owed, negative deducts. Every adjustment is audited.", "ধনাত্মক নিট প্রাপ্যে যোগ, ঋণাত্মক বিয়োগ। প্রতিটি সমন্বয় অডিট হয়।")}
        footer={<><Button variant="ghost" onClick={() => setAdj(null)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={!amount || note.trim().length < 5} onClick={() => { if (!adj) return; addAdjustment(adj.id, amount, note); toast.success(tx("Adjustment recorded", "সমন্বয় রেকর্ড হয়েছে")); setAdj(null); }}>{tx("Record adjustment", "সমন্বয় রেকর্ড")}</Button></>}>
        <div className="space-y-3"><Field label={tx("Amount (৳)", "পরিমাণ (৳)")}><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field><Field label={tx("Reason", "কারণ")} required><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
      </Dialog>
    </div>
  );
}

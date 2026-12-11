"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ArrowLeft, Printer, CheckCircle2, CreditCard, FileText, MessageSquare, Package, PlayCircle, RotateCcw, Send, Star, Upload, XCircle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { KeyValue } from "@/components/shared/page-header";
import { OrderNow, OrderTrack } from "@/components/market/order-track";
import { InvoiceDoc, orderReceipt } from "@/components/shared/payment-bits";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Timeline } from "@/components/shared/timeline";
import { StatusBadge, statusLabel } from "@/components/shared/status";
import { FileDrop } from "@/components/shared/file-drop";
import { EmptyState } from "@/components/ui/empty";
import { Celebrate } from "@/components/academy/celebrate";
import { toast } from "@/components/ui/toast";
import { addOrderNote, canViewOrder, leaveReview, orderAction } from "@/services/market";
import { isServerId, serverError, syncOrders, useServerSync } from "@/services/server-sync";
import { cn } from "@/lib/utils";
import { canOpenDispute, disputeWindowEnd, respondBy, sellerResponseHours } from "@/services/policy";


function Detail() {
  const { orderId } = useParams<{ orderId: string }>();
  const { tx, L, bdt, num, date, dateTime, lang } = useI18n();
  const { user, role, session } = useSession();
  const router = useRouter();
  const sp = useSearchParams();
  const st = useApp();
  const o = st.orders.find((x) => x.id === orderId);
  const [dlg, setDlg] = useState<null | "deliver" | "revision" | "cancel" | "review" | "start" | "decline">(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState("");
  const [party, setParty] = useState(false);
  const [rcpt, setRcpt] = useState(false);
  useEffect(() => { if (sp.get("cancel") === "1") setDlg("cancel"); }, [sp]);
  useServerSync(syncOrders, [orderId]);
  if (!o) return <EmptyState title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} action={<Link href="/app/orders"><Button size="sm">{tx("All orders", "সব অর্ডার")}</Button></Link>} />;
  if (!canViewOrder(o, user?.id, role, session.orgId)) return <EmptyState kind="lock" title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} body={tx("You can only open orders you are part of.", "শুধু নিজের অর্ডার খুলতে পারবেন।")} action={<Link href="/app/orders"><Button size="sm">{tx("All orders", "সব অর্ডার")}</Button></Link>} />;
  const isBuyer = user?.id === o.buyerId;
  const isSeller = user?.id === o.sellerId;
  const party_ok = isBuyer || isSeller;
  const buyer = st.users.find((u) => u.id === o.buyerId)!;
  const seller = st.users.find((u) => u.id === o.sellerId)!;
  const pays = st.payments.filter((p) => p.orderId === o.id);
  const rc = orderReceipt(st, o.id);
  const inv = st.invoices.find((i) => pays.some((p) => p.invoiceId === i.id)) ?? rc?.inv;
  const dispute = st.disputes.find((d) => d.orderId === o.id);
  const listing = st.listings.find((l) => l.id === o.listingId);
  async function act(a: string, n?: string, f?: string[]) {
    try { await orderAction(o!.id, a, n, f); } catch (e) { const srv = serverError(e); if (srv) return toast.error(srv); return toast.error(String((e as Error).message) === "ORDER_EXPIRED" ? tx(`This order expired: it was not accepted within ${sellerResponseHours()} hours.`, `এই অর্ডারের মেয়াদ শেষ: ${sellerResponseHours()} ঘণ্টার মধ্যে গ্রহণ করা হয়নি।`) : tx("That action isn't allowed now", "এখন এই কাজ করা যাবে না")); }
    setDlg(null); setText(""); setFiles([]);
    if (a === "accept") { setParty(true); setTimeout(() => { setParty(false); setDlg("review"); }, 1400); }
    toast.success(statusLabel(useApp.getState().orders.find((x) => x.id === o!.id)?.status ?? o!.status, lang));
  }
  const fee = Math.round((o.amount * o.feePct) / 100);
  const rb = respondBy(o);
  const dwe = disputeWindowEnd(o);
  return (
    <div>
      <Celebrate show={party} label={tx("Order complete 🎉", "অর্ডার সম্পন্ন 🎉")} />
      <Link href="/app/orders" className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[13px] font-medium text-ink-700 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Orders", "অর্ডার")}</Link>
      <section className="relative mb-5 overflow-hidden rounded-[24px] bg-night-900 text-white">
        <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[12.5px] text-white/55"><span className="font-mono">{<Code v={o.code} />}</span><StatusBadge status={o.status} />{o.rfqId && <span className="rounded bg-white/10 px-1.5 text-[11px] text-white/70">{tx("From RFQ", "আরএফকিউ থেকে")}</span>}</p>
              <h1 className="mt-1.5 text-[24px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">{L(o.title)}</h1>
              <p className="mt-1 text-[13px] text-white/60">{isSeller ? tx(`for ${buyer.name}`, `${buyer.name}-এর জন্য`) : tx(`by ${seller.name}`, `${seller.name}-এর কাছ থেকে`)} · {o.tier}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right"><p className="text-[11.5px] text-white/55">{tx("Order value", "অর্ডার মূল্য")}</p><p className="text-[24px] leading-none font-semibold text-lime-300 tabular">{bdt(o.amount)}</p>{!["completed", "cancelled", "refunded"].includes(o.status) && <p className="mt-1 text-[11.5px] text-white/55">{(() => { const d = Math.ceil((new Date(o.dueAt).getTime() - Date.now()) / 864e5); return d >= 0 ? tx(`due in ${d} day${d === 1 ? "" : "s"}`, `${num(d)} দিনের মধ্যে`) : tx(`${-d} day${d === -1 ? "" : "s"} late`, `${num(-d)} দিন দেরি`); })()}</p>}</div>
              {party_ok && <Link href={`/app/orders/${o.id}/messages`}><Button variant="ghost" className="border border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white"><MessageSquare className="h-4 w-4" />{tx("Messages", "বার্তা")}</Button></Link>}
            </div>
          </div>
          <div className="mt-7"><OrderTrack o={o} dark /></div>
          <OrderNow o={o} viewer={isBuyer ? "buyer" : isSeller ? "seller" : "other"} sellerName={seller.name} />
        </div>
      </section>
      {["cancelled", "disputed", "refunded"].includes(o.status) && <div className={cn("mb-5 flex items-center gap-3 rounded-lg px-4 py-3 text-[13.5px]", o.status === "disputed" ? "bg-warning-50 text-warning-700" : "bg-ink-100 text-ink-700")}><AlertTriangle className="h-4 w-4" />{o.status === "disputed" ? tx("This order is in dispute. Marketplace operations will contact both sides.", "এই অর্ডার বিরোধে আছে। মার্কেটপ্লেস অপারেশনস উভয় পক্ষের সঙ্গে যোগাযোগ করবে।") : o.status === "refunded" ? tx("This order was refunded.", "এই অর্ডারের রিফান্ড হয়েছে।") : tx("This order was cancelled.", "এই অর্ডার বাতিল হয়েছে।")}{dispute && <span className="ml-auto font-mono text-[12px]">{<Code v={dispute.code} />} · <StatusBadge status={dispute.status} /></span>}</div>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {/* Action panel */}
          {party_ok && (
            <AnimatePresence mode="wait">
              <motion.div key={o.status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                {isBuyer && o.status === "pending_payment" && <Card className="flex flex-col gap-3 border-gold-300 bg-gold-50/40 p-5 sm:flex-row sm:items-center"><CreditCard className="h-6 w-6 text-gold-600" /><div className="flex-1"><p className="font-semibold">{tx("Payment needed", "পেমেন্ট প্রয়োজন")}</p><p className="text-[13px] text-ink-600">{tx("The seller starts after the payment provider confirms.", "পেমেন্ট প্রোভাইডার নিশ্চিত করলে বিক্রেতা কাজ শুরু করবেন।")}</p></div><Button variant="ghost" onClick={() => setDlg("cancel")}>{tx("Cancel", "বাতিল")}</Button><Link href={`/app/checkout/${o.id}`}><Button variant="gold">{tx(`Pay ${bdt(o.amount)}`, `${bdt(o.amount)} পরিশোধ`)}</Button></Link></Card>}
                {isSeller && o.status === "paid" && <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center"><PlayCircle className="h-6 w-6 text-brand-600" /><div className="flex-1"><p className="font-semibold">{tx("New paid order", "নতুন পরিশোধিত অর্ডার")}</p><p className="text-[13px] text-ink-600">{tx(`Due ${date(o.dueAt)}. Let the buyer know you've started.`, `নির্ধারিত ${date(o.dueAt)}। ক্রেতাকে জানান আপনি শুরু করেছেন।`)}</p>{rb && <p data-testid="respond-by" className="mt-1 text-[12.5px] font-medium text-warning-700">{tx(`Accept or decline by ${dateTime(rb.toISOString())} (${sellerResponseHours()} hours), or the order expires and the buyer gets a refund request.`, `${dateTime(rb.toISOString())}-এর মধ্যে (${sellerResponseHours()} ঘণ্টা) গ্রহণ বা প্রত্যাখ্যান করুন, নইলে অর্ডারের মেয়াদ শেষ হবে এবং ক্রেতার রিফান্ড অনুরোধ হবে।`)}</p>}</div><div className="flex gap-2"><Button variant="ghost" onClick={() => setDlg("decline")}>{tx("Decline", "গ্রহণ করবেন না")}</Button><Button onClick={() => setDlg("start")}>{tx("Start work", "কাজ শুরু")}</Button></div></Card>}
                {isBuyer && o.status === "paid" && <Card className="flex items-center gap-3 p-5"><Package className="h-6 w-6 text-ink-400" /><p className="flex-1 text-[13.5px] text-ink-600">{tx("Waiting for the seller to start. You can still cancel for a refund request.", "বিক্রেতার শুরুর অপেক্ষা। এখনো রিফান্ড অনুরোধসহ বাতিল করা যায়।")}{rb && <span data-testid="respond-by" className="block text-[12.5px] text-ink-500">{tx(`If the seller doesn't respond by ${dateTime(rb.toISOString())}, the order expires and a refund is requested for you.`, `${dateTime(rb.toISOString())}-এর মধ্যে বিক্রেতা সাড়া না দিলে অর্ডারের মেয়াদ শেষ হবে এবং আপনার জন্য রিফান্ড অনুরোধ হবে।`)}</span>}</p><Button variant="ghost" onClick={() => setDlg("cancel")}>{tx("Cancel order", "অর্ডার বাতিল")}</Button></Card>}
                {isSeller && (o.status === "in_progress" || o.status === "revision") && <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center"><Upload className="h-6 w-6 text-brand-600" /><div className="flex-1"><p className="font-semibold">{o.status === "revision" ? tx("Revision requested", "সংশোধনের অনুরোধ") : tx("Ready to deliver?", "ডেলিভারির জন্য প্রস্তুত?")}</p><p className="text-[13px] text-ink-600">{tx("Upload files and a short note.", "ফাইল ও সংক্ষিপ্ত নোট আপলোড করুন।")}</p></div><Button onClick={() => setDlg("deliver")}>{tx("Deliver work", "কাজ জমা দিন")}</Button></Card>}
                {isBuyer && o.status === "delivered" && <Card className="flex flex-col gap-3 border-brand-300 bg-brand-50/40 p-5 sm:flex-row sm:items-center"><CheckCircle2 className="h-6 w-6 text-brand-600" /><div className="flex-1"><p className="font-semibold">{tx("Delivery received", "ডেলিভারি পেয়েছেন")}</p><p className="text-[13px] text-ink-600">{tx("Accept to complete the order, or ask for a revision.", "অর্ডার সম্পন্ন করতে গ্রহণ করুন, বা সংশোধন চান।")}</p></div><Button variant="secondary" onClick={() => setDlg("revision")}><RotateCcw className="h-4 w-4" />{tx("Request revision", "সংশোধন চান")}</Button><Button onClick={() => act("accept", tx("Accepted by buyer", "ক্রেতা গ্রহণ করেছেন"))}>{tx("Accept & complete", "গ্রহণ ও সম্পন্ন")}</Button></Card>}
                {isBuyer && o.status === "completed" && !o.reviewed && <Card className="flex items-center gap-3 p-5"><Star className="h-6 w-6 text-gold-400" /><p className="flex-1 text-[13.5px]">{tx("How was it? Your review helps other buyers.", "কেমন ছিল? আপনার রিভিউ অন্য ক্রেতাদের সাহায্য করে।")}</p><Button onClick={() => setDlg("review")}>{tx("Leave a review", "রিভিউ দিন")}</Button></Card>}
              </motion.div>
            </AnimatePresence>
          )}
          {o.deliveredFiles.length > 0 && <Card className="p-5"><p className="mb-2 font-semibold">{tx("Delivered files", "ডেলিভারি ফাইল")}</p><ul className="space-y-1.5">{o.deliveredFiles.map((f) => <li key={f} className="flex items-center gap-2 text-[13px]"><FileText className="h-4 w-4 text-ink-400" />{f}<span className="text-[11px] text-ink-400">DEMO</span></li>)}</ul></Card>}
          <Card>
            <CardHeader title={tx("Activity", "কার্যকলাপ")} />
            <div className="px-5 pb-5">
              <Timeline items={[...o.timeline].reverse().map((t, i) => ({ title: t.status === "note" ? tx("Note", "নোট") : statusLabel(t.status, lang), meta: `${dateTime(t.at)} · ${t.by === "SYSTEM" ? tx("System", "সিস্টেম") : st.users.find((u) => u.id === t.by)?.name ?? t.by}`, body: t.note, state: i === 0 ? (o.status === "disputed" || o.status === "cancelled" ? "error" : "current") : "done" }))} />
              {party_ok && !isServerId(o.id) && <form onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; addOrderNote(o.id, note.trim()); setNote(""); }} className="mt-4 flex gap-2"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("Add a note to the timeline", "টাইমলাইনে নোট যোগ করুন")} aria-label={tx("Note", "নোট")} /><Button type="submit" size="icon" aria-label={tx("Add note", "নোট যোগ")}><Send className="h-4 w-4" /></Button></form>}
            </div>
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="p-5">
            <KeyValue cols={1} items={[
              { k: tx("Buyer", "ক্রেতা"), v: <span className="flex items-center gap-2"><Avatar src={buyer.photo} name={buyer.name} hue={buyer.avatarHue} size={22} />{buyer.name}</span> },
              { k: tx("Seller", "বিক্রেতা"), v: <span className="flex items-center gap-2"><Avatar src={seller.photo} name={seller.name} hue={seller.avatarHue} size={22} />{seller.name}</span> },
              { k: tx("Package", "প্যাকেজ"), v: o.tier },
              { k: tx("Amount", "পরিমাণ"), v: bdt(o.amount) },
              ...(isSeller || ["FIN", "ADM", "OPS", "AUD"].includes(role ?? "") ? [{ k: tx(`Platform fee (${o.feePct}%)`, `প্ল্যাটফর্ম ফি (${num(o.feePct)}%)`), v: `− ${bdt(fee)}` }, { k: tx("Seller net (record only)", "বিক্রেতার নিট (শুধু রেকর্ড)"), v: bdt(o.amount - fee) }] : []),
              { k: tx("Due", "নির্ধারিত"), v: date(o.dueAt) },
              ...(listing ? [{ k: tx("Listing", "লিস্টিং"), v: <Link className="text-brand-700 hover:underline" href={`/app/marketplace/${listing.slug}`}>{tx("View", "দেখুন")}</Link> }] : []),
            ]} />
          </Card>
          <Card className="p-5">
            <p className="mb-2 font-semibold">{tx("Payments", "পেমেন্ট")}</p>
            {pays.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No payment yet.", "এখনো পেমেন্ট নেই।")}</p> : <ul className="space-y-2">{pays.map((p) => { const inner = <><span><span className="font-mono text-[12px]">{<Code v={p.code} />}</span><span className="block text-[11.5px] text-ink-500">{p.method} · {dateTime(p.createdAt)}</span></span><StatusBadge status={p.status} /></>; const canOpen = p.payerId === user?.id || role === "FIN" || role === "ADM" || role === "AUD"; return <li key={p.id}>{canOpen ? <Link href={`/app/payments/${p.id}`} className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-[13px] hover:bg-ink-50">{inner}</Link> : <div className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-[13px]">{inner}</div>}</li>; })}</ul>}
            {inv && <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => setRcpt(true)}><FileText className="h-4 w-4" />{inv.status === "paid" ? tx(`View receipt ${inv.code}`, `রসিদ দেখুন ${inv.code}`) : tx(`View invoice ${inv.code}`, `ইনভয়েস দেখুন ${inv.code}`)}</Button>}
          </Card>
          {party_ok && canOpenDispute(o).ok && <Link href={`/app/orders/${o.id}/dispute`} className="flex flex-col items-center justify-center gap-0.5 text-[12.5px] text-ink-400 hover:text-danger-600"><span className="flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" />{tx("Problem with this order? Open a dispute", "অর্ডারে সমস্যা? বিরোধ খুলুন")}</span>{dwe && <span data-testid="dispute-window" className="text-[11.5px]">{tx(`Possible until ${dateTime(dwe.toISOString())}`, `${dateTime(dwe.toISOString())} পর্যন্ত সম্ভব`)}</span>}</Link>}
          {party_ok && canOpenDispute(o).reason === "window" && dwe && <p data-testid="dispute-window" className="text-center text-[12px] text-ink-400">{tx(`The dispute window closed on ${dateTime(dwe.toISOString())} (7 days after delivery).`, `বিরোধের সময়সীমা ${dateTime(dwe.toISOString())}-এ শেষ হয়েছে (ডেলিভারির ৭ দিন পর)।`)}</p>}
        </div>
      </div>

      {inv && <Dialog open={rcpt} onOpenChange={setRcpt} size="lg" title={inv.code} footer={<Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />{tx("Print / PDF", "প্রিন্ট / পিডিএফ")}</Button>}><InvoiceDoc inv={inv} payment={rc && inv.id === rc.inv.id ? rc.pay : undefined} /></Dialog>}
      <Dialog open={dlg === "decline"} onOpenChange={(v) => !v && setDlg(null)} title={tx("Decline this order?", "এই অর্ডার গ্রহণ করবেন না?")} description={tx("The order is cancelled and a refund request goes to finance (FR-ORD-007).", "অর্ডার বাতিল হবে এবং রিফান্ড অনুরোধ ফাইন্যান্সে যাবে (FR-ORD-007)।")} footer={<><Button variant="ghost" onClick={() => setDlg(null)}>{tx("Keep order", "অর্ডার রাখুন")}</Button><Button variant="danger" disabled={text.trim().length < 5} onClick={() => act("decline", text.trim())}>{tx("Decline order", "অর্ডার বাতিল")}</Button></>}>
        <Field label={tx("Reason for the buyer", "ক্রেতার জন্য কারণ")} hint={tx("At least 5 characters", "অন্তত ৫ অক্ষর")}><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      </Dialog>
      <Dialog open={dlg === "start"} onOpenChange={(v) => !v && setDlg(null)} title={tx("Start work", "কাজ শুরু")} footer={<Button onClick={() => act("start", text.trim() || undefined)}>{tx("Start", "শুরু")}</Button>}>
        <Field label={tx("Message to buyer", "ক্রেতাকে বার্তা")} optional={tx("optional", "ঐচ্ছিক")}><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={tx("e.g. First draft by Thursday", "যেমন বৃহস্পতিবারের মধ্যে প্রথম খসড়া")} /></Field>
      </Dialog>
      <Dialog open={dlg === "deliver"} onOpenChange={(v) => !v && setDlg(null)} title={tx("Deliver work", "কাজ জমা দিন")} footer={<Button disabled={!files.length && text.trim().length < 5} onClick={() => act("deliver", text.trim() || undefined, files)}>{tx("Deliver", "জমা দিন")}</Button>}>
        <div className="space-y-4"><FileDrop onDone={(f) => setFiles([...files, f.name])} />{files.map((f) => <p key={f} className="text-[13px]">📎 {f}</p>)}<Field label={tx("Delivery note", "ডেলিভারি নোট")}><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field></div>
      </Dialog>
      <Dialog open={dlg === "revision"} onOpenChange={(v) => !v && setDlg(null)} title={tx("Request a revision", "সংশোধনের অনুরোধ")} footer={<Button disabled={text.trim().length < 5} onClick={() => act("revision", text.trim())}>{tx("Send request", "অনুরোধ পাঠান")}</Button>}>
        <Field label={tx("What should change?", "কী পরিবর্তন দরকার?")}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      </Dialog>
      <Dialog open={dlg === "cancel"} onOpenChange={(v) => { if (!v) { setDlg(null); if (sp.get("cancel")) router.replace(`/app/orders/${o.id}`); } }} title={tx("Cancel this order?", "এই অর্ডার বাতিল করবেন?")} description={o.status === "paid" ? tx("Work hasn't started, so a refund request is created for Finance to approve.", "কাজ শুরু হয়নি, তাই ফাইন্যান্সের অনুমোদনের জন্য রিফান্ড অনুরোধ তৈরি হবে।") : tx("No payment has been made.", "কোনো পেমেন্ট হয়নি।")}
        footer={<><Button variant="ghost" onClick={() => setDlg(null)}>{tx("Keep order", "অর্ডার রাখুন")}</Button><Button variant="danger" disabled={!TRANSITIONS_OK(o.status)} onClick={() => act("cancel", text.trim() || tx("Cancelled by buyer", "ক্রেতা বাতিল করেছেন"))}><XCircle className="h-4 w-4" />{tx("Cancel order", "অর্ডার বাতিল")}</Button></>}>
        {TRANSITIONS_OK(o.status) ? <Field label={tx("Reason", "কারণ")} optional={tx("optional", "ঐচ্ছিক")}><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field> : <p className="text-[13px] text-ink-600">{tx("This order can no longer be cancelled. Open a dispute instead.", "এই অর্ডার আর বাতিল করা যাবে না। বরং বিরোধ খুলুন।")}</p>}
      </Dialog>
      <Dialog open={dlg === "review"} onOpenChange={(v) => !v && setDlg(null)} title={tx("Rate your experience", "আপনার অভিজ্ঞতা রেট করুন")} footer={<Button disabled={text.trim().length < 5} onClick={async () => { try { await leaveReview(o.id, rating, text.trim()); } catch (e) { return toast.error(serverError(e) ?? tx("Couldn't publish the review", "রিভিউ প্রকাশ করা যায়নি")); } setDlg(null); setText(""); toast.success(tx("Review published", "রিভিউ প্রকাশিত")); }}>{tx("Publish review", "রিভিউ প্রকাশ")}</Button>}>
        <div className="space-y-4"><div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <motion.button key={n} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} aria-label={`${n}`} onClick={() => setRating(n)}><Star className={cn("h-8 w-8", rating >= n ? "fill-gold-400 text-gold-400" : "text-ink-200")} /></motion.button>)}</div><Field label={tx("Your review", "আপনার রিভিউ")}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field><p className="text-[12px] text-ink-500">{tx("Reviews are public and can be reported for moderation.", "রিভিউ পাবলিক এবং মডারেশনের জন্য রিপোর্ট করা যায়।")}</p></div>
      </Dialog>
    </div>
  );
}

const TRANSITIONS_OK = (s: string) => s === "pending_payment" || s === "paid";

/** Q-06 Order detail & tracking (FR-ORD-006…011), Q-08 cancel and Q-10 review dialogs. */
export default function OrderDetailPage() { return <Suspense><Detail /></Suspense>; }

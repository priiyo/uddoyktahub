import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { actor, audit, latency, nextCode, notify, outbox, guard } from "./core";
import { applyOrderPaid } from "./market";
import { daysFromNow, uid } from "@/lib/utils";
import { planPrice, PLANS } from "@/data/plans";
import type { Invoice, Payment, Subscription } from "@/data/types";
import { apiActive } from "./api";
import { isServerId, serverCancelSubscription, serverChangePlan, serverDecideRefund, serverPayInvoice } from "./server-sync";

const now = () => new Date().toISOString();
const st = () => useApp.getState();
const finUsers = () => { const s = st(); return s.users.filter((u) => s.memberships.some((m) => m.userId === u.id && m.roles.includes("FIN"))); };

/** F-03: pay an issued/overdue invoice through the simulated PSP. Only a verified success marks it paid (FR-PAY-003). */
export async function payInvoice(invoiceId: string, method: Payment["method"], outcome: "succeeded" | "failed" | "cancelled") {
  if (isServerId(invoiceId)) return serverPayInvoice(invoiceId, outcome);
  const s = st();
  const inv = s.invoices.find((x) => x.id === invoiceId)!;
  const total = inv.amount + inv.vat;
  const pay: Payment = { id: uid("pay"), code: nextCode("PAY-2026", s.payments), invoiceId, payerId: actor().id, amount: total, fee: 0, method, status: outcome, createdAt: now(), callbacks: [{ at: now(), event: `payment.${outcome}`, verified: true }], pspRef: `DEMO-PSP-${Math.floor(Math.random() * 1e7)}`, reconciled: false };
  s.add("payments", pay);
  audit(`payment.${outcome}`, "invoice", inv.code, { detail: method, severity: outcome === "failed" ? "notice" : "info" });
  if (outcome === "succeeded") applyInvoicePaid(pay);
  return pay;
}

function applyInvoicePaid(pay: Payment) {
  const s = st();
  const inv = s.invoices.find((x) => x.id === pay.invoiceId);
  if (!inv || inv.status === "paid") return;
  s.patch("invoices", inv.id, { status: "paid" });
  if (inv.kind === "subscription" && inv.userId) {
    const sub = s.subscriptions.find((x) => x.userId === inv.userId);
    const plan = inv.meta?.plan ?? sub?.plan ?? "starter";
    const cycle = inv.meta?.cycle ?? sub?.cycle ?? "monthly";
    const renewsAt = daysFromNow(cycle === "yearly" ? 365 : 30);
    if (sub) s.patch("subscriptions", sub.id, { plan, cycle, status: "active", renewsAt });
    else s.add("subscriptions", { id: uid("sub"), orgId: inv.orgId, userId: inv.userId, plan, cycle, status: "active", renewsAt });
    audit("subscription.activate", "subscription", inv.userId, { detail: `${plan}/${cycle}` });
  }
  if (inv.userId) {
    notify(inv.userId, { en: "Payment received", bn: "পেমেন্ট গৃহীত" }, { en: `${inv.code} is paid. Receipt ready.`, bn: `${inv.code} পরিশোধিত। রসিদ প্রস্তুত।` }, "payment", "/app/billing/invoices");
    const u = s.users.find((x) => x.id === inv.userId);
    if (u) { const m = renderTemplate("invoice_receipt", { invoice: inv.code }); outbox("email", u.email, "invoice_receipt", m.subject, m.body); }
  }
}

/** F-04: change plan. Paid plans issue an invoice that applies the plan once paid; Free applies at period end. */
export async function changePlan(userId: string, orgId: string, plan: Subscription["plan"], cycle: Subscription["cycle"]) {
  if (apiActive()) return serverChangePlan(plan);
  await latency(400);
  const s = st();
  const sub = s.subscriptions.find((x) => x.userId === userId);
  if (plan === "free") {
    if (sub) s.patch("subscriptions", sub.id, { status: "cancelled" });
    audit("subscription.downgrade", "subscription", userId, { detail: "free at period end" });
    return null;
  }
  const p = PLANS.find((x) => x.id === plan)!;
  const amount = planPrice(plan, cycle);
  const inv: Invoice = { id: uid("inv"), code: nextCode("INV-2026", s.invoices), orgId, userId, kind: "subscription", description: { en: `${p.name.en} plan · ${cycle}`, bn: `${p.name.bn} প্ল্যান · ${cycle === "yearly" ? "বার্ষিক" : "মাসিক"}` }, amount, vat: Math.round((amount * s.config.vatPct) / 100), status: "issued", issuedAt: now(), dueAt: daysFromNow(7), meta: { plan, cycle } };
  s.add("invoices", inv);
  audit("subscription.change.requested", "subscription", userId, { detail: `${sub?.plan ?? "none"} → ${plan}/${cycle} (${inv.code})` });
  return inv;
}

export function cancelSubscription(subId: string): Promise<void> | void {
  if (isServerId(subId)) return serverCancelSubscription(subId).catch(() => undefined);
  st().patch("subscriptions", subId, { status: "cancelled" });
  audit("subscription.cancel", "subscription", subId, { severity: "notice" });
}

/** Blueprint addition (D13, status B): simulate a PSP status change arriving as a verified callback. */
export function simulatePspEvent(paymentId: string, outcome: "succeeded" | "failed") {
  guard("psp.simulate", { roles: ["FIN", "ADM"], entityId: paymentId });
  const s = st();
  const pay = s.payments.find((x) => x.id === paymentId)!;
  const updated: Payment = { ...pay, status: outcome, callbacks: [...pay.callbacks, { at: now(), event: `payment.${outcome}`, verified: true }] };
  s.patch("payments", paymentId, { status: outcome, callbacks: updated.callbacks });
  audit("psp.callback.simulated", "payment", pay.code, { detail: outcome, severity: "notice" });
  if (outcome === "succeeded") { if (pay.orderId) applyOrderPaid(updated); if (pay.invoiceId) applyInvoicePaid(updated); }
}

/** F-11: mark payments as matched against the PSP settlement file (DEMO). */
export function reconcile(ids: string[]) {
  guard("payment.reconcile", { roles: ["FIN"] });
  const s = st();
  ids.forEach((id) => s.patch("payments", id, { reconciled: true }));
  audit("reconciliation.match", "payment", `${ids.length} items`, { detail: ids.map((i) => s.payments.find((p) => p.id === i)?.code).join(", ") });
}

/** F-12 maker step. */
export function requestRefund(paymentId: string, amount: number, reason: string) {
  const s = st();
  const pay = s.payments.find((p) => p.id === paymentId)!;
  const r = { id: uid("rf"), code: nextCode("RF-2026", s.refunds), paymentId, orderId: pay.orderId, amount, reason, requestedBy: actor().id, status: "requested" as const, createdAt: now() };
  s.add("refunds", r);
  audit("refund.request", "refund", r.code, { detail: `${amount} · ${reason}`, severity: "notice" });
  finUsers().filter((u) => u.id !== actor().id).forEach((u) => notify(u.id, { en: "Refund needs approval", bn: "রিফান্ড অনুমোদন প্রয়োজন" }, { en: `${r.code} (maker-checker)`, bn: `${r.code} (মেকার-চেকার)` }, "payment", "/app/finance/refunds"));
  return r;
}

/** F-12 checker step: the approver must not be the requester (BR maker-checker). */
export function decideRefund(refundId: string, approve: boolean, note: string) {
  if (isServerId(refundId)) return void serverDecideRefund(refundId, approve, note);
  guard("refund.decide", { roles: ["FIN"], entityId: refundId });
  const s = st();
  const r = s.refunds.find((x) => x.id === refundId)!;
  if (r.requestedBy === actor().id) throw new Error("maker-checker");
  s.patch("refunds", refundId, { status: approve ? "approved" : "rejected", approvedBy: actor().id });
  audit(approve ? "refund.approve" : "refund.reject", "refund", r.code, { detail: note, severity: "warning" });
  notify(r.requestedBy, approve ? { en: "Refund approved by checker", bn: "রিফান্ড যাচাইকারী অনুমোদন করেছেন" } : { en: "Refund request declined", bn: "রিফান্ড অনুরোধ নাকচ" }, { en: `${r.code}${note ? `: ${note}` : ""}`, bn: `${r.code}${note ? `: ${note}` : ""}` }, "payment", "/app/finance/refunds");
}

/** Simulated PSP refund execution. Money returns through the provider; the platform holds no balance. */
export async function processRefund(refundId: string) {
  guard("refund.process", { roles: ["FIN"], entityId: refundId });
  await latency(700);
  const s = st();
  const r = s.refunds.find((x) => x.id === refundId)!;
  const pay = s.payments.find((p) => p.id === r.paymentId);
  s.patch("refunds", refundId, { status: "processed" });
  if (pay) s.patch("payments", pay.id, { status: r.amount >= pay.amount ? "refunded" : "partially_refunded", callbacks: [...pay.callbacks, { at: now(), event: "refund.processed", verified: true }] });
  const o = r.orderId ? s.orders.find((x) => x.id === r.orderId) : undefined;
  if (o && pay && r.amount >= pay.amount) s.patch("orders", o.id, { status: "refunded", timeline: [...o.timeline, { at: now(), status: "refunded", by: actor().id, note: `${r.code} via PSP (DEMO)` }] });
  if (o) notify(o.buyerId, { en: "Refund processed", bn: "রিফান্ড সম্পন্ন" }, { en: `${r.code} for ${o.code}`, bn: `${o.code}-এর ${r.code}` }, "payment", `/app/orders/${o.id}`);
  audit("refund.process", "refund", r.code, { detail: "PSP refund simulated" });
}

/** F-13 maker step: propose a commission change; it waits for a second approver in X-09. */
export function proposeFee(value: number) {
  guard("fee.propose", { roles: ["FIN", "ADM"] });
  const s = st();
  s.setDb({ config: { ...s.config, pendingFeeChange: { value, by: actor().id, at: now() } } });
  audit("fee.change.proposed", "config", "commissionPct", { detail: `${s.config.commissionPct}% → ${value}% (awaiting checker)`, severity: "warning" });
}

export function decideFee(approve: boolean) {
  guard("fee.decide", { roles: ["FIN", "ADM"] });
  const s = st();
  const p = s.config.pendingFeeChange;
  if (!p) return;
  if (p.by === actor().id) throw new Error("maker-checker");
  s.setDb({ config: { ...s.config, commissionPct: approve ? p.value : s.config.commissionPct, pendingFeeChange: undefined, lastFeeDecision: { value: p.value, from: s.config.commissionPct, by: p.by, at: p.at, approved: approve, decidedBy: actor().id, decidedAt: now() } } });
  audit(approve ? "fee.change.approved" : "fee.change.rejected", "config", "commissionPct", { detail: `${s.config.commissionPct}% → ${p.value}%`, severity: "warning" });
  notify(p.by, { en: approve ? "Fee change approved" : "Fee change rejected", bn: approve ? "ফি পরিবর্তন অনুমোদিত" : "ফি পরিবর্তন নাকচ" }, { en: `Commission ${p.value}%`, bn: `কমিশন ${p.value}%` }, "system", "/app/finance/fees");
}

/** F-14: settlement statements are records; hold/release and adjustments are audited. No payout is executed (AP-02). */
export function setSettlementStatus(id: string, status: "scheduled" | "on_hold" | "processing" | "settled", note: string) {
  guard("settlement.status", { roles: ["FIN"], entityId: id });
  const s = st();
  const x = s.settlements.find((y) => y.id === id)!;
  s.patch("settlements", id, { status, settledAt: status === "settled" ? now() : x.settledAt });
  audit(`settlement.${status}`, "settlement", x.code, { detail: note, severity: "notice" });
}

export function addAdjustment(id: string, amount: number, note: string) {
  guard("settlement.adjust", { roles: ["FIN"], entityId: id });
  const s = st();
  const x = s.settlements.find((y) => y.id === id)!;
  s.patch("settlements", id, { net: x.net + amount });
  audit("settlement.adjust", "settlement", x.code, { detail: `${amount > 0 ? "+" : ""}${amount} · ${note}`, severity: "warning" });
}

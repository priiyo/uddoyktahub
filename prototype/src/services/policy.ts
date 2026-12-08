import { useApp } from "@/store";
import { uid } from "@/lib/utils";
import type { Dispute, Order } from "@/data/types";
import { actor, audit, guard, nextCode, notify } from "./core";

/**
 * Order and dispute time windows. These values were DECIDED BY THE PROJECT OWNER on 08 Dec 2026 (not working assumptions):
 * - FR-ORD-007: a seller must accept (start) or decline a paid order within 48 hours, otherwise it expires and is cancelled
 *   with a refund request for Finance (no money moves in the prototype).
 * - FR-ORD-012 / UC-10: a dispute can be opened until 7 days after delivery; the seller must reply within 3 days.
 * Admins can change the numbers in Configuration (the SRS says "configured" window).
 */
const cfg = () => useApp.getState().config;
export const sellerResponseHours = () => cfg().sellerResponseHours ?? 48;
export const disputeWindowDays = () => cfg().disputeWindowDays ?? 7;
export const disputeReplyDays = () => cfg().disputeReplyDays ?? 3;
const H = 3600_000;
const D = 24 * H;

const lastAt = (o: Order, status: string) => [...o.timeline].reverse().find((t) => t.status === status)?.at;

/** When a paid order must be accepted or declined by (null when the order is not waiting for the seller). */
export function respondBy(o: Order): Date | null {
  if (o.status !== "paid") return null;
  const at = lastAt(o, "paid") ?? o.createdAt;
  return new Date(new Date(at).getTime() + sellerResponseHours() * H);
}

/** Last day a dispute can be opened. Before delivery the window has not started, so a dispute is allowed (null). */
export function disputeWindowEnd(o: Order): Date | null {
  const at = lastAt(o, "delivered");
  return at ? new Date(new Date(at).getTime() + disputeWindowDays() * D) : null;
}

export function canOpenDispute(o: Order, nowMs = Date.now()): { ok: boolean; reason?: "status" | "window" } {
  if (["cancelled", "refunded", "disputed", "pending_payment"].includes(o.status)) return { ok: false, reason: "status" };
  const end = disputeWindowEnd(o);
  if (end && nowMs > end.getTime()) return { ok: false, reason: "window" };
  return { ok: true };
}

export function sellerReplyBy(d: Dispute): Date {
  return new Date(new Date(d.createdAt).getTime() + disputeReplyDays() * D);
}

const isOpen = (d: Dispute) => d.status === "open" || d.status === "investigating";

/** Seller's reply to a dispute (counts toward the 3-day deadline). Only the order's seller may reply. */
export function respondToDispute(id: string, text: string) {
  const s = useApp.getState();
  const d = s.disputes.find((x) => x.id === id);
  if (!d) throw new Error("Dispute not found");
  const o = s.orders.find((x) => x.id === d.orderId)!;
  guard("dispute.seller_reply", { ownerIds: [o.sellerId], entityId: d.code });
  if (!isOpen(d)) throw new Error("Dispute is closed");
  const at = new Date().toISOString();
  s.patch("disputes", id, { notes: [...d.notes, { at, by: actor().id, text }], sellerRespondedAt: d.sellerRespondedAt ?? at });
  audit("dispute.seller_reply", "dispute", d.code, { detail: new Date(at) > sellerReplyBy(d) ? "after deadline" : "within deadline" });
  notify(o.buyerId, { en: "Seller replied to your dispute", bn: "বিক্রেতা আপনার বিরোধের উত্তর দিয়েছেন" }, { en: d.code, bn: d.code }, "order", `/app/orders/${o.id}/dispute`);
  if (d.assignee) notify(d.assignee, { en: "Seller replied to a dispute", bn: "বিক্রেতা বিরোধের উত্তর দিয়েছেন" }, { en: d.code, bn: d.code }, "order", "/app/ops/disputes");
}

/**
 * Background sweep (runs in the app shell every minute and on load). Expires unanswered paid orders and alerts operations
 * once about overdue seller replies. Disputes are never decided automatically: operations still decide (UC-10).
 */
export function runPolicySweep(nowMs = Date.now()) {
  const s = useApp.getState();
  let expired = 0;
  for (const o of s.orders) {
    const by = respondBy(o);
    if (!by || nowMs <= by.getTime()) continue;
    const at = new Date(nowMs).toISOString();
    const note = `Expired: seller did not accept or decline within ${sellerResponseHours()} hours (FR-ORD-007)`;
    s.patch("orders", o.id, { status: "cancelled", timeline: [...o.timeline, { at, status: "cancelled", by: "SYSTEM", note }] });
    const pay = s.payments.find((p) => p.orderId === o.id && p.status === "succeeded");
    if (pay && !s.refunds.some((r) => r.paymentId === pay.id && r.status !== "rejected"))
      s.add("refunds", { id: uid("rf"), code: nextCode("RF-2026", useApp.getState().refunds), paymentId: pay.id, orderId: o.id, amount: o.amount, reason: note, requestedBy: "SYSTEM", status: "requested", createdAt: at });
    audit("order.expired", "order", o.code, { severity: "notice", detail: note, system: true });
    notify(o.buyerId, { en: "Order expired, refund requested", bn: "অর্ডারের মেয়াদ শেষ, রিফান্ডের অনুরোধ করা হয়েছে" }, { en: `${o.code}: the seller did not respond within ${sellerResponseHours()} hours.`, bn: `${o.code}: বিক্রেতা ${sellerResponseHours()} ঘণ্টার মধ্যে সাড়া দেননি।` }, "order", `/app/orders/${o.id}`);
    notify(o.sellerId, { en: "Order expired", bn: "অর্ডারের মেয়াদ শেষ" }, { en: `${o.code}: not accepted within ${sellerResponseHours()} hours, so it was cancelled.`, bn: `${o.code}: ${sellerResponseHours()} ঘণ্টার মধ্যে গ্রহণ না করায় বাতিল হয়েছে।` }, "order", `/app/orders/${o.id}`);
    expired++;
  }
  for (const d of useApp.getState().disputes) {
    if (!isOpen(d) || d.sellerRespondedAt || d.replyOverdueAt || nowMs <= sellerReplyBy(d).getTime()) continue;
    const at = new Date(nowMs).toISOString();
    s.patch("disputes", d.id, { replyOverdueAt: at });
    audit("dispute.reply_overdue", "dispute", d.code, { severity: "warning", detail: `No seller reply within ${disputeReplyDays()} days`, system: true });
    const targets = d.assignee ? [d.assignee] : s.memberships.filter((m) => m.roles.includes("OPS")).map((m) => m.userId);
    targets.forEach((u) => notify(u, { en: "Seller reply overdue", bn: "বিক্রেতার উত্তর বিলম্বিত" }, { en: `${d.code}: no reply within ${disputeReplyDays()} days`, bn: `${d.code}: ${disputeReplyDays()} দিনে উত্তর নেই` }, "order", "/app/ops/disputes"));
  }
  return expired;
}

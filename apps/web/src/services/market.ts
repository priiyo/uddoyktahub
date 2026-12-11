import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { actor, audit, guard, latency, nextCode, notify, outbox } from "./core";
import { canOpenDispute, respondBy, runPolicySweep } from "./policy";
import { daysFromNow, uid } from "@/lib/utils";
import type { Listing, Order, OrderStatus, Payment, Pkg, RFQ } from "@/data/types";
import { isServerId, serverOrderAction, serverPayOrder, serverPlaceOrder, serverReview } from "./server-sync";

type Method = Payment["method"];
const now = () => new Date().toISOString();
const st = () => useApp.getState();
const userName = (id: string) => st().users.find((u) => u.id === id)?.name ?? id;

function pushTimeline(o: Order, status: OrderStatus | "note", note?: string) {
  return [...o.timeline, { at: now(), status, by: actor().id, note }];
}

/** Order lifecycle transitions allowed in the prototype (FR-ORD-005…011). */
const TRANSITIONS: Record<OrderStatus, { action: string; to: OrderStatus; by: "buyer" | "seller" | "ops" }[]> = {
  pending_payment: [{ action: "cancel", to: "cancelled", by: "buyer" }],
  paid: [{ action: "start", to: "in_progress", by: "seller" }, { action: "decline", to: "cancelled", by: "seller" }, { action: "cancel", to: "cancelled", by: "buyer" }],
  in_progress: [{ action: "deliver", to: "delivered", by: "seller" }],
  delivered: [{ action: "accept", to: "completed", by: "buyer" }, { action: "revision", to: "revision", by: "buyer" }],
  revision: [{ action: "deliver", to: "delivered", by: "seller" }],
  completed: [],
  cancelled: [],
  disputed: [],
  refunded: [],
};

/** Q-05 step 1: create an order awaiting payment (FR-ORD-005). Payment is a separate, verified step. */
export async function placeOrder(listing: Listing, tier: Pkg["tier"], buyerId: string, buyerOrgId: string, note: string) {
  if (isServerId(listing.id)) return serverPlaceOrder(listing, tier, note);
  await latency(400);
  const s = st();
  const p = listing.packages.find((x) => x.tier === tier)!;
  const code = nextCode("ORD-2026", s.orders);
  const o: Order = { id: uid("ord"), code, buyerId, buyerOrgId, sellerId: listing.sellerId, listingId: listing.id, title: listing.title, tier, amount: p.price, feePct: s.config.commissionPct, status: "pending_payment", createdAt: now(), dueAt: daysFromNow(p.days), timeline: [{ at: now(), status: "pending_payment", by: buyerId, note: note || undefined }], deliveredFiles: [] };
  s.add("orders", o);
  audit("order.create", "order", code, { detail: `${listing.id} ${tier}` });
  return o;
}

export async function orderFromQuote(rfq: RFQ, quoteId: string) {
  const s = st();
  const q = s.quotes.find((x) => x.id === quoteId)!;
  const code = nextCode("ORD-2026", s.orders);
  const o: Order = { id: uid("ord"), code, buyerId: rfq.buyerId, buyerOrgId: rfq.orgId, sellerId: q.sellerId, rfqId: rfq.id, title: { en: rfq.title, bn: rfq.title }, tier: "standard", amount: q.amount, feePct: s.config.commissionPct, status: "pending_payment", createdAt: now(), dueAt: daysFromNow(q.days), timeline: [{ at: now(), status: "pending_payment", by: rfq.buyerId, note: `From quote on ${rfq.code}` }], deliveredFiles: [] };
  s.add("orders", o);
  s.patch("quotes", quoteId, { status: "accepted" });
  s.quotes.filter((x) => x.rfqId === rfq.id && x.id !== quoteId && x.status !== "withdrawn").forEach((x) => s.patch("quotes", x.id, { status: "declined" }));
  s.patch("rfqs", rfq.id, { status: "awarded" });
  audit("quote.accept", "quote", quoteId, { detail: o.code });
  notify(q.sellerId, { en: "Your quote was accepted", bn: "আপনার কোটেশন গৃহীত হয়েছে" }, { en: `${rfq.code} → ${o.code}`, bn: `${rfq.code} → ${o.code}` }, "rfq", `/app/orders/${o.id}`);
  return o;
}

/**
 * SIM-11: the payment result is decided in the simulator, then a "verified callback" arrives.
 * Only a verified succeeded callback moves the order to paid (FR-PAY-003, BR-009). No wallet, no stored value.
 */
export async function recordOrderPayment(orderId: string, method: Method, outcome: "succeeded" | "failed" | "cancelled") {
  if (isServerId(orderId)) return serverPayOrder(orderId, outcome);
  const s = st();
  const o = s.orders.find((x) => x.id === orderId)!;
  const pay: Payment = { id: uid("pay"), code: nextCode("PAY-2026", s.payments), orderId, payerId: o.buyerId, amount: o.amount, fee: Math.round((o.amount * o.feePct) / 100), method, status: outcome, createdAt: now(), callbacks: [{ at: now(), event: `payment.${outcome}`, verified: true }], pspRef: `DEMO-PSP-${Math.floor(Math.random() * 1e7)}`, reconciled: false };
  s.add("payments", pay);
  audit(`payment.${outcome}`, "payment", pay.code, { detail: `${o.code} via ${method}`, severity: outcome === "failed" ? "notice" : "info" });
  if (outcome !== "succeeded") {
    notify(o.buyerId, { en: outcome === "failed" ? "Payment failed" : "Payment cancelled", bn: outcome === "failed" ? "পেমেন্ট ব্যর্থ" : "পেমেন্ট বাতিল" }, { en: `${o.code}: you can try again.`, bn: `${o.code}: আবার চেষ্টা করতে পারেন।` }, "payment", `/app/orders/${o.id}`);
    return pay;
  }
  applyOrderPaid(pay);
  return pay;
}

/** Shared by checkout and the finance PSP simulator: a verified succeeded callback marks the order paid and issues the receipt. */
export function applyOrderPaid(pay: Payment) {
  const s = st();
  const o = s.orders.find((x) => x.id === pay.orderId);
  if (!o || o.status !== "pending_payment") return;
  const orderId = o.id;
  s.patch("orders", orderId, { status: "paid", timeline: pushTimeline(o, "paid", "Verified PSP callback (DEMO)") });
  const inv = { id: uid("inv"), code: nextCode("INV-2026", s.invoices), orgId: o.buyerOrgId, userId: o.buyerId, kind: "order" as const, description: o.title, amount: o.amount, vat: 0, status: "paid" as const, issuedAt: now(), dueAt: now() };
  s.add("invoices", inv);
  s.patch("payments", pay.id, { invoiceId: inv.id });
  notify(o.sellerId, { en: "New paid order", bn: "নতুন পরিশোধিত অর্ডার" }, { en: `${o.code} · ${o.title.en}`, bn: `${o.code} · ${o.title.bn}` }, "order", `/app/orders/${o.id}`);
  notify(o.buyerId, { en: "Payment confirmed", bn: "পেমেন্ট নিশ্চিত" }, { en: `${o.code} receipt ${inv.code}`, bn: `${o.code} রসিদ ${inv.code}` }, "payment", `/app/orders/${o.id}`);
  const buyer = s.users.find((u) => u.id === o.buyerId);
  if (buyer) { const m = renderTemplate("payment_receipt", { order: o.code, invoice: inv.code }); outbox("email", buyer.email, "payment_receipt", m.subject, m.body); }
}

export function orderAction(orderId: string, action: string, note?: string, files?: string[]): Promise<void> | void {
  if (isServerId(orderId)) return serverOrderAction(orderId, action, note);
  const s = st();
  const o = s.orders.find((x) => x.id === orderId)!;
  // FR-ORD-007 (Boss decision 08 Dec 2026): a paid order not accepted or declined within the window has expired.
  const rb = respondBy(o);
  if (rb && Date.now() > rb.getTime()) { runPolicySweep(); throw new Error("ORDER_EXPIRED"); }
  const t = TRANSITIONS[o.status].find((x) => x.action === action);
  if (!t) throw new Error("Transition not allowed");
  // The service enforces who may act, not only the UI (FR-ORD-006 valid transitions; DEMO, front-end only).
  const me = actor();
  const party = me.id === o.buyerId ? "buyer" : me.id === o.sellerId ? "seller" : me.role === "OPS" || me.role === "ADM" ? "ops" : null;
  if (party !== t.by) { audit("order.action_denied", "order", o.code, { severity: "warning", detail: `${action} by ${party ?? me.role}` }); throw new Error("Not allowed for this party"); }
  s.patch("orders", orderId, { status: t.to, timeline: pushTimeline(o, t.to, note), deliveredFiles: files ? [...o.deliveredFiles, ...files] : o.deliveredFiles });
  audit(`order.${action}`, "order", o.code, { detail: note });
  const other = actor().id === o.buyerId ? o.sellerId : o.buyerId;
  const label: Record<string, { en: string; bn: string }> = { start: { en: "Work started", bn: "কাজ শুরু" }, deliver: { en: "Order delivered", bn: "অর্ডার ডেলিভারি হয়েছে" }, accept: { en: "Order completed", bn: "অর্ডার সম্পন্ন" }, revision: { en: "Revision requested", bn: "সংশোধনের অনুরোধ" }, cancel: { en: "Order cancelled", bn: "অর্ডার বাতিল" }, decline: { en: "Seller declined the order", bn: "বিক্রেতা অর্ডারটি গ্রহণ করেননি" } };
  notify(other, label[action] ?? { en: action, bn: action }, { en: o.code, bn: o.code }, "order", `/app/orders/${o.id}`);
  if ((action === "cancel" || action === "decline") && o.status === "paid") {
    const pay = s.payments.find((p) => p.orderId === o.id && p.status === "succeeded");
    if (pay) s.add("refunds", { id: uid("rf"), code: nextCode("RF-2026", s.refunds), paymentId: pay.id, orderId: o.id, amount: o.amount, reason: action === "decline" ? `Seller declined: ${note ?? ""}`.trim() : "Buyer cancelled before work started", requestedBy: actor().id, status: "requested", createdAt: now() });
  }
}

export function addOrderNote(orderId: string, note: string) {
  const s = st();
  const o = s.orders.find((x) => x.id === orderId)!;
  s.patch("orders", orderId, { timeline: pushTimeline(o, "note", note) });
}

export function raiseDispute(orderId: string, reason: string, detail: string) {
  const s = st();
  const o = s.orders.find((x) => x.id === orderId)!;
  // UC-10: buyer or seller of the order may open a dispute, within 7 days after delivery (Boss decision 08 Dec 2026).
  guard("dispute.open", { ownerIds: [o.buyerId, o.sellerId], entityId: o.code });
  const can = canOpenDispute(o);
  if (!can.ok) { audit("dispute.open_refused", "order", o.code, { severity: "notice", detail: can.reason }); throw new Error(can.reason === "window" ? "DISPUTE_WINDOW_CLOSED" : "DISPUTE_NOT_ALLOWED"); }
  const code = nextCode("DSP-2026", s.disputes);
  s.add("disputes", { id: uid("dsp"), code, orderId, raisedBy: actor().id, reason, detail, status: "open", createdAt: now(), notes: [] });
  s.patch("orders", orderId, { status: "disputed", timeline: pushTimeline(o, "disputed", reason) });
  audit("dispute.open", "order", o.code, { severity: "notice", detail: reason });
  s.memberships.filter((m) => m.roles.includes("OPS") || m.roles.includes("SUP")).forEach((m) => notify(m.userId, { en: "New dispute", bn: "নতুন বিরোধ" }, { en: `${code} · ${o.code}`, bn: `${code} · ${o.code}` }, "order", "/app/ops/disputes"));
  notify(actor().id === o.buyerId ? o.sellerId : o.buyerId, { en: "A dispute was opened", bn: "একটি বিরোধ খোলা হয়েছে" }, { en: o.code, bn: o.code }, "order", `/app/orders/${o.id}`);
  return code;
}

export function leaveReview(orderId: string, rating: number, text: string): Promise<void> | void {
  if (isServerId(orderId)) return serverReview(orderId, rating, text);
  const s = st();
  const o = s.orders.find((x) => x.id === orderId)!;
  s.add("reviews", { id: uid("rv"), orderId, listingId: o.listingId, authorId: o.buyerId, sellerId: o.sellerId, rating, text, createdAt: now(), status: "published" });
  s.patch("orders", orderId, { reviewed: true });
  if (o.listingId) {
    const l = s.listings.find((x) => x.id === o.listingId);
    if (l) s.patch("listings", l.id, { reviews: l.reviews + 1, rating: Math.round(((l.rating * l.reviews + rating) / (l.reviews + 1)) * 10) / 10 });
  }
  audit("review.create", "order", o.code, { detail: `${rating}★` });
  notify(o.sellerId, { en: "New review", bn: "নতুন রিভিউ" }, { en: `${rating}★ on ${o.code}`, bn: `${o.code}-এ ${rating}★` }, "order", `/app/sell`);
}

export function reportContent(kind: "listing" | "review", refId: string, title: string, reason: string) {
  const s = st();
  s.add("moderation", { id: uid("mod"), kind: "report", refId, title, reason, reporter: actor().id, status: "pending", createdAt: now() });
  audit("content.report", kind, refId, { detail: reason });
}

export async function createRfq(r: Omit<RFQ, "id" | "code" | "createdAt" | "status">, publish: boolean) {
  await latency(500);
  const s = st();
  const rfq: RFQ = { ...r, id: uid("rfq"), code: nextCode("RFQ-2026", s.rfqs), createdAt: now(), status: publish ? "open" : "draft" };
  s.add("rfqs", rfq);
  audit(publish ? "rfq.publish" : "rfq.draft", "rfq", rfq.code);
  if (publish) {
    const targets = r.visibility === "invited" ? r.invited : s.listings.filter((l) => l.category === r.category && l.status === "published").map((l) => l.sellerId);
    Array.from(new Set(targets)).forEach((sid) => notify(sid, { en: "New RFQ for you", bn: "আপনার জন্য নতুন আরএফকিউ" }, { en: r.title, bn: r.title }, "rfq", `/app/sell/rfqs/${rfq.id}/quote`));
  }
  return rfq;
}

export async function submitQuote(rfqId: string, sellerId: string, amount: number, days: number, note: string) {
  await latency(500);
  const s = st();
  const r = s.rfqs.find((x) => x.id === rfqId)!;
  const existing = s.quotes.find((q) => q.rfqId === rfqId && q.sellerId === sellerId && q.status !== "withdrawn");
  if (existing) s.patch("quotes", existing.id, { amount, days, note, submittedAt: now(), status: "submitted" });
  else s.add("quotes", { id: uid("q"), rfqId, sellerId, amount, days, note, status: "submitted", submittedAt: now(), validUntil: daysFromNow(10) });
  if (r.status === "open") s.patch("rfqs", rfqId, { status: "quoted" });
  audit("quote.submit", "rfq", r.code, { detail: `${amount}` });
  notify(r.buyerId, { en: "New quotation received", bn: "নতুন কোটেশন এসেছে" }, { en: `${r.code} from ${userName(sellerId)}`, bn: `${r.code} · ${userName(sellerId)}` }, "rfq", `/app/buy/rfqs/${r.id}`);
}

/** Ops approval of an offer creates the public listing (FR-MKT-003/005). */
export function publishOfferAsListing(offerId: string) {
  const s = st();
  const o = s.offers.find((x) => x.id === offerId)!;
  const w = s.studios.find((x) => x.id === o.workspaceId);
  const id = `l_${o.id}`;
  if (!s.listings.some((l) => l.id === id)) {
    s.add("listings", { id, slug: o.id, sellerId: o.ownerId, orgId: w?.orgId ?? "o_platform", kind: "service", title: o.title, summary: o.summary, description: o.summary, category: o.category, district: w?.district ?? "Dhaka", packages: o.packages, rating: 0, reviews: 0, orders: 0, hue: 30, tags: [], status: "published", delivery: "both", createdAt: now(), responseHours: 4, cover: o.cover });
  }
  s.patch("offers", offerId, { status: "published" });
  notify(o.ownerId, { en: "Your offer is live 🎉", bn: "আপনার অফার প্রকাশিত 🎉" }, o.title, "moderation", `/app/marketplace/${o.id}`);
  return id;
}

/** Who may see an order (FR-IAM-007 tenant isolation): its buyer or seller, colleagues in the buyer's organization, and
 *  platform staff who handle orders (ops, support, admin, finance, auditor). Frontend simulation of a server-side check. */
export function canViewOrder(o: { buyerId: string; sellerId: string; buyerOrgId?: string }, userId?: string | null, role?: string | null, orgId?: string | null) {
  if (!userId) return false;
  if (userId === o.buyerId || userId === o.sellerId) return true;
  if (role && ["OPS", "SUP", "ADM", "FIN", "AUD"].includes(role)) return true;
  return !!o.buyerOrgId && o.buyerOrgId === orgId && ["BUY", "SME", "INS"].includes(role ?? "");
}

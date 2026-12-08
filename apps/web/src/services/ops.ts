import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { actor, audit, notify, outbox, guard } from "./core";
import { publishOfferAsListing } from "./market";
import { requestRefund } from "./billing";
import type { Dispute, ModerationItem, Verification } from "@/data/types";
import { isServerId, serverDecideVerification, serverModerate, serverResolveDispute } from "./server-sync";

const now = () => new Date().toISOString();
const st = () => useApp.getState();

/** Latest moderation decision for an offer or listing, so the submitter sees the reviewer's note. */
export function latestReview(kind: ModerationItem["kind"], refId: string) {
  return st().moderation.filter((m) => m.kind === kind && m.refId === refId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

/** Pull a pending item back so the owner can edit again. */
export function withdrawReview(kind: ModerationItem["kind"], refId: string) {
  const s = st();
  s.moderation.filter((m) => m.kind === kind && m.refId === refId && m.status === "pending").forEach((m) => s.remove("moderation", m.id));
  audit(`${kind}.withdraw_review`, kind, refId, {});
}

/** X-01: decide a verification. Approving an org marks it verified; approving a seller unlocks the verified badge (FR-ORG-004, FR-MKT-001). */
export function decideVerification(id: string, decision: Verification["status"], note: string) {
  guard("verification.decide", { roles: ["OPS", "ADM"], entityId: id });
  if (isServerId(id)) return void serverDecideVerification(id, decision, note);
  const s = st();
  const v = s.verifications.find((x) => x.id === id)!;
  s.patch("verifications", id, { status: decision, reviewer: actor().id, note: note || undefined, decidedAt: now() });
  if (v.subjectType === "org") s.patch("orgs", v.subjectId, { verified: decision === "approved" ? "verified" : decision === "rejected" ? "rejected" : "pending" });
  audit(`verification.${decision}`, v.subjectType, v.subjectId, { detail: note, severity: decision === "rejected" ? "notice" : "info" });
  const userIds = v.subjectType === "org" ? s.memberships.filter((m) => m.orgId === v.subjectId && (m.roles.includes("SEL") || m.roles.includes("INS") || m.roles.includes("SME") || m.roles.includes("ENT"))).map((m) => m.userId) : [v.subjectId];
  const title = { approved: { en: "Verification approved", bn: "যাচাই অনুমোদিত" }, rejected: { en: "Verification declined", bn: "যাচাই নাকচ" }, info_requested: { en: "More information needed", bn: "আরও তথ্য প্রয়োজন" }, pending: { en: "Verification pending", bn: "যাচাই অপেক্ষমাণ" } }[decision];
  Array.from(new Set(userIds)).forEach((u) => notify(u, title, { en: note || "See details", bn: note || "বিস্তারিত দেখুন" }, "moderation", v.subjectType === "org" ? "/app/org/profile" : "/app/sell/onboarding"));
}

/** X-02: moderation decision per item kind (FR-MKT-003/005, FR-BIZ-008, FR-GOV-003). */
/** BR-003: the owner of a transactional listing or offer must be a verified seller before it can go public. */
export function moderationOwnerUnverified(m: ModerationItem) {
  const s = st();
  const owner = m.kind === "listing" ? s.listings.find((x) => x.id === m.refId)?.sellerId : m.kind === "offer" ? s.offers.find((x) => x.id === m.refId)?.ownerId : undefined;
  if (!owner) return null;
  const v = s.verifications.filter((x) => x.subjectType === "seller" && x.subjectId === owner).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  return v?.status === "approved" ? null : { owner, status: v?.status ?? "none" };
}

export function decideModeration(id: string, decision: ModerationItem["status"], note: string) {
  guard("moderation.decide", { roles: ["OPS", "ADM"], entityId: id });
  if (isServerId(id)) return void serverModerate(id, decision, note);
  const s = st();
  const m = s.moderation.find((x) => x.id === id)!;
  if (decision === "approved" && moderationOwnerUnverified(m)) {
    audit("moderation.blocked_unverified_seller", "moderation", id, { severity: "notice", detail: "BR-003" });
    throw new Error("SELLER_UNVERIFIED");
  }
  s.patch("moderation", id, { status: decision, note: note || undefined, decidedAt: now(), decidedBy: actor().id });
  if (m.kind === "offer") {
    const o = s.offers.find((x) => x.id === m.refId);
    if (o) {
      if (decision === "approved") publishOfferAsListing(o.id);
      else s.patch("offers", o.id, { status: decision === "changes" ? "changes" : "draft" });
      if (decision !== "approved") notify(o.ownerId, { en: "Changes requested on your offer", bn: "আপনার অফারে পরিবর্তন চাওয়া হয়েছে" }, { en: note, bn: note }, "moderation", `/app/studio/offers/${o.id}`);
    }
  }
  if (m.kind === "listing") {
    const l = s.listings.find((x) => x.id === m.refId);
    if (l) {
      s.patch("listings", l.id, { pausedBySeller: false, status: decision === "approved" ? "published" : decision === "changes" ? "changes" : decision === "removed" || decision === "rejected" ? "suspended" : l.status });
      notify(l.sellerId, decision === "approved" ? { en: "Listing approved and live", bn: "লিস্টিং অনুমোদিত ও সক্রিয়" } : { en: "Listing needs changes", bn: "লিস্টিংয়ে পরিবর্তন দরকার" }, { en: note || l.title.en, bn: note || l.title.bn }, "moderation", `/app/sell/listings/${l.id}/edit`);
    }
  }
  if (m.kind === "review") {
    const r = s.reviews.find((x) => x.id === m.refId);
    if (r) s.patch("reviews", r.id, { status: decision === "approved" ? "published" : "hidden" });
  }
  if (m.kind === "report") {
    const l = s.listings.find((x) => x.id === m.refId);
    if (l && decision === "removed") s.patch("listings", l.id, { status: "suspended", pausedBySeller: false });
    if (m.reporter && m.reporter !== "SYSTEM") notify(m.reporter, { en: "Your report was reviewed", bn: "আপনার রিপোর্ট পর্যালোচনা হয়েছে" }, { en: decision === "removed" ? "Content was removed. Thank you." : "No violation found.", bn: decision === "removed" ? "কনটেন্ট সরানো হয়েছে। ধন্যবাদ।" : "কোনো লঙ্ঘন পাওয়া যায়নি।" }, "moderation");
  }
  audit(`moderation.${decision}`, m.kind, m.refId, { detail: note, severity: decision === "removed" ? "warning" : "info" });
}

/** X-04: dispute handling. Resolving for the buyer opens a refund request for Finance (maker-checker); no money moves here. */
export function disputeNote(id: string, text: string) {
  guard("dispute.note", { roles: ["OPS", "ADM"], entityId: id });
  // Server disputes have no internal-notes endpoint yet; the note stays in this browser only.
  const s = st();
  const d = s.disputes.find((x) => x.id === id)!;
  s.patch("disputes", id, { notes: [...d.notes, { at: now(), by: actor().id, text }], status: d.status === "open" ? "investigating" : d.status, assignee: d.assignee ?? actor().id });
  audit("dispute.note", "dispute", d.code);
}

export function resolveDispute(id: string, outcome: Extract<Dispute["status"], "resolved_buyer" | "resolved_seller">, note: string, refundAmount?: number) {
  guard("dispute.resolve", { roles: ["OPS", "ADM"], entityId: id });
  if (isServerId(id)) return void serverResolveDispute(id, outcome, note, refundAmount, st().orders.find((o) => o.id === st().disputes.find((d) => d.id === id)?.orderId)?.amount);
  const s = st();
  const d = s.disputes.find((x) => x.id === id)!;
  const o = s.orders.find((x) => x.id === d.orderId)!;
  s.patch("disputes", id, { status: outcome, notes: [...d.notes, { at: now(), by: actor().id, text: `Resolved: ${note}` }] });
  if (outcome === "resolved_buyer") {
    const pay = s.payments.find((p) => p.orderId === o.id && p.status === "succeeded");
    if (pay && !s.refunds.some((r) => r.paymentId === pay.id && r.status !== "rejected")) requestRefund(pay.id, refundAmount ?? pay.amount, `Dispute ${d.code}: ${note}`);
  } else {
    s.patch("orders", o.id, { status: "completed", timeline: [...o.timeline, { at: now(), status: "completed", by: actor().id, note: `Dispute ${d.code} resolved for seller` }] });
  }
  [o.buyerId, o.sellerId].forEach((u) => notify(u, { en: "Dispute resolved", bn: "বিরোধ নিষ্পত্তি" }, { en: `${d.code}: ${note}`, bn: `${d.code}: ${note}` }, "order", `/app/orders/${o.id}`));
  const buyer = s.users.find((u) => u.id === o.buyerId);
  if (buyer) { const m = renderTemplate("dispute_resolved", { dispute: d.code, note }); outbox("email", buyer.email, "dispute_resolved", m.subject, m.body); }
  audit("dispute.resolve", "dispute", d.code, { detail: `${outcome}: ${note}`, severity: "notice" });
}

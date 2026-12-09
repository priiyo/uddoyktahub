import { useApp } from "@/store";
import { actor, audit, guard, latency, notify } from "./core";
import { uid } from "@/lib/utils";
import type { Listing } from "@/data/types";

const now = () => new Date().toISOString();
const st = () => useApp.getState();

/** M-01: seller verification request goes to the ops queue (FR-MKT-001, X-01). */
export async function submitSellerVerification(userId: string, docs: string[]) {
  await latency(500);
  const s = st();
  const existing = s.verifications.find((v) => v.subjectType === "seller" && v.subjectId === userId && v.status !== "rejected");
  if (existing) s.patch("verifications", existing.id, { docs, status: "pending", submittedAt: now(), note: undefined });
  else s.add("verifications", { id: uid("ver"), subjectType: "seller", subjectId: userId, docs, status: "pending", submittedAt: now() });
  audit("verification.submit", "seller", userId, { detail: docs.join(", ") });
  s.users.filter((u) => s.memberships.some((m) => m.userId === u.id && m.roles.includes("OPS"))).forEach((u) => notify(u.id, { en: "Seller verification to review", bn: "বিক্রেতা যাচাই পর্যালোচনা বাকি" }, { en: s.users.find((x) => x.id === userId)?.name ?? userId, bn: s.users.find((x) => x.id === userId)?.nameBn ?? userId }, "moderation", "/app/ops/verifications"));
}

export function sellerVerification(userId: string) {
  const all = st().verifications.filter((x) => x.subjectType === "seller" && x.subjectId === userId);
  // In server mode the server's case is the real one; DEMO cases stay for persona sign-in.
  const srv = all.filter((x) => x.id.startsWith("srv_"));
  const v = (srv.length ? srv : all).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  return v;
}

export function newListingDraft(userId: string, orgId: string): Listing {
  const s = st();
  const u = s.users.find((x) => x.id === userId);
  const l: Listing = {
    id: uid("l"), slug: uid("svc"), sellerId: userId, orgId, kind: "service",
    title: { en: "Untitled service", bn: "শিরোনামহীন সেবা" }, summary: { en: "", bn: "" }, description: { en: "", bn: "" },
    category: s.categories[0]?.id ?? "design", district: u?.district ?? "Dhaka",
    packages: [
      { tier: "basic", name: { en: "Basic", bn: "বেসিক" }, price: 2000, days: 5, revisions: 1, features: [{ en: "Core deliverable", bn: "মূল কাজ" }] },
      { tier: "standard", name: { en: "Standard", bn: "স্ট্যান্ডার্ড" }, price: 4500, days: 7, revisions: 2, features: [{ en: "Core deliverable", bn: "মূল কাজ" }, { en: "Source files", bn: "সোর্স ফাইল" }] },
      { tier: "premium", name: { en: "Premium", bn: "প্রিমিয়াম" }, price: 8000, days: 10, revisions: 3, features: [{ en: "Core deliverable", bn: "মূল কাজ" }, { en: "Source files", bn: "সোর্স ফাইল" }, { en: "Priority support", bn: "অগ্রাধিকার সহায়তা" }] },
    ],
    rating: 0, reviews: 0, orders: 0, hue: Math.floor(Math.random() * 360), tags: [], status: "draft", delivery: "online", createdAt: now(), responseHours: 6,
  };
  s.add("listings", l);
  audit("listing.create", "listing", l.id);
  return l;
}

export function saveListing(id: string, partial: Partial<Listing>) {
  guard("listing.save", { roles: ["OPS", "ADM"], ownerIds: [st().listings.find((x) => x.id === id)?.sellerId], entityId: id });
  // Status only changes through submit, moderation or pause; the one direct change allowed is withdrawing a pending review back to draft.
  const cur = st().listings.find((x) => x.id === id);
  const { status, pausedBySeller: _p, ...safe } = partial; // eslint-disable-line @typescript-eslint/no-unused-vars
  st().patch("listings", id, status === "draft" && cur?.status === "pending" ? { ...safe, status } : safe);
}

/** FR-MKT-003: new or edited listings go to moderation before going public. */
export async function submitListing(id: string) {
  await latency(400);
  const s = st();
  const l = s.listings.find((x) => x.id === id)!;
  guard("listing.submit", { ownerIds: [l.sellerId], entityId: id });
  if (l.status === "suspended" && !l.pausedBySeller) audit("listing.resubmit_after_suspension", "listing", id, { severity: "notice" });
  s.patch("listings", id, { status: "pending", pausedBySeller: false });
  s.add("moderation", { id: uid("mod"), kind: "listing", refId: id, title: l.title.en, reason: "New or edited listing", reporter: actor().id, status: "pending", createdAt: now(), aiFlag: /whatsapp|bkash|01[3-9]\d{8}/i.test(l.description.en + l.summary.en) ? "Possible off-platform contact" : undefined });
  audit("listing.submit", "listing", id);
}

export function setListingPaused(id: string, paused: boolean) {
  const l = st().listings.find((x) => x.id === id)!;
  guard("listing.pause", { ownerIds: [l.sellerId], entityId: id });
  // Seller may pause a live listing, and resume only a listing they paused themselves (ops suspensions stay until re-review).
  if (paused ? l.status !== "published" : !(l.status === "suspended" && l.pausedBySeller)) { audit("listing.pause_denied", "listing", id, { severity: "warning" }); throw new Error("NOT_ALLOWED"); }
  st().patch("listings", id, { status: paused ? "suspended" : "published", pausedBySeller: paused });
  audit(paused ? "listing.pause" : "listing.resume", "listing", id);
}

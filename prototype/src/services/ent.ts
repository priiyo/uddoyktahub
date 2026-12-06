import type { AppState } from "@/store";
import type { Bi } from "@/lib/utils";

/** Configurable readiness criteria (FR-ENT-003). Weights are a working assumption shown for demo; approved criteria are pending. */
export const READINESS: { key: string; label: Bi; weight: number; href: string }[] = [
  { key: "profile", label: { en: "Onboarding profile complete", bn: "অনবোর্ডিং প্রোফাইল সম্পূর্ণ" }, weight: 10, href: "/app/start/onboarding" },
  { key: "course", label: { en: "Core course ≥ 60% complete", bn: "মূল কোর্স ≥ ৬০% সম্পন্ন" }, weight: 15, href: "/app/learn" },
  { key: "canvas", label: { en: "Business model canvas filled", bn: "বিজনেস মডেল ক্যানভাস পূরণ" }, weight: 15, href: "/app/studio/canvas" },
  { key: "pricing", label: { en: "Pricing worked out", bn: "দাম নির্ধারণ সম্পন্ন" }, weight: 10, href: "/app/studio/pricing" },
  { key: "plan", label: { en: "Business plan sections done", bn: "ব্যবসায়িক পরিকল্পনার অংশ সম্পন্ন" }, weight: 15, href: "/app/studio/templates" },
  { key: "documents", label: { en: "Trade licence / ID verified", bn: "ট্রেড লাইসেন্স / পরিচয় যাচাই" }, weight: 10, href: "/app/studio/documents" },
  { key: "offer", label: { en: "Offer approved", bn: "অফার অনুমোদিত" }, weight: 10, href: "/app/studio/publish" },
  { key: "listing", label: { en: "Live marketplace listing", bn: "সক্রিয় মার্কেটপ্লেস লিস্টিং" }, weight: 15, href: "/app/sell/listings" },
];

export function readiness(s: AppState, userId: string) {
  const prof = s.entProfiles.find((p) => p.id === userId);
  const ws = s.studios.find((w) => w.ownerId === userId);
  const enr = s.enrollments.filter((e) => e.userId === userId);
  const coursePct = Math.max(0, ...enr.map((e) => {
    const c = s.courses.find((x) => x.id === e.courseId);
    const n = c ? c.modules.reduce((a, m) => a + m.lessons.length, 0) : 1;
    return (e.completedLessons.length / n) * 100;
  }));
  const planDone = ws ? ws.plan.filter((p) => p.done).length : 0;
  const done: Record<string, boolean> = {
    profile: !!prof?.completed,
    course: coursePct >= 60,
    canvas: !!ws && Object.values(ws.canvas).filter((v) => v.trim()).length >= 7,
    pricing: !!ws?.readiness.pricing,
    plan: !!ws && ws.plan.length > 0 && planDone >= Math.ceil(ws.plan.length * 0.75),
    documents: !!ws && ws.documents.some((d) => d.kind === "trade-license" && d.scan === "clean") && s.orgs.find((o) => o.id === ws.orgId)?.verified === "verified",
    offer: s.offers.some((o) => o.ownerId === userId && (o.status === "approved" || o.status === "published")),
    listing: s.listings.some((l) => l.sellerId === userId && l.status === "published"),
  };
  const score = READINESS.reduce((a, c) => a + (done[c.key] ? c.weight : 0), 0);
  return { score, done, coursePct: Math.round(coursePct), planDone, planTotal: ws?.plan.length ?? 0 };
}

/** Milestone evidence (FR-ENT-007): launch, first listing, first order, first verified revenue. */
export function milestones(s: AppState, userId: string) {
  const myListings = s.listings.filter((l) => l.sellerId === userId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const sold = s.orders.filter((o) => o.sellerId === userId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const paid = sold.filter((o) => o.timeline.some((t) => t.status === "paid"));
  const ws = s.studios.find((w) => w.ownerId === userId);
  return [
    { key: "launch", label: { en: "Business launched", bn: "ব্যবসা চালু" }, at: ws && (ws.stage === "launch" || ws.stage === "growth") ? ws.savedAt : undefined, evidence: ws?.businessName },
    { key: "listing", label: { en: "First listing published", bn: "প্রথম লিস্টিং প্রকাশ" }, at: myListings.find((l) => l.status === "published")?.createdAt, evidence: myListings[0]?.title.en },
    { key: "order", label: { en: "First order received", bn: "প্রথম অর্ডার" }, at: sold[0]?.createdAt, evidence: sold[0]?.code },
    { key: "revenue", label: { en: "First verified revenue", bn: "প্রথম যাচাইকৃত আয়" }, at: paid[0]?.timeline.find((t) => t.status === "paid")?.at, evidence: paid[0] ? `${paid[0].code} · PSP-verified` : undefined },
  ] as { key: string; label: Bi; at?: string; evidence?: string }[];
}

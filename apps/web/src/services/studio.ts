import { useApp } from "@/store";
import { audit, latency, notify } from "./core";
import { uid } from "@/lib/utils";
import type { Offer, Pkg, StudioWorkspace } from "@/data/types";
import { PLAN_SECTIONS } from "@/data/seed/platform";
import { apiActive } from "@/services/api";
import { isServerId, serverCreateWorkspace, serverSaveStudio, serverSubmitOffer } from "./server-sync";

/** Autosave-style partial update (FR-BIZ-002 drafts are saved). */
export function saveStudio(id: string, p: Partial<StudioWorkspace> | ((w: StudioWorkspace) => Partial<StudioWorkspace>)) {
  const st = useApp.getState();
  st.patch("studios", id, (w) => ({ ...(typeof p === "function" ? p(w) : p), savedAt: new Date().toISOString() }));
  if (isServerId(id)) serverSaveStudio(id);
}

export function createWorkspace(ownerId: string, orgId: string, data: Record<string, string>) {
  const st = useApp.getState();
  const w: StudioWorkspace = {
    id: uid("ws"), ownerId, orgId, businessName: data.name, sector: data.sector, district: data.district, stage: (data.stage as StudioWorkspace["stage"]) || "idea",
    setupStep: 4, setupData: data, canvas: {}, persona: {}, plan: PLAN_SECTIONS.map((s) => ({ id: s.id, title: s.title, body: "", done: false })),
    pricing: { cost: 500, hours: 2, margin: 30, competitor: 1000 }, readiness: { profile: true }, documents: [], savedAt: new Date().toISOString(),
  };
  // Server sign-in: the workspace is created on the server (EP-058); this one only gives it its local defaults.
  if (apiActive()) {
    void serverCreateWorkspace(data.name, w.stage, w).catch(() => undefined);
    return w;
  }
  st.add("studios", w);
  audit("studio.create", "studio", w.id);
  return w;
}

function defaultPackages(base: number, en: string): Pkg[] {
  return (["basic", "standard", "premium"] as const).map((tier, i) => ({
    tier, name: { en: ["Basic", "Standard", "Premium"][i], bn: ["বেসিক", "স্ট্যান্ডার্ড", "প্রিমিয়াম"][i] },
    price: Math.round((base * [1, 1.8, 3][i]) / 50) * 50, days: [3, 5, 8][i], revisions: [1, 2, 3][i],
    features: [{ en, bn: en }],
  }));
}

export function createOffer(w: StudioWorkspace, title: string): Offer {
  const st = useApp.getState();
  const o: Offer = { id: uid("of"), workspaceId: w.id, ownerId: w.ownerId, title: { en: title, bn: title }, summary: { en: "", bn: "" }, category: w.sector, packages: defaultPackages(Math.max(500, Math.round(w.pricing.cost * (1 + w.pricing.margin / 100))), "Core deliverable"), status: "draft", aiAssisted: false, updatedAt: new Date().toISOString() };
  st.add("offers", o);
  audit("offer.create", "offer", o.id);
  return o;
}

/** B-11 publish request: offers go to moderation; nothing becomes public without approval (FR-BIZ-006, FR-MKT-003). */
export async function submitOffer(offerId: string) {
  const st = useApp.getState();
  const o = st.offers.find((x) => x.id === offerId)!;
  if (isServerId(o.workspaceId)) return serverSubmitOffer(o);
  await latency(600);
  st.patch("offers", offerId, { status: "submitted", updatedAt: new Date().toISOString() });
  st.add("moderation", { id: uid("mod"), kind: "offer", refId: offerId, title: o.title.en, reason: "New offer for publication", status: "pending", createdAt: new Date().toISOString(), aiFlag: o.aiAssisted ? "AI-assisted text: check claims" : undefined });
  audit("offer.submit", "offer", offerId);
  st.memberships.filter((m) => m.roles.includes("OPS")).forEach((m) => notify(m.userId, { en: "Offer waiting for review", bn: "পর্যালোচনার অপেক্ষায় অফার" }, o.title, "moderation", "/app/ops/moderation"));
}

/** FR-AI-005: per-user daily AI quota from configuration. When it is used up the request is refused, logged to the audit trail, and the caller shows a message. */
export function aiQuotaReached(userId: string) {
  const st = useApp.getState();
  const today = new Date().toDateString();
  const used = st.aiLogs.filter((l) => l.userId === userId && new Date(l.at).toDateString() === today).length;
  if (used < st.config.aiQuotaPerDay) return false;
  audit("ai.quota_exceeded", "user", userId, { severity: "notice", detail: `${used}/${st.config.aiQuotaPerDay} today` });
  return true;
}

/** SIM-13 Business Studio AI assistant: canned, labelled, logged. Never auto-applies (FR-AI-002/003). */
export async function aiSuggest(userId: string, feature: string, prompt: string, lang: "en" | "bn") {
  if (aiQuotaReached(userId)) return null;
  await latency(1100);
  const bank: Record<string, { en: string; bn: string }> = {
    segments: { en: "Corporate HR teams buying Eid and Pohela Boishakh staff gifts (20–150 units); diaspora families sending gifts home.", bn: "ঈদ ও পহেলা বৈশাখে কর্মীদের উপহার কেনা কর্পোরেট এইচআর টিম (২০–১৫০ ইউনিট); দেশে উপহার পাঠানো প্রবাসী পরিবার।" },
    value: { en: "Hand-stitched by named artisans, gift-wrapped and delivered across Bangladesh within 5 days.", bn: "নামধারী কারিগরের হাতে সেলাই, উপহার-মোড়কে ৫ দিনের মধ্যে সারা দেশে ডেলিভারি।" },
    summary: { en: "A 3-tier package for small offices: starter set for 20 staff, a department pack, and a custom-branded company pack with logo embroidery.", bn: "ছোট অফিসের জন্য ৩ স্তরের প্যাকেজ: ২০ কর্মীর স্টার্টার সেট, বিভাগীয় প্যাক এবং লোগো সূচিকর্মসহ কোম্পানি প্যাক।" },
    plan: { en: "Focus the next 90 days on 10 corporate leads in Rajshahi and Dhaka; aim for 3 paid pilots before Eid.", bn: "পরবর্তী ৯০ দিনে রাজশাহী ও ঢাকার ১০টি কর্পোরেট লিডে মনোযোগ দিন; ঈদের আগে ৩টি পেইড পাইলট লক্ষ্য।" },
  };
  const out = (bank[feature] ?? bank.plan)[lang];
  const id = uid("ai");
  useApp.getState().add("aiLogs", { id, userId, feature: `studio-${feature}`, prompt, output: out, at: new Date().toISOString(), accepted: false });
  return { id, out };
}

/** Readiness checklist used by D09 and B-08 (criteria are a prototype working assumption). */
export function studioChecklist(w: StudioWorkspace, offers: Offer[]) {
  const canvasFilled = Object.values(w.canvas).filter((v) => v && v.trim()).length;
  return [
    { k: "profile", en: "Business profile set up", bn: "ব্যবসার প্রোফাইল তৈরি", done: !!w.businessName, href: "/app/studio" },
    { k: "canvas", en: "Business model canvas (6+ of 9 blocks)", bn: "বিজনেস মডেল ক্যানভাস (৯টির ৬+)", done: canvasFilled >= 6, href: "/app/studio/canvas" },
    { k: "persona", en: "Customer persona", bn: "গ্রাহক পারসোনা", done: Object.values(w.persona).filter(Boolean).length >= 3, href: "/app/studio/persona" },
    { k: "pricing", en: "Pricing worked out", bn: "দাম নির্ধারণ", done: w.pricing.cost > 0 && w.pricing.margin > 0, href: "/app/studio/pricing" },
    { k: "plan", en: "Business plan (half the sections)", bn: "ব্যবসায়িক পরিকল্পনা (অর্ধেক অংশ)", done: w.plan.filter((p) => p.body.trim()).length >= Math.ceil(w.plan.length / 2), href: "/app/studio/templates" },
    { k: "documents", en: "Trade licence or ID uploaded", bn: "ট্রেড লাইসেন্স বা আইডি আপলোড", done: w.documents.some((d) => d.kind === "trade-license" || d.kind === "nid"), href: "/app/studio/documents" },
    { k: "offer", en: "At least one offer with packages", bn: "প্যাকেজসহ অন্তত একটি অফার", done: offers.some((o) => o.packages.length > 0 && o.summary.en.trim().length > 0), href: "/app/studio/publish" },
  ];
}

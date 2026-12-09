/**
 * Server mode (backend plan step 4). After a real server sign-in, a module's records are loaded from the API into
 * the in-browser store and its actions are sent to the API first; ids of server records start with "srv_".
 * Persona/password sign-in never calls the API and keeps the DEMO data as before.
 */
import { useEffect } from "react";
import { useApp } from "@/store";
import type { Certificate, Course, Dispute, Enrollment, IncubationApp, Invoice, ModerationItem, Refund, Subscription, Verification, Lesson, Listing, Mentor, MentorRequest, Offer, Order, OrderStatus, Payment, Pkg, StudioWorkspace, Ticket, User } from "@/data/types";
import { PLAN_SECTIONS } from "@/data/seed/platform";
import { toast } from "@/components/ui/toast";
import { apiActive, apiCreateOrg, apiEnsureRole, apiGet, apiMe, apiOrg, apiPost, apiSession, rememberApiSession, type ApiOrg } from "@/services/api";
import { syncApiMemberships } from "@/services/auth";

export const isServerId = (id: string) => id.startsWith("srv_");
const raw = (id: string) => id.replace(/^srv_/, "");

/** Local id for a server user: the signed-in person maps to their own local account; others get a labelled stub. */
function localUser(serverId: string | null, name: string | null) {
  const st = useApp.getState();
  if (!serverId) return "SYSTEM";
  if (serverId === apiSession()?.userId) return st.session.userId ?? serverId;
  const id = `u_api_${serverId}`;
  if (!st.users.some((u) => u.id === id)) {
    const now = new Date().toISOString();
    const n = name ?? "Server user";
    const stub: User = { id, name: n, nameBn: n, email: `${id}@api.uddoyktahub.test`, phone: "", avatarHue: 160, district: "Dhaka", headline: { en: "Server account", bn: "সার্ভার অ্যাকাউন্ট" }, mfaEnabled: false, status: "active", createdAt: now, lastActiveAt: now, persona: { en: "Account on the DEMO server", bn: "ডেমো সার্ভারের অ্যাকাউন্ট" }, langPref: "bn" };
    st.add("users", stub);
  }
  return id;
}

/** Makes the server's active role (and organization, by its English name) match the page's workspace. */
function ensureRole() {
  const st = useApp.getState();
  const org = st.orgs.find((o) => o.id === st.session.orgId);
  return apiEnsureRole(st.session.role, org?.name.en);
}

// ---------- Support tickets (EP-125..127) ----------

type ApiTicket = {
  id: string;
  code: string;
  category: Ticket["category"];
  severity: "S1" | "S2" | "S3" | "S4";
  subject: string;
  description: string;
  status: "new" | "assigned" | "waiting" | "resolved" | "closed";
  requester: { id: string; name: string | null };
  assigneeId: string | null;
  slaDueAt: string;
  createdAt: string;
  comments: { authorId: string; author: string | null; body: string; internal: boolean; at: string }[];
};
const SEV_TO_PRI: Record<ApiTicket["severity"], Ticket["priority"]> = { S1: "urgent", S2: "high", S3: "normal", S4: "low" };
const PRI_TO_SEV: Record<Ticket["priority"], ApiTicket["severity"]> = { urgent: "S1", high: "S2", normal: "S3", low: "S4" };
const STATUS: Record<ApiTicket["status"], Ticket["status"]> = { new: "open", assigned: "open", waiting: "pending", resolved: "resolved", closed: "closed" };

function toTicket(t: ApiTicket): Ticket {
  const userId = localUser(t.requester.id, t.requester.name);
  return {
    id: `srv_${t.id}`,
    code: t.code,
    userId,
    subject: t.subject,
    category: t.category,
    priority: SEV_TO_PRI[t.severity],
    status: STATUS[t.status],
    createdAt: t.createdAt,
    slaDueAt: t.slaDueAt,
    assignee: t.assigneeId ? localUser(t.assigneeId, null) : undefined,
    messages: [{ at: t.createdAt, by: userId, text: t.description }, ...t.comments.map((c) => ({ at: c.at, by: localUser(c.authorId, c.author), text: c.body, internal: c.internal || undefined }))],
  };
}

export async function syncTickets() {
  if (!apiActive()) return;
  await ensureRole();
  const r = await apiGet<{ items: ApiTicket[] }>("/support/tickets");
  const st = useApp.getState();
  st.setDb({ tickets: [...r.items.map(toTicket), ...st.tickets.filter((t) => !isServerId(t.id))] });
}

export async function serverCreateTicket(t: { subject: string; category: Ticket["category"]; priority: Ticket["priority"]; text: string }) {
  const r = await apiPost<ApiTicket>("/support/tickets", { category: t.category, severity: PRI_TO_SEV[t.priority], subject: t.subject, description: t.text });
  await syncTickets();
  return toTicket(r);
}

export async function serverTicketAction(id: string, body: { action: string; note?: string; internal?: boolean }) {
  await ensureRole();
  await apiPost(`/support/tickets/${raw(id)}/actions`, body);
  await syncTickets();
}

// ---------- Marketplace and orders (EP-072/073, EP-087..097, EP-099/100) ----------

type ApiPkg = { name: string; priceBdt: number; deliveryDays: number; includes: string[] };
type ApiListing = {
  id: string;
  kind: "service" | "product" | "package";
  priceModel: "fixed" | "quote_required" | "package";
  categoryId: string;
  titleEn: string;
  titleBn: string;
  description: string;
  priceBdt: number | null;
  packages: ApiPkg[];
  fromPriceBdt: number | null;
  deliveryTerms: string;
  coverage: string[];
  seller: { userId: string; displayName: string | null; orgName: string | null };
  rating: { average: number | null; count: number };
  /** Web-only listing fields kept with the version (summary, Bangla copy, tags...): see listingContent(). */
  attributes?: WebAttrs;
};
type WebAttrs = { summaryEn?: string; summaryBn?: string; descriptionBn?: string; tags?: string[]; responseHours?: number; revisions?: number[]; cover?: string };
type ApiOrderStatus = "draft" | "pending_payment" | "paid_confirmed" | "accepted" | "in_progress" | "delivered" | "completed" | "cancelled" | "disputed" | "refunded";
type ApiIntent = { id: string; amountBdt: number; status: "pending" | "paid" | "failed" | "cancelled" | "refunded"; pspReference: string | null };
type ApiOrder = {
  id: string;
  status: ApiOrderStatus;
  as: "buyer" | "seller" | null;
  title: { en: string; bn: string } | null;
  amountBdt: number;
  feeBdt: number | null;
  listingId: string | null;
  createdAt: string;
  buyer: { userId: string; displayName: string | null };
  seller: { userId: string; displayName: string | null };
  terms: { deliveryDays?: number | null; fee?: { basis: string; rate: number }; package?: ApiPkg | null; requirements?: string | null };
  timeline: { from: string | null; to: ApiOrderStatus; by: string | null; at: string }[];
  payment: ApiIntent | null;
  dispute: { id: string; status: string; reasonCode: string; details: string } | null;
  reviews: { authorId: string }[];
  actions: string[];
};

const TIERS: Pkg["tier"][] = ["basic", "standard", "premium"];
/** What the web needs to send back to the server for a listing (package names, price model). */
const listingMeta = new Map<string, { priceModel: ApiListing["priceModel"]; pkgNames: Partial<Record<Pkg["tier"], string>> }>();
/** Raw server status of each order, so the web's actions map onto the server's state machine. */
const orderStatus = new Map<string, ApiOrderStatus>();

function toListing(l: ApiListing, catSlug: string): Listing {
  const pkgs: ApiPkg[] = l.packages.length ? l.packages : [{ name: "Standard", priceBdt: l.priceBdt ?? l.fromPriceBdt ?? 0, deliveryDays: 0, includes: [] }];
  const tiers = pkgs.length === 1 ? ["standard" as const] : TIERS;
  listingMeta.set(l.id, { priceModel: l.priceModel, pkgNames: Object.fromEntries(pkgs.slice(0, 3).map((p, i) => [tiers[i], p.name])) });
  const online = l.coverage.some((c) => c.toLowerCase() === "online");
  const place = l.coverage.find((c) => c.toLowerCase() !== "online") ?? "Dhaka";
  const short = (t: string) => (t.length > 140 ? `${t.slice(0, 137)}...` : t);
  return {
    id: `srv_${l.id}`,
    slug: `srv_${l.id}`,
    sellerId: localUser(l.seller.userId, l.seller.displayName),
    orgId: `o_api_${l.seller.userId}`,
    kind: l.kind === "product" ? "product" : "service",
    title: { en: l.titleEn, bn: l.titleBn || l.titleEn },
    summary: { en: short(l.description), bn: short(l.description) },
    description: { en: `${l.description}\n\n${l.deliveryTerms}`, bn: `${l.description}\n\n${l.deliveryTerms}` },
    category: catSlug,
    district: place,
    packages: pkgs.slice(0, 3).map((p, i) => ({ tier: tiers[i], name: { en: p.name, bn: p.name }, price: p.priceBdt, days: p.deliveryDays, revisions: 0, features: p.includes.map((f) => ({ en: f, bn: f })) })),
    rating: l.rating.average ?? 0,
    reviews: l.rating.count,
    orders: 0,
    hue: 160,
    tags: ["server"],
    status: "published",
    delivery: online && l.coverage.length > 1 ? "both" : online ? "online" : "onsite",
    createdAt: new Date().toISOString(),
    responseHours: 48,
    ...webAttrs(l.attributes, l.description),
    ...(l.attributes?.revisions ? { packages: pkgs.slice(0, 3).map((p, i) => ({ tier: tiers[i], name: { en: p.name, bn: p.name }, price: p.priceBdt, days: p.deliveryDays, revisions: l.attributes?.revisions?.[i] ?? 0, features: p.includes.map((f) => ({ en: f, bn: f })) })) } : {}),
  };
}

function webAttrs(a: WebAttrs | undefined, description: string): Partial<Listing> {
  if (!a) return {};
  const out: Partial<Listing> = {};
  if (a.summaryEn) {
    out.summary = { en: a.summaryEn, bn: a.summaryBn || a.summaryEn };
    // The server keeps summary + description as one text (see listingContent); split it back for the editor.
    const en = description.startsWith(a.summaryEn) ? description.slice(a.summaryEn.length).trim() : description;
    out.description = { en, bn: a.descriptionBn || en };
  }
  if (a.tags?.length) out.tags = a.tags;
  if (a.responseHours) out.responseHours = a.responseHours;
  if (a.cover && /^https:\/\//.test(a.cover)) out.cover = a.cover;
  return out;
}

/** Published listings from the server, with packages and terms (detail call per listing; the DEMO catalogue is small). */
export async function syncListings() {
  if (!apiActive()) return;
  const [cats, r] = await Promise.all([apiGet<{ items: { id: string; slug: string }[] }>("/categories"), apiGet<{ items: { id: string }[] }>("/listings?pageSize=50")]);
  const slug = new Map(cats.items.map((c) => [c.id, c.slug]));
  const full = await Promise.all(r.items.map((x) => apiGet<ApiListing>(`/listings/${x.id}`)));
  const st = useApp.getState();
  st.setDb({ listings: [...full.map((l) => toListing(l, slug.get(l.categoryId) ?? "design")), ...st.listings.filter((l) => !isServerId(l.id))] });
}

const WEB_STATUS: Record<ApiOrderStatus, OrderStatus> = { draft: "pending_payment", pending_payment: "pending_payment", paid_confirmed: "paid", accepted: "paid", in_progress: "in_progress", delivered: "delivered", completed: "completed", cancelled: "cancelled", disputed: "disputed", refunded: "refunded" };
const PAY_STATUS: Record<ApiIntent["status"], Payment["status"]> = { pending: "pending", paid: "succeeded", failed: "failed", cancelled: "cancelled", refunded: "refunded" };
const code = (prefix: string, id: string) => `${prefix}-${id.slice(0, 8).toUpperCase()}`;

function toOrder(o: ApiOrder): { order: Order; payment: Payment | null; dispute: Dispute | null } {
  orderStatus.set(o.id, o.status);
  const buyerId = localUser(o.buyer.userId, o.buyer.displayName);
  const sellerId = localUser(o.seller.userId, o.seller.displayName);
  const id = `srv_${o.id}`;
  const days = o.terms.deliveryDays ?? 7;
  const feePct = o.terms.fee?.basis === "percent" ? o.terms.fee.rate : o.amountBdt ? Math.round(((o.feeBdt ?? 0) / o.amountBdt) * 1000) / 10 : 0;
  const myId = apiSession()?.userId;
  const order: Order = {
    id,
    code: code("ORD", o.id),
    buyerId,
    buyerOrgId: `o_api_${o.buyer.userId}`,
    sellerId,
    listingId: o.listingId ? `srv_${o.listingId}` : undefined,
    title: o.title ?? { en: "Order", bn: "অর্ডার" },
    tier: "standard",
    amount: o.amountBdt,
    feePct,
    status: WEB_STATUS[o.status],
    createdAt: o.createdAt,
    dueAt: new Date(new Date(o.createdAt).getTime() + days * 86400000).toISOString(),
    timeline: o.timeline.map((h, i) => ({ at: h.at, status: WEB_STATUS[h.to], by: h.by ? localUser(h.by, null) : "SYSTEM", note: i === 0 ? (o.terms.requirements ?? undefined) : h.to === "accepted" ? "Seller accepted the order" : undefined })),
    deliveredFiles: [],
    reviewed: o.reviews.some((r) => r.authorId === myId),
  };
  const p = o.payment;
  const payment: Payment | null = p ? { id: `srv_${p.id}`, code: code("PAY", p.id), orderId: id, payerId: buyerId, amount: p.amountBdt, fee: o.feeBdt ?? 0, method: "bkash", status: PAY_STATUS[p.status], createdAt: o.createdAt, callbacks: p.status === "pending" ? [] : [{ at: o.createdAt, event: `payment.${p.status}`, verified: true }], pspRef: p.pspReference ?? "DEMO gateway", reconciled: false } : null;
  const d = o.dispute;
  const dispute: Dispute | null = d ? { id: `srv_${d.id}`, code: code("DSP", d.id), orderId: id, raisedBy: buyerId, reason: d.reasonCode.replace(/_/g, " "), detail: d.details, status: d.status === "resolved" ? "closed" : d.status === "under_review" ? "investigating" : "open", createdAt: o.createdAt, notes: [] } : null;
  return { order, payment, dispute };
}

/** My orders on the server (as buyer or seller; staff see all), with payment and dispute. */
export async function syncOrders() {
  if (!apiActive()) return;
  await ensureRole();
  const r = await apiGet<{ items: { id: string }[] }>("/orders");
  const full = await Promise.all(r.items.slice(0, 40).map((x) => apiGet<ApiOrder>(`/orders/${x.id}`)));
  const mapped = full.map(toOrder);
  const st = useApp.getState();
  st.setDb({
    orders: [...mapped.map((m) => m.order), ...st.orders.filter((o) => !isServerId(o.id))],
    payments: [...mapped.flatMap((m) => (m.payment ? [m.payment] : [])), ...st.payments.filter((p) => !isServerId(p.id))],
    disputes: [...mapped.flatMap((m) => (m.dispute ? [m.dispute] : [])), ...st.disputes.filter((d) => !isServerId(d.id))],
  });
}

/** EP-087: the amount and the fee come from the server; the buyer accepts the listing terms and fee notice. */
export async function serverPlaceOrder(listing: Listing, tier: Pkg["tier"], note: string) {
  const meta = listingMeta.get(raw(listing.id));
  await ensureRole();
  const pkg = meta?.priceModel === "package" ? (meta.pkgNames[tier] ?? Object.values(meta.pkgNames)[0]) : undefined;
  const o = await apiPost<ApiOrder>("/orders", { listingId: raw(listing.id), packageName: pkg, requirements: note || undefined, acceptTerms: true });
  await syncOrders();
  return useApp.getState().orders.find((x) => x.id === `srv_${o.id}`)!;
}

/** EP-099 + DEMO gateway: a new intent, then the simulator sends a signed callback; only that callback marks the order paid. */
export async function serverPayOrder(orderId: string, outcome: "succeeded" | "failed" | "cancelled") {
  if (outcome === "cancelled") return;
  const intent = await apiPost<ApiIntent>("/payments/intents", { orderId: raw(orderId) }, { "Idempotency-Key": `web_${raw(orderId)}_${Date.now()}` });
  await apiPost(`/payments/intents/${intent.id}/simulate`, { outcome: outcome === "succeeded" ? "paid" : "failed" });
  await syncOrders();
}

/** The web's order actions mapped onto the server's state machine (EP-090). "Start" on a paid order accepts it first. */
export async function serverOrderAction(orderId: string, action: string, note?: string) {
  await ensureRole();
  const id = raw(orderId);
  const go = (a: string, n?: string) => apiPost(`/orders/${id}/transition`, { action: a, note: n });
  const s = orderStatus.get(id);
  if (action === "start") {
    if (s === "paid_confirmed") await go("accept");
    await go("start");
  } else if (action === "accept") await go("confirm", note);
  else if (action === "revision") await go("request_revision", note || "Revision requested");
  else if (action === "decline") await go("decline", note || "Seller declined");
  else if (action === "cancel") await go("cancel", note || "Buyer cancelled");
  else await go(action, note);
  await syncOrders();
}

const REASON: Record<string, string> = { not_delivered: "not_delivered", quality: "not_as_described", unresponsive: "other", payment: "payment" };
export async function serverOpenDispute(orderId: string, reasonKey: string, detail: string) {
  const r = await apiPost<{ id: string }>(`/orders/${raw(orderId)}/disputes`, { reasonCode: REASON[reasonKey] ?? "other", details: detail });
  await syncOrders();
  return code("DSP", r.id);
}

export async function serverReview(orderId: string, rating: number, text: string) {
  await apiPost(`/orders/${raw(orderId)}/reviews`, { rating, body: text });
  await syncOrders();
}

// ---------- Academy: my enrolments, course content, lesson progress, certificates (EP-050/051) ----------

type ApiEnrolmentRow = { id: string; status: string; cohortId: string; cohortName: string | null; courseId: string; titleEn: string; titleBn: string; version: number; certificateCode: string | null };
type ApiEnrolment = {
  enrolment: { id: string; status: string; cohortId: string };
  modules: { id: string; title: string | null; lessons: { id: string; kind: string; title: string; body: string | null; url: string | null; completed: boolean }[] }[];
  certificate: { verificationCode: string; issuedAt: string | null; revokedAt: string | null } | null;
};
const LESSON_KIND: Record<string, Lesson["kind"]> = { text: "reading", video_embed: "video", resource: "reading", link: "reading", activity: "assignment", live: "live" };
/** Web course id -> server enrolment id, for recording progress. */
const enrolmentOf = new Map<string, string>();

/** The signed-in learner's server courses (content of the enrolled version) and progress. Assessments stay on the server for now. */
export async function syncLearning() {
  if (!apiActive()) return;
  const me = useApp.getState().session.userId;
  if (!me) return;
  const rows = (await apiGet<ApiEnrolmentRow[]>("/me/enrolments")).filter((r) => r.status === "enrolled" || r.status === "completed");
  const full = await Promise.all(rows.map((r) => apiGet<ApiEnrolment>(`/me/enrolments/${r.id}`)));
  const now = new Date().toISOString();
  const courses: Course[] = [];
  const enrollments: Enrollment[] = [];
  const certificates: Certificate[] = [];
  rows.forEach((r, i) => {
    const d = full[i];
    const cid = `srv_${r.courseId}`;
    enrolmentOf.set(cid, r.id);
    const lessons = d.modules.flatMap((m) => m.lessons);
    courses.push({
      id: cid,
      slug: cid,
      title: { en: r.titleEn, bn: r.titleBn || r.titleEn },
      summary: { en: r.cohortName ?? "Course on the DEMO server", bn: r.cohortName ?? "ডেমো সার্ভারের কোর্স" },
      category: "business",
      level: "beginner",
      language: "both",
      hours: Math.max(1, Math.round((lessons.length * 10) / 60)),
      price: 0,
      trainerId: "SYSTEM",
      hue: 160,
      rating: 0,
      learners: 0,
      outcomes: [],
      modules: d.modules.map((m, mi) => ({ id: m.id, title: { en: m.title ?? `Module ${mi + 1}`, bn: m.title ?? `মডিউল ${mi + 1}` }, lessons: m.lessons.map((l) => ({ id: l.id, title: { en: l.title, bn: l.title }, kind: LESSON_KIND[l.kind] ?? "reading", minutes: 10, body: l.body || l.url ? { en: [l.body, l.url].filter(Boolean).join("\n\n"), bn: [l.body, l.url].filter(Boolean).join("\n\n") } : undefined })) })),
      status: "published",
      version: r.version,
      liveVersion: r.version,
      updatedAt: now,
    });
    enrollments.push({ id: `srv_${r.id}`, userId: me, courseId: cid, status: r.status === "completed" ? "completed" : "active", enrolledAt: now, completedLessons: lessons.filter((l) => l.completed).map((l) => l.id), attendance: {} });
    if (d.certificate) certificates.push({ id: `srv_cert_${r.id}`, code: d.certificate.verificationCode, userId: me, courseId: cid, issuedAt: d.certificate.issuedAt ?? now, status: d.certificate.revokedAt ? "revoked" : "valid" });
  });
  const st = useApp.getState();
  st.setDb({
    courses: [...courses, ...st.courses.filter((c) => !isServerId(c.id))],
    enrollments: [...enrollments, ...st.enrollments.filter((e) => !isServerId(e.id))],
    certificates: [...certificates, ...st.certificates.filter((c) => !isServerId(c.id))],
  });
}

/** EP-051: the server decides completion and issues the certificate under its working-assumption rule (TBD-07). */
export async function serverLessonDone(courseId: string, lessonId: string) {
  const id = enrolmentOf.get(courseId);
  if (!id) return;
  await apiPost(`/me/enrolments/${id}/progress`, { lessonId });
  await syncLearning();
}

// ---------- Business Studio: workspace, canvas, persona, offers (EP-057..062) ----------

type ApiOffer = { id: string; name: string; description: string | null; deliverables: string[]; priceBdt: number | null; leadTimeDays: number | null; aiAssisted: boolean; status: "draft" | "submitted" | "approved" | "returned" | "published" };
type ApiWorkspace = { id: string; name: string; stage: StudioWorkspace["stage"]; canvas: { fields: Record<string, string> } | null; personas: { id: string; name: string; fields: Record<string, string | undefined> }[]; offers: ApiOffer[] };
/** Web canvas keys <-> the server's canvas blocks (FR-BIZ-002). */
const CANVAS: Record<string, string> = { segments: "customerSegments", value: "valuePropositions", channels: "channels", relationships: "customerRelationships", revenue: "revenueStreams", resources: "keyResources", activities: "keyActivities", partners: "keyPartners", costs: "costStructure" };
/** Web persona fields <-> server persona fields (FR-BIZ-003). */
const PERSONA: Record<string, string> = { job: "location", goal: "needs", pain: "pains", channel: "buyingHabits" };
const OFFER_STATUS: Record<ApiOffer["status"], Offer["status"]> = { draft: "draft", submitted: "submitted", approved: "approved", returned: "changes", published: "published" };
const personaOf = new Map<string, string>();

function toWorkspace(w: ApiWorkspace, ownerId: string, base: StudioWorkspace | undefined): StudioWorkspace {
  const canvas = Object.fromEntries(Object.entries(CANVAS).map(([web, api]) => [web, w.canvas?.fields[api] ?? ""]));
  const p = w.personas[0];
  personaOf.set(w.id, p?.id ?? crypto.randomUUID());
  const persona = p ? { name: p.name, ...Object.fromEntries(Object.entries(PERSONA).map(([web, api]) => [web, p.fields[api] ?? ""])) } : {};
  const now = new Date().toISOString();
  return {
    plan: PLAN_SECTIONS.map((x) => ({ id: x.id, title: x.title, body: "", done: false })),
    pricing: { cost: 500, hours: 2, margin: 30, competitor: 1000 },
    readiness: { profile: true },
    documents: [],
    setupData: { name: w.name },
    sector: "business",
    district: "Dhaka",
    ...base,
    id: `srv_${w.id}`,
    ownerId,
    orgId: base?.orgId ?? "o_platform",
    businessName: w.name,
    stage: w.stage,
    setupStep: 4,
    canvas,
    persona,
    savedAt: now,
  };
}

function toOffer(o: ApiOffer, wsId: string, ownerId: string): Offer {
  return {
    id: `srv_${o.id}`,
    workspaceId: wsId,
    ownerId,
    title: { en: o.name, bn: o.name },
    summary: { en: o.description ?? "", bn: o.description ?? "" },
    category: "business",
    packages: [{ tier: "standard", name: { en: "Standard", bn: "স্ট্যান্ডার্ড" }, price: o.priceBdt ?? 0, days: o.leadTimeDays ?? 0, revisions: 1, features: o.deliverables.map((d) => ({ en: d, bn: d })) }],
    status: OFFER_STATUS[o.status],
    aiAssisted: o.aiAssisted,
    updatedAt: new Date().toISOString(),
  };
}

/** The signed-in owner's server workspace, if they have one. Plan, pricing and readiness stay in this browser for now. */
let pendingBase: StudioWorkspace | undefined;
export async function syncStudio() {
  if (!apiActive()) return;
  const me = useApp.getState().session.userId;
  if (!me) return;
  const list = await apiGet<{ items: { id: string }[] }>("/me/workspaces");
  if (!list.items.length) return;
  const w = await apiGet<ApiWorkspace>(`/workspaces/${list.items[0].id}`);
  const st = useApp.getState();
  const base = st.studios.find((x) => x.id === `srv_${w.id}`) ?? pendingBase ?? st.studios.find((x) => x.ownerId === me);
  pendingBase = undefined;
  const ws = toWorkspace(w, me, base);
  // Local offers not yet sent to the server stay; they are created there when submitted.
  const localDrafts = st.offers.filter((o) => o.workspaceId === ws.id && !isServerId(o.id));
  st.setDb({
    studios: [ws, ...st.studios.filter((x) => !isServerId(x.id))],
    offers: [...w.offers.map((o) => toOffer(o, ws.id, me)), ...localDrafts, ...st.offers.filter((o) => !isServerId(o.workspaceId))],
  });
}

/** EP-058 from the setup wizard; the local workspace is replaced by the server one. */
export async function serverCreateWorkspace(name: string, stage: string, base: StudioWorkspace) {
  pendingBase = base;
  await ensureRole();
  await apiPost("/workspaces", { name, stage: ["idea", "validation", "launch", "growth"].includes(stage) ? stage : "idea" });
  await syncStudio();
}

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
/** Autosave of canvas and persona to the server (each canvas save is a new version there), debounced. */
export function serverSaveStudio(id: string) {
  clearTimeout(saveTimers.get(id));
  saveTimers.set(
    id,
    setTimeout(() => {
      const w = useApp.getState().studios.find((x) => x.id === id);
      if (!w) return;
      const fields = Object.fromEntries(Object.entries(CANVAS).map(([web, api]) => [api, (w.canvas[web] ?? "").slice(0, 2000)]));
      const pf = Object.fromEntries(Object.entries(PERSONA).map(([web, api]) => [api, w.persona[web] || undefined]));
      const calls: Promise<unknown>[] = [apiPost(`/workspaces/${raw(id)}/canvas`, { fields }, undefined, "PUT")];
      if (w.persona.name?.trim()) calls.push(apiPost(`/workspaces/${raw(id)}/personas/${personaOf.get(raw(id)) ?? crypto.randomUUID()}`, { name: w.persona.name.trim().slice(0, 80), fields: pf }, undefined, "PUT"));
      void Promise.all(calls).catch(() => undefined);
    }, 1200),
  );
}

/** EP-061/062: the offer is created (or updated) on the server from what was written here, then submitted for mentor review. */
export async function serverSubmitOffer(offer: Offer) {
  const p = offer.packages.find((x) => x.tier === "standard") ?? offer.packages[0];
  const body = {
    name: offer.title.en.slice(0, 120),
    description: (offer.summary.en || offer.title.en).slice(0, 3000),
    deliverables: (p?.features ?? []).map((f) => f.en.slice(0, 200)).slice(0, 20),
    priceBdt: p?.price ?? 0,
    leadTimeDays: p?.days ?? 0,
    aiAssisted: offer.aiAssisted,
  };
  let id = raw(offer.id);
  if (isServerId(offer.id)) await apiPost(`/offers/${id}`, body, undefined, "PUT");
  else id = (await apiPost<ApiOffer>(`/workspaces/${raw(offer.workspaceId)}/offers`, body)).id;
  await apiPost(`/offers/${id}/submit`);
  useApp.getState().setDb({ offers: useApp.getState().offers.filter((o) => o.id !== offer.id) });
  await syncStudio();
}

// ---------- Mentorship (appendix-only, working assumption AP-05) ----------

type ApiMentor = { userId: string; name: string | null; expertise: string[]; bio: string | null; isVerified: boolean };
type ApiSession = { id: string; mentor: { userId: string; name: string | null } | null; mentee: { userId: string; name: string | null }; topic: string; scheduledAt: string; mode: string; status: "requested" | "confirmed" | "declined" | "completed" | "cancelled"; notes: string | null };
const SESSION_STATUS: Record<ApiSession["status"], MentorRequest["status"]> = { requested: "requested", confirmed: "accepted", declined: "declined", completed: "completed", cancelled: "declined" };

/** Next free-looking slots in Dhaka time (DEMO: the server has no mentor calendar yet). */
function demoSlots() {
  const at = (days: number, hour: number) => {
    const d = new Date(Date.now() + days * 86400000);
    return new Date(`${d.toISOString().slice(0, 10)}T${String(hour).padStart(2, "0")}:00:00+06:00`).toISOString();
  };
  return [at(1, 16), at(2, 11), at(4, 15)];
}

export async function syncMentoring() {
  if (!apiActive()) return;
  const [ms, ss] = await Promise.all([apiGet<{ items: ApiMentor[] }>("/mentors"), apiGet<{ items: ApiSession[] }>("/me/mentorship/sessions")]);
  const mentors: Mentor[] = ms.items.map((m) => ({ id: `srv_${m.userId}`, userId: localUser(m.userId, m.name), expertise: m.expertise, bio: { en: m.bio ?? "", bn: m.bio ?? "" }, sessions: 0, rating: 0, languages: ["bn", "en"], slots: demoSlots() }));
  const reqs: MentorRequest[] = ss.items.map((x) => ({ id: `srv_${x.id}`, mentorId: `srv_${x.mentor?.userId ?? ""}`, menteeId: localUser(x.mentee.userId, x.mentee.name), topic: x.topic, message: x.notes ?? "", slot: x.scheduledAt, status: SESSION_STATUS[x.status], createdAt: x.scheduledAt, notes: x.status === "completed" ? (x.notes ?? undefined) : undefined }));
  const st = useApp.getState();
  st.setDb({ mentors: [...mentors, ...st.mentors.filter((m) => !isServerId(m.id))], mentorRequests: [...reqs, ...st.mentorRequests.filter((r) => !isServerId(r.id))] });
}

export async function serverRequestSession(mentorId: string, topic: string, message: string, slot: string) {
  const s = await apiPost<ApiSession>("/mentorship/sessions", { mentorUserId: raw(mentorId), topic: [topic, message].filter(Boolean).join(": ").slice(0, 200), scheduledAt: new Date(slot).toISOString(), mode: "online" });
  await syncMentoring();
  return useApp.getState().mentorRequests.find((r) => r.id === `srv_${s.id}`)!;
}

/** Mentor confirms, declines or completes; errors are shown as the server's message. */
export function serverSessionAction(id: string, action: "confirm" | "decline" | "complete", note?: string) {
  return apiPost(`/mentorship/sessions/${raw(id)}/actions`, { action, note: note || (action === "decline" ? "Not available at this time" : undefined) })
    .then(() => syncMentoring())
    .catch((e: unknown) => {
      toast.error(serverError(e) ?? "Couldn't update the session");
    });
}

// ---------- Incubation (appendix-only, AP-05; criteria and weights are a working assumption) ----------

type ApiApplication = { id: string; programme: string | null; applicantUserId: string; applicant: string | null; pitch: string; status: IncubationApp["status"]; scores: Record<string, number> | null; decisionNote: string | null; decidedAt: string | null; createdAt: string };
export type ServerProgramme = { id: string; name: string };

function toApplication(a: ApiApplication): IncubationApp {
  const due = (days: number) => new Date(new Date(a.createdAt).getTime() + days * 86400000).toISOString();
  const name = a.programme ?? "Programme";
  return {
    id: `srv_${a.id}`,
    userId: localUser(a.applicantUserId, a.applicant),
    programme: { en: name, bn: name },
    status: a.status,
    milestones: [
      { id: `srv_ms1_${a.id}`, title: { en: "Complete business plan", bn: "ব্যবসায়িক পরিকল্পনা সম্পন্ন" }, due: due(14), done: false },
      { id: `srv_ms2_${a.id}`, title: { en: "First verified sale", bn: "প্রথম যাচাইকৃত বিক্রি" }, due: due(30), done: false },
    ],
    readinessScore: 0,
    submittedAt: a.createdAt,
    pitch: a.pitch,
    scores: a.scores ?? undefined,
    reviewNote: a.decisionNote ?? undefined,
    decidedAt: a.decidedAt ?? undefined,
  };
}

/** My applications; an institution admin also gets the review queue of their institution. */
export async function syncIncubation() {
  if (!apiActive()) return;
  const role = useApp.getState().session.role;
  await ensureRole();
  const mine = await apiGet<{ items: ApiApplication[] }>("/me/incubation/applications");
  const queue = role === "INS" ? await apiGet<{ items: ApiApplication[] }>("/incubation/review-queue").catch(() => ({ items: [] as ApiApplication[] })) : { items: [] as ApiApplication[] };
  const seen = new Set<string>();
  const apps = [...mine.items, ...queue.items].filter((a) => !seen.has(a.id) && !!seen.add(a.id)).map(toApplication);
  const st = useApp.getState();
  st.setDb({ incubation: [...apps, ...st.incubation.filter((a) => !isServerId(a.id))] });
}

export const serverProgrammes = () => apiGet<{ items: ServerProgramme[] }>("/incubation/programmes").then((r) => r.items);

export async function serverApplyIncubation(programmeId: string, pitch: string) {
  const ws = useApp.getState().studios.find((w) => isServerId(w.id) && w.ownerId === useApp.getState().session.userId);
  await apiPost("/incubation/applications", { programmeId, pitch, workspaceId: ws ? raw(ws.id) : undefined });
  await syncIncubation();
}

/** Scores (only when all five are set) then the decision, both on the server. */
export async function serverDecideApplication(id: string, scores: Record<string, number>, decision: "shortlisted" | "accepted" | "rejected", note: string) {
  if (["plan", "demand", "founder", "impact", "feasible"].every((k) => scores[k])) await apiPost(`/incubation/applications/${raw(id)}/score`, { scores });
  await apiPost(`/incubation/applications/${raw(id)}/decision`, { decision: { shortlisted: "shortlist", accepted: "accept", rejected: "reject" }[decision], note: note || "Decided by the programme team" });
  await syncIncubation();
}

export async function serverScoreApplication(id: string, scores: Record<string, number>) {
  await apiPost(`/incubation/applications/${raw(id)}/score`, { scores });
  await syncIncubation();
}

// ---------- Plans and subscription (EP-112..117; prices and limits are SAMPLE, TBD-06; monthly only on the server) ----------

type ApiSub = { id: string; status: "pending_payment" | "active" | "grace" | "cancelled" | "expired"; plan: { code: Subscription["plan"]; nameEn: string; nameBn: string; priceBdtMonth: number } | null; currentPeriodEnd: string | null; cancelAt: string | null; createdAt: string; payment: ApiIntent | null };

/** My live server subscription (pending ones are only invoices until the gateway confirms them). */
export async function syncSubscription() {
  if (!apiActive()) return;
  const me = useApp.getState().session.userId;
  if (!me) return;
  const r = await apiGet<{ items: ApiSub[] }>("/me/subscriptions");
  const now = Date.now();
  const live = r.items.find((x) => ["active", "grace"].includes(x.status)) ?? r.items.find((x) => x.status === "cancelled" && x.cancelAt && new Date(x.cancelAt).getTime() > now);
  const subs: Subscription[] = live?.plan ? [{ id: `srv_${live.id}`, orgId: useApp.getState().session.orgId ?? "o_platform", userId: me, plan: live.plan.code, status: live.status === "grace" ? "past_due" : live.status === "cancelled" ? "cancelled" : "active", renewsAt: live.cancelAt ?? live.currentPeriodEnd ?? new Date(now + 30 * 86400000).toISOString(), cycle: "monthly" }] : [];
  const st = useApp.getState();
  st.setDb({ subscriptions: [...subs, ...st.subscriptions.filter((x) => !isServerId(x.id))] });
}

/** Start or change a plan on the server; a paid plan returns an invoice to pay through the DEMO gateway. */
export async function serverChangePlan(plan: Subscription["plan"]): Promise<Invoice | null> {
  await ensureRole();
  const st = useApp.getState();
  const cur = st.subscriptions.find((x) => isServerId(x.id) && x.userId === st.session.userId && x.status !== "cancelled");
  const PRICE: Record<string, number> = { free: 0, starter: 1, growth: 2, pro: 3 };
  const res = cur
    ? await apiPost<ApiSub>(`/subscriptions/${raw(cur.id)}/change`, { action: PRICE[plan] > PRICE[cur.plan] ? "upgrade" : "downgrade", planCode: plan })
    : await apiPost<ApiSub>("/subscriptions", { planCode: plan });
  await syncSubscription();
  if (!res.payment || !res.plan) return null;
  const inv: Invoice = { id: `srv_inv_${res.payment.id}`, code: code("INV", res.payment.id), orgId: st.session.orgId ?? "o_platform", userId: st.session.userId ?? undefined, kind: "subscription", description: { en: `${res.plan.nameEn} plan · monthly (DEMO server)`, bn: `${res.plan.nameBn} প্ল্যান · মাসিক (ডেমো সার্ভার)` }, amount: res.plan.priceBdtMonth, vat: 0, status: "issued", issuedAt: res.createdAt, dueAt: new Date(Date.now() + 7 * 86400000).toISOString(), meta: { plan, cycle: "monthly" } };
  useApp.getState().add("invoices", inv);
  return inv;
}

/** The DEMO gateway pays the subscription intent; only its signed callback activates the plan (FR-SUB-003). */
export async function serverPayInvoice(invoiceId: string, outcome: "succeeded" | "failed" | "cancelled") {
  if (outcome === "cancelled") return;
  const intentId = invoiceId.replace(/^srv_inv_/, "");
  await apiPost(`/payments/intents/${intentId}/simulate`, { outcome: outcome === "succeeded" ? "paid" : "failed" });
  if (outcome === "succeeded") useApp.getState().patch("invoices", invoiceId, { status: "paid" });
  await syncSubscription();
}

export async function serverCancelSubscription(subId: string) {
  await apiPost(`/subscriptions/${raw(subId)}/change`, { action: "cancel" });
  await syncSubscription();
}

// ---------- Staff desks: moderation, verification, disputes (OPS) and refunds (FIN) ----------

type ApiModeration = { id: string; titleEn: string | null; changeNote: string | null; seller: string | null; orgName: string | null; submittedAt: string };
type ApiCase = { id: string; status: string; subjectType: string; createdAt: string; reason: string | null; orgId: string; orgName: string | null; orgType: string | null; evidence: { type: string; scanStatus: string }[] };
type ApiDisputeRow = { id: string; status: string; reasonCode: string; details: string; raisedBy: string; orderId: string; createdAt: string };
type ApiRefund = { id: string; orderId: string | null; amountBdt: number; reason: string; requestedBy: string | null; status: string; createdAt: string };

/** Local stand-in for a server organization, so desks can show its name. */
function localOrg(orgId: string, name: string | null, type: string | null) {
  const id = `o_api_org_${orgId}`;
  const st = useApp.getState();
  if (!st.orgs.some((o) => o.id === id)) st.add("orgs", { id, name: { en: name ?? "Organization", bn: name ?? "প্রতিষ্ঠান" }, type: (type === "institution" ? "institution" : "business") as never, district: "Dhaka", verified: "pending", createdAt: new Date().toISOString() } as never);
  return id;
}

/** Operations queues from the server, next to the DEMO items. */
export async function syncOps() {
  if (!apiActive()) return;
  const role = useApp.getState().session.role;
  if (role !== "OPS" && role !== "ADM") return;
  await ensureRole();
  const [mod, cases, disp] = await Promise.all([
    apiGet<{ items: ApiModeration[] }>("/ops/moderation").catch(() => ({ items: [] as ApiModeration[] })),
    apiGet<{ items: ApiCase[] }>("/ops/verification-cases").catch(() => ({ items: [] as ApiCase[] })),
    apiGet<{ items: ApiDisputeRow[] }>("/ops/disputes").catch(() => ({ items: [] as ApiDisputeRow[] })),
  ]);
  const moderation: ModerationItem[] = mod.items.map((m) => ({ id: `srv_${m.id}`, kind: "listing", refId: `srv_${m.id}`, title: m.titleEn ?? "Listing", reason: [m.changeNote, m.seller && `Seller: ${m.seller}`, m.orgName].filter(Boolean).join(" · "), status: "pending", createdAt: m.submittedAt }));
  const verifications: Verification[] = cases.items.map((c) => ({ id: `srv_${c.id}`, subjectType: "org", subjectId: localOrg(c.orgId, c.orgName, c.orgType), docs: c.evidence.map((e) => `${e.type} (${e.scanStatus})`), status: c.status === "resubmission" ? "info_requested" : "pending", submittedAt: c.createdAt, note: c.reason ?? undefined }));
  const full = await Promise.all(disp.items.map((d) => apiGet<ApiOrder>(`/orders/${d.orderId}`).catch(() => null)));
  const mapped = full.filter((o): o is ApiOrder => !!o).map(toOrder);
  const disputes: Dispute[] = disp.items.map((d) => ({ id: `srv_${d.id}`, code: code("DSP", d.id), orderId: `srv_${d.orderId}`, raisedBy: localUser(d.raisedBy, null), reason: d.reasonCode.replace(/_/g, " "), detail: d.details, status: d.status === "under_review" ? "investigating" : "open", createdAt: d.createdAt, notes: [] }));
  const st = useApp.getState();
  const orderIds = new Set(mapped.map((m) => m.order.id));
  st.setDb({
    moderation: [...moderation, ...st.moderation.filter((m) => !isServerId(m.id))],
    verifications: [...verifications, ...st.verifications.filter((v) => !isServerId(v.id))],
    orders: [...mapped.map((m) => m.order), ...st.orders.filter((o) => !orderIds.has(o.id))],
    disputes: [...disputes, ...st.disputes.filter((d) => !isServerId(d.id))],
  });
}

const staffFail = (e: unknown) => {
  toast.error(serverError(e) ?? "The server refused this decision");
};

/** EP-078: approve / return / reject a listing (BR-003 and "not your own listing" are checked by the server). */
export function serverModerate(id: string, decision: ModerationItem["status"], note: string) {
  const action = decision === "approved" ? "approve" : decision === "changes" ? "request_revision" : "reject";
  return apiPost(`/ops/moderation/listing/${raw(id)}`, { action, reason: note || undefined }).then(() => syncOps()).catch(staffFail);
}

export function serverDecideVerification(id: string, decision: Verification["status"], note: string) {
  const d = decision === "approved" ? "approve" : decision === "rejected" ? "reject" : "resubmission";
  return apiPost(`/ops/verification-cases/${raw(id)}/decision`, { decision: d, reason: note || undefined }).then(() => syncOps()).catch(staffFail);
}

/** EP-096: release to the seller, or a full/partial refund request that Finance must approve. */
export function serverResolveDispute(id: string, outcome: "resolved_buyer" | "resolved_seller", note: string, refundBdt?: number, paidBdt?: number) {
  const body = outcome === "resolved_seller" ? { outcome: "release", note } : refundBdt && paidBdt && refundBdt < paidBdt ? { outcome: "refund_partial", refundBdt, note } : { outcome: "refund_full", note };
  return apiPost(`/ops/disputes/${raw(id)}/resolution`, body).then(() => syncOps()).catch(staffFail);
}

/** Finance refund desk (EP-107/108): maker-checker is enforced by the server. */
export async function syncRefunds() {
  if (!apiActive()) return;
  const role = useApp.getState().session.role;
  if (role !== "FIN" && role !== "AUD" && role !== "ADM") return;
  await ensureRole();
  const r = await apiGet<{ items: ApiRefund[] }>("/finance/refunds");
  const STATUS: Record<string, Refund["status"]> = { requested: "requested", rejected: "rejected", completed: "processed", approved: "approved" };
  const refunds: Refund[] = r.items.map((x) => ({ id: `srv_${x.id}`, code: code("RF", x.id), paymentId: `srv_pay_${x.id}`, orderId: x.orderId ? `srv_${x.orderId}` : undefined, amount: x.amountBdt, reason: x.reason, requestedBy: x.requestedBy ? localUser(x.requestedBy, null) : "SYSTEM", status: STATUS[x.status] ?? "requested", createdAt: x.createdAt }));
  const st = useApp.getState();
  st.setDb({ refunds: [...refunds, ...st.refunds.filter((x) => !isServerId(x.id))] });
}

export function serverDecideRefund(id: string, approve: boolean, note: string) {
  return apiPost(`/finance/refunds/${raw(id)}/decision`, { decision: approve ? "approve" : "reject", note }).then(() => syncRefunds()).catch(staffFail);
}

// ---------- Seller business, verification and own listings (EP-020/021/023, EP-074..076) ----------

const SRV_LISTING_STATUS: Record<string, Listing["status"]> = { draft: "draft", submitted: "pending", in_review: "pending", revision_requested: "changes", approved: "published", published: "published", suspended: "suspended", withdrawn: "suspended", expired: "suspended" };
const CASE_STATUS: Record<NonNullable<ApiOrg["verification"]>["status"], Verification["status"]> = { pending: "pending", in_review: "pending", approved: "approved", rejected: "rejected", resubmission: "info_requested" };

/** Refreshes the server account (roles may have changed) and returns the seller business it holds, if any. */
async function sellerOrgId() {
  const me = await apiMe();
  rememberApiSession(me);
  const st = useApp.getState();
  if (st.session.userId) syncApiMemberships(st.session.userId, me);
  return me.roles.find((r) => r.role === "SEL" && r.orgId)?.orgId ?? null;
}

/** The seller's verification case on the server, mirrored as the local seller verification the pages read. */
export async function syncSellerVerification() {
  if (!apiActive()) return;
  const orgId = await sellerOrgId();
  const st = useApp.getState();
  const userId = st.session.userId;
  if (!orgId || !userId) return;
  const org = await apiOrg(orgId);
  const c = org.verification;
  const v: Verification | null = c
    ? { id: `srv_${c.id}`, subjectType: "seller", subjectId: userId, docs: c.evidence.map((e) => `${e.replace(/_/g, " ")} (DEMO)`), status: CASE_STATUS[c.status], submittedAt: c.submittedAt, decidedAt: c.decidedAt ?? undefined, note: c.reason ?? undefined, reviewer: c.decidedAt ? "Marketplace ops" : undefined }
    : org.status === "verified"
      ? { id: `srv_org_${org.id}`, subjectType: "seller", subjectId: userId, docs: [], status: "approved", submittedAt: org.verifiedAt ?? new Date().toISOString(), decidedAt: org.verifiedAt ?? undefined }
      : null;
  const localOrgId = `o_api_org_${org.id}`;
  st.setDb({
    verifications: [...(v ? [v] : []), ...st.verifications.filter((x) => !(isServerId(x.id) && x.subjectType === "seller" && x.subjectId === userId))],
    orgs: st.orgs.map((o) => (o.id === localOrgId ? { ...o, verified: org.status === "verified" ? "verified" : org.status === "rejected" ? "rejected" : org.status === "submitted" ? "pending" : "unverified" } : o)),
  });
}

/**
 * EP-020 + EP-023: creates the seller business on the server when the account has none yet, then submits it for
 * verification. File names stand in for the evidence until file storage exists (DEMO).
 */
export async function serverSubmitSellerVerification(files: string[], kind: "individual" | "business") {
  const st = useApp.getState();
  const me = st.users.find((u) => u.id === st.session.userId);
  let orgId = await sellerOrgId();
  if (!orgId) orgId = (await apiCreateOrg({ type: "seller_business", legalName: me?.name ?? "My seller business", district: me?.district })).id;
  const evidence = files.slice(0, 10).map((name, i) => ({ evidenceType: i === 0 ? "nid" : kind === "business" && i === 1 ? "trade_licence" : "other", reference: `${name} (DEMO)`.slice(0, 200) }));
  await apiPost(`/organizations/${orgId}/verification`, { level: kind === "business" ? "business" : "basic", evidence });
  await syncSellerVerification();
}

/** The seller's own listings on the server, any status (EP-073 "me/listings"). */
export async function syncMyListings() {
  if (!apiActive()) return;
  const st0 = useApp.getState();
  if (st0.session.role !== "SEL") return;
  await ensureRole();
  const [cats, r] = await Promise.all([apiGet<{ items: { id: string; slug: string }[] }>("/categories"), apiGet<{ items: (Omit<ApiListing, "seller" | "rating"> & { status: string })[] }>("/me/listings")]);
  const slug = new Map(cats.items.map((c) => [c.id, c.slug]));
  const st = useApp.getState();
  const me = st.users.find((u) => u.id === st.session.userId);
  const mine = r.items.map((l) => ({
    ...toListing({ ...l, seller: { userId: apiSession()?.userId ?? "", displayName: me?.name ?? null, orgName: null }, rating: { average: null, count: 0 } }, slug.get(l.categoryId) ?? "design"),
    status: SRV_LISTING_STATUS[l.status] ?? "draft",
  }));
  const ids = new Set(mine.map((l) => l.id));
  st.setDb({ listings: [...mine, ...st.listings.filter((l) => !ids.has(l.id))] });
}

/** Web listing -> server listing content. Web-only fields travel in attributes so they come back on the next sync. */
async function listingContent(l: Listing) {
  const cats = await apiGet<{ items: { id: string; slug: string }[] }>("/categories");
  const categoryId = (cats.items.find((c) => c.slug === l.category) ?? cats.items[0]).id;
  const coverage = l.delivery === "online" ? ["Online"] : l.delivery === "onsite" ? [l.district] : ["Online", l.district];
  const description = [l.summary.en.trim(), l.description.en.trim()].filter(Boolean).join("\n\n") || l.title.en;
  const content = {
    titleEn: l.title.en.trim(),
    titleBn: l.title.bn.trim() || l.title.en.trim(),
    description,
    priceModel: "package" as const,
    packages: l.packages.slice(0, 4).map((p) => ({ name: p.name.en, priceBdt: p.price, deliveryDays: p.days, includes: p.features.map((f) => f.en.trim().slice(0, 200)).filter(Boolean).slice(0, 20) })),
    deliveryTerms: `Delivery: ${l.delivery === "both" ? "online or on-site" : l.delivery === "onsite" ? "on-site" : "online"}. Usual reply within ${l.responseHours} hours.`,
    coverage,
    attributes: { summaryEn: l.summary.en, summaryBn: l.summary.bn, descriptionBn: l.description.bn, tags: l.tags, responseHours: l.responseHours, revisions: l.packages.map((p) => p.revisions), cover: l.cover && /^https:\/\//.test(l.cover) ? l.cover : undefined } satisfies WebAttrs,
  };
  return { categoryId, content };
}

/**
 * Saves a listing on the server: a local draft becomes a new server listing (EP-074, needs a verified seller
 * business, BR-003); a server listing gets a new version (EP-075). With submit, it then goes to moderation (EP-076).
 * Returns the server listing's local id.
 */
export async function serverSaveListing(l: Listing, submit: boolean): Promise<string> {
  await ensureRole();
  const { categoryId, content } = await listingContent(l);
  let id: string;
  if (isServerId(l.id)) {
    id = raw(l.id);
    await apiPost(`/listings/${id}/versions`, { content, changeNote: submit ? "Edited and sent for review" : "Draft saved" });
  } else {
    id = (await apiPost<{ id: string }>("/listings", { categoryId, kind: "service", content })).id;
    useApp.getState().remove("listings", l.id);
  }
  if (submit) await apiPost(`/listings/${id}/submit`, {});
  await syncMyListings();
  return `srv_${id}`;
}

/** Loads a module's server records when a page opens (no-op without a server session). */
export function useServerSync(sync: () => Promise<void>, deps: unknown[] = []) {
  useEffect(() => {
    void sync().catch(() => undefined);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The server's own message for a refused action (problem+json detail), when there is one. */
export function serverError(e: unknown): string | null {
  return e && typeof e === "object" && "detail" in e && typeof (e as { detail: unknown }).detail === "string" ? (e as { detail: string }).detail : null;
}

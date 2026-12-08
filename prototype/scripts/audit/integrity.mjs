// Phase 7 data-consistency check: loads fresh sample data in the browser and checks references, duplicates and status rules.
// Usage: node scripts/audit/integrity.mjs [baseUrl]  -> prints JSON {checks, issues}
import { chromium } from "@playwright/test";

const base = process.argv[2] || "http://localhost:3000";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage();
await p.goto(base + "/");
await p.waitForFunction(() => !!window.__demo);
const out = await p.evaluate(() => {
  window.__demo.getState().resetDemo();
  const s = window.__demo.getState();
  const issues = [];
  let checks = 0;
  const ids = (k) => new Set((s[k] || []).map((x) => x.id));
  const U = ids("users"), O = ids("orgs"), C = ids("courses"), CH = ids("cohorts"), L = ids("listings"), OR = ids("orders"), P = ids("programmes"), PAY = ids("payments"), RFQ = ids("rfqs"), INV = ids("invoices"), M = ids("mentors");
  const ref = (coll, field, set, opt = false) => (s[coll] || []).forEach((x) => { const v = x[field]; checks++; if (v == null) { if (!opt) issues.push(`${coll}.${x.id}.${field} missing`); return; } if (!set.has(v)) issues.push(`${coll}.${x.id}.${field} -> ${v} not found`); });
  // duplicate ids per collection
  for (const [k, v] of Object.entries(s)) if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && "id" in v[0]) { checks++; const seen = new Set(); v.forEach((x) => { if (seen.has(x.id)) issues.push(`duplicate id ${k}.${x.id}`); seen.add(x.id); }); }
  // duplicate codes
  for (const k of ["orders", "invoices", "payments", "disputes", "tickets", "rfqs", "certificates", "refunds", "settlements"]) { const seen = new Set(); (s[k] || []).forEach((x) => { if (!x.code) return; checks++; if (seen.has(x.code)) issues.push(`duplicate code ${k}.${x.code}`); seen.add(x.code); }); }
  ref("memberships", "userId", U); ref("memberships", "orgId", O);
  ref("courses", "trainerId", U, true);
  ref("cohorts", "courseId", C); ref("cohorts", "programmeId", P, true); ref("cohorts", "orgId", O); ref("cohorts", "trainerId", U, true);
  ref("programmes", "orgId", O);
  ref("enrollments", "userId", U); ref("enrollments", "courseId", C); ref("enrollments", "cohortId", CH, true);
  ref("submissions", "userId", U); ref("submissions", "courseId", C);
  ref("certificates", "userId", U); ref("certificates", "courseId", C);
  ref("listings", "sellerId", U); ref("listings", "orgId", O, true);
  ref("orders", "buyerId", U); ref("orders", "sellerId", U); ref("orders", "listingId", L, true); ref("orders", "rfqId", RFQ, true);
  ref("payments", "orderId", OR, true); ref("payments", "invoiceId", INV, true); ref("payments", "payerId", U, true);
  ref("rfqs", "buyerId", U);
  ref("reviews", "orderId", OR, true); ref("reviews", "listingId", L, true); ref("reviews", "authorId", U, true);
  ref("disputes", "orderId", OR);
  ref("refunds", "paymentId", PAY, true);
  ref("tickets", "userId", U, true);
  ref("notifications", "userId", U);
  ref("threads", "orderId", OR, true);
  ref("mentors", "userId", U); ref("mentorRequests", "mentorId", M); ref("mentorRequests", "menteeId", U);
  ref("incubation", "userId", U);
  ref("studios", "ownerId", U); ref("offers", "ownerId", U);
  ref("tasks", "userId", U); ref("portfolio", "userId", U, true);
  ref("audit", "actorId", new Set([...U, "SYSTEM", "system"]), true);
  // rule checks
  s.orders.forEach((o) => {
    checks++;
    if (o.buyerId === o.sellerId) issues.push(`order ${o.code} buyer == seller`);
    const paid = s.payments.some((p) => p.orderId === o.id && p.status === "succeeded");
    if (["paid", "in_progress", "delivered", "revision", "completed"].includes(o.status) && !paid) issues.push(`order ${o.code} status ${o.status} without succeeded payment (BR paid-only-from-PSP)`);
    if (o.status === "pending_payment" && paid) issues.push(`order ${o.code} pending_payment but has a succeeded payment`);
    if (o.amount <= 0) issues.push(`order ${o.code} amount ${o.amount}`);
  });
  s.listings.forEach((l) => { checks++; if (l.status === "published") { const v = s.verifications.filter((x) => x.subjectType === "seller" && x.subjectId === l.sellerId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]; if (v?.status !== "approved") issues.push(`listing ${l.id} published but seller ${l.sellerId} not verified (BR-003)`); } if (l.packages?.some((k) => !(k.price > 0) || !(k.days >= 1))) issues.push(`listing ${l.id} has a package with bad price/days`); });
  s.enrollments.forEach((e) => {
    checks++;
    const c = s.courses.find((x) => x.id === e.courseId); if (!c) return;
    const lessonIds = new Set(c.modules.flatMap((m) => m.lessons.map((l) => l.id)));
    const bad = e.completedLessons.filter((id) => !lessonIds.has(id) && id !== "capstone"); if (bad.length) issues.push(`enrollment ${e.id} completed unknown lessons ${bad.slice(0, 2).join(",")}`);
    if (e.cohortId) { const ch = s.cohorts.find((x) => x.id === e.cohortId); if (ch && ch.courseId !== e.courseId) issues.push(`enrollment ${e.id} cohort ${ch.id} is for another course`); }
    if (e.status === "completed" && !s.certificates.some((x) => x.userId === e.userId && x.courseId === e.courseId)) issues.push(`enrollment ${e.id} completed without certificate`);
  });
  const dupEnr = {}; s.enrollments.forEach((e) => { if (e.status === "withdrawn") return; const k = e.userId + "|" + e.courseId; dupEnr[k] = (dupEnr[k] || 0) + 1; }); checks++;
  Object.entries(dupEnr).filter(([, n]) => n > 1).forEach(([k, n]) => issues.push(`duplicate active enrolment ${k} x${n}`));
  s.cohorts.forEach((ch) => { checks++; const n = s.enrollments.filter((e) => e.cohortId === ch.id && e.status !== "withdrawn" && e.status !== "waitlist").length; if (n > ch.capacity) issues.push(`cohort ${ch.id} over capacity ${n}/${ch.capacity}`); if (ch.programmeId) { const pr = s.programmes.find((x) => x.id === ch.programmeId); if (pr && pr.orgId !== ch.orgId) issues.push(`cohort ${ch.id} org differs from its programme`); } });
  s.invoices.forEach((i) => { checks++; if (i.status === "paid" && !s.payments.some((p) => p.invoiceId === i.id && p.status === "succeeded") && i.kind !== "order") issues.push(`invoice ${i.code} paid without succeeded payment`); });
  s.payments.forEach((p) => { checks++; if (p.status === "refunded") { const r = s.refunds.filter((r) => r.paymentId === p.id); if (!r.length) issues.push(`payment ${p.code || p.id} refunded with no refund record`); } });
  s.disputes.forEach((d) => { checks++; const o = s.orders.find((x) => x.id === d.orderId); if (o && ["open", "investigating"].includes(d.status) && o.status !== "disputed") issues.push(`dispute ${d.code} open but order ${o.code} is ${o.status}`); });
  s.users.forEach((u) => { checks++; if (!s.memberships.some((m) => m.userId === u.id)) issues.push(`user ${u.id} has no membership`); });
  const phones = {}; s.users.forEach((u) => { if (u.phone) phones[u.phone] = (phones[u.phone] || 0) + 1; }); checks++; Object.entries(phones).filter(([, n]) => n > 1).forEach(([k]) => issues.push(`duplicate phone ${k}`));
  const emails = {}; s.users.forEach((u) => { if (u.email) emails[u.email.toLowerCase()] = (emails[u.email.toLowerCase()] || 0) + 1; }); checks++; Object.entries(emails).filter(([, n]) => n > 1).forEach(([k]) => issues.push(`duplicate email ${k}`));
  return { checks, issues };
});
console.log(JSON.stringify(out, null, 1));
await b.close();

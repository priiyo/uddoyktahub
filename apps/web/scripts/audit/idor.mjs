// Phase 8 probe: open other people's / other organizations' records by direct URL and report what each page shows.
import { chromium } from "@playwright/test";
const base = process.argv[2] || "http://localhost:3000";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await b.newContext(); const p = await ctx.newPage();
await ctx.route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" }));
await p.goto(base + "/"); await p.waitForFunction(() => !!window.__demo);
const ids = await p.evaluate(() => { const s = window.__demo.getState(); s.resetDemo(); const t = window.__demo.getState();
  return {
    rfq: t.rfqs.find((r) => r.buyerId === "u_sadia").id,
    rfqKarim: t.rfqs.find((r) => r.buyerId === "u_karim")?.id,
    listing: "l_logo", offer: t.offers.find((o) => o.ownerId !== "u_rahima")?.id,
    course: t.courses.find((c) => c.trainerId === "u_tanvir").id,
    cohortForeign: t.cohorts.find((c) => !t.memberships.some((m) => m.userId === "u_nusrat" && m.orgId === c.orgId))?.id,
    capstone: t.submissions.find((x) => x.kind === "capstone")?.id,
    article: t.articles?.[0]?.id,
    order: t.orders.find((o) => o.buyerId === "u_sadia" && o.status === "delivered").id,
  }; });
const cases = [
  ["u_karim", "BUY", `/app/buy/rfqs/${ids.rfq}`, "another buyer's RFQ"],
  ["u_priya", "SEL", `/app/sell/listings/${ids.listing}/edit`, "another seller's listing editor"],
  ["u_rahima", "ENT", `/app/studio/offers/of_foreign`, "another entrepreneur's studio offer"],
  ["u_hasan", "TRN", `/app/content/courses/${ids.course}/edit`, "another trainer's course editor"],
  ["u_hasan", "TRN", `/app/content/courses/${ids.course}/versions`, "another trainer's course versions"],
  ["u_nusrat", "INS", `/app/institution/cohorts/ch_foreign`, "another organization's cohort"],
  ["u_nusrat", "INS", `/app/institution/cohorts/ch_foreign/learners`, "another organization's cohort learners"],
  ["u_hasan", "TRN", `/app/train/capstones/${ids.capstone}`, "another trainer's capstone"],
  ["u_hasan", "TRN", `/app/train/cohorts/ch_foreign/attendance`, "another trainer's attendance"],
  ["u_karim", "SME", `/app/orders/${ids.order}`, "another buyer's order"],
  ["u_karim", "SME", `/app/orders/${ids.order}/messages`, "another buyer's order messages"],
  ["u_karim", "SME", `/app/orders/${ids.order}/dispute`, "another buyer's dispute page"],
  ["u_karim", "SME", `/app/orders/${ids.order}/cancel`, "another buyer's cancel page"],
  ["u_karim", "SME", `/app/checkout/${ids.order}`, "another buyer's checkout"],
];
const out = [];
for (const [u, r, path, what] of cases) {
  await p.evaluate(([u, r]) => { const st = window.__demo; const s = st.getState(); s.resetDemo(); const g = st.getState(); const of = g.offers[0]; g.add("offers", { ...of, id: "of_foreign", ownerId: "u_mitu" }); const ch = g.cohorts[0]; g.add("cohorts", { ...ch, id: "ch_foreign", orgId: "o_karim", programmeId: undefined, trainerId: "u_tanvir" }); const ms = st.getState().memberships.filter((m) => m.userId === u); const m = ms.find((x) => x.roles.includes(r)) || ms[0]; st.setState({ session: { userId: u, role: r, orgId: m.orgId, mfaVerified: true, signedInAt: new Date().toISOString() } }); }, [u, r]);
  await p.goto(base + path); await p.waitForLoadState("networkidle"); await p.waitForTimeout(600);
  const full = (await p.locator("main").innerText().catch(() => "")).replace(/\s+/g, " ");
  const txt = full.slice(0, 140);
  const blocked = /not found|don't have access|isn't part of your|only the buyer|can only|no access|restricted|Only the/i.test(full);
  out.push({ who: `${u}/${r}`, what, path, blocked, txt });
}
console.log(JSON.stringify(out, null, 1)); await b.close();

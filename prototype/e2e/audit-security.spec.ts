/* Functional audit, phase 8: authorization behaviour. Service actions are called directly (window.__svc, DEMO hook) to prove
   the action itself refuses, not only that the button is hidden. All of this is a FRONTEND SIMULATION; production needs server checks. */
import { expect, test, type Page } from "@playwright/test";
import { as, db, switchTo } from "./helpers";

/** Call a service as the current session; returns "ok" or the error message. */
async function call(page: Page, mod: string, fn: string, args: unknown[]) {
  await page.waitForFunction(() => !!(window as any).__svc); // eslint-disable-line @typescript-eslint/no-explicit-any
  return page.evaluate(async ([m, f, a]) => { try { await (window as any).__svc[m][f](...a); return "ok"; } catch (e) { return String((e as Error).message); } }, [mod, fn, args] as const); // eslint-disable-line @typescript-eslint/no-explicit-any
}
const denied = (page: Page) => db<number>(page, `(s) => s.audit.filter((a) => a.action === "access.denied").length`);

test.describe("SEC service-layer authorization", () => {
  test("SEC-01 a learner cannot approve moderation, verify sellers, resolve disputes, suspend users or change config", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    const before = await denied(page);
    expect(await call(page, "ops", "decideModeration", ["mod1", "approved", ""])).toMatch(/Not allowed/);
    expect(await call(page, "ops", "decideVerification", ["v3", "approved", ""])).toMatch(/Not allowed/);
    const d = await db<string>(page, `(s) => s.disputes[0].id`);
    expect(await call(page, "ops", "resolveDispute", [d, "resolved_buyer", "x", 100])).toMatch(/Not allowed/);
    expect(await call(page, "admin", "setUserStatus", ["u_farhan", "suspended", "x"])).toMatch(/Not allowed/);
    expect(await call(page, "admin", "updateConfig", [{ otpTtlSec: 900 }])).toMatch(/Not allowed/);
    expect(await call(page, "admin", "toggleFlag", ["wallet", true])).toMatch(/Not allowed/);
    expect(await db(page, `(s) => s.moderation.find((m) => m.id === "mod1").status`)).toBe("pending");
    expect(await db(page, `(s) => s.users.find((u) => u.id === "u_farhan").status`)).not.toBe("suspended");
    expect(await denied(page)).toBe(before + 6);
  });
  test("SEC-02 a tampered session role that the user does not hold is refused (role spoofing)", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    await page.waitForFunction(() => !!(window as any).__svc); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.evaluate(() => { const s = (window as any).__demo; s.setState({ session: { ...s.getState().session, role: "ADM" } }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(await call(page, "admin", "setUserStatus", ["u_farhan", "suspended", "spoof"])).toMatch(/Not allowed/);
    expect(await call(page, "billing", "decideFee", [true])).toMatch(/Not allowed/);
    // Either the shell already put the session back to a role the user holds, or the guard reports the role as not held.
    const detail = await db<string>(page, `(s) => [...s.audit].filter((a) => a.action === "access.denied").sort((a, b) => b.at.localeCompare(a.at))[0].detail`);
    expect(detail === "role ENT" || detail.includes("not held")).toBe(true);
    // And with no shell in between (service call right after tampering) the guard itself refuses:
    const r = await page.evaluate(() => { const st = (window as any).__demo; st.setState({ session: { ...st.getState().session, role: "ADM" } }); try { (window as any).__svc.admin.setUserStatus("u_farhan", "suspended", "spoof"); return "ok"; } catch (e) { return String((e as Error).message); } }); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(r).toMatch(/Not allowed/);
    expect(await db(page, `(s) => [...s.audit].filter((a) => a.action === "access.denied").sort((a, b) => b.at.localeCompare(a.at))[0].detail`)).toContain("not held");
  });
  test("SEC-03 finance actions need Finance: ops and auditor cannot approve refunds, settle, reconcile or change fees", async ({ page }) => {
    await as(page, "u_arif", "OPS");
    await page.goto("/app/ops");
    const rf = await db<string | undefined>(page, `(s) => s.refunds.find((r) => r.status === "requested")?.id`);
    if (rf) expect(await call(page, "billing", "decideRefund", [rf, true, "x"])).toMatch(/Not allowed/);
    const st = await db<string>(page, `(s) => s.settlements[0].id`);
    expect(await call(page, "billing", "setSettlementStatus", [st, "settled", "x"])).toMatch(/Not allowed/);
    expect(await call(page, "billing", "proposeFee", [5])).toMatch(/Not allowed/);
    await switchTo(page, "u_jamal", "AUD");
    expect(await call(page, "billing", "reconcile", [[]])).toMatch(/Not allowed/);
    expect(await call(page, "billing", "addAdjustment", [st, 100, "audit test"])).toMatch(/Not allowed/);
  });
  test("SEC-04 ownership: another seller cannot edit, submit or pause a listing; another trainer cannot grade; another user cannot answer a mentor request", async ({ page }) => {
    await as(page, "u_priya", "SEL");
    await page.goto("/app/sell");
    expect(await call(page, "seller", "saveListing", ["l_logo", { title: { en: "Hijacked", bn: "x" } }])).toMatch(/Not allowed/);
    expect(await call(page, "seller", "submitListing", ["l_logo"])).toMatch(/Not allowed/);
    expect(await call(page, "seller", "setListingPaused", ["l_logo", true])).toMatch(/Not allowed/);
    expect(await db(page, `(s) => s.listings.find((l) => l.id === "l_logo").title.en`)).not.toBe("Hijacked");
    const sub = await db<string>(page, `(s) => { const mine = s.courses.filter((c) => c.trainerId === "u_tanvir").map((c) => c.id); return s.submissions.find((x) => mine.includes(x.courseId) && x.status === "submitted").id; }`);
    await switchTo(page, "u_hasan", "TRN");
    expect(await call(page, "academy", "gradeSubmission", [sub, 100, "not my course", false])).toMatch(/Not allowed/);
    const req = await db<string | undefined>(page, `(s) => s.mentorRequests.find((r) => r.mentorId === "m_tanvir" && r.status === "requested")?.id`);
    if (req) expect(await call(page, "mentor", "respondSession", [req, true])).toMatch(/Not allowed/);
  });
  test("SEC-05 a seller cannot lift a suspension made by operations (resume only what they paused)", async ({ page }) => {
    await as(page, "u_farhan", "SEL");
    await page.goto("/app/sell/listings");
    await page.evaluate(() => { const s = (window as any).__demo; s.getState().patch("listings", "l_logo", { status: "suspended", pausedBySeller: false }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(await call(page, "seller", "setListingPaused", ["l_logo", false])).toMatch(/NOT_ALLOWED/);
    expect(await db(page, `(s) => s.listings.find((l) => l.id === "l_logo").status`)).toBe("suspended");
    await page.reload();
    await expect(page.locator("main tr, main li").filter({ hasText: "Logo & brand identity" }).getByRole("button", { name: "Resume" })).toHaveCount(0);
    // a seller's own pause can be resumed
    const own = await db<string>(page, `(s) => s.listings.find((l) => l.sellerId === "u_farhan" && l.status === "published").id`);
    expect(await call(page, "seller", "setListingPaused", [own, true])).toBe("ok");
    expect(await call(page, "seller", "setListingPaused", [own, false])).toBe("ok");
    expect(await db(page, `(s) => s.listings.find((l) => l.id === "${own}").status`)).toBe("published");
  });
  test("SEC-06 order actions: the wrong party is refused by the service (BUG-019 regression)", async ({ page }) => {
    await as(page, "u_sadia", "BUY");
    await page.goto("/app/orders");
    const o = await db<string>(page, `(s) => s.orders.find((o) => o.buyerId === "u_sadia" && o.status === "delivered").id`);
    const r = await page.evaluate(async (id) => { try { await (window as any).__svc.market.orderAction(id, "deliver", "x"); return "ok"; } catch (e) { return String((e as Error).message); } }, o); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(r).not.toBe("ok");
    expect(await db(page, `(s) => s.orders.find((x) => x.id === "${o}").status`)).toBe("delivered");
  });
});

test.describe("SEC route and record access", () => {
  test("SEC-07 direct URLs: signed-out users go to login; other roles get the restricted page", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => !!(window as any).__demo); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.evaluate(() => { const s = (window as any).__demo; s.getState().resetDemo(); s.getState().signOut(); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.goto("/app/finance");
    await expect(page).toHaveURL(/\/login/);
    await as(page, "u_rahima", "ENT");
    for (const path of ["/app/admin/users", "/app/finance/refunds", "/app/ops/moderation", "/app/audit/log"]) {
      await page.goto(path);
      await expect(page.locator("main")).toContainText(/don't have access|isn't part of your current workspace|Restricted|No access/i);
    }
  });
  test("SEC-08 another buyer's order, another org's cohort and another user's invoice are not shown", async ({ page }) => {
    await as(page, "u_karim", "SME");
    const other = await db<string>(page, `(s) => s.orders.find((o) => o.buyerId === "u_sadia" && o.sellerId !== "u_karim").id`);
    await page.goto(`/app/orders/${other}`);
    await expect(page.locator("main")).toContainText(/not found|don't have access|not part of this order|Restricted/i);
    await as(page, "u_nusrat", "INS");
    await page.evaluate(() => { const g = (window as any).__demo.getState(); g.add("cohorts", { ...g.cohorts[0], id: "ch_foreign", orgId: "o_karim", programmeId: undefined, trainerId: "u_tanvir" }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    const foreign = "ch_foreign";
    {
      await page.goto(`/app/institution/cohorts/${foreign}/learners`);
      await expect(page.locator("main")).toContainText(/not found|don't have access|another organi|Restricted/i);
    }
    await as(page, "u_karim", "SME");
    const pay = await db<string>(page, `(s) => s.payments.find((p) => p.payerId && p.payerId !== "u_karim").id`);
    await page.goto(`/app/payments/${pay}`);
    await expect(page.locator("main")).toContainText(/not found|don't have access|Restricted/i);
  });
  test("SEC-09 sign out clears the session and protected pages need sign-in again", async ({ page }) => {
    await as(page, "u_shirin", "FIN");
    await page.goto("/app/finance");
    await page.evaluate(() => (window as any).__demo.getState().signOut()); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.goto("/app/finance/transactions");
    await expect(page).toHaveURL(/\/login/);
    expect(await db(page, `(s) => s.session.userId`)).toBe(null);
  });
});

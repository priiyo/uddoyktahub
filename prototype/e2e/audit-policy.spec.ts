/* Boss decisions 08 Dec 2026: FR-ORD-007 seller response window 48 h with auto-expiry; FR-ORD-012/UC-10 dispute window 7 days
   after delivery, seller reply within 3 days. Checks the service rules, the background sweep and what each side sees. */
import { expect, test, type Page } from "@playwright/test";
import { as, collectErrors, db, switchTo } from "./helpers";

const H = 3600_000;
async function addOrder(page: Page, id: string, status: string, timeline: [string, number][]) {
  await page.evaluate(([id, status, timeline]) => {
    const st = (window as any).__demo.getState();
    const iso = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
    st.add("orders", { id, code: "ORD-2026-" + id.slice(-4), buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_farhan", listingId: "l_logo", title: { en: "Policy order", bn: "নীতি অর্ডার" }, tier: "basic", amount: 3000, feePct: 10, status, createdAt: iso(timeline[0][1] as number), dueAt: new Date(Date.now() + 5 * 864e5).toISOString(), timeline: (timeline as [string, number][]).map(([s, h]) => ({ status: s, at: iso(h), by: s === "paid" ? "SYSTEM" : "u_farhan" })), deliveredFiles: [] });
    st.add("payments", { id: "pay_" + id, code: "PAY-2026-" + id.slice(-4), orderId: id, payerId: "u_sadia", amount: 3000, fee: 300, method: "bkash", status: "succeeded", pspRef: "DEMO", createdAt: iso(timeline[0][1] as number), callbacks: [], reconciled: false });
  }, [id, status, timeline] as const);
}

test.describe("POLICY order response window (FR-ORD-007, 48 h)", () => {
  test("POL-ORD-01 paid order unanswered for 49 h expires: cancelled, refund requested, both notified, audited", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_sadia", "BUY");
    await addOrder(page, "ord_p001", "paid", [["pending_payment", 50], ["paid", 49]]);
    await page.goto("/app/orders/ord_p001");
    await expect.poll(() => db<string>(page, `(s) => s.orders.find((o) => o.id === "ord_p001").status`)).toBe("cancelled");
    expect(await db<string>(page, `(s) => s.orders.find((o) => o.id === "ord_p001").timeline.at(-1).note`)).toContain("48 hours");
    expect(await db<number>(page, `(s) => s.refunds.filter((r) => r.orderId === "ord_p001" && r.status === "requested").length`)).toBe(1);
    expect(await db<number>(page, `(s) => s.audit.filter((a) => a.action === "order.expired" && a.actorId === "SYSTEM").length`)).toBe(1);
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.href === "/app/orders/ord_p001" && (n.userId === "u_sadia" || n.userId === "u_farhan")).length`)).toBe(2);
    await expect(page.getByText("This order was cancelled.")).toBeVisible();
    // Sweep is idempotent: a reload does not create a second refund.
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await db<number>(page, `(s) => s.refunds.filter((r) => r.orderId === "ord_p001").length`)).toBe(1);
    e.assertNone();
  });

  test("POL-ORD-02 within the window both sides see the deadline and the seller can still start", async ({ page }) => {
    await as(page, "u_farhan", "SEL");
    await addOrder(page, "ord_p002", "paid", [["pending_payment", 2], ["paid", 1]]);
    await page.goto("/app/orders/ord_p002");
    await expect(page.getByTestId("respond-by")).toContainText("48 hours");
    await switchTo(page, "u_sadia", "BUY");
    await expect(page.getByTestId("respond-by")).toContainText("the order expires");
    await switchTo(page, "u_farhan", "SEL");
    await page.getByRole("button", { name: "Start work" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Start", exact: true }).click();
    await expect.poll(() => db<string>(page, `(s) => s.orders.find((o) => o.id === "ord_p002").status`)).toBe("in_progress");
  });

  test("POL-ORD-03 the service refuses to start an order whose window has passed (even before the sweep runs)", async ({ page }) => {
    await as(page, "u_farhan", "SEL");
    await page.goto("/app/orders");
    await page.waitForLoadState("networkidle");
    const r = await page.evaluate(() => {
      const st = (window as any).__demo.getState();
      const at = new Date(Date.now() - 50 * 3600_000).toISOString();
      st.add("orders", { id: "ord_p003", code: "ORD-2026-P003", buyerId: "u_sadia", buyerOrgId: "o_meghna", sellerId: "u_farhan", title: { en: "x", bn: "x" }, tier: "basic", amount: 1000, feePct: 10, status: "paid", createdAt: at, dueAt: at, timeline: [{ status: "paid", at, by: "SYSTEM" }], deliveredFiles: [] });
      try { (window as any).__svc.market.orderAction("ord_p003", "start"); return "allowed"; } catch (e) { return (e as Error).message; }
    });
    expect(r).toBe("ORDER_EXPIRED");
    expect(await db<string>(page, `(s) => s.orders.find((o) => o.id === "ord_p003").status`)).toBe("cancelled");
  });
});

test.describe("POLICY disputes (7 days after delivery, seller reply in 3 days)", () => {
  test("POL-DSP-01 delivered 8 days ago: window closed in UI and refused by the service", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_sadia", "BUY");
    await addOrder(page, "ord_p004", "delivered", [["pending_payment", 300], ["paid", 299], ["in_progress", 298], ["delivered", 8 * 24]]);
    await page.goto("/app/orders/ord_p004");
    await expect(page.getByTestId("dispute-window")).toContainText("closed");
    await expect(page.getByRole("link", { name: /Open a dispute/ })).toHaveCount(0);
    await page.goto("/app/orders/ord_p004/dispute");
    await expect(page.getByText("The dispute window has closed")).toBeVisible();
    const r = await page.evaluate(() => { try { (window as any).__svc.market.raiseDispute("ord_p004", "x", "y"); return "allowed"; } catch (e) { return (e as Error).message; } });
    expect(r).toBe("DISPUTE_WINDOW_CLOSED");
    expect(await db<number>(page, `(s) => s.disputes.filter((d) => d.orderId === "ord_p004").length`)).toBe(0);
    e.assertNone();
  });

  test("POL-DSP-02 buyer opens within the window, seller replies before the deadline, buyer is told", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_sadia", "BUY");
    await page.goto("/app/orders/ord2");
    await expect(page.getByTestId("dispute-window")).toContainText("Possible until");
    await page.goto("/app/orders/ord2/dispute");
    await page.getByRole("textbox").fill("The covers arrived with the wrong colour and two are torn at the seams.");
    await page.getByRole("button", { name: "Open dispute" }).click();
    await expect(page).toHaveURL(/\/app\/orders\/ord2$/);
    await page.goto("/app/orders/ord2/dispute");
    await expect(page.getByTestId("reply-deadline")).toContainText("must reply by");
    await switchTo(page, "u_rahima", "SEL");
    await page.getByLabel("Your side of what happened").fill("Colour matched the sample photo; happy to replace the torn ones.");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByTestId("reply-deadline")).toContainText("The seller replied");
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_sadia" && n.title.en === "Seller replied to your dispute").length`)).toBe(1);
    expect(await db<string>(page, `(s) => s.audit.find((a) => a.action === "dispute.seller_reply").detail`)).toBe("within deadline");
    e.assertNone();
  });

  test("POL-DSP-03 only the order's seller can reply; a stranger cannot open a dispute", async ({ page }) => {
    await as(page, "u_karim", "SME");
    await page.goto("/app/orders");
    await page.waitForLoadState("networkidle");
    const r = await page.evaluate(() => {
      const svc = (window as any).__svc;
      const out: string[] = [];
      try { svc.market.raiseDispute("ord2", "x", "y"); out.push("open allowed"); } catch (e) { out.push((e as Error).message); }
      try { svc.policy.respondToDispute("dsp1", "not mine"); out.push("reply allowed"); } catch (e) { out.push((e as Error).message); }
      return out;
    });
    expect(r[0]).toMatch(/Not allowed/);
    expect(r[1]).toMatch(/Not allowed/);
  });

  test("POL-DSP-04 seller reply overdue after 3 days: operations alerted once and shown in the queue", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_arif", "OPS");
    await page.evaluate(() => { const st = (window as any).__demo.getState(); st.patch("disputes", "dsp1", { createdAt: new Date(Date.now() - 4 * 864e5).toISOString() }); });
    await page.goto("/app/ops/disputes");
    await expect(page.getByText("Seller reply overdue").first()).toBeVisible();
    await expect(page.getByTestId("ops-reply-status")).toContainText("Overdue since");
    await expect.poll(() => db<number>(page, `(s) => s.audit.filter((a) => a.action === "dispute.reply_overdue").length`)).toBe(1);
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_arif" && n.title.en === "Seller reply overdue").length`)).toBe(1);
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await db<number>(page, `(s) => s.audit.filter((a) => a.action === "dispute.reply_overdue").length`)).toBe(1);
    e.assertNone();
  });

  test("POL-CFG-01 admin sees 48 h / 7 d / 3 d and a change applies to the deadline", async ({ page }) => {
    await as(page, "u_ayesha", "ADM");
    await page.goto("/app/admin/configuration");
    await expect(page.locator("#cfg-srh")).toHaveValue("48");
    await expect(page.locator("#cfg-dwd")).toHaveValue("7");
    await expect(page.locator("#cfg-drd")).toHaveValue("3");
    await page.locator("#cfg-srh").fill("24");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => db<number>(page, `(s) => s.config.sellerResponseHours`)).toBe(24);
    const hours = await page.evaluate(() => (window as any).__svc.policy.sellerResponseHours());
    expect(hours).toBe(24);
  });
});

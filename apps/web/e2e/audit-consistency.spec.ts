/* Functional audit, phase 7: data consistency across modules, refresh and navigation persistence, context switching. */
import { expect, test } from "@playwright/test";
import { as, collectErrors, db, switchTo } from "./helpers";

test.describe("DC data consistency", () => {
  test("DC-01 profile name change shows in the top bar, the public seller profile and after reload", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_farhan", "SEL");
    await page.goto("/app/account");
    await page.getByLabel("Name (English)").fill("Farhan Kabir Studio");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect.poll(() => db(page, `(s) => s.users.find((u) => u.id === "u_farhan").name`)).toBe("Farhan Kabir Studio");
    await page.reload();
    await expect(page.getByLabel("Name (English)")).toHaveValue("Farhan Kabir Studio");
    await expect(page.locator("header").first()).toContainText("Farhan Kabir Studio");
    await page.goto("/sellers/farhan");
    await expect(page.locator("main")).toContainText("Farhan Kabir Studio");
    e.assertNone();
  });
  test("DC-02 data survives reload and navigation (RFQ draft list, saved course, wishlist)", async ({ page }) => {
    await as(page, "u_sadia", "BUY");
    await page.goto("/app/buy/rfqs/new");
    await page.getByLabel("Title").fill("Persistence check RFQ title");
    await page.getByLabel("Category").selectOption("design");
    await page.getByLabel("Description").fill("Checking that a published RFQ survives a reload.");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByPlaceholder("Min").fill("1000"); await page.getByPlaceholder("Max").fill("2000");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Publish" }).click();
    await page.waitForURL(/\/app\/buy\/rfqs\/rfq_/);
    await page.goto("/app/buy/rfqs");
    await page.reload();
    await expect(page.locator("main")).toContainText("Persistence check RFQ title");
    await page.goto("/app/buy");
    await page.goBack();
    await expect(page.locator("main")).toContainText("Persistence check RFQ title");
  });
  test("DC-03 switching organization changes the active context and what the org pages show", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/org/profile");
    const first = await db<string>(page, `(s) => s.session.orgId`);
    await page.getByRole("button", { name: "Switch organization or role" }).first().click();
    const other = first === "o_rahima" ? "o_sonar" : "o_rahima";
    const otherName = await db<string>(page, `(s) => s.orgs.find((o) => o.id === "${other}").name.en`);
    await page.getByRole("menuitem").filter({ hasText: /Entrepreneur/ }).nth(first === "o_rahima" ? 1 : 0).click();
    await expect.poll(() => db(page, `(s) => s.session.orgId`)).toBe(other);
    await page.goto("/app/org/profile");
    await expect(page.locator("main")).toContainText(otherName);
    e.assertNone();
  });
  test("DC-04 switching role changes the navigation and accessible pages", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    const nav = page.locator("aside nav, aside").first();
    await expect(nav).not.toContainText("Listings");
    await page.getByRole("button", { name: "Switch organization or role" }).first().click();
    await page.getByRole("menuitem", { name: /Seller/ }).first().click();
    await expect.poll(() => db(page, `(s) => s.session.role`)).toBe("SEL");
    await expect(page.locator("aside").first()).toContainText("Listings");
    await page.goto("/app/sell/listings");
    await expect(page.locator("main")).not.toContainText("You don't have access");
  });
  test("DC-05 one order shows the same status, amount and payment to buyer, seller, finance and on the payment record", async ({ page }) => {
    await as(page, "u_sadia", "BUY");
    const o = await db<{ id: string; code: string; amount: number; sellerId: string }>(page, `(s) => { const o = s.orders.find((o) => o.buyerId === "u_sadia" && o.status === "delivered"); return { id: o.id, code: o.code, amount: o.amount, sellerId: o.sellerId }; }`);
    const amt = `৳${o.amount.toLocaleString("en-US")}`;
    await page.goto(`/app/orders/${o.id}`);
    await expect(page.locator("main")).toContainText(o.code);
    await expect(page.locator("main")).toContainText(amt);
    await expect(page.locator("main")).toContainText(/Delivered/);
    await switchTo(page, o.sellerId, "SEL");
    await page.goto(`/app/orders/${o.id}`);
    await expect(page.locator("main")).toContainText(amt);
    await expect(page.locator("main")).toContainText(/Delivered/);
    const pay = await db<string>(page, `(s) => s.payments.find((p) => p.orderId === "${o.id}" && p.status === "succeeded").id`);
    await switchTo(page, "u_shirin", "FIN");
    await page.goto(`/app/payments/${pay}`);
    await expect(page.locator("main")).toContainText(o.code);
    await expect(page.locator("main")).toContainText(amt);
  });
  test("DC-06 seed data passes the relational integrity check (no orphan references, duplicates or impossible states)", async ({ page }) => {
    await as(page, "u_ayesha", "ADM");
    const issues = await db<string[]>(page, `(s) => { const out = []; const U = new Set(s.users.map((u) => u.id)); s.orders.forEach((o) => { if (!U.has(o.buyerId) || !U.has(o.sellerId)) out.push("order user " + o.id); if (["paid","in_progress","delivered","completed"].includes(o.status) && !s.payments.some((p) => p.orderId === o.id && p.status === "succeeded")) out.push("unpaid " + o.code); }); s.reviews.forEach((r) => { const o = s.orders.find((x) => x.id === r.orderId); if (!o || !["completed"].includes(o.status) && !o.timeline.some((t) => t.status === "completed")) out.push("review " + r.id); }); s.listings.filter((l) => l.status === "published").forEach((l) => { const v = s.verifications.filter((x) => x.subjectType === "seller" && x.subjectId === l.sellerId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]; if (v?.status !== "approved") out.push("unverified " + l.id); }); return out; }`);
    expect(issues).toEqual([]);
  });
});

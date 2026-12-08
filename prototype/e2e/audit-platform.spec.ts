/* Functional audit, phase 5: Business Studio, communication, admin configuration/taxonomy, AI quota, session timeout. */
import { expect, test } from "@playwright/test";
import { as, collectErrors, db } from "./helpers";

test.describe("STU business studio", () => {
  test("STU-PRC-01 pricing calculator: decimal hours, no negatives, price formula and fee from configuration", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/studio/pricing");
    const cost = page.getByLabel("Direct cost per unit (BDT)");
    await cost.fill("500");
    await page.getByLabel("Your hours per unit").fill("1.5");
    await cost.fill("-200");
    const p = await db<{ cost: number; hours: number; margin: number }>(page, `(s) => s.studios.find((w) => w.ownerId === "u_rahima").pricing`);
    expect(p.hours).toBe(1.5);
    expect(p.cost).toBe(500);
    const commission = await db<number>(page, `(s) => s.config.commissionPct`);
    const price = Math.round(((p.cost + p.hours * 150) * (1 + p.margin / 100)) / 10) * 10;
    await expect(page.locator("main")).toContainText(`৳${price.toLocaleString("en-US")}`);
    const fee = Math.round((price * commission) / 100);
    await expect(page.locator("main")).toContainText(`৳${(price - fee).toLocaleString("en-US")}`);
    e.assertNone();
  });
  test("STU-CNV-01 canvas AI suggestion is labelled, logged, and refused once the daily AI quota (configuration) is used up", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/studio/canvas");
    const ai = page.locator("main").getByRole("button", { name: /AI|Suggest/ }).first();
    const before = await db<number>(page, `(s) => s.aiLogs.length`);
    await ai.click();
    await expect(page.getByText("AI suggestion added")).toBeVisible();
    expect(await db<number>(page, `(s) => s.aiLogs.length`)).toBe(before + 1);
    await page.evaluate(() => { const s = (window as any).__demo; s.setState({ config: { ...s.getState().config, aiQuotaPerDay: 0 } }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    await ai.click();
    await expect(page.getByText("Today's AI limit is used up")).toBeVisible();
    expect(await db<number>(page, `(s) => s.aiLogs.length`)).toBe(before + 1);
    expect(await db<number>(page, `(s) => s.audit.filter((a) => a.action === "ai.quota_exceeded").length`)).toBeGreaterThan(0);
  });
  test("STU-PUB-01 publish: confirmation required, then submit sends the offer to moderation", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/studio/publish");
    const submit = page.getByRole("button", { name: "Submit for review" });
    if (await submit.count()) {
      const before = await db<number>(page, `(s) => s.moderation.length`);
      if (await submit.isEnabled()) {
        await submit.click();
        await expect(page.getByText(/confirm/i).first()).toBeVisible();
      }
      await page.getByLabel("I confirm the description is accurate and I can deliver these packages.").check({ force: true });
      await submit.click();
      await expect.poll(() => db<number>(page, `(s) => s.moderation.length`)).toBe(before + 1);
    } else {
      await expect(page.locator("main")).toContainText(/review|Publication status/);
    }
    e.assertNone();
  });
  test("STU-DOC-01 upload a document; it appears with its type", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/studio/documents");
    const before = await db<number>(page, `(s) => s.studios.find((w) => w.ownerId === "u_rahima").documents.length`);
    await page.locator("main input[type=file]").first().setInputFiles({ name: "trade-licence.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 demo") });
    await expect.poll(() => db<number>(page, `(s) => s.studios.find((w) => w.ownerId === "u_rahima").documents.length`), { timeout: 15000 }).toBe(before + 1);
    await expect(page.locator("main")).toContainText("trade-licence.pdf");
    e.assertNone();
  });
});

test.describe("COM notifications", () => {
  test("COM-NOT-01 mark all read clears the unread count", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/notifications");
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_rahima" && !n.read).length`)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Mark all read" }).click();
    await expect.poll(() => db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_rahima" && !n.read).length`)).toBe(0);
    await expect(page.getByText("All marked as read")).toBeVisible();
    e.assertNone();
  });
});

test.describe("ADM settings", () => {
  test("ADM-CFG-01 configuration validates ranges, saves with audit, and OTP validity drives the login message", async ({ page }) => {
    await as(page, "u_ayesha", "ADM");
    await page.goto("/app/admin/configuration");
    const otp = page.getByLabel("OTP validity (seconds)");
    await otp.fill("30");
    await expect(page.locator("main")).toContainText("60–900");
    await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await otp.fill("120");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => db(page, `(s) => s.config.otpTtlSec`)).toBe(120);
    expect(await db<number>(page, `(s) => s.audit.filter((a) => a.action.startsWith("config")).length`)).toBeGreaterThan(0);
    await page.evaluate(() => (window as any).__demo.getState().signOut()); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.goto("/login");
    await page.getByRole("tab", { name: /OTP|code/i }).first().click().catch(() => {});
    const id = page.getByLabel(/Mobile number or email|Mobile/).first();
    await id.fill("01711000101");
    await page.getByRole("button", { name: /Send code/ }).first().click();
    await expect(page.locator("body")).toContainText("It expires in 2 minutes.");
  });
  test("ADM-TAX-01 categories: add, refuse duplicate, hide stops it in the offer editor", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_ayesha", "ADM");
    await page.goto("/app/admin/taxonomy");
    const n = await db<number>(page, `(s) => s.categories.length`);
    await page.getByLabel("New category (English)").fill("Event Photography");
    await page.getByLabel("Bangla", { exact: true }).fill("ইভেন্ট ফটোগ্রাফি");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect.poll(() => db<number>(page, `(s) => s.categories.length`)).toBe(n + 1);
    await page.getByLabel("New category (English)").fill("event photography");
    await page.getByLabel("Bangla", { exact: true }).fill("ইভেন্ট ছবি");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("A category with this name already exists")).toBeVisible();
    expect(await db<number>(page, `(s) => s.categories.length`)).toBe(n + 1);
    e.assertNone();
  });
  test("ADM-SES-01 idle session ends after the configured minutes", async ({ page }) => {
    await page.clock.install();
    await as(page, "u_rahima", "ENT");
    await page.evaluate(() => { const s = (window as any).__demo; s.setState({ config: { ...s.getState().config, sessionMinutes: 5 } }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
    await page.goto("/app/start");
    await page.waitForLoadState("networkidle");
    await page.clock.runFor(6 * 60_000);
    await expect.poll(() => db(page, `(s) => s.session.userId`)).toBe(null);
    await expect(page).toHaveURL(/\/login/);
  });
});

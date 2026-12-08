/* Phone/tablet journeys with touch (tap), mobile user agent and real device sizes.
   Run: npx playwright test e2e/mobile-touch.spec.ts  (projects below cover a small Android, an iPhone and an iPad size). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { test, expect, devices, type Page } from "@playwright/test";
import { as, db, collectErrors } from "./helpers";

const PROFILES = [
  { name: "Galaxy S9+ (320px)", dev: devices["Galaxy S9+"] },
  { name: "iPhone SE (375px)", dev: devices["iPhone SE (3rd gen)"] },
  { name: "iPhone 17 (402px)", dev: devices["iPhone 17"] },
  { name: "Pixel 8 (412px)", dev: devices["Pixel 8"] },
  { name: "iPad Mini (768px)", dev: devices["iPad Mini"] },
];

async function noSideScroll(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }));
  expect(o.sw, `page is ${o.sw}px wide on a ${o.vw}px screen`).toBeLessThanOrEqual(o.vw + 1);
}

for (const { name, dev } of PROFILES) {
  const { defaultBrowserType: _b, ...ctx } = dev as typeof dev & { defaultBrowserType?: string };
  test.describe(`Touch: ${name}`, () => {
    test.use(ctx);
    const narrow = (dev.viewport?.width ?? 0) < 1024;

    test("public menu, language switch and sign-in by tapping", async ({ page }) => {
      const e = collectErrors(page);
      await page.goto("/");
      await page.waitForFunction(() => !!(window as any).__demo);
      await page.evaluate(() => (window as any).__demo.getState().resetDemo());
      await noSideScroll(page);
      if (narrow) {
        await page.getByRole("button", { name: "Open menu" }).tap();
        const menu = page.getByRole("dialog");
        await expect(menu).toBeVisible();
        await menu.getByRole("link", { name: "Marketplace" }).tap();
        await page.waitForURL(/\/marketplace/);
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await noSideScroll(page);
      }
      await page.getByRole("button", { name: "বাংলায় দেখুন" }).first().tap();
      await expect(page.getByRole("button", { name: "Switch to English" }).first()).toBeVisible();
      await page.getByRole("button", { name: "Switch to English" }).first().tap();
      await page.goto("/login");
      const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_rahima").email`);
      await page.locator("#id").tap();
      // iOS Safari zooms the page when a field under 16px gets focus; touch screens must get 16px fields.
      expect(await page.locator("#id").evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
      await page.locator("#id").fill(email);
      await page.locator("#pw").fill("Demo@1234");
      await page.getByRole("button", { name: "Sign in", exact: true }).tap();
      await page.waitForURL(/\/app/);
      await noSideScroll(page);
      e.assertNone();
    });

    test("workspace drawer navigation by tapping", async ({ page }) => {
      test.skip(!narrow, "sidebar is always visible on wide screens");
      const e = collectErrors(page);
      await as(page, "u_farhan", "SEL");
      await page.goto("/app/sell");
      await page.getByRole("button", { name: "Open menu" }).tap();
      const drawer = page.getByRole("dialog");
      await expect(drawer).toBeVisible();
      await expect.poll(async () => (await drawer.boundingBox())!.x).toBeGreaterThanOrEqual(-1);
      await drawer.getByRole("link", { name: /^Listings/ }).first().tap();
      await page.waitForURL(/\/app\/sell\/listings/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await noSideScroll(page);
      e.assertNone();
    });

    test("bottom dialog fits the screen, fields are 16px, close works", async ({ page }) => {
      const e = collectErrors(page);
      await as(page, "u_rahima", "ENT");
      await page.goto("/app/portfolio");
      await page.getByRole("button", { name: "Add item" }).tap();
      const dlg = page.getByRole("dialog");
      await expect(dlg).toBeVisible();
      const b = (await dlg.boundingBox())!;
      const vp = page.viewportSize()!;
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 1);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 1);
      const sizes = await dlg.locator("input:not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea").evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
      expect(sizes.length).toBeGreaterThan(0);
      for (const s of sizes) expect(s).toBeGreaterThanOrEqual(16);
      // Nothing (such as the bottom dock) may sit on top of the dialog's buttons.
      const cancel = dlg.getByRole("button", { name: "Cancel" });
      const cb = (await cancel.boundingBox())!;
      expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("[role=dialog]"), [cb.x + cb.width / 2, cb.y + cb.height / 2])).toBe(true);
      await cancel.tap();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      e.assertNone();
    });

    test("portfolio delete button is visible without hover", async ({ page }) => {
      await as(page, "u_rahima", "ENT");
      await page.goto("/app/portfolio");
      const del = page.getByRole("button", { name: "Delete" }).first();
      await expect(del).toBeVisible();
      expect(Number(await del.evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.9);
    });

    test("marketplace filters sheet and sort on a phone", async ({ page }) => {
      test.skip(!narrow, "filters sit in the sidebar on wide screens");
      const e = collectErrors(page);
      await page.goto("/marketplace");
      await noSideScroll(page);
      await page.getByRole("button", { name: /^Filters/ }).tap();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.getByLabel("Sort").selectOption({ index: 1 });
      await noSideScroll(page);
      e.assertNone();
    });

    test("order chat input stays on screen", async ({ page }) => {
      const e = collectErrors(page);
      await as(page, "u_sadia", "BUY");
      await page.goto("/app/orders/ord2/messages");
      const box = page.locator("main form input:not([type=file])").first();
      await expect(box).toBeVisible();
      await box.scrollIntoViewIfNeeded();
      const b = (await box.boundingBox())!;
      expect(Math.floor(b.y + b.height)).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
      // The mobile bottom dock must not cover the message box once the page is scrolled to the end.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const over = await page.evaluate(() => { const i = document.querySelector("main form input:not([type=file])")!.getBoundingClientRect(); const d = document.querySelector(".dock-nav")?.getBoundingClientRect(); return d && d.height > 0 ? i.bottom - d.top : -1; });
      expect(over).toBeLessThanOrEqual(0);
      await noSideScroll(page);
      e.assertNone();
    });

    test("Bangla pages keep to the screen width", async ({ page }) => {
      const e = collectErrors(page);
      await as(page, "u_rahima", "ENT", "bn");
      for (const p of ["/", "/programmes", "/marketplace", "/app/start", "/app/mentors", "/app/studio/canvas"]) {
        await page.goto(p);
        await page.waitForLoadState("networkidle");
        await noSideScroll(page);
      }
      e.assertNone();
    });
  });
}

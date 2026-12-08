import { expect, test } from "@playwright/test";
import { as, collectErrors, db, simulatePay, switchTo } from "./helpers";

test("WF buyer: listing → order → failed then successful payment → seller delivers → buyer accepts → review", async ({ page }) => {
  const errs = collectErrors(page);
  await as(page, "u_sadia", "BUY");
  await page.goto("/marketplace/pack-farhan");
  await page.getByRole("button", { name: /^Continue \(/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue to payment" }).click();
  await page.waitForURL(/\/app\/checkout\//);
  const orderId = page.url().split("/").pop()!;
  await simulatePay(page, "Simulate failure");
  await expect(page.getByText(/failed/i).first()).toBeVisible();
  expect(await db(page, `(s) => s.orders.find((o) => o.id === "${orderId}").status`)).toBe("pending_payment");
  await page.goto(`/app/checkout/${orderId}`);
  await simulatePay(page);
  await page.waitForURL(new RegExp(`/app/orders/${orderId}`), { timeout: 15_000 });
  expect(await db(page, `(s) => s.orders.find((o) => o.id === "${orderId}").status`)).toBe("paid");
  expect(await db(page, `(s) => s.invoices.some((i) => i.kind === "order" && i.userId === "u_sadia" && i.status === "paid")`)).toBe(true);
  // Seller starts and delivers
  await switchTo(page, "u_farhan", "SEL");
  await page.goto(`/app/orders/${orderId}`);
  await page.getByRole("button", { name: "Start work" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Start", exact: true }).click();
  await expect.poll(() => db(page, `(s) => s.orders.find((o) => o.id === "${orderId}").status`)).toBe("in_progress");
  await page.getByRole("button", { name: "Deliver work" }).click();
  await page.getByRole("dialog").getByRole("textbox").first().fill("Final files attached for review.");
  await page.getByRole("dialog").getByRole("button", { name: "Deliver", exact: true }).click();
  await expect.poll(() => db(page, `(s) => s.orders.find((o) => o.id === "${orderId}").status`)).toBe("delivered");
  // Buyer accepts
  await switchTo(page, "u_sadia", "BUY");
  await page.goto(`/app/orders/${orderId}`);
  await page.getByRole("button", { name: "Accept & complete" }).click();
  await expect.poll(() => db(page, `(s) => s.orders.find((o) => o.id === "${orderId}").status`)).toBe("completed");
  errs.assertNone();
});

test("RFQ: buyer compares quotes and accepts one → order awaiting payment", async ({ page }) => {
  await as(page, "u_sadia", "BUY");
  const rfq = await db<string>(page, `(s) => s.rfqs.find((r) => r.buyerId === "u_sadia" && r.status === "quoted").id`);
  await page.goto(`/app/buy/rfqs/${rfq}`);
  await page.getByRole("button", { name: /^Accept/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: /Accept/ }).click();
  await page.waitForURL(/\/app\/checkout\//);
  expect(await db(page, `(s) => s.rfqs.find((r) => r.id === "${rfq}").status`)).toBe("awarded");
});

test("Seller: create listing draft → edit → submit to moderation", async ({ page }) => {
  await as(page, "u_farhan", "SEL");
  await page.goto("/app/sell/listings");
  await page.getByRole("button", { name: "New listing" }).click();
  await page.waitForURL(/\/edit$/);
  await page.getByLabel("Title (English)").fill("Social media content calendar");
  await page.getByLabel("Summary (English)").fill("Thirty days of posts planned around your products and festivals.");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.waitForURL(/\/app\/sell\/listings$/);
  expect(await db(page, `(s) => s.moderation.some((m) => m.kind === "listing" && m.title === "Social media content calendar" && m.status === "pending")`)).toBe(true);
});

test("Seller verification: off-platform contact is blocked in listing copy", async ({ page }) => {
  await as(page, "u_farhan", "SEL");
  await page.goto("/app/sell/listings/l_pack/edit");
  // Live listings are read-only until the seller chooses to edit them.
  await page.getByRole("button", { name: "Edit listing" }).click();
  await page.getByLabel("Description (English)").fill("Call me on whatsapp 01712345678 for a discount");
  await expect(page.getByText(/Remove phone numbers/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit for review" })).toBeDisabled();
});

test("Seller onboarding submits a verification to the ops queue", async ({ page }) => {
  await as(page, "u_babul", "SEL"); // Babul's earlier verification needs more information (seed v3)
  await page.goto("/app/sell/onboarding");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "nid-demo.pdf", mimeType: "application/pdf", buffer: Buffer.from("demo") });
  await expect(page.getByText("nid-demo.pdf")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText(/I agree to the seller terms/).click();
  await page.getByRole("button", { name: "Submit for verification" }).click();
  await expect(page.getByText("Verification submitted")).toBeVisible();
  expect(await db(page, `(s) => s.verifications.some((v) => v.subjectType === "seller" && v.subjectId === "u_babul" && v.status === "pending")`)).toBe(true);
});

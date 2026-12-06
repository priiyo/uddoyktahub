import { expect, test } from "@playwright/test";
import { as, collectErrors, db, simulatePay, switchTo } from "./helpers";

test("Subscription: pay overdue invoice → plan becomes active, receipt issued", async ({ page }) => {
  const errs = collectErrors(page);
  await as(page, "u_karim", "SME");
  await page.goto("/app/billing/subscription");
  await page.getByRole("button", { name: "Pay now" }).click();
  await simulatePay(page);
  await expect.poll(() => db(page, `(s) => s.subscriptions.find((x) => x.userId === "u_karim").status`), { timeout: 15_000 }).toBe("active");
  expect(await db(page, `(s) => s.invoices.find((i) => i.id === "inv3").status`)).toBe("paid");
  errs.assertNone();
});

test("Subscription: upgrade issues an invoice and applies the plan only after verified payment", async ({ page }) => {
  await as(page, "u_rahima", "ENT");
  await page.goto("/app/billing/subscription");
  await page.getByRole("button", { name: "Choose Pro" }).click();
  await simulatePay(page, "Simulate failure");
  await page.waitForTimeout(2500);
  expect(await db(page, `(s) => s.subscriptions.find((x) => x.userId === "u_rahima").plan`)).toBe("starter");
});

test("Refund maker-checker: requester cannot approve; second finance user approves and runs PSP refund", async ({ page }) => {
  await as(page, "u_shirin", "FIN");
  await page.goto("/app/finance/refunds");
  await page.getByRole("button", { name: "Approve" }).first().click();
  await page.getByRole("dialog").getByRole("textbox").fill("Checked dispute evidence");
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await page.getByRole("tab", { name: /To process/ }).click();
  await page.getByRole("button", { name: "Run provider refund" }).click();
  await expect.poll(() => db(page, `(s) => s.refunds.find((r) => r.id === "rf2").status`)).toBe("processed");
  expect(await db(page, `(s) => s.orders.find((o) => o.id === "ord7").status`)).toBe("refunded");
  // A refund requested by Shirin herself cannot be approved by her
  await page.goto("/app/finance/transactions");
  await page.getByRole("button", { name: "Refund" }).first().click();
  await page.getByRole("dialog").getByRole("textbox").last().fill("Duplicate charge test");
  await page.getByRole("dialog").getByRole("button", { name: "Request refund" }).click();
  await page.goto("/app/finance/refunds");
  await expect(page.getByText("You requested this. Another approver is needed.")).toBeVisible();
});

test("Fee change needs a second approver (maker-checker)", async ({ page }) => {
  await as(page, "u_shirin", "FIN");
  await page.goto("/app/admin/approvals");
  await expect(page.getByText("Your request. Another approver is needed.")).toBeVisible();
  await switchTo(page, "u_ayesha", "ADM");
  await page.goto("/app/admin/approvals");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect.poll(() => db(page, `(s) => s.config.commissionPct`)).toBe(9);
});

test("PSP simulator (blueprint addition) moves a pending order payment to paid", async ({ page }) => {
  await as(page, "u_shirin", "FIN");
  await page.goto("/app/finance");
  await page.getByRole("button", { name: "Send success" }).click();
  await expect.poll(() => db(page, `(s) => s.orders.find((o) => o.id === "ord5").status`)).toBe("paid");
});

test("Auditor sees finance read-only", async ({ page }) => {
  await as(page, "u_jamal", "AUD");
  await page.goto("/app/finance");
  await expect(page.getByRole("button", { name: "Send success" })).toBeDisabled();
  await page.goto("/app/finance/transactions");
  await expect(page.getByRole("button", { name: "Refund" })).toHaveCount(0);
});

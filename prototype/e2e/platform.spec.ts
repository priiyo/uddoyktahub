import { expect, test } from "@playwright/test";
import { as, collectErrors, db, switchTo } from "./helpers";

test("Login: privileged admin signs in with password then MFA code (DEMO)", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("/");
  await page.waitForFunction(() => !!(window as unknown as { __demo?: unknown }).__demo);
  await page.evaluate(() => (window as unknown as { __demo: { getState: () => { resetDemo: () => void; signOut: () => void } } }).__demo.getState().signOut());
  await page.goto("/login");
  await page.getByLabel("Email or mobile").fill("ayesha@demo.uddoyktahub.test");
  await page.locator("#pw").fill("Demo@1234");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Two-step verification")).toBeVisible();
  await page.getByRole("textbox", { name: "Verification code" }).fill("246810");
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await expect(page).toHaveURL(/\/app\/admin/);
  expect(await db(page, `(s) => s.audit.some((e) => e.action === "auth.login" && e.entityId === "u_ayesha")`)).toBe(true);
  errs.assertNone();
});

test("Login: wrong password is rejected and audited", async ({ page }) => {
  await as(page, "u_ayesha", "ADM");
  await page.evaluate(() => (window as unknown as { __demo: { getState: () => { signOut: () => void } } }).__demo.getState().signOut());
  await page.goto("/login");
  await page.getByLabel("Email or mobile").fill("ayesha@demo.uddoyktahub.test");
  await page.locator("#pw").fill("wrong-pass1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText(/incorrect|wrong|didn't match/i).first()).toBeVisible();
  await expect.poll(() => db(page, `(s) => s.audit.some((e) => e.action === "auth.login.failed" && e.entityId === "u_ayesha")`)).toBe(true);
  await expect(page).toHaveURL(/\/login/);
});

test("Role access follows the PROPOSED matrix: a learner cannot open finance, auditor cannot open admin", async ({ page }) => {
  await as(page, "u_rahima", "ENT");
  await page.goto("/app/finance");
  await expect(page.getByText(/PROPOSED permission matrix/)).toBeVisible();
  await switchTo(page, "u_jamal", "AUD");
  await page.goto("/app/admin/users");
  await expect(page.getByText(/PROPOSED permission matrix/)).toBeVisible();
  await page.goto("/app/audit");
  await expect(page.getByRole("heading", { name: /unusual/ })).toBeVisible();
});

test("Moderation: ops approves a pending listing and it goes public; decision is audited", async ({ page }) => {
  await as(page, "u_arif", "OPS");
  await page.goto("/app/ops/moderation");
  await page.getByText("Cane & bamboo furniture for cafés").first().click();
  // BR-003: the seller (Babul) is not verified yet, so approval is refused until ops verifies him.
  await expect(page.getByText("Seller verification is not complete.")).toBeVisible();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Seller is not verified yet")).toBeVisible();
  expect(await db(page, `(s) => s.listings.find((l) => l.id === "l_cane").status`)).toBe("pending");
  await page.goto("/app/ops/verifications");
  await page.locator("main ul button").filter({ hasText: "Babul" }).first().click();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect.poll(() => db(page, `(s) => s.verifications.find((v) => v.id === "v3").status`)).toBe("approved");
  await page.goto("/app/ops/moderation");
  await page.getByText("Cane & bamboo furniture for cafés").first().click();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
  await expect.poll(() => db(page, `(s) => s.moderation.find((m) => m.id === "mod1").status`)).toBe("approved");
  expect(await db(page, `(s) => s.listings.find((l) => l.id === "l_cane").status`)).toBe("published");
  expect(await db(page, `(s) => s.audit.some((e) => e.actorId === "u_arif" && /moderation|listing/.test(e.action))`)).toBe(true);
});

test("Support: learner opens a ticket, agent replies, learner sees the reply", async ({ page }) => {
  await as(page, "u_rahima", "ENT");
  await page.goto("/app/support");
  await page.getByRole("button", { name: "New ticket" }).click();
  await page.getByLabel("Subject").fill("Certificate name is misspelled");
  await page.getByLabel("What happened?").fill("My certificate shows Rahima Khatun without the middle name.");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect.poll(() => db(page, `(s) => s.tickets.some((t) => t.subject === "Certificate name is misspelled")`)).toBe(true);
  const id = await db<string>(page, `(s) => s.tickets.find((t) => t.subject === "Certificate name is misspelled").id`);
  await switchTo(page, "u_mahmud", "SUP");
  await page.goto(`/app/support/console?t=${id}`);
  await page.getByRole("textbox").last().fill("Thanks, we have corrected it. Please download it again.");
  await page.getByRole("button", { name: /^Send/ }).click();
  await expect.poll(() => db(page, `(s) => s.tickets.find((t) => t.id === "${id}").messages.length`)).toBeGreaterThan(1);
  expect(await db(page, `(s) => s.notifications.some((n) => n.userId === "u_rahima" && /ticket|TCK/i.test(n.title.en + n.body.en))`)).toBe(true);
});

test("Admin: suspending a user locks them out; wallet flag cannot be enabled", async ({ page }) => {
  await as(page, "u_ayesha", "ADM");
  await page.goto("/app/admin/users");
  await page.getByPlaceholder(/Search/).fill("Sadia");
  await page.getByRole("button", { name: "Suspend" }).first().click();
  await page.getByRole("dialog").getByRole("textbox").fill("Test of suspension");
  await page.getByRole("dialog").getByRole("button", { name: "Suspend" }).click();
  await expect.poll(() => db(page, `(s) => s.users.find((u) => u.id === "u_sadia").status`)).toBe("suspended");
  await page.goto("/app/admin/flags");
  await expect(page.getByRole("switch", { name: /Wallet/ })).toBeDisabled();
  await switchTo(page, "u_sadia", "BUY");
  await page.goto("/app/buy");
  await expect(page.getByText("This account is suspended")).toBeVisible();
});

test("Integrations: replaying a duplicate PSP callback is logged and changes nothing", async ({ page }) => {
  await as(page, "u_ayesha", "ADM");
  const before = await db<string>(page, `(s) => JSON.stringify(s.orders.map((o) => o.status))`);
  await page.goto("/app/admin/integrations");
  await page.getByRole("button", { name: "Replay duplicate" }).first().click();
  await expect.poll(() => db(page, `(s) => s.audit.filter((e) => e.action === "psp.callback.duplicate_ignored" && e.actorId === "u_ayesha").length`)).toBe(1);
  expect(await db<string>(page, `(s) => JSON.stringify(s.orders.map((o) => o.status))`)).toBe(before);
});

test("Auditor: audit export needs a reason and is itself recorded", async ({ page }) => {
  await as(page, "u_jamal", "AUD");
  await page.goto("/app/audit/log");
  await page.getByRole("button", { name: "Export with reason" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Export CSV" })).toBeDisabled();
  await page.getByRole("dialog").getByRole("textbox").fill("Quarterly review sample");
  const dl = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: "Export CSV" }).click();
  await dl;
  expect(await db(page, `(s) => s.audit.some((e) => e.action === "audit.export" && e.actorId === "u_jamal" && /Quarterly/.test(e.detail))`)).toBe(true);
});

test("Public contact form creates an enquiry that marketing can see", async ({ page }) => {
  await as(page, "u_ayesha", "ADM");
  await page.evaluate(() => (window as unknown as { __demo: { getState: () => { signOut: () => void } } }).__demo.getState().signOut());
  await page.goto("/contact?topic=institution");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Please enter your name")).toBeVisible();
  await page.getByLabel("Your name").fill("Test Sponsor");
  await page.getByLabel("Email").fill("sponsor@example.org");
  await page.getByRole("textbox", { name: "Message" }).fill("We would like to sponsor a cohort in Sylhet.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Message received")).toBeVisible();
  expect(await db(page, `(s) => s.leads.find((l) => l.name === "Test Sponsor").topic`)).toBe("institution");
});

test("Bangla: language toggle switches the interface and numerals", async ({ page }) => {
  await as(page, "u_rahima", "ENT");
  await page.goto("/app/coverage");
  await page.getByRole("button", { name: "বাংলায় দেখুন" }).first().click();
  await expect(page.getByRole("heading", { name: "প্রোটোটাইপ কভারেজ" })).toBeVisible();
  await expect(page.getByText("১৮৬").first()).toBeVisible();
});

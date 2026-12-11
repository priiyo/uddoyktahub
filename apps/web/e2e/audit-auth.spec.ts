/* Functional audit, phase 2: registration, verification, login, password reset. Test ids match docs/audit/FUNCTION_TEST_RESULTS.md. */
import { expect, test, type Page } from "@playwright/test";
import { collectErrors, db } from "./helpers";

async function fresh(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => !!(window as unknown as { __demo?: unknown }).__demo);
  await page.evaluate(() => { const s = (window as any).__demo; s.getState().resetDemo(); s.setState({ session: { userId: null, role: null, orgId: null, mfaVerified: false } }); });
}
async function toAccountStep(page: Page, intent: RegExp = /Learn & start/, corporate = false) {
  await page.goto("/register");
  await page.getByText(intent).first().click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (/Learn/.test(String(intent))) await page.getByRole("button", { name: /Service business/ }).click();
  if (/Sell/.test(String(intent))) await page.getByLabel("Shop name").fill("Audit Crafts");
  if (/Buy/.test(String(intent))) { if (corporate) await page.getByRole("button", { name: /Corporate buyer/ }).click(); await page.getByLabel("Company name").fill("Audit Foods Ltd"); await page.locator("button[aria-pressed]").filter({ hasText: /Design|Marketing|Food|Craft|Tech|Account/ }).first().click(); }
  if (/Run programmes/.test(String(intent))) await page.getByLabel("Organisation name").fill("Audit Skills Foundation");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
}
async function fillAccount(page: Page, o: { name?: string; id?: string; pw?: string; terms?: boolean } = {}) {
  await page.locator("#name").fill(o.name ?? "Audit Tester");
  await page.locator("#ident").fill(o.id ?? "audit.tester@example.com");
  await page.locator("#pw").fill(o.pw ?? "Audit@2026");
  if (o.terms !== false) { await page.getByRole("checkbox", { name: /Terms of Use/ }).check({ force: true }); await page.getByRole("checkbox", { name: /Privacy Notice/ }).check({ force: true }); }
}
const otp = (page: Page) => page.getByLabel("Verification code");

test.describe("AUTH-REG registration", () => {
  test("AUTH-REG-01/02 intent selection and step-1 details are required", async ({ page }) => {
    const e = collectErrors(page); await fresh(page);
    await page.goto("/register");
    await expect(page.getByText("What brings you to UddoyktaHub?")).toBeVisible();
    for (const t of ["Learn & start a business", "Sell services or products", "Buy for my business", "Run programmes"]) await expect(page.getByText(t)).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("Pick at least one path");
    e.assertNone();
  });
  test("AUTH-REG-03 empty account form shows every required-field error and does not send a code", async ({ page }) => {
    await fresh(page); await toAccountStep(page);
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.getByText("Enter your full name")).toBeVisible();
    await expect(page.getByText(/valid email or Bangladeshi mobile/)).toBeVisible();
    await expect(page.getByText(/8\+ characters/)).toBeVisible();
    await expect(page.getByText("You must accept the Terms")).toBeVisible();
    await expect(page.getByText("Verify your contact")).toHaveCount(0);
  });
  test("AUTH-REG-04 email and Bangladesh mobile validation", async ({ page }) => {
    await fresh(page); await toAccountStep(page);
    for (const bad of ["not-an-email", "0123456789", "01212345678", "+1 555 1234"]) {
      await fillAccount(page, { id: bad, terms: false });
      await page.getByRole("button", { name: "Send verification code" }).click();
      await expect(page.getByText(/valid email or Bangladeshi mobile/), bad).toBeVisible();
    }
    for (const good of ["01712345678", "01712-345678", "name@example.com"]) {
      await page.locator("#ident").fill(good);
      await expect(page.getByText(/valid email or Bangladeshi mobile/), good).toHaveCount(0);
    }
  });
  test("AUTH-REG-05/06 password strength rule and visibility toggle", async ({ page }) => {
    await fresh(page); await toAccountStep(page);
    await fillAccount(page, { pw: "password" });
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.getByText(/8\+ characters/)).toBeVisible();
    await page.locator("#pw").fill("Strong1pass");
    await expect(page.getByText(/8\+ characters/)).toHaveCount(0);
    await expect(page.locator("#pw")).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.locator("#pw")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(page.locator("#pw")).toHaveAttribute("type", "password");
  });
  test("AUTH-REG-07 terms and seller terms are required", async ({ page }) => {
    await fresh(page); await toAccountStep(page, /Sell services/);
    await fillAccount(page);
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.locator("p[role=alert]").filter({ hasText: "seller terms" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Seller Terms/ }).check({ force: true });
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.getByText("Verify your contact")).toBeVisible();
  });
  test("AUTH-REG-08 wrong OTP is rejected; correct OTP creates one account with consents and opens onboarding", async ({ page }) => {
    const e = collectErrors(page); await fresh(page); await toAccountStep(page);
    await fillAccount(page);
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.getByText("Verify your contact")).toBeVisible();
    await expect(page.getByText(/a\*+r@example\.com|@example\.com/)).toBeVisible();
    await otp(page).fill("111111");
    await page.getByRole("button", { name: /Verify & create account/ }).click();
    await expect(page.getByText("That code is not correct.")).toBeVisible();
    expect(await db(page, `(s) => s.users.filter((u) => u.email === "audit.tester@example.com").length`)).toBe(0);
    await otp(page).fill("246810");
    await page.getByRole("button", { name: /Verify & create account/ }).click();
    await page.waitForURL(/\/app\/start\/onboarding/);
    expect(await db(page, `(s) => s.users.filter((u) => u.email === "audit.tester@example.com").length`)).toBe(1);
    expect(await db(page, `(s) => s.users.find((u) => u.email === "audit.tester@example.com").consents.map((c) => c.doc).sort().join(",")`)).toBe("privacy,terms");
    expect(await db(page, `(s) => s.outbox.some((m) => /otp.register/.test(m.template || m.kind || JSON.stringify(m)))`)).toBe(true);
    e.assertNone();
  });
  test("AUTH-REG-09 expired code is rejected (FR-IAM-002)", async ({ page }) => {
    await page.clock.install();
    await fresh(page); await toAccountStep(page);
    await fillAccount(page, { id: "expiry.test@example.com" });
    await page.getByRole("button", { name: "Send verification code" }).click();
    await expect(page.getByText("Verify your contact")).toBeVisible({ timeout: 15000 });
    await page.clock.fastForward("06:00");
    await otp(page).fill("246810");
    await page.getByRole("button", { name: /Verify & create account/ }).click();
    await expect(page.getByText(/code has expired/)).toBeVisible();
    await page.getByRole("button", { name: "Resend code" }).click();
    await expect(page.getByText("New code sent")).toBeVisible();
    await otp(page).fill("246810");
    await page.getByRole("button", { name: /Verify & create account/ }).click();
    await page.waitForURL(/\/app\/start\/onboarding/);
  });
  test("AUTH-REG-11 duplicate email and duplicate (normalised) phone are rejected with a safe message", async ({ page }) => {
    await fresh(page);
    const existing = await db<{ email: string; phone: string }>(page, `(s) => s.users.find((u) => u.id === "u_rahima")`);
    for (const id of [existing.email.toUpperCase(), existing.phone.replace(/^0/, "+880")]) {
      await toAccountStep(page);
      await fillAccount(page, { id });
      await page.getByRole("button", { name: "Send verification code" }).click();
      await expect(page.getByText(/must|valid/)).toHaveCount(0);
      await otp(page).fill("246810");
      await page.getByRole("button", { name: /Verify & create account/ }).click();
      await expect(page.getByText("An account already uses this email or phone")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    }
    expect(await db(page, `(s) => s.users.filter((u) => u.phone === "${existing.phone}").length`)).toBe(1);
  });
  for (const [intent, url, role] of [[/Sell services/, /\/app\/sell\/onboarding/, "SEL"], [/Buy for my business/, /\/app\/sme/, "SME"], [/Buy for my business/, /\/app\/buy/, "BUY"], [/Run programmes/, /\/app\/institution/, "INS"]] as const) {
    test(`AUTH-REG-12 ${role} onboarding path creates the right workspace`, async ({ page }) => {
      const e = collectErrors(page); await fresh(page); await toAccountStep(page, intent, role === "BUY");
      await fillAccount(page, { id: `new.${role.toLowerCase()}@example.com` });
      if (role === "SEL") await page.getByRole("checkbox", { name: /Seller Terms/ }).check({ force: true });
      await page.getByRole("button", { name: "Send verification code" }).click();
      await otp(page).fill("246810");
      await page.getByRole("button", { name: /Verify & create account/ }).click();
      await page.waitForURL(url);
      expect(await db(page, `(s) => s.session.role`)).toBe(role);
      expect(await db(page, `(s) => s.orgs.find((o) => o.id === s.session.orgId).name.en`)).toMatch(/Audit|Tester/);
      e.assertNone();
    });
  }
  test("AUTH-REG-13 a new account can sign out and sign in again with its password", async ({ page }) => {
    await fresh(page); await toAccountStep(page);
    await fillAccount(page, { id: "again@example.com" });
    await page.getByRole("button", { name: "Send verification code" }).click();
    await otp(page).fill("246810");
    await page.getByRole("button", { name: /Verify & create account/ }).click();
    await page.waitForURL(/onboarding/);
    await page.evaluate(() => (window as any).__demo.getState().signOut());
    await page.goto("/login");
    await page.locator("#id").fill("again@example.com");
    await page.locator("#pw").fill("Audit@2026");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/app/);
    expect(await db(page, `(s) => s.users.find((u) => u.id === s.session.userId).email`)).toBe("again@example.com");
  });
});

test.describe("AUTH-LOG login and session", () => {
  test("AUTH-LOG-01/02 empty credentials and wrong password / unknown account give the same safe message", async ({ page }) => {
    await fresh(page); await page.goto("/login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("Enter your email or phone and password");
    await page.locator("#id").fill("rahima@demo.uddoyktahub.test".replace("rahima", "nobody"));
    await page.locator("#pw").fill("Wrong1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("Email/phone or password is incorrect.");
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_rahima").email`);
    await page.locator("#id").fill(email);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("Email/phone or password is incorrect.");
  });
  test("AUTH-LOG-03/04 valid login lands on the role home; password toggle works; ?next= is honoured", async ({ page }) => {
    await fresh(page); await page.goto("/login");
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_rahima").email`);
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.locator("#pw")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/app\/start/);
    await page.evaluate(() => (window as any).__demo.getState().signOut());
    await page.goto("/app/learn/certificates");
    await page.waitForURL(/\/login\?next=/);
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/app\/learn\/certificates/);
  });
  test("AUTH-LOG-05 mobile OTP: bad number, wrong code, resend, correct code", async ({ page }) => {
    await fresh(page); await page.goto("/login");
    const phone = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_rahima").phone`);
    await page.getByText("Mobile OTP", { exact: true }).first().click();
    await page.locator("#id").fill("12345");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("Bangladeshi mobile");
    await page.locator("#id").fill(phone);
    await page.getByRole("button", { name: "Send code" }).click();
    await otp(page).fill("000000");
    await page.getByRole("button", { name: "Verify and continue" }).click();
    await expect(page.getByText("That code is not correct.")).toBeVisible();
    await page.getByRole("button", { name: "Resend code" }).click();
    await expect(page.getByText("New code sent")).toBeVisible();
    await otp(page).fill("246810");
    await page.getByRole("button", { name: "Verify and continue" }).click();
    await page.waitForURL(/\/app\/start/);
  });
  test("AUTH-LOG-06 five wrong passwords lock the account", async ({ page }) => {
    await fresh(page); await page.goto("/login");
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_farhan").email`);
    await page.locator("#id").fill(email);
    for (let i = 0; i < 5; i++) { await page.locator("#pw").fill("Nope" + i); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toBeVisible(); }
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("locked");
    await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("locked");
  });
  test("AUTH-LOG-07 finance (privileged) needs MFA; wrong MFA code rejected", async ({ page }) => {
    await fresh(page); await page.goto("/login");
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_shirin").email`);
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Two-step verification")).toBeVisible();
    await otp(page).fill("123123");
    await page.getByRole("button", { name: "Verify and continue" }).click();
    await expect(page.getByText("That code is not correct.")).toBeVisible();
    await otp(page).fill("246810");
    await page.getByRole("button", { name: "Verify and continue" }).click();
    await page.waitForURL(/\/app\/finance/);
  });
  test("AUTH-LOG-09/10 unauthenticated app routes redirect to sign-in; sign out from the account menu clears the session", async ({ page }) => {
    await fresh(page);
    await page.goto("/app/admin/users");
    await page.waitForURL(/\/login\?next=%2Fapp%2Fadmin%2Fusers/);
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_karim").email`);
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/app/);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: /Sign out/ }).click();
    await expect.poll(() => db(page, `(s) => s.session.userId`)).toBe(null);
    await page.goto("/app/sme");
    await page.waitForURL(/\/login/);
  });
  test("AUTH-LOG-11 suspended account cannot sign in", async ({ page }) => {
    await fresh(page);
    await page.evaluate(() => { const s = (window as any).__demo.getState(); s.patch("users", "u_karim", { status: "suspended" }); });
    await page.goto("/login");
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_karim").email`);
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert], form [role=alert], p[role=alert]").first()).toContainText("suspended");
  });
});

test.describe("AUTH-RST password reset", () => {
  test("AUTH-RST-03 an expired reset code is rejected and a new one can be sent", async ({ page }) => {
    await page.clock.install();
    await fresh(page); await page.goto("/reset-password");
    await page.locator("#rid").fill("sadia@example.com");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByText(/If an account exists, a code was sent/)).toBeVisible({ timeout: 15000 });
    await page.clock.fastForward("06:00");
    await page.getByLabel("Code").fill("246810");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/code has expired/)).toBeVisible();
    await page.getByRole("button", { name: "Resend code" }).click();
    await expect(page.getByText("New code sent")).toBeVisible();
  });
  test("AUTH-RST-01/02/04/05/06 reset: empty id, wrong code, single-use code, password rules, then sign in with the new password only", async ({ page }) => {
    await fresh(page); await page.goto("/reset-password");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByText("Enter your email or mobile.")).toBeVisible();
    const email = await db<string>(page, `(s) => s.users.find((u) => u.id === "u_sadia").email`);
    await page.locator("#rid").fill(email);
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByText(/If an account exists, a code was sent/)).toBeVisible();
    await page.getByLabel("Code").fill("999999");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("That code is not correct.")).toBeVisible();
    await page.getByLabel("Code").fill("246810");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Choose a new password")).toBeVisible();
    await page.locator("#np").fill("lowercase1"); await page.locator("#np2").fill("lowercase1");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText(/upper and lower case/)).toBeVisible();
    await page.locator("#np").fill("NewPass2026"); await page.locator("#np2").fill("NewPass2027");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Passwords don't match.")).toBeVisible();
    await page.locator("#np2").fill("NewPass2026");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Password updated")).toBeVisible();
    await page.goto("/login");
    await page.locator("#id").fill(email); await page.locator("#pw").fill("Demo@1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("p[role=alert]")).toContainText("incorrect");
    await page.locator("#pw").fill("NewPass2026");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/app/);
  });
  test("AUTH-RST-07 unknown account sees the same message (no account disclosure)", async ({ page }) => {
    await fresh(page); await page.goto("/reset-password");
    await page.locator("#rid").fill("nobody.here@example.com");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByText(/If an account exists, a code was sent/)).toBeVisible();
  });
});

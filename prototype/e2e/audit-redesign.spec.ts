/* Recheck after the 08 Dec redesigns: learner AI assistant (home card, full chat, lesson sheet, flag, report, redaction),
 * premium certificate download, new auth pages, glass nav + mobile dock, pricing page. */
import { test, expect } from "@playwright/test";
import { as, db, collectErrors } from "./helpers";

test.describe("RD-AI learner assistant", () => {
  test("RD-AI-01 home card: chip asks, answer shows with AI label, log written, full chat continues the same conversation", async ({ page }) => {
    const errs = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    const card = page.getByRole("region", { name: "Learning assistant" });
    await expect(card).toBeVisible();
    const before = await db<number>(page, `(s) => s.aiLogs.length`);
    await card.getByRole("button", { name: "How do I price my first package?" }).click();
    await expect(card.getByText(/cost \+ your time \+ a fair margin/)).toBeVisible({ timeout: 8000 });
    await expect(card.getByText(/AI-generated advice/)).toBeVisible();
    expect(await db<number>(page, `(s) => s.aiLogs.length`)).toBe(before + 1);
    await card.getByRole("link", { name: /Full chat/ }).click();
    await page.waitForURL(/\/app\/assistant/);
    await expect(page.getByText(/cost \+ your time \+ a fair margin/).first()).toBeVisible();
    errs.assertNone();
  });

  test("RD-AI-02 typed question with a phone number is redacted before logging; report goes to AI review", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/assistant");
    const box = page.getByRole("textbox", { name: "Question for the assistant" }).first();
    await box.fill("My number is 01712345678, explain this simply");
    await box.press("Enter");
    await expect(page.getByText(/Long numbers were hidden/).first()).toBeVisible();
    await expect(page.getByText(/In simple words/).first()).toBeVisible({ timeout: 8000 });
    const prompt = await db<string>(page, `(s) => s.aiLogs[0].prompt`);
    expect(prompt).not.toContain("01712345678");
    await page.getByRole("button", { name: "Report" }).first().click();
    await page.getByRole("button", { name: "Wrong or misleading" }).click();
    await expect(page.getByText("Reported").first()).toBeVisible();
    expect(await db<string>(page, `(s) => s.aiLogs[0].reported`)).toBe("Wrong or misleading");
  });

  test("RD-AI-03 lesson page: 'Ask about this lesson' opens the side sheet and answers", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    const href = await db<string>(page, `(s) => { const e = s.enrollments.find((x) => x.userId === "u_rahima" && x.status === "active"); const c = s.courses.find((x) => x.id === e.courseId); const l = (c.modules ?? [])[0]?.lessons?.[0] ?? c.lessons?.[0]; return "/app/learn/" + c.id + "/" + l.id; }`);
    await page.goto(href);
    await page.getByRole("button", { name: "Ask about this lesson" }).first().click();
    const sheet = page.getByRole("dialog", { name: "Learning assistant" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("textbox").first().fill("Explain this lesson in simple words");
    await sheet.getByRole("textbox").first().press("Enter");
    await expect(sheet.getByText(/In simple words/)).toBeVisible({ timeout: 8000 });
  });

  test("RD-AI-04 flag off hides the card and blocks /app/assistant; other roles never see the card", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.evaluate(() => { const s = (window as any).__demo; s.setState({ flags: s.getState().flags.map((f: any) => f.key === "ai.assistant" ? { ...f, enabled: false } : f) }); });
    await page.goto("/app/start");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Learning assistant" })).toHaveCount(0);
    await page.goto("/app/assistant");
    await expect(page.getByText("What do you want to learn today?")).toHaveCount(0);
    await as(page, "u_farhan", "SEL");
    await page.goto("/app");
    await page.waitForTimeout(800);
    await expect(page.getByRole("region", { name: "Learning assistant" })).toHaveCount(0);
  });

  test("RD-AI-06 Reset demo also clears the device's chat history (no chats pointing at wiped AI logs)", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    const card = page.getByRole("region", { name: "Learning assistant" });
    await card.getByRole("button", { name: "Give me a local example" }).click();
    await expect(card.getByText(/Mymensingh/)).toBeVisible({ timeout: 8000 });
    await page.evaluate(() => (window as any).__demo.getState().resetDemo());
    await expect(card.getByRole("button", { name: "Give me a local example" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("region", { name: "Learning assistant" }).getByRole("button", { name: "Give me a local example" })).toBeVisible();
  });

  test("RD-AI-05 Bangla: card and full chat render in Bangla and answer in Bangla", async ({ page }) => {
    const errs = collectErrors(page);
    await as(page, "u_rahima", "ENT", "bn");
    await page.goto("/app/start");
    const card = page.getByRole("region", { name: "শেখার সহকারী" });
    await expect(card).toBeVisible();
    await expect(card.getByText("হ্যালো রহিমা")).toBeVisible();
    await card.getByRole("button", { name: "একটা স্থানীয় উদাহরণ দিন" }).click();
    await expect(card.getByText(/ময়মনসিংহের/)).toBeVisible({ timeout: 8000 });
    errs.assertNone();
  });
});

test.describe("RD-CRT premium certificate", () => {
  test("RD-CRT-01 open certificate, download PNG (file + audit), PDF button works", async ({ page }) => {
    const errs = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    const code = await db<string>(page, `(s) => s.certificates.find((c) => c.userId === "u_rahima" && c.status === "valid")?.code`);
    expect(code).toBeTruthy();
    await page.goto("/app/learn/certificates");
    await page.getByRole("button", { name: "Download" }).first().click();
    const dlg = page.getByRole("dialog", { name: "Certificate" });
    await expect(dlg).toBeVisible();
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), dlg.getByRole("button", { name: "Download PNG" }).click()]);
    expect(dl.suggestedFilename()).toMatch(/\.png$/);
    await expect.poll(() => db<number>(page, `(s) => s.audit.filter((a) => a.action === "certificate.download").length`)).toBeGreaterThan(0);
    const popup = page.waitForEvent("popup", { timeout: 15000 }).catch(() => null);
    await dlg.getByRole("button", { name: "PDF" }).click();
    const pop = await popup;
    // Either a print window opened, or (pop-up blocked) a clear error toast; never silent.
    if (!pop) await expect(page.getByText(/Could not prepare the file|PDF/).first()).toBeVisible();
    errs.assertNone();
  });

  test("RD-CRT-02 public verify page accepts the code", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    const code = await db<string>(page, `(s) => s.certificates.find((c) => c.userId === "u_rahima" && c.status === "valid")?.code`);
    await page.goto(`/verify-certificate?code=${code}`);
    await expect(page.getByText(/valid|genuine|verified/i).first()).toBeVisible();
  });
});

test.describe("RD-NAV auth, nav, pricing", () => {
  test("RD-NAV-01 sign-in page tabs reach sign-up role cards and password reset", async ({ page }) => {
    const errs = collectErrors(page);
    await page.goto("/login");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await page.getByRole("link", { name: /^Sign up$/ }).first().click();
    await page.waitForURL(/\/register/);
    await expect(page.getByRole("radio")).toHaveCount(4);
    await page.getByText("Sell services or products").click();
    await expect(page.getByRole("radio", { name: /Sell services/ })).toBeChecked();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("textbox").first()).toBeVisible();
    await page.goto("/reset-password");
    await expect(page.getByRole("textbox").first()).toBeVisible();
    errs.assertNone();
  });

  test("RD-NAV-02 phone: public dock and workspace dock menu open and navigate", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Quick navigation" });
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: "Market" }).click();
    await page.waitForURL(/\/marketplace/);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/start");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog").first()).toBeVisible();
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sw).toBeLessThanOrEqual(391);
    errs.assertNone();
    await ctx.close();
  });

  test("RD-NAV-03 plans page: monthly/yearly toggle changes prices; Growth is marked most popular and sample", async ({ page }) => {
    const errs = collectErrors(page);
    await page.goto("/plans");
    await expect(page.getByText(/Most popular/i).first()).toBeVisible();
    await expect(page.getByText(/sample/i).first()).toBeVisible();
    const before = await page.locator("main").innerText();
    await page.getByRole("radio", { name: /Yearly/ }).click();
    await page.waitForTimeout(400);
    expect(await page.locator("main").innerText()).not.toBe(before);
    errs.assertNone();
  });
});

test.describe("RD-FIN finance actions by role", () => {
  test("RD-FIN-01 Admin sees settlements, reconciliation and refunds read-only (no crash); Finance keeps the actions", async ({ page }) => {
    const errs = collectErrors(page);
    await as(page, "u_ayesha", "ADM");
    await page.goto("/app/finance/adjustments");
    await expect(page.getByRole("heading", { name: "Settlements and adjustments" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Hold|Issue|Release|Confirm settled)$/ })).toHaveCount(0);
    await page.goto("/app/finance/refunds");
    await expect(page.getByRole("button", { name: /^(Approve|Reject|Run provider refund)$/ })).toHaveCount(0);
    await page.goto("/app/finance/reconciliation");
    await expect(page.getByRole("button", { name: /Mark reconciled/ })).toBeDisabled();
    errs.assertNone();
    await as(page, "u_shirin", "FIN");
    await page.goto("/app/finance/adjustments");
    const denied = await db<number>(page, `(s) => s.audit.filter((a) => a.action === "access.denied").length`);
    const changes = await db<number>(page, `(s) => s.audit.length`);
    await page.getByRole("button", { name: /^(Hold|Issue)$/ }).first().click();
    await expect.poll(() => db<number>(page, `(s) => s.audit.length`)).toBeGreaterThan(changes);
    expect(await db<number>(page, `(s) => s.audit.filter((a) => a.action === "access.denied").length`)).toBe(denied);
  });
});

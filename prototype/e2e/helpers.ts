/* eslint-disable @typescript-eslint/no-explicit-any */
import { expect, type Page } from "@playwright/test";

/** Start from fresh seed data, then sign in as a persona with a given role (bypasses the login form, which has its own test). */
export async function as(page: Page, userId: string, role: string, lang: "en" | "bn" = "en", orgId?: string) {
  await page.goto("/");
  await page.waitForFunction(() => !!(window as unknown as { __demo?: unknown }).__demo);
  await page.evaluate(() => (window as any).__demo.getState().resetDemo());
  await setSession(page, userId, role, lang, orgId);
}

async function setSession(page: Page, userId: string, role: string, lang?: string, orgId?: string) {
  await page.evaluate(([u, r, l, o]) => {
    const store = (window as any).__demo;
    const s = store.getState();
    const ms = s.memberships.filter((m: { userId: string }) => m.userId === u);
    const m = ms.find((x: { roles: string[] }) => x.roles.includes(r)) || ms[0];
    store.setState({ session: { userId: u, role: r, orgId: o || (m ? m.orgId : null), mfaVerified: true, signedInAt: new Date().toISOString() }, ...(l ? { lang: l } : {}) });
  }, [userId, role, lang, orgId] as const);
}

/** Switch persona without clearing data (keeps state from earlier steps). */
export async function switchTo(page: Page, userId: string, role: string) {
  await setSession(page, userId, role);
}

export async function db<T = unknown>(page: Page, fn: string): Promise<T> {
  await page.waitForFunction(() => !!(window as unknown as { __demo?: unknown }).__demo);
  return page.evaluate((f) => new Function("s", `return (${f})(s)`)((window as any).__demo.getState()), fn) as Promise<T>;
}

export function collectErrors(page: Page) {
  const errors: string[] = [];
  // Cover photos come from the Unsplash CDN, which the test container may not reach; serve a stand-in image.
  void page.context().route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#9bb"/></svg>' }));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return { assertNone: () => expect(errors, errors.join("\n")).toEqual([]) };
}

/** The payment simulator: choose a method, continue, then pick the provider outcome. */
export async function simulatePay(page: Page, outcome: "Approve payment" | "Simulate failure" | "Cancel at provider" = "Approve payment") {
  await page.getByRole("button", { name: /Continue to/ }).click();
  await page.getByRole("button", { name: outcome }).first().click();
}

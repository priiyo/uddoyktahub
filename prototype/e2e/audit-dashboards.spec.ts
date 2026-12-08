/* Functional audit, phase 4: every one of the 20 SRS Appendix F dashboards, opened by every role that owns it. */
import { expect, test } from "@playwright/test";
import { as, collectErrors, db } from "./helpers";

export const PERSONA: Record<string, [string, string]> = { ENT: ["u_rahima", "o_rahima"], SEL: ["u_farhan", "o_farhan"], BUY: ["u_sadia", "o_meghna"], SME: ["u_karim", "o_karim"], TRN: ["u_tanvir", "o_padma"], INS: ["u_nusrat", "o_sonar"], OPS: ["u_arif", "o_platform"], FIN: ["u_shirin", "o_platform"], SUP: ["u_mahmud", "o_platform"], ADM: ["u_ayesha", "o_platform"], AUD: ["u_jamal", "o_platform"] };
const DASH: [string, string, string, string[]][] = [
  ["D01", "Super Admin", "/app/admin", ["ADM"]],
  ["D02", "Operations & Governance", "/app/ops", ["OPS", "ADM"]],
  ["D03", "Institution / Programme", "/app/institution", ["INS"]],
  ["D04", "Trainer / Mentor", "/app/train", ["TRN"]],
  ["D05", "Learner / Student", "/app/learn/dashboard", ["ENT"]],
  ["D06", "Entrepreneur", "/app/start", ["ENT"]],
  ["D07", "Freelancer", "/app/sell/freelancer", ["SEL"]],
  ["D08", "SME / Business Owner", "/app/sme", ["SME"]],
  ["D09", "Business Studio", "/app/studio/dashboard", ["ENT", "SME"]],
  ["D10", "Marketplace / Seller", "/app/sell", ["SEL"]],
  ["D11", "Buyer / Corporate", "/app/buy", ["BUY", "SME", "INS", "ENT"]],
  ["D12", "Incubation & Accelerator", "/app/incubation/dashboard", ["ENT", "INS"]],
  ["D13", "Payment & Finance", "/app/finance", ["FIN", "ADM", "AUD"]],
  ["D14", "Customer Support", "/app/support/dashboard", ["SUP", "ADM"]],
  ["D15", "Analytics & Impact", "/app/analytics/impact", ["ADM", "OPS", "INS", "AUD"]],
  ["D16", "Content & Knowledge", "/app/content", ["ADM", "TRN"]],
  ["D17", "Marketing & Engagement", "/app/admin/marketing/dashboard", ["ADM"]],
  ["D18", "API & Integration Monitoring", "/app/admin/integrations/dashboard", ["ADM"]],
  ["D19", "Security & Audit", "/app/audit", ["AUD", "ADM"]],
  ["D20", "System & DevOps", "/app/admin/devops/dashboard", ["ADM"]],
];
const ALL = Object.keys(PERSONA);
/** Dashboards each role owns in its sidebar (lib/rbac ROLES[].dashboards + nav). Other allowed roles may open the page but it is not their home. */
const OWNS: Record<string, string[]> = { ENT: ["D06", "D05", "D09", "D12"], TRN: ["D04", "D16"], INS: ["D03", "D15", "D12"], SME: ["D08", "D09"], SEL: ["D10", "D07"], BUY: ["D11"], OPS: ["D02", "D15"], FIN: ["D13"], SUP: ["D14"], ADM: ["D01", "D02", "D13", "D15", "D16", "D17", "D18", "D19", "D20"], AUD: ["D19", "D15"] };

for (const [id, name, path, roles] of DASH) {
  test.describe(`${id} ${name}`, () => {
    for (const role of roles) {
      test(`DASH-${id}-${role} loads with title, user, navigation, no errors, no overflow at 360px, Bangla`, async ({ page }) => {
        const e = collectErrors(page);
        const [u, o] = PERSONA[role];
        await as(page, u, role, "en", o);
        await page.goto(path);
        const main = page.locator("main");
        await expect(main).toBeVisible();
        await expect(main).not.toContainText("This area isn't part of your current workspace");
        await expect(main).not.toContainText(/could not be found|Application error/);
        expect(await db(page, `(s) => s.session.role`)).toBe(role);
        const h1 = main.locator("h1").first();
        await expect(h1).toBeVisible();
        const titleEn = (await h1.innerText()).trim();
        expect(titleEn.length).toBeGreaterThan(2);
        const userName = await db<string>(page, `(s) => s.users.find((x) => x.id === "${u}").name`);
        await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
        await expect(page.locator("header")).toContainText(userName.split(" ")[0]);
        // sidebar marks a nav entry for the current section as active
        if (OWNS[role].includes(id)) expect(await page.locator("aside a[aria-current='page']").count()).toBeGreaterThan(0);
        // body text is not trivially empty: cards/widgets render
        expect((await main.innerText()).length).toBeGreaterThan(200);
        // Bangla
        const textEn = await main.innerText();
        await page.evaluate(() => (window as any).__demo.getState().setLang("bn"));
        await expect.poll(async () => { const t = await main.innerText(); return (t.match(/[\u0980-\u09FF]/g) || []).length > 40 && t !== textEn; }).toBe(true);
        await page.evaluate(() => (window as any).__demo.getState().setLang("en"));
        // 360px layout
        await page.setViewportSize({ width: 360, height: 760 });
        await page.waitForTimeout(400);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "horizontal overflow at 360px").toBeLessThanOrEqual(1);
        await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
        e.assertNone();
      });
    }
    const denied = ALL.filter((r) => !roles.includes(r));
    test(`DASH-${id}-DENY other roles cannot open it (${denied.join(",")})`, async ({ page }) => {
      for (const role of denied) {
        const [u, o] = PERSONA[role];
        await as(page, u, role, "en", o);
        await page.goto(path);
        await page.waitForTimeout(600);
        const nowRole = await db<string>(page, `(s) => s.session.role`);
        const txt = await page.locator("main").innerText();
        // Either blocked, or (by design) auto-switched to a workspace of the same user that is allowed to open it.
        const ok = /isn't part of your current workspace/.test(txt) || (nowRole !== role && roles.includes(nowRole));
        expect(ok, `${role} opening ${path}: role now ${nowRole}`).toBe(true);
      }
    });
  });
}

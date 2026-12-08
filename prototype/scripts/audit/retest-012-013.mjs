// Retest for BUG-012 (support console keeps the acted-on ticket selected) and BUG-013 (payment rows link only for payer/finance/admin/auditor).
import { chromium } from "@playwright/test";
const B = process.env.BASE_URL || "http://localhost:3000";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const as = async (u, r) => { await p.evaluate(([u, r]) => { const s = window.__demo.getState(); const m = s.memberships.find((x) => x.userId === u && x.roles.includes(r)); window.__demo.setState({ session: { userId: u, role: r, orgId: m ? m.orgId : null, mfaVerified: true } }); }, [u, r]); };
await p.goto(B + "/");
const out = [];
// BUG-012
await as("u_mahmud", "SUP");
await p.goto(B + "/app/support/console", { waitUntil: "networkidle" });
await p.getByRole("tab", { name: /Open/ }).first().click().catch(() => {});
const rows = p.locator("ul.space-y-2 > li > button");
const n = await rows.count();
if (n < 2) out.push("BUG-012 SKIP: fewer than 2 tickets");
else {
  await rows.nth(1).click();
  const subj = (await rows.nth(1).locator("p").first().textContent()).trim();
  await p.getByRole("combobox").nth(1).selectOption("urgent");
  await p.waitForTimeout(400);
  const selected = await p.locator("ul.space-y-2 > li > button.border-brand-500 p").first().textContent();
  out.push((selected.trim() === subj ? "BUG-012 PASS" : "BUG-012 FAIL") + `: acted on "${subj}", selected after = "${selected.trim()}"`);
}
// BUG-013: seller sees payment rows as plain text, buyer (payer) sees links
const ord = await p.evaluate(() => { const s = window.__demo.getState(); const pay = s.payments.find((x) => x.orderId); const o = s.orders.find((x) => x.id === pay.orderId); return { id: o.id, seller: o.sellerId, payer: pay.payerId }; });
const roleOf = async (u) => p.evaluate((u) => window.__demo.getState().memberships.find((m) => m.userId === u).roles, u);
await as(ord.seller, (await roleOf(ord.seller)).includes("SEL") ? "SEL" : (await roleOf(ord.seller))[0]);
await p.goto(B + "/app/orders/" + ord.id, { waitUntil: "networkidle" });
const sellerLinks = await p.locator("a[href^='/app/payments/']").count();
const payerRoles = await roleOf(ord.payer);
await as(ord.payer, payerRoles.includes("BUY") ? "BUY" : payerRoles.includes("SME") ? "SME" : payerRoles[0]);
await p.goto(B + "/app/orders/" + ord.id, { waitUntil: "networkidle" });
const payerLinks = await p.locator("a[href^='/app/payments/']").count();
out.push((sellerLinks === 0 && payerLinks > 0 ? "BUG-013 PASS" : "BUG-013 FAIL") + `: order ${ord.id} seller links=${sellerLinks}, payer links=${payerLinks}`);
console.log(out.join("\n"));
await b.close();

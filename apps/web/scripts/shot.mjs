// Dev helper: node scripts/shot.mjs <path> <out.png> [width] [userId] [role] [lang]
import { chromium } from "@playwright/test";
const [, , path = "/", out = "/tmp/shots/a.png", width = "1440", userId, role, lang = "en", orgId] = process.argv;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.route(/images\.unsplash\.com/, (r) => r.abort());
await page.goto("http://localhost:3000/");
await page.waitForTimeout(800);
if (userId) {
  await page.evaluate(([u, r, l, o]) => {
    const raw = localStorage.getItem("uddoyktahub-demo-v1");
    const s = raw ? JSON.parse(raw) : { state: {}, version: 1 };
    const ms = (s.state.memberships || []).filter((m) => m.userId === u);
    const m = ms.find((x) => x.roles.includes(r)) || ms[0];
    s.state.session = { userId: u, role: r, orgId: o || (m ? m.orgId : null), mfaVerified: true };
    s.state.lang = l;
    localStorage.setItem("uddoyktahub-demo-v1", JSON.stringify(s));
  }, [userId, role, lang, orgId]);
}
await page.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: out, fullPage: true });
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no console errors");
await browser.close();

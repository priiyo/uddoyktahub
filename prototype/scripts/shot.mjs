// Dev helper: node scripts-shot.mjs <path> <out.png> [width] [userId] [role] [lang]
import { chromium } from "@playwright/test";
const [, , path = "/", out = "/tmp/shots/a.png", width = "1440", userId, role, lang = "en"] = process.argv;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://localhost:3000/");
if (userId) {
  await page.evaluate(([u, r, l]) => {
    const raw = localStorage.getItem("uddoyktahub-demo-v1");
    const s = raw ? JSON.parse(raw) : { state: {}, version: 1 };
    s.state.session = { userId: u, role: r, orgId: null, mfaVerified: true };
    s.state.lang = l;
    localStorage.setItem("uddoyktahub-demo-v1", JSON.stringify(s));
  }, [userId, role, lang]);
}
await page.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: out, fullPage: true });
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no console errors");
await browser.close();

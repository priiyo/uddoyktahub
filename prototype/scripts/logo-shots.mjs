// Dev helper: header/logo crops for the F1 logo check. node scripts/logo-shots.mjs <outDir>
import { chromium } from "@playwright/test";
const out = process.argv[2] || "/tmp/logo";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
async function shot(path, w, name, { user, role, clipH = 90, full = false, scale = 2 } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: scale });
  await p.route(/images\.unsplash\.com/, (r) => r.abort());
  await p.goto("http://localhost:3000/");
  if (user) await p.evaluate(([u, r]) => { const s = JSON.parse(localStorage.getItem("uddoyktahub-demo-v1") || '{"state":{},"version":1}'); const m = (s.state.memberships || []).find((x) => x.userId === u && x.roles.includes(r)); s.state.session = { userId: u, role: r, orgId: m ? m.orgId : null, mfaVerified: true }; localStorage.setItem("uddoyktahub-demo-v1", JSON.stringify(s)); }, [user, role]);
  await p.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.screenshot({ path: `${out}/${name}.png`, ...(full ? {} : { clip: { x: 0, y: 0, width: w, height: clipH } }) });
  console.log(name, "overflow", ov);
  await p.close();
}
await shot("/", 1440, "home-desktop", { clipH: 110 });
await shot("/", 360, "home-360", { clipH: 80 });
await shot("/", 360, "home-360-full", { full: true, scale: 1 });
await shot("/login", 1440, "login-desktop", { clipH: 800, scale: 1 });
await shot("/login", 360, "login-360", { clipH: 200 });
await shot("/plans", 1440, "plans-desktop", { clipH: 110 });
await shot("/app", 1440, "app-desktop", { user: process.env.U, role: process.env.R, clipH: 120 });
await shot("/app", 360, "app-360", { user: process.env.U, role: process.env.R, clipH: 80 });
await b.close();

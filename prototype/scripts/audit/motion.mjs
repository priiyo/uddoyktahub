// Phase 9: with prefers-reduced-motion: reduce, list animations that still loop forever on key pages; also count them with motion allowed.
// Usage: node scripts/audit/motion.mjs [baseUrl]
import { chromium } from "@playwright/test";
const base = process.argv[2] || "http://localhost:3000";
const PAGES = [["/", null], ["/login", null], ["/marketplace", null], ["/programmes", null], ["/institutions", null], ["/pricing", null], ["/help", null],
  ["/app/start", ["u_rahima", "ENT"]], ["/app/learn", ["u_rahima", "ENT"]], ["/app/studio/dashboard", ["u_rahima", "ENT"]], ["/app/sell", ["u_farhan", "SEL"]],
  ["/app/buy", ["u_sadia", "BUY"]], ["/app/institution", ["u_nusrat", "INS"]], ["/app/train", ["u_tanvir", "TRN"]], ["/app/finance", ["u_shirin", "FIN"]], ["/app/admin", ["u_ayesha", "ADM"]]];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const out = [];
for (const reduce of [false, true]) {
  const ctx = await b.newContext({ reducedMotion: reduce ? "reduce" : "no-preference", viewport: { width: 1280, height: 900 } });
  await ctx.route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" }));
  const p = await ctx.newPage();
  await p.goto(base + "/"); await p.waitForFunction(() => !!window.__demo);
  await p.evaluate(() => window.__demo.getState().resetDemo());
  for (const [path, who] of PAGES) {
    await p.evaluate((w) => { const st = window.__demo; if (!w) { st.setState({ session: { userId: null, role: null, orgId: null, mfaVerified: false } }); return; } const m = st.getState().memberships.find((x) => x.userId === w[0] && x.roles.includes(w[1])); st.setState({ session: { userId: w[0], role: w[1], orgId: m?.orgId ?? null, mfaVerified: true, signedInAt: new Date().toISOString() } }); }, who);
    await p.goto(base + path, { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const anims = document.getAnimations().filter((a) => a.playState === "running");
      const infinite = anims.filter((a) => a.effect?.getTiming().iterations === Infinity);
      const names = [...new Set(infinite.map((a) => a.animationName || a.constructor.name + ":" + (a.effect?.target?.className?.toString?.() || "").split(" ").slice(0, 2).join(".")))].slice(0, 6);
      return { running: anims.length, infinite: infinite.length, names };
    });
    out.push({ reduce, path, ...r });
  }
  await ctx.close();
}
console.log(JSON.stringify(out));
await b.close();

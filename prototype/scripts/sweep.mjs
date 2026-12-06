// QA sweep: visits every static route as a suitable persona at a given width, reports console errors and horizontal overflow.
// Run: node scripts/sweep.mjs [width] [lang]  (needs dev server on :3000)
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const [, , width = "360", lang = "en"] = process.argv;
const all = JSON.parse(readFileSync("src/data/trace/routes.json", "utf8"));
const routes = all.filter((r) => !r.includes("["));
// Dynamic routes: visited with the first concrete link found while crawling the static pages.
const dynamic = all.filter((r) => r.includes("[")).map((r) => ({ r, re: new RegExp("^" + r.replace(/\[[^\]]+\]/g, "[^/?#]+") + "$") }));
const found = new Map();
const PERSONA = [
  ["/app/admin", "u_ayesha", "ADM"], ["/app/audit", "u_jamal", "AUD"], ["/app/ops", "u_arif", "OPS"], ["/app/finance", "u_shirin", "FIN"],
  ["/app/support/console", "u_mahmud", "SUP"], ["/app/support/dashboard", "u_mahmud", "SUP"], ["/app/train", "u_tanvir", "TRN"], ["/app/mentoring", "u_tanvir", "TRN"],
  ["/app/content", "u_tanvir", "TRN"], ["/app/institution", "u_nusrat", "INS"], ["/app/org", "u_nusrat", "INS"], ["/app/analytics", "u_ayesha", "ADM"],
  ["/app/sme", "u_karim", "SME"], ["/app/studio/sme-readiness", "u_karim", "SME"], ["/app/sell", "u_farhan", "SEL"], ["/app/buy", "u_sadia", "BUY"],
  ["/app/checkout", "u_sadia", "BUY"], ["/app/billing", "u_rahima", "BUY"], ["/app/payments", "u_sadia", "BUY"], ["/app/incubation/dashboard", "u_nusrat", "INS"],
  ["/app", "u_rahima", "ENT"],
];
const who = (r) => PERSONA.filter(([p]) => r === p || r.startsWith(p + "/")).sort((a, b) => b[0].length - a[0].length)[0];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await browser.newContext({ viewport: { width: Number(width), height: 800 } });
const page = await ctx.newPage();
// The CI container cannot reach the Unsplash CDN; serve a stand-in image so layout is checked with real <img> sizes.
await ctx.route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="100%" height="100%" fill="#9bb"/></svg>' }));
let errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.goto("http://localhost:3000/");
const issues = [];
const queue = routes.map((r) => ({ r, p: r.startsWith("/app") ? who(r) : null }));
for (let qi = 0; qi < queue.length; qi++) {
  const { r, p } = queue[qi];
  await page.evaluate(([u, role, l]) => {
    const w = window; if (!w.__demo) return;
    const st = w.__demo.getState();
    const m = st.memberships.find((x) => x.userId === u && x.roles.includes(role));
    w.__demo.setState({ lang: l, session: u ? { userId: u, role, orgId: m ? m.orgId : null, mfaVerified: true } : { userId: null, role: null, orgId: null, mfaVerified: false } });
  }, [p?.[1] ?? null, p?.[2] ?? null, lang]);
  errors = [];
  try { await page.goto("http://localhost:3000" + r, { waitUntil: "networkidle", timeout: 30000 }); } catch { issues.push(`${r}: timeout`); continue; }
  await page.waitForTimeout(500);
  const o = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const offenders = [];
    document.querySelectorAll("body *").forEach((el) => { const b = el.getBoundingClientRect(); if (b.right > vw + 1 && b.width > 0 && getComputedStyle(el).position !== "fixed" && !el.closest("[data-scroll-x], .overflow-x-auto, .overflow-auto, .overflow-hidden")) offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")}`); });
    return { sw: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 3), denied: /Access rules follow the PROPOSED permission matrix|প্রবেশাধিকার প্রস্তাবিত/.test(document.body.innerText) };
  });
  const links = await page.evaluate(() => Array.from(document.querySelectorAll("a[href^='/']")).map((a) => a.getAttribute("href").split(/[?#]/)[0]));
  for (const l of links) for (const d of dynamic) if (!found.has(d.r) && d.re.test(l)) { found.set(d.r, l); queue.push({ r: l, p }); }
  if (o.sw > o.vw + 1) issues.push(`${r} [${p?.[2] ?? "public"}]: overflow ${o.sw}>${o.vw} ${o.offenders.join(" | ")}`);
  if (o.denied) issues.push(`${r} [${p?.[2]}]: access denied`);
  if (errors.length) issues.push(`${r}: console ${errors.join(" || ")}`);
}
console.log(`Dynamic routes not reached by crawling: ${dynamic.filter((d) => !found.has(d.r)).map((d) => d.r).join(", ") || "none"}`);
console.log(`${queue.length} pages checked at ${width}px (${lang})`);
console.log(issues.length ? issues.join("\n") : "no issues");
await browser.close();

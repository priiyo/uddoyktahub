// Bangla/English text clipping check: finds text elements whose glyphs are cut by an overflow-hidden/clip ancestor
// or by their own box (scrollHeight > clientHeight with overflow hidden), on every static route.
// Usage: node scripts/audit/clip.mjs <width> <en|bn>   (server on :3000)
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const [, , width = "360", lang = "bn"] = process.argv;
const routes = JSON.parse(readFileSync("src/data/trace/routes.json", "utf8")).filter((r) => !r.includes("["));
const PERSONA = [["/app/admin", "u_ayesha", "ADM"], ["/app/audit", "u_jamal", "AUD"], ["/app/ops", "u_arif", "OPS"], ["/app/finance", "u_shirin", "FIN"], ["/app/support", "u_mahmud", "SUP"], ["/app/train", "u_tanvir", "TRN"], ["/app/mentoring", "u_tanvir", "TRN"], ["/app/content", "u_tanvir", "TRN"], ["/app/institution", "u_nusrat", "INS"], ["/app/org", "u_nusrat", "INS"], ["/app/analytics", "u_ayesha", "ADM"], ["/app/sme", "u_karim", "SME"], ["/app/sell", "u_farhan", "SEL"], ["/app/buy", "u_sadia", "BUY"], ["/app/checkout", "u_sadia", "BUY"], ["/app/payments", "u_sadia", "BUY"], ["/app/incubation/dashboard", "u_nusrat", "INS"], ["/app", "u_rahima", "ENT"]];
const who = (r) => PERSONA.filter(([p]) => r === p || r.startsWith(p + "/")).sort((a, b) => b[0].length - a[0].length)[0];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await b.newContext({ viewport: { width: Number(width), height: 800 }, reducedMotion: "reduce" });
await ctx.route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>' }));
const p = await ctx.newPage();
await p.goto("http://localhost:3000/");
const out = [];
for (const r of routes) {
  const per = r.startsWith("/app") ? who(r) : null;
  await p.evaluate(([u, role, l]) => { const w = window; if (!w.__demo) return; const st = w.__demo.getState(); const m = st.memberships.find((x) => x.userId === u && x.roles.includes(role)); w.__demo.setState({ lang: l, session: u ? { userId: u, role, orgId: m ? m.orgId : null, mfaVerified: true, signedInAt: new Date().toISOString() } : { userId: null, role: null, orgId: null, mfaVerified: false } }); }, [per?.[1] ?? null, per?.[2] ?? null, lang]);
  await p.goto("http://localhost:3000" + r, { waitUntil: "networkidle" }).catch(() => {});
  await p.waitForTimeout(600);
  const bad = await p.evaluate(() => {
    const res = [];
    const els = document.querySelectorAll("h1,h2,h3,h4,p,span,a,button,label,td,th,li,dt,dd");
    for (const el of els) {
      const t = (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) ? el.textContent.trim() : "";
      if (!t) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
      const rb = el.getBoundingClientRect();
      if (!rb.width || !rb.height) continue;
      // own vertical clipping (line-clamp / truncate are intentional: skip ellipsis and line-clamp)
      if (cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none") continue;
      if ((cs.overflowY === "hidden" || cs.overflowY === "clip") && el.scrollHeight > el.clientHeight + 2) res.push(`${el.tagName} own-y ${el.scrollHeight}>${el.clientHeight} "${t.slice(0, 40)}"`);
      // text wider than its own box with hidden x overflow (not ellipsis)
      if ((cs.overflowX === "hidden" || cs.overflowX === "clip") && el.scrollWidth > el.clientWidth + 2 && cs.whiteSpace !== "normal") res.push(`${el.tagName} own-x "${t.slice(0, 40)}"`);
      // descenders/ascenders cut: line-height too tight for Bangla inside an overflow-hidden parent
      const par = el.parentElement;
      if (par) { const ps = getComputedStyle(par); if ((ps.overflow === "hidden" || ps.overflowY === "hidden") && ps.webkitLineClamp === "none" && ps.textOverflow !== "ellipsis") { const pb = par.getBoundingClientRect(); if (rb.top < pb.top - 1 || rb.bottom > pb.bottom + 1) { if (rb.bottom > pb.top && rb.top < pb.bottom) res.push(`${el.tagName} cut-by-parent ${Math.round(rb.top - pb.top)}/${Math.round(pb.bottom - rb.bottom)} "${t.slice(0, 40)}"`); } } }
    }
    return [...new Set(res)].slice(0, 6);
  });
  if (bad.length) out.push(`${r}\n   ${bad.join("\n   ")}`);
}
console.log(`${routes.length} pages, ${width}px ${lang}`);
console.log(out.length ? out.join("\n") : "no clipping");
await b.close();

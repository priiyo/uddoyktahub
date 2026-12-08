// Interaction crawler for the functional audit.
// For each persona: visit every route the persona can open (static routes + one instance of each dynamic route found via links),
// then exercise every interactive element on the page one at a time from a reloaded page, recording whether it responded.
// Usage: node scripts/audit/crawl.mjs <ROLE[,ROLE]> [outDir] [maxPerPage]
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const [, , only = "", outDir = "/tmp/audit", maxPer = "70"] = process.argv;
mkdirSync(outDir, { recursive: true });
const PERSONAS = [["VIS", null, null], ["ENT", "u_rahima", "o_rahima"], ["SEL", "u_farhan", "o_farhan"], ["BUY", "u_sadia", "o_meghna"], ["SME", "u_karim", "o_karim"], ["TRN", "u_tanvir", "o_padma"], ["INS", "u_nusrat", "o_sonar"], ["OPS", "u_arif", "o_platform"], ["FIN", "u_shirin", "o_platform"], ["SUP", "u_mahmud", "o_platform"], ["ADM", "u_ayesha", "o_platform"], ["AUD", "u_jamal", "o_platform"]];
const all = JSON.parse(readFileSync("src/data/trace/routes.json", "utf8"));
const statics = all.filter((r) => !r.includes("["));
const dyn = all.filter((r) => r.includes("[")).map((r) => ({ r, re: new RegExp("^" + r.replace(/\[[^\]]+\]/g, "[^/?#]+") + "$") }));
const patternOf = (p) => (dyn.find((d) => d.re.test(p)) || {}).r || p;
const BAD = [[/This area isn't part of your current workspace/, "ACCESS-DENIED"], [/could not be found|404/i, "NOT-FOUND"], [/Application error|Something went wrong/i, "APP-ERROR"]];
const SKIP_TEXT = /^(Sign out|সাইন আউট|Reset demo|ডেমো রিসেট)/i;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });

async function prep(ctx) {
  await ctx.route("https://images.unsplash.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>' }));
}
async function reset(p, role, userId, orgId) {
  await p.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => !!window.__demo, null, { timeout: 20000 });
  await p.evaluate(([u, r, o]) => {
    const s = window.__demo.getState(); s.resetDemo();
    window.__demo.setState({ lang: "en", session: u ? { userId: u, role: r, orgId: o, mfaVerified: true, signedInAt: new Date().toISOString() } : { userId: null, role: null, orgId: null, mfaVerified: false } });
  }, [userId, role, orgId]);
}
const sessRole = (p) => p.evaluate(() => window.__demo?.getState().session.role ?? null).catch(() => null);
async function settle(p, ms = 450) { await p.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(ms); }

// Candidate list: stable descriptors for interactive elements inside <main> (plus header/aside on the persona's first page).
const CANDS = `(scope) => {
  const roots = scope === 'all' ? [document.body] : [document.querySelector('main') || document.body];
  const sel = 'button, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=menuitem], [role=combobox], summary, select, input:not([type=hidden]), textarea, a[href]';
  const out = []; const seen = {};
  for (const root of roots) for (const el of root.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.closest('[aria-hidden=true]')) continue;
    const tag = el.tagName.toLowerCase(); const type = el.getAttribute('type') || '';
    const label = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.getAttribute('name') || el.getAttribute('title') || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 70);
    const href = tag === 'a' ? el.getAttribute('href') : null;
    const key = tag + '|' + type + '|' + label + '|' + (href || '');
    seen[key] = (seen[key] || 0) + 1;
    out.push({ tag, type, role: el.getAttribute('role') || '', label, href, key, nth: seen[key] - 1, disabled: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'), inForm: !!el.closest('form') });
  }
  return out;
}`;
const FIND = `([scope, key, nth]) => {
  const roots = scope === 'all' ? [document.body] : [document.querySelector('main') || document.body];
  const sel = 'button, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=menuitem], [role=combobox], summary, select, input:not([type=hidden]), textarea, a[href]';
  let i = 0;
  for (const root of roots) for (const el of root.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.closest('[aria-hidden=true]')) continue;
    const tag = el.tagName.toLowerCase(); const type = el.getAttribute('type') || '';
    const label = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.getAttribute('name') || el.getAttribute('title') || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 70);
    const href = tag === 'a' ? el.getAttribute('href') : null;
    if (tag + '|' + type + '|' + label + '|' + (href || '') === key) { if (i === nth) { el.setAttribute('data-audit-target', '1'); return true; } i++; }
  }
  return false;
}`;
const SNAP = `() => ({ url: location.pathname + location.search, text: document.body.innerText.length + ':' + [...document.body.innerText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7), html: document.body.innerHTML.length, dialogs: document.querySelectorAll('[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[data-state=open]').length, store: JSON.stringify(window.__demo ? (({session, lang, ...rest}) => Object.keys(rest).map(k => Array.isArray(rest[k]) ? rest[k].length + JSON.stringify(rest[k]).length : 0).join(','))(window.__demo.getState()) : '') + JSON.stringify(window.__demo?.getState().session || {}) + (window.__demo?.getState().lang||'') })`;

for (const [role, userId, orgId] of PERSONAS) {
  if (only && !only.split(",").includes(role)) continue;
  const results = []; const pages = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await prep(ctx);
  const p = await ctx.newPage();
  let errs = [];
  p.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 200)));
  p.on("console", (m) => { if (m.type() === "error" && !/images\.unsplash|favicon|Failed to load resource/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  p.on("dialog", (d) => d.dismiss().catch(() => {}));
  const queue = statics.filter((r) => (role === "VIS" ? !r.startsWith("/app") : r.startsWith("/app") && r !== "/app/coverage")).map((r) => ({ path: r, from: "routes.json" }));
  const visitedPattern = new Set(queue.map((q) => q.path));
  let first = true;
  for (let qi = 0; qi < queue.length; qi++) {
    const { path, from } = queue[qi];
    await reset(p, role, userId, orgId); errs = [];
    try { await p.goto(BASE + path, { waitUntil: "networkidle", timeout: 30000 }); } catch { pages.push({ role, path, from, status: "TIMEOUT" }); continue; }
    await settle(p, 700);
    const mainTxt = await p.locator("main").innerText().catch(() => "") || await p.locator("body").innerText().catch(() => "");
    const nowRole = await sessRole(p);
    const bad = BAD.find(([re]) => re.test(mainTxt));
    let status = "OPEN";
    if (role !== "VIS" && nowRole !== role) status = "SWITCHED-TO-" + nowRole;
    else if (bad) status = bad[1];
    else if (mainTxt.trim().length < 40) status = "EMPTY";
    const loadErrs = [...errs];
    pages.push({ role, path, pattern: patternOf(path), from, status, finalUrl: new URL(p.url()).pathname, errors: loadErrs });
    // discover dynamic routes and other internal links
    const links = [...new Set(await p.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href").split("#")[0].split("?")[0])))];
    for (const h of links) { const pat = patternOf(h); if (pat !== h && !visitedPattern.has(pat) && (role === "VIS" ? !h.startsWith("/app") : true)) { visitedPattern.add(pat); queue.push({ path: h, from: path }); } }
    if (status !== "OPEN") continue;
    const here = new URL(p.url()).pathname + new URL(p.url()).search;
    const scope = first && here === path ? "all" : "main"; if (scope === "all") first = false;
    let cands = await p.evaluate(new Function("return " + CANDS)(), scope).catch(() => []);
    const uniq = new Map(); for (const c of cands) if (!uniq.has(c.key + "#" + c.nth)) uniq.set(c.key + "#" + c.nth, c);
    cands = [...uniq.values()].filter((c) => !SKIP_TEXT.test(c.label));
    // links: verify destination route exists/opens rather than clicking each (cheaper); buttons & controls: click.
    const ctrls = cands.filter((c) => c.tag !== "a").slice(0, Number(maxPer));
    const anchors = cands.filter((c) => c.tag === "a");
    for (const a of anchors) results.push({ role, path, kind: "link", label: a.label, href: a.href, outcome: "LINK" });
    for (const c of ctrls) {
      const rec = { role, path: here, kind: c.role || c.tag + (c.type ? ":" + c.type : ""), label: c.label, nth: c.nth };
      if (c.disabled) { results.push({ ...rec, outcome: "DISABLED" }); continue; }
      try {
        await p.goto(BASE + here, { waitUntil: "networkidle", timeout: 20000 }); await settle(p, 350);
        if ((await sessRole(p)) !== (role === "VIS" ? null : role) && role !== "VIS") { await reset(p, role, userId, orgId); await p.goto(BASE + here, { waitUntil: "networkidle" }); await settle(p, 350); }
        errs = [];
        const ok = await p.evaluate(new Function("return " + FIND)(), [scope, c.key, c.nth]);
        if (!ok) { results.push({ ...rec, outcome: "NOT-FOUND-ON-RELOAD" }); continue; }
        const el = p.locator("[data-audit-target='1']").first();
        const before = await p.evaluate(new Function("return " + SNAP)());
        let note = "";
        let dl = null; const dlP = p.waitForEvent("download", { timeout: 1200 }).then((d) => (dl = d.suggestedFilename())).catch(() => {});
        const fcP = p.waitForEvent("filechooser", { timeout: 1200 }).then(async (fc) => { note += " filechooser"; await fc.setFiles({ name: "audit.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex") }).catch(() => {}); }).catch(() => {});
        const active = await el.evaluate((b) => b.getAttribute("aria-selected") === "true" || b.getAttribute("aria-pressed") === "true" || b.getAttribute("data-state") === "active" || b.getAttribute("aria-current") === "page" || b.getAttribute("aria-checked") === "true" && b.getAttribute("role") === "radio");
        const popP = ctx.waitForEvent("page", { timeout: 1200 }).then((pg) => { note += " popup:" + pg.url().slice(0, 60); pg.close().catch(() => {}); }).catch(() => {});
        if (c.tag === "select") {
          const opts = await el.evaluate((s) => [...s.options].map((o) => o.value));
          const cur = await el.inputValue();
          const nxt = opts.find((v) => v !== cur);
          if (nxt === undefined) { results.push({ ...rec, outcome: "SINGLE-OPTION" }); continue; }
          await el.selectOption(nxt, { timeout: 3000 });
          const after = await el.inputValue(); note += ` select ${cur}->${after}`;
          if (after !== nxt) { results.push({ ...rec, outcome: "NO-RESPONSE", note: "select value did not change" }); continue; }
        } else if ((c.tag === "input" && !["checkbox", "radio", "submit", "button", "file", "range", "color", "date", "time", "datetime-local", "month"].includes(c.type)) || c.tag === "textarea") {
          const val = c.type === "number" ? "7" : c.type === "email" ? "audit.test@example.com" : c.type === "tel" ? "01711000000" : "Audit test 7";
          await el.fill(val, { timeout: 3000 });
          const got = await el.inputValue(); note += ` filled '${got.slice(0, 20)}'`;
          await p.waitForTimeout(250);
          results.push({ ...rec, outcome: got === val || got.length > 0 ? "RESPONDED" : "NO-RESPONSE", note: got === val ? "value accepted" : `value now '${got}'`, errors: errs.length ? [...errs] : undefined });
          continue;
        } else if (c.tag === "input" && c.type === "file") {
          await el.setInputFiles({ name: "audit.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 audit") }, { timeout: 3000 }).catch((e) => (note += " setInputFiles failed"));
        } else if (c.tag === "input" && ["date", "time", "datetime-local", "month", "range", "color"].includes(c.type)) {
          const v = { date: "2027-01-15", time: "10:30", "datetime-local": "2027-01-15T10:30", month: "2027-01", range: "3", color: "#123456" }[c.type];
          await el.fill(v, { timeout: 3000 }).catch(() => {});
          const got = await el.inputValue(); results.push({ ...rec, outcome: got ? "RESPONDED" : "NO-RESPONSE", note: `value ${got}` }); continue;
        } else {
          const formInvalid = c.inForm ? await el.evaluate((b) => { const f = b.closest("form"); return f && (b.type === "submit" || b.tagName === "BUTTON" && !b.getAttribute("type")) ? !f.checkValidity() : false; }) : false;
          await el.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
          await el.click({ timeout: 3000 });
          if (formInvalid) note += " native-validation-blocked";
        }
        await p.waitForTimeout(650);
        await Promise.all([dlP, popP, fcP]);
        let after0 = await p.evaluate(new Function("return " + SNAP)()).catch(() => null);
        if (after0 && after0.url === before.url && after0.text === before.text && after0.store === before.store && after0.html === before.html && after0.dialogs === before.dialogs) await p.waitForTimeout(1200);
        const after = await p.evaluate(new Function("return " + SNAP)()).catch(() => null);
        if (dl) note += " download:" + dl;
        let outcome;
        if (!after) outcome = "RESPONDED";
        else if (after.url !== before.url) {
          outcome = "NAVIGATED"; note += " -> " + after.url;
          await settle(p, 500);
          const t = await p.locator("main").innerText().catch(() => "");
          const b2 = BAD.find(([re]) => re.test(t)); if (b2) { outcome = "NAV-" + b2[1]; }
          const r2 = await sessRole(p); if (role !== "VIS" && r2 && r2 !== role) note += " (workspace switched to " + r2 + ")";
        } else if (after.text !== before.text || after.dialogs !== before.dialogs || after.store !== before.store || after.html !== before.html || dl || note.includes("popup") || note.includes("filechooser") || note.includes("native-validation") || note.includes("select ")) outcome = "RESPONDED";
        else outcome = active ? "ALREADY-ACTIVE" : "NO-RESPONSE";
        results.push({ ...rec, outcome, note: note.trim() || undefined, errors: errs.length ? [...errs] : undefined });
      } catch (e) { results.push({ ...rec, outcome: "CLICK-FAILED", note: String(e).split("\n")[0].slice(0, 160) }); }
    }
    process.stdout.write(`${role} ${path} ${status} ctrls=${ctrls.length} links=${anchors.length}\n`);
  }
  writeFileSync(`${outDir}/crawl-${role}.json`, JSON.stringify({ role, pages, results }, null, 1));
  console.log("DONE", role, "pages", pages.length, "results", results.length);
  await ctx.close();
}
await browser.close();

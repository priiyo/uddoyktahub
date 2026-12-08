import { chromium } from '@playwright/test';
const PERSONAS = [['u_rahima','ENT','o_rahima'],['u_rahima','SEL','o_rahima'],['u_rahima','BUY','o_rahima'],['u_tanvir','TRN','o_padma'],['u_nusrat','INS','o_sonar'],['u_karim','SME','o_karim'],['u_farhan','SEL','o_farhan'],['u_sadia','BUY','o_meghna'],['u_arif','OPS','o_platform'],['u_shirin','FIN','o_platform'],['u_mahmud','SUP','o_platform'],['u_ayesha','ADM','o_platform'],['u_jamal','AUD','o_platform']];
const only = process.argv[2];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const BAD = [/This area isn't part of your current workspace/, /could not be found/i, /\bnot found\b/i, /Application error/i];
const issues = [];
for (const [userId, role, orgId] of PERSONAS) {
  if (only && !only.split(',').includes(role)) continue;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/images\.unsplash\.com/, r => r.abort());
  const p = await ctx.newPage();
  let errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('http://localhost:3000/');
  await p.evaluate(([userId, role, orgId]) => { localStorage.clear(); const k = 'uddoyktahub-demo-v1'; localStorage.setItem(k, JSON.stringify({ state: { session: { userId, role, orgId, mfaVerified: true } }, version: 1 })); }, [userId, role, orgId]);
  await p.goto('http://localhost:3000/app', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const side = [...new Set(await p.$$eval('aside a[href^="/app"]', as => as.map(a => a.getAttribute('href'))))];
  const check = async (from, how) => {
    await p.waitForTimeout(700);
    const url = new URL(p.url()).pathname;
    const txt = await p.locator('main').innerText().catch(() => '');
    const bad = BAD.find(r => r.test(txt));
    if (bad) issues.push(`${role} | ${from} -> ${url} [${how}] : ${bad}`);
    if (errs.length) { issues.push(`${role} | ${url} JS: ${errs.join(' / ')}`); errs = []; }
    if (txt.trim().length < 40) issues.push(`${role} | ${from} -> ${url} [${how}] : EMPTY`);
  };
  const seen = new Set();
  for (const s of side.filter(x => x !== '/app/coverage')) {
    await p.goto('http://localhost:3000' + s, { waitUntil: 'networkidle' }).catch(() => {});
    await check('sidebar', s);
    const links = [...new Set(await p.$$eval('main a[href^="/"]', as => as.map(a => a.getAttribute('href').split('#')[0])))].filter(h => !seen.has(h));
    // first clickable row
    const row = p.locator('main tr[role="button"], main tr.cursor-pointer, main [role="button"].cursor-pointer').first();
    if (await row.count()) { await row.click().catch(() => {}); await check(s, 'row'); }
    for (const h of links) {
      seen.add(h);
      await p.goto('http://localhost:3000' + h, { waitUntil: 'networkidle' }).catch(() => {});
      await check(s, h);
    }
  }
  console.log(role, 'sidebar', side.length, 'links', seen.size);
  await ctx.close();
}
console.log('ISSUES', issues.length); console.log(issues.join('\n'));
await b.close();

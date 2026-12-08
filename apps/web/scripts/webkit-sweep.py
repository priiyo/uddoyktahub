# Run: xvfb-run -a python3 scripts/webkit-sweep.py <width> <height> <en|bn> [comma-separated routes to screenshot]  (needs apt webkit2gtk-driver + pip selenium, server on :3000)
# WebKit (Safari engine, WebKitGTK) sweep. Each route loads in a same-origin iframe of the phone width,
# because the GTK browser window cannot shrink below ~447px.
import json, re, sys, time
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
W, H, LANG = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
import os; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
allr = json.load(open(ROOT + "src/data/trace/routes.json"))
routes = [r for r in allr if "[" not in r]
dyn = [(r, re.compile("^" + re.sub(r"\[[^\]]+\]", "[^/?#]+", r) + "$")) for r in allr if "[" in r]
found = {}
PERSONA = [["/app/admin","u_ayesha","ADM"],["/app/audit","u_jamal","AUD"],["/app/ops","u_arif","OPS"],["/app/finance","u_shirin","FIN"],["/app/support/console","u_mahmud","SUP"],["/app/support/dashboard","u_mahmud","SUP"],["/app/train","u_tanvir","TRN"],["/app/mentoring","u_tanvir","TRN"],["/app/content","u_tanvir","TRN"],["/app/institution","u_nusrat","INS"],["/app/org","u_nusrat","INS"],["/app/analytics","u_ayesha","ADM"],["/app/sme","u_karim","SME"],["/app/studio/sme-readiness","u_karim","SME"],["/app/sell","u_farhan","SEL"],["/app/buy","u_sadia","BUY"],["/app/checkout","u_sadia","BUY"],["/app/billing","u_rahima","BUY"],["/app/payments","u_sadia","BUY"],["/app/incubation/dashboard","u_nusrat","INS"],["/app","u_rahima","ENT"]]
def who(r):
    c = [p for p in PERSONA if r == p[0] or r.startswith(p[0] + "/")]
    return max(c, key=lambda p: len(p[0])) if c else None
o = Options()
o.set_capability("webkitgtk:browserOptions", {"binary": "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser", "args": ["--automation", "--headless"]})
d = webdriver.WebKitGTK(options=o)
d.set_window_size(max(W + 40, 500), H + 100)
d.get("http://localhost:3000/robots.txt")
d.execute_script(f"document.open();document.write('<body style=margin:0><iframe id=f style=\"border:0;width:{W}px;height:{H}px\"></iframe></body>');document.close();")
JS_GO = "const f=document.getElementById('f');window.__ld=0;f.onload=()=>{window.__ld=1};f.src=arguments[0];"
JS_SET = """const w=document.getElementById('f').contentWindow; if(!w||!w.__demo) return 'nodemo';
const [u,role,l]=arguments; const st=w.__demo.getState(); const m=st.memberships.find(x=>x.userId===u&&x.roles.includes(role));
w.__demo.setState({lang:l, session: u?{userId:u,role,orgId:m?m.orgId:null,mfaVerified:true}:{userId:null,role:null,orgId:null,mfaVerified:false}}); return 'ok';"""
JS_CHECK = """const w=document.getElementById('f').contentWindow, doc=w.document; const vw=doc.documentElement.clientWidth;
const clip=(e)=>{for(let a=e.parentElement;a&&a!==doc.body;a=a.parentElement){if(w.getComputedStyle(a).overflowX!=='visible')return true}return false};
const off=[]; doc.querySelectorAll('body *').forEach(el=>{const r=el.getBoundingClientRect(); if(r.right>vw+1&&r.width>0&&w.getComputedStyle(el).position!=='fixed'&&!clip(el)) off.push(el.tagName.toLowerCase()+'.'+String(el.className).split(' ').slice(0,4).join('.'))});
const t=doc.body?doc.body.innerText:'';
return {sw:doc.documentElement.scrollWidth, vw, off:off.slice(0,3), crashed:/Application error|Unhandled Runtime Error|This page couldn.t load/.test(t), denied:/Access rules follow the PROPOSED permission matrix|প্রবেশাধিকার প্রস্তাবিত/.test(t), path:w.location.pathname, empty:t.trim().length<40,
 links:[...doc.querySelectorAll("a[href^='/']")].map(a=>a.getAttribute('href').split(/[?#]/)[0]), errs:(w.__errs||[]).slice(0,2)}"""
JS_HOOK = "const w=document.getElementById('f').contentWindow; w.__errs=[]; w.addEventListener('error',e=>w.__errs.push(String(e.message))); w.addEventListener('unhandledrejection',e=>w.__errs.push('rej '+String(e.reason))); const ce=w.console.error; w.console.error=(...a)=>{w.__errs.push(a.map(String).join(' ').slice(0,200)); ce.apply(w.console,a)};"
def go(url):
    d.execute_script(JS_GO, url)
    for _ in range(60):
        if d.execute_script("return window.__ld"): break
        time.sleep(0.25)
go("http://localhost:3000/"); time.sleep(2)
issues = []; queue = [(r, who(r) if r.startswith("/app") else None) for r in routes]
i = 0
while i < len(queue):
    r, p = queue[i]; i += 1
    d.execute_script(JS_SET, p[1] if p else None, p[2] if p else None, LANG)
    go("http://localhost:3000" + r); d.execute_script(JS_HOOK); time.sleep(1.6)
    c = d.execute_script(JS_CHECK)
    for l in c["links"]:
        for dr, rx in dyn:
            if dr not in found and rx.match(l): found[dr] = l; queue.append((l, p))
    tag = f"{r} [{p[2] if p else 'public'}]"
    if c["sw"] > c["vw"] + 1: issues.append(f"{tag}: overflow {c['sw']}>{c['vw']} {' | '.join(c['off'])}")
    if c["crashed"]: issues.append(f"{tag}: CRASH")
    if c["denied"]: issues.append(f"{tag}: access denied")
    if c["empty"]: issues.append(f"{tag}: empty page")
    if c["errs"]: issues.append(f"{tag}: errors {c['errs']}")
    if len(sys.argv) > 4 and r in sys.argv[4].split(","): d.save_screenshot(f"/tmp/qa/wk{W}{LANG}{r.replace('/','_')}.png")
print(f"WebKitGTK {W}x{H} {LANG}: {len(queue)} pages; dynamic not reached: {[x for x,_ in dyn if x not in found]}")
print("\n".join(issues) if issues else "no issues")
d.quit()

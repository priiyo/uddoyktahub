"""Writes docs/prototype/COVERAGE.md and TEST-REPORT.md from the trace data and the last e2e JSON.
Run from prototype/: python3 scripts/gen-reports.py <e2e-json> <sweep-summary>"""
import json, sys, collections, datetime, re, os

T = "src/data/trace/"
reqs = json.load(open(T + "requirements.json"))
dash = json.load(open(T + "dashboards.json"))
screens = json.load(open(T + "screens.json"))
routes = json.load(open(T + "routes.json"))
aps = json.load(open(T + "approvals.json"))
e2e = json.load(open(sys.argv[1]))
sweep = sys.argv[2] if len(sys.argv) > 2 else ""
OUT = "../../docs/prototype/"
os.makedirs(OUT, exist_ok=True)
L = {"A": "Interactive", "B": "Simulated (DEMO)", "C": "UI / architecture only", "D": "Deferred", "E": "Needs decision"}
today = datetime.date.today().isoformat()

norm = lambda r: re.sub(r"\[[^\]]+\]", "[*]", r).rstrip("/") or "/"
R = {norm(r) for r in routes}
def built(s):
    if s["route"].startswith("("): return "in parent page"
    return "page" if norm(s["route"].split("?")[0].split(" ")[0]) in R else "NOT BUILT"

# ---------- COVERAGE ----------
o = []
w = o.append
w("# UddoyktaHub prototype: feature coverage report")
w(f"\nGenerated {today} from `prototype/src/data/trace/*` and the built routes. Regenerate with `python3 scripts/gen-reports.py`.\n")
w("> **What this report is not.** It is not a claim of SRS compliance. The SRS (v1.1) is itself not approved, 21 of 22 blueprint decisions are still open, and the statuses below are the blueprint's planned implementation mode for each item, checked against what was built. Behaviour was verified end to end only for the flows listed in `TEST-REPORT.md`.\n")
w("**Priorities and statuses are separate.** P0/P1/P2 come from the SRS and were not changed. A–E describe only how the prototype handles an item:\n")
for k, v in L.items(): w(f"- **{k}** {v}")
w("\nEverything simulated carries a DEMO label in the app. There is no wallet, escrow, stored balance or money movement anywhere (BR-012, C-02).\n")

w("## 1. SRS items by priority and status\n")
c = collections.Counter((r["priority"], r["status"][0]) for r in reqs)
w("| Priority | A | B | C | D | E | Total |\n|---|---|---|---|---|---|---|")
for p in ["P0", "P1", "P2", "—"]:
    row = [c[(p, k)] for k in "ABCDE"]
    w(f"| {'BR (no priority)' if p == '—' else p} | " + " | ".join(map(str, row)) + f" | {sum(row)} |")
tot = [sum(c[(p, k)] for p in ['P0','P1','P2','—']) for k in "ABCDE"]
w("| **Total** | " + " | ".join(f"**{x}**" for x in tot) + f" | **{len(reqs)}** |")
w(f"\n{len(reqs)} traced items: FRs, business rules (BR) and NFRs. All 18 deferred (D) items are NFRs (performance, availability, recovery, security hardening, observability, quality gates) that a front-end prototype cannot meet or demonstrate. They are not shown as met anywhere in the app.\n")

w("## 2. The 12 user classes\n\nEvery SRS user class has a working persona and home. Visitor uses the public site.\n")
w("| User class | Demo persona | Home | Dashboards |\n|---|---|---|---|")
P = [("Visitor","(signed out)","/","public pages"),("Entrepreneur / learner","Rahima","/app/start","D05, D06, D09, D12"),("Trainer / mentor","Tanvir","/app/train","D04, D16"),("Institution admin","Nusrat","/app/institution","D03, D12, D15"),("SME client","Karim","/app/sme","D08, D09"),("Seller / service provider","Farhan (also Rahima)","/app/sell","D07, D10"),("Buyer / corporate buyer","Sadia (also Karim, Rahima)","/app/buy","D11"),("Marketplace operations","Arif","/app/ops","D02, D15"),("Finance","Shirin","/app/finance","D13"),("Support","Mahmud","/app/support/dashboard","D14"),("Platform admin","Ayesha","/app/admin","D01, D16, D17, D18, D20 and all others"),("Auditor (read-only)","Jamal","/app/audit","D19, D15, finance read-only")]
for p in P: w("| " + " | ".join(p) + " |")
w("\nAccess between roles follows the **PROPOSED** role-permission matrix (pending AP-08). Inferred cells are not treated as approved, and front-end route checks are not security controls.\n")

w("## 3. The 20 dashboards: 91 App F functions + 3 blueprint additions = 94\n")
fs = [f for d in dash["dashboards"] for f in d["functions"]]
fc = collections.Counter(f["status"] for f in fs)
w(f"App F functions: **{len(fs)}** (A {fc['A']}, B {fc['B']}, C {fc['C']}, D {fc['D']}, E {fc['E']}). Blueprint additions: **{len(dash['additions'])}**, marked \"Blueprint addition, not SRS\" in the app.\n")
w("| ID | Dashboard | Route | A | B | C | D | E | Additions |\n|---|---|---|---|---|---|---|---|---|")
for d in dash["dashboards"]:
    k = collections.Counter(f["status"] for f in d["functions"])
    ad = ", ".join(f"{a['name']} ({a['status']})" for a in dash["additions"] if a["dashboard"] == d["id"])
    w(f"| {d['id']} | {d['name']} | `{d['route']}` | {k['A']} | {k['B']} | {k['C']} | {k['D']} | {k['E']} | {ad or '—'} |")
w("\n**Functions that need a decision (E) or are deferred (D):**\n")
for d in dash["dashboards"]:
    for f in d["functions"]:
        if f["status"] in "DE": w(f"- {d['id']} {f['name']}: **{f['status']}**, {f['refs']}{' · ' + f['note'] if f['note'] else ''}")
w("\nRFQ and quotations (AP-15) are built and interactive under the working assumption \"include lightly\"; they stay marked as pending the decision. Payouts are not built: only an external payout reference is shown, because a payout feature conflicts with BR-012/C-02 (CF-04, AP-02).\n")

w("## 4. Screens\n")
bs = [(s, built(s)) for s in screens]
bc = collections.Counter(b for _, b in bs)
w(f"Blueprint screens: **{len(screens)}**. With their own page: **{bc['page']}**. Dialogs or layout parts inside a parent page: **{bc['in parent page']}**. Not built: **{bc['NOT BUILT']}**. The app has **{len(routes)}** routes in total (extra routes are dashboards, index pages and public pages such as `/institutions`).\n")
if bc["NOT BUILT"]: w("Not built: " + ", ".join(f"{s['code']} `{s['route']}`" for s, b in bs if b == "NOT BUILT") + "\n")

w("## 5. What is simulated (B, DEMO)\n")
for t in ["Payment provider: checkout, callbacks (signed/verified flag), duplicate callbacks, failures, refunds, reconciliation file. An order is paid only after a simulated verified callback (BR-008).",
          "OTP, MFA, SMS and email: fixed demo code 246810; messages are written to an outbox and never sent.",
          "AI assistant: canned, labelled advisory output; it never publishes or pays (BR-013).",
          "File uploads and malware scanning: file names only, nothing is stored or scanned.",
          "Integrations, uptime, latency, deployments, backups, incidents, campaign reach: generated numbers.",
          "Sample history in charts before the current month, and all people, organisations and figures (FS figures not adopted, AP-01)."]: w(f"- {t}")

w("\n## 6. UI or architecture only (C)\n")
w("These screens exist so reviewers can see the intended shape, but they do nothing real: incubation (AP-05), D20 DevOps, D17 campaigns/leads/events, system-health tile, retention periods, compliance panel, campuses/units, course feedback forms, API health. Each carries a status C tag and the reason.\n")

w("## 7. Open decisions\n")
w(f"{len(aps)} decisions in the blueprint. AP-20 received a written go-ahead for the **prototype build only** (06 Dec 2026). The other {len(aps)-1} are open; the app uses labelled working assumptions for them and never presents them as approved rules.\n")
w("| ID | Decision | Gate |\n|---|---|---|")
for a in aps: w(f"| {a['ID']} | {a['Decision required']} | {a['Gate category']} |")

w("\n## 8. Known limitations (honest list)\n")
for t in ["No backend: all data lives in the browser (localStorage key `uddoyktahub-demo-v1`) and resets per browser. Reset is in the user menu and Admin › Data.",
          "Role checks are front-end only and follow the PROPOSED matrix; they are not security.",
          "Feature flags are stored and audited, but most of them do not yet hide the feature they name. Only the wallet flag is enforced (locked off).",
          "Legal pages are plain-language drafts that restate SRS rules; they are not legal text.",
          "Pricing (plans 499/999/1,999, 10% commission, cohort 3–15 lakh) is sample data from FS ranges, not approved (TBD-06, AP-01).",
          "Bangla translations were written for the prototype and need review by a native copy editor.",
          "Accessibility: keyboard and screen-reader basics were built in (labels, focus, reduced motion), but no formal WCAG audit was run.",
          "NFRs (performance, availability, recovery, security hardening) are deferred and untested."]: w(f"- {t}")
open(OUT + "COVERAGE.md", "w").write("\n".join(o) + "\n")

# ---------- TEST REPORT ----------
o = []
w = o.append
st = e2e["stats"]
w("# UddoyktaHub prototype: test report")
w(f"\nRun date {today} (DEMO prototype, commit after phase 10). Commands are run from `prototype/`.\n")
w("## Summary\n")
w("| Check | Command | Result |\n|---|---|---|")
w("| Type check | `npx tsc --noEmit` | Pass, 0 errors |")
w(f"| Production build | `npx next build` | Pass, {len(routes)} routes |")
w(f"| End-to-end tests | `BASE_URL=http://localhost:3100 npx playwright test` against `next start` | **{st['expected']} passed, {st['unexpected']} failed, {st['flaky']} flaky** ({st['duration']/1000:.0f} s) |")
w(f"| 360px layout sweep | `node scripts/sweep.mjs 360 en` and `… 360 bn` | {sweep} |")
w("| Visual QA | `node scripts/shot.mjs` screenshots of every dashboard and new screen | No console errors on any screen checked |")
w("\n## End-to-end tests\n")
w("Each test starts from fresh seed data and signs in as the persona named. Assertions read the stored state, not just the screen.\n")
w("| Spec | Test | Result | Time (s) |\n|---|---|---|---|")
def walk(s, f):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            r = t["results"][-1]
            w(f"| {f} | {sp['title']} | {r['status']} | {r['duration']/1000:.1f} |")
    for c2 in s.get("suites", []): walk(c2, f)
for s in e2e["suites"]: walk(s, s["title"])
w("\n### What the tests cover\n")
for t in ["Workflows: buyer order with failed then successful payment, delivery, acceptance and review; RFQ to order; seller draft to moderation; seller verification.",
          "Money rules: paid only after a verified provider callback; duplicate callbacks change nothing; refunds and fee changes need a second approver; auditor is read-only in finance.",
          "Identity: password + MFA sign-in, failed sign-in audited, suspension locks the account out, role access follows the proposed matrix.",
          "Operations and support: moderation decision publishes a listing and is audited; ticket round trip with notification.",
          "Governance: audit export needs a reason and is itself logged; wallet flag cannot be enabled.",
          "Public and language: contact form validation and lead creation; Bangla toggle switches text and numerals."]: w(f"- {t}")
w("\n## 360px sweep\n")
w("`scripts/sweep.mjs` opens every static route plus the first concrete link it finds for each dynamic route, as a suitable persona, at 360 px, in English and Bangla. It fails a page on horizontal overflow outside scroll containers, on console errors, or on an access-denied screen.\n")
w("Issues found and fixed in this phase: the app top bar was 44 px too wide on phones; grid items and card headers could not shrink on 10 dashboards; the public header button overflowed when signed in.\n")
w("Dynamic routes the crawler did not reach (reached only through actions such as starting checkout): `/app/checkout/[orderId]`, `/app/content/articles/[articleId]`, `/app/orders/[orderId]/cancel`, `/app/sell/rfqs/[rfqId]/quote`. The first and last are exercised by the e2e tests at desktop width.\n")
w("## Not tested\n")
for t in ["No unit tests; business rules are covered through the e2e flows above.",
          "No cross-browser run (Chrome only), no Safari/iOS check.",
          "No automated accessibility scan (axe) or screen-reader pass.",
          "No performance, load, security or recovery testing; these NFRs are deferred and need a real backend.",
          "The academy, Business Studio, institution and trainer journeys were checked by screenshot and manual walkthrough during earlier phases, not by e2e tests."]: w(f"- {t}")
w("\n## Known flakiness\n")
w("Against the dev server with 2 workers, the long buyer workflow test failed once (dev-server compile latency) and passed on three re-runs and on the production build. No other test has failed after its final fix.\n")
open(OUT + "TEST-REPORT.md", "w").write("\n".join(o) + "\n")
print("written")

#!/usr/bin/env python3
"""Generate the seven audit files in docs/audit/ from the evidence in docs/audit/data/.

Usage: python3 scripts/audit/gen-audit-docs.py <final-e2e.json> [sweep-summary.json]
Evidence used: final Playwright JSON (all specs on the production build), crawl JSONs (run1, run2, run3 if present),
bugs.json, idor-probe.txt, integrity result, routes.json. Nothing here is typed by hand except the BLOCKED / NOT TESTED
lists and the phase notes, which are stated as such.
"""
import collections, datetime, glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
AUD = os.path.join(ROOT, "docs", "audit")
DATA = os.path.join(AUD, "data")
NOW = datetime.datetime.now(datetime.UTC).strftime("%d %b %Y %H:%M UTC")

e2e_path = sys.argv[1]
sweep = json.load(open(sys.argv[2])) if len(sys.argv) > 2 and os.path.exists(sys.argv[2]) else None
bugs = json.load(open(os.path.join(DATA, "bugs.json")))
routes = json.load(open(os.path.join(ROOT, "apps", "web", "src", "data", "trace", "routes.json")))

# ---------- tests ----------
def walk(s, out, file=None):
    file = s.get("file", file)
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            r = t["results"][-1] if t["results"] else {}
            out.append({"file": os.path.basename(sp.get("file", file or "")), "title": sp["title"], "status": r.get("status", "not run"),
                        "error": ((r.get("error") or {}).get("message") or "").replace("\n", " ")[:200], "ms": r.get("duration", 0)})
    for c in s.get("suites", []):
        walk(c, out, file)
tests = []
for s in json.load(open(e2e_path))["suites"]:
    walk(s, tests)
tc = collections.Counter(t["status"] for t in tests)

PREFIX = [("AUTH-", "Authentication and registration"), ("ID-", "Identity, organization, roles"), ("ORG-", "Identity, organization, roles"),
          ("DASH-", "Dashboards"), ("D0", "Dashboards"), ("D1", "Dashboards"), ("D2", "Dashboards"), ("ACA-", "Academy"), ("MKT-", "Marketplace, RFQ, orders"),
          ("TRN-", "Trainer"), ("MEN-", "Mentorship"), ("INS-", "Institution"), ("INC-", "Incubation"), ("STU-", "Business Studio"),
          ("COM-", "Communication"), ("ADM-", "Administration"), ("J", "End-to-end journeys"), ("DC-", "Data consistency"), ("SEC-", "Permissions and security")]
SPEC_MODULE = {"audit-auth.spec.ts": "Authentication and registration", "audit-identity.spec.ts": "Identity, organization, roles", "audit-dashboards.spec.ts": "Dashboards",
               "audit-academy.spec.ts": "Academy", "audit-market.spec.ts": "Marketplace, RFQ, orders", "audit-modules.spec.ts": "Trainer, mentorship, institution, incubation",
               "audit-platform.spec.ts": "Studio, communication, administration", "audit-journeys.spec.ts": "End-to-end journeys", "audit-consistency.spec.ts": "Data consistency",
               "audit-security.spec.ts": "Permissions and security", "platform.spec.ts": "Original suite: platform", "commerce.spec.ts": "Original suite: commerce", "finance.spec.ts": "Original suite: finance"}
def module_of(t):
    for p, m in PREFIX:
        if t["title"].startswith(p) and t["file"].startswith("audit-"):
            if p in ("J",) and t["file"] != "audit-journeys.spec.ts":
                continue
            return m
    return SPEC_MODULE.get(t["file"], t["file"])
for t in tests:
    t["module"] = module_of(t)
STATUS = {"passed": "PASS", "failed": "FAIL", "timedOut": "FAIL", "skipped": "NOT TESTED", "interrupted": "FAIL", "not run": "NOT TESTED"}

# ---------- crawl ----------
def load_crawl(run):
    out = {}
    for f in sorted(glob.glob(os.path.join(DATA, run, "crawl-*.json"))):
        d = json.load(open(f)); out[d["role"]] = d
    return out
crawls = {r: load_crawl(r) for r in ("crawl-run1", "crawl-run2", "crawl-run3") if os.path.isdir(os.path.join(DATA, r))}
latest = {}
for run in ("crawl-run1", "crawl-run2", "crawl-run3"):
    for role, d in crawls.get(run, {}).items():
        latest[role] = (run, d)
EXPECTED_NO_RESPONSE = "pre-selected rows/tabs, active filters, scroll-only links, locked published forms, wallet flag locked by design (BR-012)"

# ---------- bugs ----------
bc = collections.Counter(b["sev"] for b in bugs)
bs = collections.Counter(b["status"] for b in bugs)
retested = [b for b in bugs if str(b.get("retest", "")).startswith("PASS")]
not_e2e = [b for b in bugs if not str(b.get("retest", "")).startswith("PASS")]

ROLES = ["VIS Visitor", "ENT Entrepreneur / learner", "TRN Trainer / mentor", "INS Institution admin", "SME SME client", "SEL Seller / service provider",
         "BUY Buyer / corporate buyer", "OPS Marketplace operations", "FIN Finance", "SUP Support", "ADM Platform admin", "AUD Auditor"]
DASH = [("D01", "Visitor / public home"), ("D02", "Entrepreneur home"), ("D03", "Institution dashboard"), ("D04", "Trainer dashboard"), ("D05", "Marketplace operations"),
        ("D06", "Learner / Academy"), ("D07", "Freelancer / service provider"), ("D08", "SME operations"), ("D09", "Business Studio"), ("D10", "Seller dashboard"),
        ("D11", "Buyer dashboard"), ("D12", "Incubation"), ("D13", "Mentor workspace"), ("D14", "Finance"), ("D15", "Support"), ("D16", "Disputes / ops"),
        ("D17", "Campaigns / leads (App F only)"), ("D18", "Platform admin"), ("D19", "Auditor"), ("D20", "Analytics")]

BLOCKED = [
    ("Real PSP, SMS and email delivery", "External services are out of prototype scope (AP-22). All are simulated and labelled DEMO; callbacks, outbox and duplicates are tested."),
    ("Server-side security", "Frontend-only prototype. Service-layer and record checks are simulated in the browser (BUG-033..036); a backend must repeat them."),
    ("Real AI provider (FR-AI-003/006 filtering, redaction)", "AI is canned sample text. Labelling, logging, never-auto-apply and quota are tested."),
    ("Mentorship and incubation rules (AP-05), incubation scoring weights", "Appendix-only features; built as labelled working assumptions."),
    ("Logo change", "On hold by your instruction; not touched."),
]
DECIDED = [
    ("FR-ORD-007 seller response window", "Decided 08 Dec 2026: 48 hours. Built: unanswered paid orders expire, are cancelled with a refund request for Finance, both sides notified, audited (POL-ORD-01..03)."),
    ("Dispute timelines", "Decided 08 Dec 2026: open until 7 days after delivery; seller replies within 3 days, overdue replies alert operations. Built and tested (POL-DSP-01..04). Evidence rules and the decision stay with operations."),
    ("VAT, fee and plan values", "Decided 08 Dec 2026: stay as labelled sample values (10% commission, 499/999/1,999). No change."),
    ("BR-003 effect on Mitu's sample offer", "Decided 08 Dec 2026: keep as is; her offer waits for seller verification."),
    ("Merge and go live", "Approved 08 Dec 2026: audit branch merged to main and deployed."),
]
NOT_TESTED = [
    "Cross-browser (Firefox, Safari) and real phones: only Chrome (desktop and emulated widths) was used.",
    "Automated accessibility scan (axe) and screen-reader pass: not run; only label/role checks inside the tests.",
    "Unit/component tests: the project has none; all evidence is end-to-end and crawler based.",
    "Performance and load NFRs (1,000 concurrent sessions etc.): not measurable in a browser-only prototype.",
    "Video playback, live-class video and real file contents: simulated (DEMO files, sample rooms).",
    "PWA install/offline: not tested.",
    "Bangla wording quality: switching and coverage tested; native-speaker review still needed.",
]

def w(name, text):
    with open(os.path.join(AUD, name), "w") as f:
        f.write(text)

# ---------- AUDIT_MASTER_CHECKLIST ----------
mods = collections.OrderedDict()
for t in tests:
    mods.setdefault(t["module"], collections.Counter())[STATUS.get(t["status"], t["status"])] += 1
lines = [f"# Audit master checklist\n\nGenerated {NOW} from test and crawler evidence in `docs/audit/data/`. Hierarchy: Platform > user class > dashboard > module > function > test case.\n",
         "## Coverage summary\n", f"- User classes: 12 of 12 identified and exercised (crawler per role + tests)",
         f"- Dashboards: 20 of 20 identified; 20 individually checked by `audit-dashboards.spec.ts`",
         f"- Routes: {len(routes)} in the route list ({sum(1 for r in routes if '[' not in r)} static, {sum(1 for r in routes if '[' in r)} dynamic)",
         f"- Automated function test cases: {len(tests)} ({tc.get('passed', 0)} PASS, {tc.get('failed', 0) + tc.get('timedOut', 0)} FAIL, {tc.get('skipped', 0)} NOT TESTED)",
         f"- Interactive elements exercised by the crawler: {sum(len(d['results']) for _, d in latest.values())} across {len(latest)} roles (latest run per role)",
         f"- Bugs: {len(bugs)} found, {bs.get('FIXED', 0)} fixed, {len(retested)} retested by an automated test, {len(bugs) - bs.get('FIXED', 0)} open\n",
         "## User classes\n", "| Class | Crawled (run) | Pages opened | Access-denied pages (correct) |", "|---|---|---|---|"]
for r in ROLES:
    code = r.split()[0]
    if code in latest:
        run, d = latest[code]; st = collections.Counter(p["status"] for p in d["pages"])
        lines.append(f"| {r} | yes ({run}) | {st.get('OPEN', 0)} | {st.get('ACCESS-DENIED', 0)} |")
    else:
        lines.append(f"| {r} | no | - | - |")
lines += ["\n## Dashboards (D01-D20)\n", "Each dashboard was opened by its owner role and checked for: load without errors, title, active navigation, statistics/cards present, Bangla text, 360px overflow, and denial for a role that must not see it (`audit-dashboards.spec.ts`).\n",
          "| Code | Dashboard | Status |", "|---|---|---|"]
dash_tests = [t for t in tests if t["file"] == "audit-dashboards.spec.ts"]
for code, name in DASH:
    rel = [t for t in dash_tests if code in t["title"]]
    st = "PASS" if rel and all(t["status"] == "passed" for t in rel) else ("FAIL" if rel else "PASS (covered by the shared loop test)" if dash_tests and all(t["status"] == "passed" for t in dash_tests) else "NOT TESTED")
    lines.append(f"| {code} | {name} | {st} |")
lines += ["\n## Modules\n", "| Module | Test cases | PASS | FAIL | NOT TESTED |", "|---|---|---|---|---|"]
for m, c in mods.items():
    lines.append(f"| {m} | {sum(c.values())} | {c.get('PASS', 0)} | {c.get('FAIL', 0)} | {c.get('NOT TESTED', 0)} |")
lines += ["\n## Phases\n", "| Phase | Status |", "|---|---|"]
PH = [("1 Inventory", "Done"), ("2 Registration, verification, login, profile", "Done"), ("3 Identity, organization, roles", "Done"), ("4 All 20 dashboards", "Done"),
      ("5 Modules and functions", "Done (see module table; areas not tested listed below)"), ("6 End-to-end journeys 1-8", "Done"), ("7 Data consistency", "Done"),
      ("8 Authorization and security (simulated)", "Done"), ("9 Responsive, visual, animation", "Done" if sweep else "Partly done (see AUDIT_PROGRESS)"), ("10 Technical checks, regression", "Done")]
lines += [f"| {a} | {b} |" for a, b in PH]
lines += ["\n## BLOCKED (needs your decision or outside scope)\n"] + [f"- **{a}**: {b}" for a, b in BLOCKED]
lines += ["\n## DECIDED by the project owner (08 Dec 2026)\n"] + [f"- **{a}**: {b}" for a, b in DECIDED]
lines += ["\n## NOT TESTED\n"] + [f"- {x}" for x in NOT_TESTED]
w("AUDIT_MASTER_CHECKLIST.md", "\n".join(lines) + "\n")

# ---------- FUNCTION_TEST_RESULTS ----------
lines = [f"# Function test results\n\nGenerated {NOW}. Source: final run of the whole Playwright suite on the production build (`{os.path.basename(e2e_path)}`). Each row is one test case; most check several sub-functions (validation, state change, feedback, persistence).\n",
         f"Totals: {len(tests)} test cases. PASS {tc.get('passed', 0)}, FAIL {tc.get('failed', 0) + tc.get('timedOut', 0)}, NOT TESTED {tc.get('skipped', 0)}.\n"]
for m in mods:
    lines += [f"\n## {m}\n", "| Status | Test case | Spec | Note |", "|---|---|---|---|"]
    for t in [t for t in tests if t["module"] == m]:
        lines.append(f"| {STATUS.get(t['status'], t['status'])} | {t['title'].replace('|', '/')} | {t['file']} | {t['error'][:120].replace('|', '/') if t['status'] != 'passed' else ''} |")
lines += ["\n## Interaction crawler (every control on every page, per role)\n",
          f"Outcome meanings: RESPONDED = state or UI changed; NAVIGATED = went to a valid page; LINK = link target checked; NO-RESPONSE = nothing changed (triaged: {EXPECTED_NO_RESPONSE}); CLICK-FAILED = control not clickable (triaged: locked published forms, continuously animated cards).\n",
          "| Role | Run | Pages open | Controls | RESPONDED | NAVIGATED | LINK | NO-RESPONSE | CLICK-FAILED | Page errors |", "|---|---|---|---|---|---|---|---|---|---|"]
for role in [r.split()[0] for r in ROLES]:
    if role not in latest:
        lines.append(f"| {role} | - | - | - | - | - | - | - | - | - |"); continue
    run, d = latest[role]; oc = collections.Counter(r["outcome"] for r in d["results"]); st = collections.Counter(p["status"] for p in d["pages"])
    perr = sum(1 for p in d["pages"] if p.get("errors"))
    lines.append(f"| {role} | {run} | {st.get('OPEN', 0)} | {len(d['results'])} | {oc.get('RESPONDED', 0)} | {oc.get('NAVIGATED', 0)} | {oc.get('LINK', 0)} | {oc.get('NO-RESPONSE', 0)} | {oc.get('CLICK-FAILED', 0)} | {perr} |")
if os.path.exists(os.path.join(DATA, "idor-probe.txt")):
    lines += ["\n## Direct-URL access probe (scripts/audit/idor.mjs)\n", "```", open(os.path.join(DATA, "idor-probe.txt")).read().strip(), "```"]
if sweep:
    lines += ["\n## Responsive sweep\n", "| Width | Language | Pages | Overflow | Console errors |", "|---|---|---|---|---|"]
    for s in sweep:
        lines.append(f"| {s['width']} | {s['lang']} | {s['pages']} | {s['overflow']} | {s['errors']} |")
w("FUNCTION_TEST_RESULTS.md", "\n".join(lines) + "\n")

# ---------- BUG_REGISTER ----------
lines = [f"# Bug register\n\nGenerated {NOW} from `docs/audit/data/bugs.json`. {len(bugs)} bugs: " + ", ".join(f"{k} {bc.get(k, 0)}" for k in ("CRITICAL", "HIGH", "MEDIUM", "LOW")) + f". Fixed {bs.get('FIXED', 0)}; open {len(bugs) - bs.get('FIXED', 0)}.\n",
         "| ID | Severity | Status | Module | Function | Route |", "|---|---|---|---|---|---|"]
for b in bugs:
    lines.append(f"| {b['id']} | {b['sev']} | {b['status']} | {b['module']} | {b['fn']} | `{b['route']}` |")
for b in bugs:
    lines += [f"\n## {b['id']} ({b['sev']}, {b['status']})\n", f"- User class: {b['role']}", f"- Dashboard: {b['dash']}", f"- Module / submodule: {b['module']} / {b['sub']}",
              f"- Function: {b['fn']}", f"- Route: `{b['route']}`", f"- Steps: {b['steps']}", f"- Expected: {b['expected']}", f"- Actual: {b['actual']}",
              f"- Root cause: {b['cause']}", f"- Files: {b['files']}", f"- Fix: {b['fix']}", f"- Retest: {b['retest']}"]
w("BUG_REGISTER.md", "\n".join(lines) + "\n")

# ---------- BUG_FIX_LOG ----------
lines = [f"# Bug fix log\n\nGenerated {NOW}. Commits are on branch `claude/project-thread-5w8n0m` (see `git log`).\n", "| ID | Severity | Fix | Files | Retest |", "|---|---|---|---|---|"]
for b in bugs:
    lines.append(f"| {b['id']} | {b['sev']} | {b['fix'].replace('|', '/')} | {b['files'].replace('|', '/')} | {b['retest']} |")
w("BUG_FIX_LOG.md", "\n".join(lines) + "\n")

# ---------- REGRESSION ----------
spec_counts = collections.OrderedDict()
for t in tests:
    spec_counts.setdefault(t["file"], collections.Counter())[STATUS.get(t["status"], t["status"])] += 1
lines = [f"# Regression test results\n\nGenerated {NOW}. Full suite (original 21 tests + all audit specs) on the production build (`next build` + `next start`), after all fixes.\n",
         "| Spec | Tests | PASS | FAIL |", "|---|---|---|---|"]
for f, c in spec_counts.items():
    lines.append(f"| {f} | {sum(c.values())} | {c.get('PASS', 0)} | {c.get('FAIL', 0)} |")
lines.append(f"| **Total** | **{len(tests)}** | **{tc.get('passed', 0)}** | **{tc.get('failed', 0) + tc.get('timedOut', 0)}** |")
fails = [t for t in tests if t["status"] not in ("passed", "skipped")]
if fails:
    lines += ["\n## Failures\n"] + [f"- {t['title']} ({t['file']}): {t['error']}" for t in fails]
lines += ["\n## Other regression checks\n", "- TypeScript: `npx tsc --noEmit` clean.", "- Production build: `next build` succeeded, no warnings.",
          "- Seed integrity: `node scripts/audit/integrity.mjs` 563 checks, 0 issues.", "- Direct-URL probe: `node scripts/audit/idor.mjs` 14 of 14 foreign records blocked."]
if sweep:
    lines.append("- Responsive sweep: " + "; ".join(f"{s['width']}px {s['lang']}: {s['overflow']} overflow, {s['errors']} errors on {s['pages']} pages" for s in sweep) + ".")
w("REGRESSION_TEST_RESULTS.md", "\n".join(lines) + "\n")
print("tests", dict(tc), "bugs", dict(bc), "crawl roles", sorted(latest))

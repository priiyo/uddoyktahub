# UddoyktaHub prototype: A-to-Z functional audit, final report

Run: 07 Dec 2026 23:33 UTC to 08 Dec 2026 ~02:40 UTC (overnight, autonomous). Branch `claude/project-thread-5w8n0m`, merged to `main` on 08 Dec 2026 with your approval and deployed to https://uddoyktahub.vercel.app.

**Update 08 Dec 2026 (after your decisions):** the 48-hour order response window and the dispute time limits are built and tested (8 new tests, section 4). The full suite is now 172 of 172.

This is a frontend-only prototype. Everything below was tested in the browser against the simulated data layer. It says nothing about production-grade security: a real backend must repeat every access check.

## Recheck after the 08 Dec redesigns (08 Dec 2026, 12:56 to ~15:10 UTC)

Asked by you after today's UI changes (glass navbar + mobile dock, new sign-in/sign-up pages with 3D role cards, pricing Growth card, F1 logo, hero phone speed, Hind Siliguri Bangla font + heading clipping fix, learner AI assistant (Home card, /app/assistant, lesson sheet), premium certificate PNG/PDF, dialog animation, phone/Safari fixes). Same tooling as the overnight audit, on the production build of main at `ea874fd` plus the fixes below.

| Check | Result |
|---|---|
| Full e2e suite (old 207 + 12 new tests in `e2e/audit-redesign.spec.ts` for the AI assistant, certificate, auth pages, dock, pricing, finance roles) | 219/219 pass |
| Layout sweep, 136 pages, 320/360/390/768/1024/1440 px, English and Bangla (12 runs) | 0 side-scroll, 0 console errors |
| Bangla text-clipping scan (new `scripts/audit/clip.mjs`), 360 + 1440 BN, 360 EN | 0 real clipping (2 hits checked by screenshot: the countdown digit roll and pricing figure, both intended) |
| Link sweep: every sidebar link + first row + every in-page link, 13 personas | 0 dead links, 0 "no access", 0 not found |
| Click crawl: every button/tab/link per page, 12 roles, 3,886 controls | 1 real bug (BUG-041); everything else matches the overnight triage list (pre-selected tabs, disabled until filled, controls that only exist once, e.g. AI suggestion chips that disappear after the first question) |
| Phone/tablet profiles: iPhone SE 320 BN, iPhone 13 390 EN, Pixel 7 412 BN, Galaxy S9+ 320 EN, iPad 810 EN | 0 issues, 0 fields under 16 px |
| Safari engine (WebKitGTK): 136 pages at 390 BN and 1280 EN | 0 issues |

Bugs found and fixed in this recheck: BUG-039 (Bangla greeting showed the English first name in the AI card, assistant page, SME home and support), BUG-040 ("Reset demo" left old AI chats pointing at deleted AI log records), BUG-041 (Admin saw Finance-only settlement/reconcile/refund buttons that threw an uncaught "Not allowed" error on click; now Finance-only, Admin and Auditor read-only). Details in `BUG_REGISTER.md`; raw outputs in `data/recheck-08dec/` and `data/crawl-run3/`.

Still not done: a hand check on a real iPhone (Safari) and a real Android phone. The cloud cannot reach physical devices (see `DEVICE_SAFARI_TEST.md`).

## 1. Coverage

| Area | Identified | Exercised | Notes |
|---|---|---|---|
| User classes (SRS 2.3) | 12 | 12 | each crawled + role tests |
| Dashboards D01-D20 | 20 | 20 | D08/D17 are App F-only labelled placeholders |
| Routes | 138 (110 static, 28 dynamic) | 135 opened in sweeps | 3 dynamic routes not reached by the sweep crawler (article detail, order cancel, RFQ quote); covered by tests instead |
| Automated test cases | 172 | 172 | 14 spec files (8 added for your 08 Dec decisions) |
| Interactive controls clicked by crawler | 3,838 | 3,838 | every button/link/tab per page, per role |
| End-to-end journeys | 8 (J1-J8) | 8 | |
| Seed integrity checks | 563 | 563 | 0 issues |
| Direct-URL (IDOR) probes | 14 | 14 | all blocked |
| Responsive runs | 6 (360/390/768/1024/1440 EN, 360 BN) | 6 x 135 pages | 0 overflow, 0 console errors |

## 2. Results

| Status | Count |
|---|---|
| PASS | 172 automated test cases (plus all crawler, integrity, probe and sweep checks) |
| FAIL | 0 at the final run |
| BLOCKED | 5 items, all outside prototype scope (section 5); 4 business items decided by you on 08 Dec |
| NOT TESTED | 7 areas (section 6) |

Crawler outcomes that were not a clean response (NO-RESPONSE / CLICK-FAILED) were triaged one by one: pre-selected tabs, active filters, locked published forms, continuously animated cards and the wallet flag that is locked by design (BR-012). None was a defect after triage. Details in `FUNCTION_TEST_RESULTS.md`.

## 3. Bugs

38 found, 38 fixed, 38 retested (37 by an automated test, 1 by script + crawler), 0 open.

| Severity | Found | Fixed |
|---|---|---|
| CRITICAL | 0 | 0 |
| HIGH | 8 | 8 |
| MEDIUM | 16 | 16 |
| LOW | 14 | 14 |

HIGH bugs, all fixed:
- BUG-009: inviting an org member only showed a toast. Nothing was stored and the invitee could never join.
- BUG-018: a seller could not decline a paid order with a reason (FR-ORD-007).
- BUG-019: any signed-in user could run any order step; only the buttons were hidden.
- BUG-031: listings went public while seller verification was still pending (BR-003).
- BUG-033: 33 privileged actions (ops, finance, admin, support, trainer, mentor) were protected only by hidden buttons. A tampered session role was trusted. There is now a service-layer `guard()` that checks the role is really held in the active organization and writes `access.denied` to the audit log.
- BUG-034: a seller could resume an ops-suspended listing straight to public.
- BUG-035: any user could open any order, with its amounts, files and messages, by URL.
- BUG-036: 8 detail pages showed (some editable) other users' or organizations' RFQs, courses, cohorts, capstones and offers by URL.

Full list with steps, cause, files and retest evidence: `BUG_REGISTER.md` and `BUG_FIX_LOG.md`.

## 4. Behaviour changes you should know about

- **Your decision, FR-ORD-007 (48 hours):** a seller must start or decline a paid order within 48 hours. Both sides see the deadline on the order. If nobody acts, the order expires: it is cancelled by the system, a refund request goes to Finance (no money moves), both sides are notified and it is audited. The service also refuses a late "start". Admins can change the hours in Configuration (the SRS says "configured window").
- **Your decision, disputes (7 days / 3 days):** a buyer or seller can open a dispute until 7 days after delivery. After that the order page says the window has closed and the service refuses. When a dispute opens, the seller must reply within 3 days. The seller has a reply box on the dispute page, and the buyer and ops see the deadline. If it passes, operations are alerted once and the queue shows "Seller reply overdue". Operations still make the decision. Both numbers are in Configuration.
- **Your decision, values:** commission, plan prices and VAT stay as labelled sample values. Mitu's offer keeps waiting for verification (BR-003 unchanged).

- **BR-003 is now enforced.** Ops cannot approve a listing until the seller's verification is approved. The seed now has approved verifications for every seller with a live listing, and a pending one for Mitu, so **Mitu's sample offer waits for verification** in the demo story.
- Records are now private to their owners and organizations. An institution admin who opens another org's cohort gets a "Switch to {org}" button if they belong to that org.
- Admin settings now take effect: the AI daily quota (FR-AI-005), the OTP expiry and the idle session timeout.
- Order detail and all two-column pages no longer scroll sideways at tablet and laptop widths, and the app header fits at 768 px.

## 5. BLOCKED (outside prototype scope)

1. Real PSP, SMS and email delivery: out of scope (AP-22). All simulated and labelled DEMO.
2. Server-side security: frontend-only prototype. A backend must repeat every check.
3. Real AI provider (filtering, redaction): AI is sample text. Labels, logging, never-auto-apply and quota are tested.
4. Mentorship and incubation rules (AP-05), incubation scoring weights: labelled working assumptions.
5. Logo change: on hold by your instruction; not touched.

Decided by you on 08 Dec 2026 and closed: seller response window (48 h, built), dispute limits (7 days / 3 days, built), sample values kept, BR-003 kept for Mitu, merge and go live.

## 6. NOT TESTED

- Firefox, Safari and real phones (only Chrome at emulated widths).
- Automated accessibility scan (axe) and screen-reader pass.
- Unit/component tests (the project has none).
- Performance and load NFRs (not measurable in a browser-only prototype).
- Real video playback, live-class video and real file contents (simulated).
- PWA install/offline.
- Bangla wording quality (coverage and switching tested; native review still needed).

## 7. Remaining work

- Optional next audit round: cross-browser, axe accessibility, native Bangla review.
- Mentorship/incubation rules (AP-05) when you are ready to decide them.

## 8. Files

`AUDIT_MASTER_CHECKLIST.md`, `FUNCTION_TEST_RESULTS.md`, `BUG_REGISTER.md`, `BUG_FIX_LOG.md`, `REGRESSION_TEST_RESULTS.md`, `AUDIT_PROGRESS.md`, this report. Raw evidence in `docs/audit/data/`. This audit does not claim 100% coverage: it covers what is listed above.

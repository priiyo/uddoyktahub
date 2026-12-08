# Audit master checklist

Generated 08 Dec 2026 15:01 UTC from test and crawler evidence in `docs/audit/data/`. Hierarchy: Platform > user class > dashboard > module > function > test case.

## Coverage summary

- User classes: 12 of 12 identified and exercised (crawler per role + tests)
- Dashboards: 20 of 20 identified; 20 individually checked by `audit-dashboards.spec.ts`
- Routes: 139 in the route list (111 static, 28 dynamic)
- Automated function test cases: 219 (219 PASS, 0 FAIL, 0 NOT TESTED)
- Interactive elements exercised by the crawler: 3886 across 12 roles (latest run per role)
- Bugs: 41 found, 41 fixed, 40 retested by an automated test, 0 open

## User classes

| Class | Crawled (run) | Pages opened | Access-denied pages (correct) |
|---|---|---|---|
| VIS Visitor | yes (crawl-run3) | 16 | 0 |
| ENT Entrepreneur / learner | yes (crawl-run3) | 55 | 50 |
| TRN Trainer / mentor | yes (crawl-run3) | 16 | 88 |
| INS Institution admin | yes (crawl-run3) | 31 | 73 |
| SME SME client | yes (crawl-run3) | 41 | 67 |
| SEL Seller / service provider | yes (crawl-run3) | 26 | 79 |
| BUY Buyer / corporate buyer | yes (crawl-run3) | 26 | 80 |
| OPS Marketplace operations | yes (crawl-run3) | 16 | 86 |
| FIN Finance | yes (crawl-run3) | 19 | 84 |
| SUP Support | yes (crawl-run3) | 13 | 89 |
| ADM Platform admin | yes (crawl-run3) | 57 | 48 |
| AUD Auditor | yes (crawl-run3) | 22 | 81 |

## Dashboards (D01-D20)

Each dashboard was opened by its owner role and checked for: load without errors, title, active navigation, statistics/cards present, Bangla text, 360px overflow, and denial for a role that must not see it (`audit-dashboards.spec.ts`).

| Code | Dashboard | Status |
|---|---|---|
| D01 | Visitor / public home | PASS |
| D02 | Entrepreneur home | PASS |
| D03 | Institution dashboard | PASS |
| D04 | Trainer dashboard | PASS |
| D05 | Marketplace operations | PASS |
| D06 | Learner / Academy | PASS |
| D07 | Freelancer / service provider | PASS |
| D08 | SME operations | PASS |
| D09 | Business Studio | PASS |
| D10 | Seller dashboard | PASS |
| D11 | Buyer dashboard | PASS |
| D12 | Incubation | PASS |
| D13 | Mentor workspace | PASS |
| D14 | Finance | PASS |
| D15 | Support | PASS |
| D16 | Disputes / ops | PASS |
| D17 | Campaigns / leads (App F only) | PASS |
| D18 | Platform admin | PASS |
| D19 | Auditor | PASS |
| D20 | Analytics | PASS |

## Modules

| Module | Test cases | PASS | FAIL | NOT TESTED |
|---|---|---|---|---|
| Academy | 9 | 9 | 0 | 0 |
| Authentication and registration | 22 | 22 | 0 | 0 |
| Data consistency | 6 | 6 | 0 | 0 |
| Dashboards | 54 | 54 | 0 | 0 |
| Identity, organization, roles | 11 | 11 | 0 | 0 |
| End-to-end journeys | 8 | 8 | 0 | 0 |
| Marketplace, RFQ, orders | 8 | 8 | 0 | 0 |
| Trainer | 3 | 3 | 0 | 0 |
| Mentorship | 2 | 2 | 0 | 0 |
| Institution | 2 | 2 | 0 | 0 |
| Incubation | 1 | 1 | 0 | 0 |
| Business Studio | 4 | 4 | 0 | 0 |
| Communication | 1 | 1 | 0 | 0 |
| Administration | 3 | 3 | 0 | 0 |
| audit-policy.spec.ts | 8 | 8 | 0 | 0 |
| Permissions and security | 9 | 9 | 0 | 0 |
| Original suite: commerce | 5 | 5 | 0 | 0 |
| Original suite: finance | 6 | 6 | 0 | 0 |
| mobile-touch.spec.ts | 35 | 35 | 0 | 0 |
| Original suite: platform | 10 | 10 | 0 | 0 |
| audit-redesign.spec.ts | 12 | 12 | 0 | 0 |

## Phases

| Phase | Status |
|---|---|
| 1 Inventory | Done |
| 2 Registration, verification, login, profile | Done |
| 3 Identity, organization, roles | Done |
| 4 All 20 dashboards | Done |
| 5 Modules and functions | Done (see module table; areas not tested listed below) |
| 6 End-to-end journeys 1-8 | Done |
| 7 Data consistency | Done |
| 8 Authorization and security (simulated) | Done |
| 9 Responsive, visual, animation | Done |
| 10 Technical checks, regression | Done |

## BLOCKED (needs your decision or outside scope)

- **Real PSP, SMS and email delivery**: External services are out of prototype scope (AP-22). All are simulated and labelled DEMO; callbacks, outbox and duplicates are tested.
- **Server-side security**: Frontend-only prototype. Service-layer and record checks are simulated in the browser (BUG-033..036); a backend must repeat them.
- **Real AI provider (FR-AI-003/006 filtering, redaction)**: AI is canned sample text. Labelling, logging, never-auto-apply and quota are tested.
- **Mentorship and incubation rules (AP-05), incubation scoring weights**: Appendix-only features; built as labelled working assumptions.
- **Logo change**: On hold by your instruction; not touched.

## DECIDED by the project owner (08 Dec 2026)

- **FR-ORD-007 seller response window**: Decided 08 Dec 2026: 48 hours. Built: unanswered paid orders expire, are cancelled with a refund request for Finance, both sides notified, audited (POL-ORD-01..03).
- **Dispute timelines**: Decided 08 Dec 2026: open until 7 days after delivery; seller replies within 3 days, overdue replies alert operations. Built and tested (POL-DSP-01..04). Evidence rules and the decision stay with operations.
- **VAT, fee and plan values**: Decided 08 Dec 2026: stay as labelled sample values (10% commission, 499/999/1,999). No change.
- **BR-003 effect on Mitu's sample offer**: Decided 08 Dec 2026: keep as is; her offer waits for seller verification.
- **Merge and go live**: Approved 08 Dec 2026: audit branch merged to main and deployed.

## NOT TESTED

- Cross-browser (Firefox, Safari) and real phones: only Chrome (desktop and emulated widths) was used.
- Automated accessibility scan (axe) and screen-reader pass: not run; only label/role checks inside the tests.
- Unit/component tests: the project has none; all evidence is end-to-end and crawler based.
- Performance and load NFRs (1,000 concurrent sessions etc.): not measurable in a browser-only prototype.
- Video playback, live-class video and real file contents: simulated (DEMO files, sample rooms).
- PWA install/offline: not tested.
- Bangla wording quality: switching and coverage tested; native-speaker review still needed.

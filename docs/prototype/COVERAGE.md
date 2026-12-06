# UddoyktaHub prototype: feature coverage report

Generated 2026-12-06 from `prototype/src/data/trace/*` and the built routes. Regenerate with `python3 scripts/gen-reports.py`.

> **What this report is not.** It is not a claim of SRS compliance. The SRS (v1.1) is itself not approved, 21 of 22 blueprint decisions are still open, and the statuses below are the blueprint's planned implementation mode for each item, checked against what was built. Behaviour was verified end to end only for the flows listed in `TEST-REPORT.md`.

**Priorities and statuses are separate.** P0/P1/P2 come from the SRS and were not changed. A–E describe only how the prototype handles an item:

- **A** Interactive
- **B** Simulated (DEMO)
- **C** UI / architecture only
- **D** Deferred
- **E** Needs decision

Everything simulated carries a DEMO label in the app. There is no wallet, escrow, stored balance or money movement anywhere (BR-012, C-02).

## 1. SRS items by priority and status

| Priority | A | B | C | D | E | Total |
|---|---|---|---|---|---|---|
| P0 | 61 | 20 | 6 | 10 | 0 | 97 |
| P1 | 36 | 10 | 10 | 8 | 0 | 64 |
| P2 | 0 | 0 | 7 | 0 | 0 | 7 |
| BR (no priority) | 14 | 2 | 2 | 0 | 0 | 18 |
| **Total** | **111** | **32** | **25** | **18** | **0** | **186** |

186 traced items: FRs, business rules (BR) and NFRs. All 18 deferred (D) items are NFRs (performance, availability, recovery, security hardening, observability, quality gates) that a front-end prototype cannot meet or demonstrate. They are not shown as met anywhere in the app.

## 2. The 12 user classes

Every SRS user class has a working persona and home. Visitor uses the public site.

| User class | Demo persona | Home | Dashboards |
|---|---|---|---|
| Visitor | (signed out) | / | public pages |
| Entrepreneur / learner | Rahima | /app/start | D05, D06, D09, D12 |
| Trainer / mentor | Tanvir | /app/train | D04, D16 |
| Institution admin | Nusrat | /app/institution | D03, D12, D15 |
| SME client | Karim | /app/sme | D08, D09 |
| Seller / service provider | Farhan (also Rahima) | /app/sell | D07, D10 |
| Buyer / corporate buyer | Sadia (also Karim, Rahima) | /app/buy | D11 |
| Marketplace operations | Arif | /app/ops | D02, D15 |
| Finance | Shirin | /app/finance | D13 |
| Support | Mahmud | /app/support/dashboard | D14 |
| Platform admin | Ayesha | /app/admin | D01, D16, D17, D18, D20 and all others |
| Auditor (read-only) | Jamal | /app/audit | D19, D15, finance read-only |

Access between roles follows the **PROPOSED** role-permission matrix (pending AP-08). Inferred cells are not treated as approved, and front-end route checks are not security controls.

## 3. The 20 dashboards: 91 App F functions + 3 blueprint additions = 94

App F functions: **91** (A 56, B 7, C 21, D 2, E 5). Blueprint additions: **3**, marked "Blueprint addition, not SRS" in the app.

| ID | Dashboard | Route | A | B | C | D | E | Additions |
|---|---|---|---|---|---|---|---|---|
| D01 | Super Admin | `/app/admin` | 5 | 0 | 0 | 0 | 0 | System-health tile (C) |
| D02 | Operations & Governance | `/app/ops` | 3 | 0 | 1 | 0 | 0 | — |
| D03 | Institution / Programme | `/app/institution` | 4 | 0 | 1 | 0 | 0 | — |
| D04 | Trainer / Mentor | `/app/train` | 4 | 0 | 1 | 0 | 0 | — |
| D05 | Learner / Student | `/app/learn/dashboard` | 5 | 0 | 0 | 0 | 0 | — |
| D06 | Entrepreneur | `/app/start` | 4 | 0 | 0 | 0 | 0 | — |
| D07 | Freelancer | `/app/sell/freelancer` | 3 | 0 | 0 | 0 | 1 | — |
| D08 | SME / Business Owner | `/app/sme` | 3 | 0 | 1 | 1 | 0 | — |
| D09 | Business Studio | `/app/studio/dashboard` | 2 | 1 | 1 | 0 | 0 | — |
| D10 | Marketplace / Seller | `/app/sell` | 3 | 0 | 0 | 1 | 1 | — |
| D11 | Buyer / Corporate | `/app/buy` | 2 | 0 | 0 | 0 | 2 | — |
| D12 | Incubation & Accelerator | `/app/incubation/dashboard` | 0 | 0 | 4 | 0 | 0 | — |
| D13 | Payment & Finance | `/app/finance` | 2 | 2 | 0 | 0 | 1 | Simulated PSP status changes (B) |
| D14 | Customer Support | `/app/support/dashboard` | 4 | 0 | 1 | 0 | 0 | — |
| D15 | Analytics & Impact | `/app/analytics/impact` | 4 | 0 | 1 | 0 | 0 | — |
| D16 | Content & Knowledge | `/app/content` | 4 | 0 | 0 | 0 | 0 | — |
| D17 | Marketing & Engagement | `/app/admin/marketing/dashboard` | 2 | 0 | 3 | 0 | 0 | — |
| D18 | API & Integration Monitoring | `/app/admin/integrations/dashboard` | 0 | 3 | 1 | 0 | 0 | 'Replay duplicate callback' button (B) |
| D19 | Security & Audit | `/app/audit` | 2 | 1 | 1 | 0 | 0 | — |
| D20 | System & DevOps | `/app/admin/devops/dashboard` | 0 | 0 | 5 | 0 | 0 | — |

**Functions that need a decision (E) or are deferred (D):**

- D07 client opportunities: **E**, FR-ORD-002 (P1; pilot inclusion TBD-10) · Pending AP-15
- D08 products: **D**, FR-MKT-002 product listings; A-04 gates physical goods to later releases
- D10 inventory: **D**, ERD p.44 Product_Service.stock_qty; physical goods gated by A-04
- D10 enquiries: **E**, FR-ORD-002, FR-ORD-003 (P1, TBD-10) · Pending AP-15
- D11 RFQs: **E**, FR-ORD-001 (P1, TBD-10) · Pending AP-15
- D11 quotations: **E**, FR-ORD-003, FR-ORD-004 (P1, TBD-10) · Pending AP-15
- D13 payouts: **E**, App E p.43 Payment & Finance "Payout"; conflicts with BR-012/C-02 (CF-04) · Pending AP-02; external payout evidence reference only

RFQ and quotations (AP-15) are built and interactive under the working assumption "include lightly"; they stay marked as pending the decision. Payouts are not built: only an external payout reference is shown, because a payout feature conflicts with BR-012/C-02 (CF-04, AP-02).

## 4. Screens

Blueprint screens: **108**. With their own page: **104**. Dialogs or layout parts inside a parent page: **4**. Not built: **0**. The app has **137** routes in total (extra routes are dashboards, index pages and public pages such as `/institutions`).

## 5. What is simulated (B, DEMO)

- Payment provider: checkout, callbacks (signed/verified flag), duplicate callbacks, failures, refunds, reconciliation file. An order is paid only after a simulated verified callback (BR-008).
- OTP, MFA, SMS and email: fixed demo code 246810; messages are written to an outbox and never sent.
- AI assistant: canned, labelled advisory output; it never publishes or pays (BR-013).
- File uploads and malware scanning: file names only, nothing is stored or scanned.
- Integrations, uptime, latency, deployments, backups, incidents, campaign reach: generated numbers.
- Sample history in charts before the current month, and all people, organisations and figures (FS figures not adopted, AP-01).

## 6. UI or architecture only (C)

These screens exist so reviewers can see the intended shape, but they do nothing real: incubation (AP-05), D20 DevOps, D17 campaigns/leads/events, system-health tile, retention periods, compliance panel, campuses/units, course feedback forms, API health. Each carries a status C tag and the reason.

## 7. Open decisions

22 decisions in the blueprint. AP-20 received a written go-ahead for the **prototype build only** (06 Dec 2026). The other 21 are open; the app uses labelled working assumptions for them and never presents them as approved rules.

| ID | Decision | Gate |
|---|---|---|
| AP-01 | Adopt FS §5.3 figures as the prototype's sample financial baseline (CF-02, CF-03) | 2 – Can remain open during prototype development |
| AP-02 | Earnings shown as settlement records with no wallet/escrow/payout balance (CF-04) | 1 – Mandatory before prototype development |
| AP-03 | Responsive web/PWA only; native apps stay R4 (CF-05) | 1 – Mandatory before prototype development |
| AP-04 | SRS §14/§2.7 release order is authoritative over App E §6 and App D roadmap (CF-06) | 2 – Can remain open during prototype development |
| AP-05 | Mentorship & Incubation shown UI-only in prototype; new FRs to be drafted for your approval (CF-07) | 1 – Mandatory before prototype development |
| AP-06 | Investor/partner/donor handled as Institution sub-type, no 13th class for now (CF-08) | 2 – Can remain open during prototype development |
| AP-07 | MVP NFR targets per §7 (99.5%, RPO 24 h, RTO 8 h); App E targets later (CF-09, TBD-12) | 2 – Can remain open during prototype development |
| AP-08 | Role-permission matrix: App A as printed cannot be implemented (CF-10). Approve, amend or replace the proposed matrix | 1 – Mandatory before prototype development |
| AP-09 | Unified data model = SRS §6.2 ∪ App E ERD (CF-11) | 2 – Can remain open during prototype development |
| AP-10 | Confirm SRS baseline version 1.0 vs 1.1 (CF-12) | 2 – Can remain open during prototype development |
| AP-11 | Show 10% sample commission labelled configurable (CF-13, TBD-06) | 2 – Can remain open during prototype development |
| AP-12 | UI value chain = Learn → Build → Launch → Earn → Scale (CF-14) | 2 – Can remain open during prototype development |
| AP-13 | Exclude 'data & insights' revenue and unsourced impact claims (CF-15, CF-16) | 2 – Can remain open during prototype development |
| AP-14 | Working brand name and logo use (CF-17) | 2 – Can remain open during prototype development |
| AP-15 | Include RFQ/quotation in prototype as R1 pilot feature (TBD-10) | 1 – Mandatory before prototype development |
| AP-16 | Simulated services in prototype: OTP, MFA, PSP, email/SMS, AI, file scanning, exports — all labelled DEMO | 1 – Mandatory before prototype development |
| AP-17 | Dashboards D12, D17, D20 as view-only placeholders; D13, D18, D19 simulated (CF-20) | 1 – Mandatory before prototype development |
| AP-18 | Correct FS NPV and add FS references (CF-01, CF-22) — source documents unchanged until you approve | 2 – Can remain open during prototype development |
| AP-19 | All 12 TBD items (TBD-01…12) remain open; prototype uses labelled placeholders | 1 – Mandatory before prototype development |
| AP-20 | Approval of this blueprint as the basis for prototype implementation | 1 – Mandatory before prototype development |
| AP-21 | Status of SRS Appendices D, E and F: binding requirements or advisory proposals. Also settles CF-18 (API style), CF-19 (database type) and CF-21 (identity integrations) for the prototype | 1 – Mandatory before prototype development |
| AP-22 | Prototype technical approach: front-end only with mock services and sample data, no backend | 1 – Mandatory before prototype development |

## 8. Known limitations (honest list)

- No backend: all data lives in the browser (localStorage key `uddoyktahub-demo-v1`) and resets per browser. Reset is in the user menu and Admin › Data.
- Role checks are front-end only and follow the PROPOSED matrix; they are not security.
- Feature flags are stored and audited, but most of them do not yet hide the feature they name. Only the wallet flag is enforced (locked off).
- Legal pages are plain-language drafts that restate SRS rules; they are not legal text.
- Pricing (plans 499/999/1,999, 10% commission, cohort 3–15 lakh) is sample data from FS ranges, not approved (TBD-06, AP-01).
- Bangla translations were written for the prototype and need review by a native copy editor.
- Accessibility: keyboard and screen-reader basics were built in (labels, focus, reduced motion), but no formal WCAG audit was run.
- NFRs (performance, availability, recovery, security hardening) are deferred and untested.

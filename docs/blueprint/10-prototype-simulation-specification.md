# Prototype Interaction & Simulation Specification

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Global rules
* **No real money, data or credentials.** No real payments, money movement, PSP or gateway credentials, or personal data. All people, organizations and figures are fictitious sample data.
* **DEMO labelling:**
  * A persistent DEMO ribbon appears on every authenticated page.
  * Each simulated step shows a DEMO badge, and generated documents (certificates, invoices, exports) carry a DEMO watermark.
* **Nothing leaves the browser.** Only static assets are fetched. The mock layer intercepts every `/api/v1` call and answers from an in-browser store.
* **Reset and time controls:** a "Reset demo data" button restores the seed. A DEMO "fast-forward time" control lets windows, renewals and expiries be shown in minutes.
* **Personas:** at least one persona per SRS class (12) plus a multi-role persona (entrepreneur + seller) for role switching.
* **Recommendations stay labelled:** placeholders for open decisions (TBDs, approvals) say so on screen.

## 2. Simulated services
| ID | Service | Screens | How it works | Safeguards | SRS refs |
|---|---|---|---|---|---|
| SIM-01 | Login and registration | P-10, P-12, S-03 | Register creates a local pending account in the browser store; login accepts seeded personas or new demo accounts; password checked against a demo hash; lockout after 5 failures shown. | No real credentials; passwords never leave the browser; DEMO ribbon | FR-IAM-001, FR-IAM-004, FR-IAM-005 |
| SIM-02 | OTP and MFA | P-11, P-12, P-13 | 6-digit code generated client-side, shown in a DEMO banner and in the simulated outbox; expires after 5 minutes; 5 attempts; MFA step forced for ADM/FIN/OPS/AUD personas (code 246810 also shown). | No SMS/email is sent; codes labelled DEMO | FR-IAM-002, FR-IAM-006 |
| SIM-03 | Role switching | S-01, X-08 | Role chip lists the persona's role assignments; switching changes navigation, dashboard and permission checks using the proposed matrix (AP-08) loaded from config. | Proposed matrix labelled "pending approval" | FR-IAM-007, FR-IAM-008, BR-001 |
| SIM-04 | Organization switching | S-01 | Org switcher lists memberships; selection sets activeOrgId in session state; every mock query filters by activeOrgId; trying another org's URL shows 403. | Demonstrates tenant isolation in the UI only; server-side enforcement is production work | FR-ORG-007, §2.5 |
| SIM-05 | Academy enrolment and learning progress | L-01…L-06, L-30…L-33 | Seeded cohorts; invite/import adds enrolments; lesson completion, quiz auto-marking, assignment marking and certificate issue update the mock store; dashboards recompute. | Sample courses; certificate PDF watermarked DEMO | FR-LMS-004…014 |
| SIM-06 | Business Studio workflows | B-01…B-11 | Canvas, persona, offer and worksheet stored per workspace; submitting an offer creates a moderation item; approved offer can become a listing. | Sample templates | FR-BIZ-001…011 |
| SIM-07 | Marketplace browsing | P-03, P-04, P-05 | Client-side search over ~60 seeded listings across sample categories (TBD-02); filters and sort; verification badges from seeded cases. | Sample sellers and categories labelled sample | FR-MKT-006…008 |
| SIM-08 | Seller onboarding and verification | M-01, O-01, X-01 | Evidence upload goes through SIM-15; case appears in X-01; ops approves/rejects; status and badge update. | Single sample verification level (TBD-05) | FR-ORG-004, FR-ORG-005, BR-003 |
| SIM-09 | RFQ and quotation | Q-01…Q-04, X-02 | RFQ distributed to 3 matching seeded sellers by rule; seeded sellers auto-quote after a short delay or the user switches persona to quote; accepting creates an order snapshot. | Pilot feature pending AP-15; label "Pilot" | FR-ORD-001…004 |
| SIM-10 | Order management | Q-05…Q-10, S-04 | Order state machine with the 10 SRS statuses; response/acceptance windows shortened to minutes with a "fast-forward time" DEMO control. | Time controls labelled DEMO | FR-ORD-005…013 |
| SIM-11 | Payment simulation | Q-05, F-01, F-10…F-12, X-18 | DEMO PSP page offers Success / Failure / Timeout; Success emits a signed mock callback event; only the callback handler sets paid; Timeout leaves "unknown" until a mock inquiry; 10% sample fee posts ledger entries; refunds go through maker-checker. | No real money, no PSP credentials, no wallet; "DEMO PAYMENT" watermark | FR-PAY-002…012, BR-008, BR-009, BR-012 |
| SIM-12 | Subscription simulation | P-06, F-04 | Plan purchase uses SIM-11; entitlement counters (e.g. AI drafts per month) enforce limits; renewal/expiry/grace simulated by fast-forward. | Sample prices (TBD-06) | FR-SUB-001…005 |
| SIM-13 | Email and SMS simulation | S-02, P-11, P-13, X-16, X-18 | Every outbound message is rendered from BN/EN templates into the simulated outbox with status queued→sent→delivered (or failed on demand). | Nothing is sent; outbox labelled DEMO | FR-COM-002, FR-COM-004, FR-COM-005 |
| SIM-14 | AI advisory simulation | B-04, M-03, L-02, X-15 | Canned, template-based responses keyed by field and locale; AI notice shown; user must click Insert; quota counter decrements; "Report response" files an AI report; kill switch and "AI unavailable" toggle show fallback. | No AI provider called (TBD-11); every output labelled "AI-generated (DEMO)" | FR-AI-001…008, BR-013 |
| SIM-15 | Document scanning simulation | E-04, L-04, B-07, M-01, O-01, Q-09 | Uploads stay in browser memory; file type/size checked; scan status pending→clean after 2 s; files named "*eicar*" are marked blocked to show the rejection path. | No server storage; DEMO scan | §5.6, FR-BIZ-007 |
| SIM-16 | Export simulation | L-33, F-15, X-10, X-23, L-06, F-03 | CSV/XLSX generated client-side from sample data with masked fields; export event recorded in the audit store; PDFs watermarked DEMO. | Sample data only | FR-ANL-005, FR-LMS-015, FR-GOV-005 |
| SIM-17 | Notifications | S-01 bell, S-02 | Domain events in the mock store create in-app notifications per persona; unread count; deep links. | — | FR-COM-001 |
| SIM-18 | Admin moderation | X-01…X-04, B-11, M-03, Q-10 | Queues populated by user actions and seeds; actions require reason; audit events written; status flows back to the submitter with a notification. | — | FR-MKT-005, FR-ADM-003, FR-GOV-001 |
| SIM-19 | Reporting and analytics | D01–D20, L-32, X-23, F-15 | KPIs computed live from the mock store plus seeded history; GMV and fee revenue shown separately; outcome metrics follow BO-01…06 definitions. | Sample figures based on FS §5.3 if AP-01 approved; labelled sample | FR-ANL-001…007, BO-01…06 |

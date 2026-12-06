# Final Approval & Pending Decisions Register

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

**No item below is approved.** Silence, elapsed time, or approval of another item does not approve anything. AP-20 needs your explicit written approval.

## 1. Decisions you must make before prototype development (gate 1)
| ID | Decision required | Recommended decision (NOT APPROVED) | Why it matters | If left unresolved | SRS evidence |
|---|---|---|---|---|---|
| AP-02 | Earnings shown as settlement records with no wallet/escrow/payout balance (CF-04) | Recommendation: yes – NOT APPROVED | Decides whether any wallet, escrow or payout balance exists; SRS body forbids it in MVP. | Seller earnings (F-02) and D13 payouts stay at status E; legal exposure if built wrongly. | SRS §1.9 p.5; A-03, C-02 p.4; BR-012 p.9; FR-PAY-007 p.13 vs App E p.43 (CF-04) |
| AP-03 | Responsive web/PWA only; native apps stay R4 (CF-05) | Recommendation: yes – NOT APPROVED | Sets the delivery channel and therefore the whole front-end approach. | Prototype channel undefined. | SRS A-02 p.4; §1.9 p.5 vs App D p.38, App E p.39 (CF-05) |
| AP-05 | Mentorship & Incubation shown UI-only in prototype; new FRs to be drafted for your approval (CF-07) | Recommendation: yes – NOT APPROVED | Mentorship and incubation have no FRs; building them adds unapproved scope. | N-01…03, I-01…02, D12, WF-12 have no agreed treatment. | SRS §4 p.10–15 vs App D p.38, App E §3D p.42, ERD p.44 (CF-07) |
| AP-08 | Role-permission matrix: App A as printed cannot be implemented (CF-10). Approve, amend or replace the proposed matrix | Recommendation: Approve or amend the proposed version – NOT APPROVED | Every role-based view and API check depends on the permission matrix. | Role-based prototype views rest on an unapproved matrix; 161 cells undecided. | SRS App A p.37; §2.3 p.7 (CF-10) |
| AP-15 | Include RFQ/quotation in prototype as R1 pilot feature (TBD-10) | Recommendation: yes, labelled pilot – NOT APPROVED | RFQ/quotation is a whole workflow (P1) whose pilot inclusion is open. | Q-01…Q-04 and RFQ dashboard functions stay at status E. | SRS TBD-10 p.33; FR-ORD-001…004 p.12; §14.3 p.32 |
| AP-16 | Simulated services in prototype: OTP, MFA, PSP, email/SMS, AI, file scanning, exports — all labelled DEMO | Recommendation: yes – NOT APPROVED | Defines what is simulated so nothing looks production-ready. | Prototype cannot label services consistently. | SRS §10.2 p.25; FR-IAM-002, FR-PAY-002…004, FR-COM-002, FR-AI-001 |
| AP-17 | Dashboards D12, D17, D20 as view-only placeholders; D13, D18, D19 simulated (CF-20) | Recommendation: yes – NOT APPROVED | Decides which App F functions are interactive, simulated or placeholders. | 35 of 91 App F functions lack full FR coverage and have no agreed treatment. | SRS App F p.47; FR-ANL-001 p.14 (CF-20) |
| AP-19 | All 12 TBD items (TBD-01…12) remain open; prototype uses labelled placeholders | Acknowledge – NOT APPROVED | Twelve TBDs (legal entity, categories, PSP, hosting, verification, pricing, certificates, SLA, privacy law, RFQ, AI, NFR) are open. | Prototype cannot use placeholders without your acknowledgement; production blocked until all resolved. | SRS §15.2 p.33 TBD-01…12; App C p.37 |
| AP-20 | Approval of this blueprint as the basis for prototype implementation | Your decision – NOT APPROVED | Gate for any prototype code. | No coding starts. | SRS App C p.37 (formal approval before implementation) |
| AP-21 | Status of SRS Appendices D, E and F: binding requirements or advisory proposals. Also settles CF-18 (API style), CF-19 (database type) and CF-21 (identity integrations) for the prototype | Recommendation: Body §1–16 binding; App D–F advisory – NOT APPROVED | Decides whether App D–F features (wallet, mobile apps, Kubernetes, NoSQL, GraphQL, NID/KYC, 20 dashboards) are scope. | 70 appendix rows stay ambiguous; CF-18, 19, 21 unresolved. | SRS App E p.45 ("proposed solution architecture"), App F p.47 ("Recommended"), App C p.37 |
| AP-22 | Prototype technical approach: front-end only with mock services and sample data, no backend | Recommendation: Yes – NOT APPROVED | Decides whether the prototype has a backend and database. | Prototype architecture undefined. | SRS §10.2 p.25 (prototype testing as validation) |

## 2. Decisions that can safely stay open during prototype development (gate 2)
The prototype uses labelled working assumptions for these.

| ID | Decision required | Working assumption / recommendation (NOT APPROVED) | Blocks production? | If left unresolved |
|---|---|---|---|---|
| AP-01 | Adopt FS §5.3 figures as the prototype's sample financial baseline (CF-02, CF-03) | Recommendation: yes – NOT APPROVED | No – sample data only | Prototype shows neutral sample numbers labelled "sample"; figures cannot be quoted. |
| AP-04 | SRS §14/§2.7 release order is authoritative over App E §6 and App D roadmap (CF-06) | Recommendation: yes – NOT APPROVED | Yes | Production roadmap cannot be baselined; prototype unaffected. |
| AP-06 | Investor/partner/donor handled as Institution sub-type, no 13th class for now (CF-08) | Recommendation: yes – NOT APPROVED | Yes | Prototype maps partner/donor, freelancer, marketing, DevOps users to existing classes; production RBAC incomplete. |
| AP-07 | MVP NFR targets per §7 (99.5%, RPO 24 h, RTO 8 h); App E targets later (CF-09, TBD-12) | Recommendation: yes – NOT APPROVED | Yes (with TBD-12) | Production infrastructure cannot be sized (TBD-12). |
| AP-09 | Unified data model = SRS §6.2 ∪ App E ERD (CF-11) | Recommendation: yes – NOT APPROVED | Yes | Mock data uses the union, labelled; production schema not baselined. |
| AP-10 | Confirm SRS baseline version 1.0 vs 1.1 (CF-12) | Decision needed – NOT APPROVED | Yes | Traceability keeps citing "v1.1 file / v1.0 content". |
| AP-11 | Show 10% sample commission labelled configurable (CF-13, TBD-06) | Recommendation: yes – NOT APPROVED | Yes (with TBD-06) | Prototype shows 10% labelled sample; production fee basis open (TBD-06). |
| AP-12 | UI value chain = Learn → Build → Launch → Earn → Scale (CF-14) | Recommendation: yes – NOT APPROVED | Yes (final UI wording) | Working wording "Learn → Build → Launch → Earn → Scale" used, labelled. |
| AP-13 | Exclude 'data & insights' revenue and unsourced impact claims (CF-15, CF-16) | Recommendation: yes – NOT APPROVED | Yes | Prototype omits "data & insights" revenue and uses only sourced targets. |
| AP-14 | Working brand name and logo use (CF-17) | Decision needed – NOT APPROVED | Yes | Working name "UddoyktaHub Bangladesh" used and labelled. |
| AP-18 | Correct FS NPV and add FS references (CF-01, CF-22) — source documents unchanged until you approve | Your action on source docs – NOT APPROVED | No for software; needed before the FS is used for investment decisions | No software impact; FS should not be used for investment decisions until corrected. |

## 3. Mandatory before production
| ID | Blocks production? |
|---|---|
| AP-01 | No – sample data only |
| AP-02 | Yes |
| AP-03 | Yes |
| AP-04 | Yes |
| AP-05 | Yes |
| AP-06 | Yes |
| AP-07 | Yes (with TBD-12) |
| AP-08 | Yes |
| AP-09 | Yes |
| AP-10 | Yes |
| AP-11 | Yes (with TBD-06) |
| AP-12 | Yes (final UI wording) |
| AP-13 | Yes |
| AP-14 | Yes |
| AP-15 | Yes (with TBD-10) |
| AP-16 | No – prototype labelling only; production replaces every simulation |
| AP-17 | Yes |
| AP-18 | No for software; needed before the FS is used for investment decisions |
| AP-19 | Yes – every TBD must be resolved (App C p.37) |
| AP-20 | No – production needs separate SRS baseline sign-off (App C p.37) |
| AP-21 | Yes |
| AP-22 | No – prototype only |

Production also requires: all 12 TBDs resolved, ADR-001…008 decided, the 161 permission decisions confirmed, and SRS baseline sign-off (App C p.37).

## 4. Material decisions (22)
| ID | Decision | Blocks prototype? | Blocks production? | Recommended (NOT APPROVED) | Primary approval | Sources |
|---|---|---|---|---|---|---|
| MD-01 | Are SRS Appendices D, E and F binding requirements or advisory proposals? | Yes | Yes | (a) – NOT APPROVED | AP-21 | SRS App E p.45 (para. after lifecycle); App F p.47 §1 heading; App C p.37; App D p.38 |
| MD-02 | Wallet, escrow and payouts | Yes | Yes | (a), with (b) noted for later – NOT APPROVED | AP-02 | SRS §1.9 p.5; A-03, C-02 p.4; BR-012 p.9; FR-PAY-007 p.13 vs App D p.38; App E p.39, p.43; App F D13 p.47 |
| MD-03 | Native mobile apps vs responsive web/PWA | Yes | Yes | (a) – NOT APPROVED | AP-03 | SRS A-02 p.4; §1.9 p.5 vs App D p.38; App E p.39, p.43 |
| MD-04 | Release / phase order | No | Yes | (a) – NOT APPROVED | AP-04 | SRS §2.7 p.8; §14.2 p.32 vs App E §6 p.45; App D p.38 |
| MD-05 | Mentorship & incubation scope | Yes | Yes | (a) – NOT APPROVED | AP-05 | SRS §4 p.10–15 (FR-LMS-005, FR-BIZ-010 only) vs App D p.38; App E §3D p.42; ERD p.44; App F D12 p.47 |
| MD-06 | Roles beyond the 12 SRS classes (investor/partner/donor; freelancer, marketing, DevOps users) | No | Yes | (a) – NOT APPROVED | AP-06 | SRS §2.3 p.7 vs CP §8 p.9; App F p.46 infographic, p.47 inventory |
| MD-07 | NFR and deployment targets | No | Yes | (a) – NOT APPROVED | AP-07 | SRS §7 p.20 (NFR-AVL-001, NFR-DR-001/002) vs App E §4 p.43 |
| MD-08 | Role-permission matrix | Yes | Yes | (a) or (b) – NOT APPROVED | AP-08 | SRS App A p.37; §2.3 p.7 |
| MD-09 | Data model baseline | No | Yes | (a) – NOT APPROVED | AP-09 | SRS §6.2 p.18 vs App E ERD p.44 |
| MD-10 | SRS baseline version | No | Yes | Your decision – NOT APPROVED | AP-10 | File name vs every page footer; cover p.1; App E p.39 cites SRS_v1.0.docx |
| MD-11 | Brand name | No | Yes | Your decision – NOT APPROVED | AP-14 | CP §15 p.15; CP p.17 (independent brand vs eHut vertical) vs SRS/FS covers |
| MD-12 | RFQ / quotation in the first pilot | Yes | Yes | (a) – NOT APPROVED | AP-15 | SRS TBD-10 p.33; FR-ORD-001…004 p.12 (P1); §14.3 p.32 |
| MD-13 | Treatment of App F dashboards and functions without FRs | Yes | Yes | (a) – NOT APPROVED | AP-17 | SRS App F p.47; FR-ANL-001 p.14; §2.3 p.7 |
| MD-14 | API style | No | Yes | (a) – NOT APPROVED | AP-21 → ADR-001 | SRS §5.2 p.16 vs App E p.39, p.43 |
| MD-15 | Database type | No | Yes | (a) – NOT APPROVED | AP-21 → ADR-001 | SRS §6.1 p.18; §9.3 p.23 vs App E §4 p.43; ERD p.44 |
| MD-16 | Identity verification integrations (NID, KYC, SSO) | No | Yes | (a) – NOT APPROVED | AP-21 → ADR-003, TBD-05 | SRS FR-IAM-001/002 p.10; §9.3 p.23 vs App E p.39, p.43 |
| MD-17 | Launch categories and restricted-category policy | No | Yes | Use labelled sample categories – NOT APPROVED | TBD-02 (acknowledged via AP-19) | SRS TBD-02 p.33 |
| MD-18 | Payment service provider | No | Yes | Simulate a generic PSP – NOT APPROVED | TBD-03 / ADR-004 (acknowledged via AP-19) | SRS TBD-03 p.33; ADR-004 p.24; §5.3 p.16 |
| MD-19 | User verification levels | No | Yes | Single sample verification level – NOT APPROVED | TBD-05 (acknowledged via AP-19) | SRS TBD-05 p.33; §8.3 p.21 |
| MD-20 | AI provider and permitted data | No | Yes | Simulated AI only – NOT APPROVED | TBD-11 / ADR-006 (acknowledged via AP-19) | SRS TBD-11 p.33; ADR-006 p.24; §5.5 p.17 |
| MD-21 | Prototype technical approach and simulations | Yes | No | (a) – NOT APPROVED | AP-22, AP-16 | SRS §10.2 p.25 (prototype testing as validation); §2.4 p.7 |
| MD-22 | Approval of the blueprint itself | Yes | No (production needs SRS baseline sign-off, App C p.37) | Your decision – NOT APPROVED | AP-20 | This workbook; SRS App C p.37 |

## 5. Permission decisions
There are 161 cells in the proposed role-permission matrix that need a decision. Each has an ID (PD-001…PD-161) in the workbook sheet *Permission Decisions*, which can be filtered by role, capability and reason. The reasons are:
* R1 (84): the cell is in one of the 7 proposed new rows.
* R2 (11): SME client, which has no column in App A.
* R3 (11): Auditor, whose column is blank in App A.
* R4 (37): the proposed value differs from App A as printed.
* R5 (18): the value matches App A, but App A is misaligned (CF-10), so the value is only inferred.

Inferred values are not approved permissions.

## 6. TBD register (12)
| TBD | Open item | Linked approval | Prototype placeholder |
|---|---|---|---|
| TBD-01 | Final legal entity, ownership and contracting model. | AP-19 | Shown as "eHut Limited (working)" in footer |
| TBD-02 | Final launch categories and prohibited/restricted category policy. | AP-19 | Eight sample service categories, labelled sample |
| TBD-03 | PSP selection, supported payment methods, refund and settlement capability. | AP-19 | Generic simulated PSP (SIM-11) |
| TBD-04 | Hosting provider, region, data residency and DR capability. | AP-19 | Not used by prototype |
| TBD-05 | Detailed user verification levels and evidence requirements by role/category. | AP-19 | Single sample verification level |
| TBD-06 | Final pricing, commission basis, subscription tiers and tax treatment. | AP-11 | 10% sample commission and sample plan prices |
| TBD-07 | Course completion and certificate rules by programme. | AP-19 | Sample rule: all lessons + pass mark + capstone |
| TBD-08 | Support hours, SLA and escalation staffing. | AP-19 | Placeholder SLA timers |
| TBD-09 | Applicable privacy/cybersecurity law interpretation, retention schedule and DPIA need. | AP-19 | Retention screen UI-only |
| TBD-10 | Whether RFQ/quotation is included in first pilot or deferred to R2. | AP-15 | RFQ labelled "Pilot", pending AP-15 |
| TBD-11 | AI provider, permitted data classes, model, usage budget and user notice. | AP-19 | Simulated AI only (SIM-14) |
| TBD-12 | Exact availability, RPO/RTO and concurrency targets against approved budget. | AP-07 | Not used by prototype |

## 7. Conflicts (22) → approvals
| CF | Topic | Linked approval | Status |
|---|---|---|---|
| CF-01 | NPV vs IRR | AP-18 | Pending – NOT APPROVED |
| CF-02 | Year-1 revenue | AP-01 | Pending – NOT APPROVED |
| CF-03 | Year-1 operating targets | AP-01 | Pending – NOT APPROVED |
| CF-04 | Wallet / escrow / payouts | AP-02 | Pending – NOT APPROVED |
| CF-05 | Native mobile apps | AP-03 | Pending – NOT APPROVED |
| CF-06 | Release / phase order | AP-04 | Pending – NOT APPROVED |
| CF-07 | Mentorship & Incubation requirements | AP-05 | Pending – NOT APPROVED |
| CF-08 | Investor / partner / donor role | AP-06 | Pending – NOT APPROVED |
| CF-09 | Deployment & DR targets | AP-07 | Pending – NOT APPROVED |
| CF-10 | Role-permission matrix layout | AP-08 | Pending – NOT APPROVED |
| CF-11 | Data model | AP-09 | Pending – NOT APPROVED |
| CF-12 | Document version | AP-10 | Pending – NOT APPROVED |
| CF-13 | Marketplace commission | AP-11 | Pending – NOT APPROVED |
| CF-14 | Value-chain wording | AP-12 | Pending – NOT APPROVED |
| CF-15 | Data & insights revenue | AP-13 | Pending – NOT APPROVED |
| CF-16 | Impact claims | AP-13 | Pending – NOT APPROVED |
| CF-17 | Brand name and ownership | AP-14 | Pending – NOT APPROVED |
| CF-18 | API style | AP-21 (production: ADR-001) | Pending – NOT APPROVED |
| CF-19 | Database type | AP-21 (production: ADR-001) | Pending – NOT APPROVED |
| CF-20 | Dashboards vs user classes | AP-17 | Pending – NOT APPROVED |
| CF-21 | Identity integrations | AP-21 (production: ADR-003, TBD-05) | Pending – NOT APPROVED |
| CF-22 | Missing references (FS) | AP-18 | Pending – NOT APPROVED |

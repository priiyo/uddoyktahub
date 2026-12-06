# Product Requirements & Prototype Scope

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Purpose
UddoyktaHub is a B2B2C entrepreneurship platform: institutions and corporates fund cohorts, learners train and complete a capstone, Business Studio turns the capstone into a market-ready offer, a moderated service-first marketplace lists it, buyers order and pay through a PSP, and verified outcomes flow back to sponsor reports (SRS §1.3, §2.2, §14.1). The prototype proves this chain end-to-end with sample data so stakeholders can validate it before production (SRS §10.2).

**Success measure (SRS §14.1, BO-02):** a graduate's first verified paid transaction, not course completions.

## 2. Users (all 12 SRS user classes, §2.3)
| Code | User class (SRS §2.3) | Primary workspace | Main dashboards |
|---|---|---|---|
| VIS | Visitor | Public site | — |
| ENT | Entrepreneur / learner | Start, Learn, Studio | D05, D06, D09 |
| TRN | Trainer / mentor | Train | D04 |
| INS | Institution / programme sponsor | Institution | D03, D15 |
| SME | SME client | SME, Studio | D08, D09 |
| SEL | Seller / service provider | Sell | D07, D10 |
| BUY | Buyer / corporate buyer | Buy | D11 |
| OPS | Marketplace operations | Ops | D02 |
| FIN | Finance / billing operator | Finance | D13 |
| SUP | Customer support | Support | D14 |
| ADM | Platform administrator | Admin | D01, D16, D17, D18, D20 |
| AUD | Auditor / compliance reviewer | Audit | D19 |

One account can hold several roles and switch organization context (BR-001, FR-IAM-008). App F dashboards without a matching class (Freelancer, Incubation, Content, Marketing, API monitoring, DevOps) are mapped to existing classes pending AP-06 / AP-17.

## 3. Journey: Learn → Build → Launch → Earn → Scale
| Stage | What the user achieves | Screens | Workflows |
|---|---|---|---|
| Discover | Finds programmes and services; registers | P-01…P-14 | WF-02 |
| Learn | Onboards, assesses readiness, learns in a cohort, earns a certificate | E-01…E-03, L-01…L-12, L-30…L-32 | WF-03, WF-04 |
| Build | Builds canvas, persona, offer, pricing; mentor feedback; capstone | B-01…B-10, L-05, L-12, E-04 | WF-05 |
| Launch | Verifies as seller, publishes profile and listings through moderation | M-01…M-03, B-11, O-01…O-02, X-01…X-02 | WF-05 |
| Earn | Receives RFQs/orders, delivers, gets paid (simulated), sees fee and settlement records | Q-01…Q-10, F-01…F-03, F-10…F-15, S-04 | WF-06, WF-07, WF-10 |
| Scale | Subscriptions, SME packages, sponsor outcome reports, analytics | F-04, B-09, L-33, X-23, D15 | WF-08, WF-11 |

## 4. Module scope and prototype treatment
Counts are functional requirements (FR) per SRS §4. Priority is copied from the SRS and never changed. Status: A interactive · B simulated (DEMO) · C UI only · D deferred · E needs decision.

| Module | Name | FRs | P0 / P1 / P2 | Prototype status of FRs |
|---|---|---|---|---|
| IAM | Identity & access | 12 | 8 / 3 / 1 | A×6 · B×5 · C×1 |
| ORG | Organizations & tenants | 7 | 6 / 0 / 1 | A×4 · B×2 · C×1 |
| ENT | Entrepreneur onboarding & readiness | 7 | 3 / 4 / 0 | A×7 |
| LMS | Academy, courses & cohorts | 17 | 12 / 4 / 1 | A×15 · B×1 · C×1 |
| BIZ | Business Studio | 11 | 4 / 7 / 0 | A×10 · B×1 |
| MKT | Marketplace catalogue | 10 | 8 / 2 / 0 | A×10 |
| ORD | RFQ, quotations & orders | 14 | 7 / 6 / 1 | A×12 · B×1 · C×1 |
| PAY | Payments, fees & settlements | 12 | 10 / 2 / 0 | A×5 · B×6 · C×1 |
| SUB | Subscriptions & contracts | 6 | 1 / 5 / 0 | A×4 · B×2 |
| COM | Notifications & support | 6 | 2 / 3 / 1 | A×3 · B×1 · C×2 |
| AI | AI assistance (advisory) | 8 | 4 / 4 / 0 | A×3 · B×3 · C×2 |
| ANL | Analytics & dashboards | 7 | 2 / 4 / 1 | A×4 · B×2 · C×1 |
| ADM | Administration | 8 | 5 / 2 / 1 | A×4 · B×1 · C×3 |
| GOV | Governance, privacy & audit | 5 | 2 / 3 / 0 | A×1 · B×1 · C×3 |

All 74 P0 FRs are represented in the prototype: each has at least one screen or dashboard, and each has an API endpoint or is cross-cutting (checks V4-D in the workbook). No P1 or P2 requirement is removed; their treatment is below.

## 5. Requirements that are not fully interactive in the prototype
| FR | Priority | Requirement (SRS, shortened) | Prototype status | Production need |
|---|---|---|---|---|
| FR-IAM-002 | P0 | The system shall verify mobile numbers and/or email addresses using expiring one-time verification codes or li | B – Simulated | SMS/email provider adapter, expiring single-use codes, OTP abuse controls (SRS 5.4) |
| FR-IAM-004 | P0 | The system shall support secure login, logout and session revocation. | B – Simulated | Secure session/token handling, server-side revocation |
| FR-IAM-005 | P0 | The system shall provide password reset through a verified contact channel. | B – Simulated | Single-use expiring reset tokens; no account disclosure |
| FR-IAM-006 | P0 | The system shall support multi-factor authentication for privileged roles and configurable risk-based MFA for  | B – Simulated | Real MFA (TOTP/OTP), enforcement on server for privileged routes, step-up auth (NFR-SEC-00 |
| FR-IAM-007 | P0 | The system shall implement role-based access control with organization-level and resource-level authorization. | B – Simulated | Server-side RBAC/ABAC on every API, negative tests, logging of denials (E2E-07) |
| FR-IAM-012 | P2 | The system shall provide an account activity view for login/session history where technically available. | C – UI / architecture only | Session history store; device metadata where available |
| FR-ORG-003 | P0 | The system shall allow an authorized organization owner to invite members and assign organization-scoped roles | B – Simulated | Invitation tokens via email/SMS, acceptance, org-scoped RBAC |
| FR-ORG-006 | P2 | The system shall allow institution administrators to manage campuses, departments or programme units where con | C – UI / architecture only | Org-unit hierarchy model; cohort FK |
| FR-ORG-007 | P0 | The system shall prevent organization users from viewing another organization's confidential participants, con | B – Simulated | Server-side tenant isolation, negative access test suite |
| FR-LMS-015 | P1 | The system shall allow authorized users to export cohort reports with field-level access controls. | B – Simulated | Server-side export with field ACL and audit (FR-GOV-005) |
| FR-LMS-017 | P2 | The system shall support learner feedback and course evaluation forms. | C – UI / architecture only | Anonymity controls, aggregation |
| FR-BIZ-007 | P0 | The system shall allow users to upload business documents and work samples with access classification. | B – Simulated | Malware scanning, signed URLs, classification (5.6, 6.3) |
| FR-ORD-005 | P0 | The system shall allow a buyer to purchase an eligible fixed-price offer through checkout. | B – Simulated | Idempotent order creation, PSP initiation (FR-PAY-002) |
| FR-ORD-014 | P2 | The system shall support repeat-order initiation from a completed order where the listing remains active. | C – UI / architecture only | Order linkage |
| FR-PAY-001 | P0 | The system shall integrate with a contracted PSP through a server-side adapter and secure credentials. | C – UI / architecture only | Server-side PSP adapter, secrets manager (NFR-SEC-009); PSP per TBD-03 |
| FR-PAY-002 | P0 | The system shall initiate payment requests for eligible orders, subscriptions and invoices. | B – Simulated | PSP initiation with unique reference + callback metadata |
| FR-PAY-003 | P0 | The system shall verify PSP callbacks using provider-supported signature/authentication validation. | B – Simulated | Signature/auth verification, server-side status inquiry (BR-008) |
| FR-PAY-004 | P0 | The system shall process payment callbacks idempotently. | B – Simulated | Idempotency keys + unique constraints |
| FR-PAY-005 | P0 | The system shall reconcile payment status against PSP transaction inquiry or settlement reports where availabl | B – Simulated | Settlement report ingestion, matching engine |
| FR-PAY-008 | P1 | The system shall support refund initiation where permitted by PSP and approved policy. | B – Simulated | PSP refund API per contract |
| FR-PAY-009 | P1 | The system shall generate downloadable invoices/receipts with unique identifiers and required tax fields subje | B – Simulated | Invoice numbering, tax fields per tax advice |
| FR-SUB-003 | P1 | The system shall initiate subscription checkout through the configured PSP. | B – Simulated | PSP + verification |
| FR-SUB-004 | P1 | The system shall enforce plan entitlements and usage limits server-side. | B – Simulated | Server-side entitlement enforcement |
| FR-COM-002 | P0 | The system shall send transactional email/SMS through approved providers where consent and provider capability | B – Simulated | Email/SMS providers, consent, delivery logging |
| FR-COM-004 | P1 | The system shall provide notification templates in Bangla and English. | C – UI / architecture only | Template engine with validation |
| FR-COM-005 | P2 | The system shall provide message delivery status where provider callbacks are available. | C – UI / architecture only | Provider callbacks |
| FR-AI-001 | P1 | The system shall provide optional AI assistance for business descriptions, listing drafts, learning explanatio | B – Simulated | AI gateway + approved provider (TBD-11); feature can be disabled (14.2) |
| FR-AI-003 | P0 | The system shall apply prompt templates, input validation, content policy checks and output filtering for AI f | B – Simulated | Prompt templates, input/output filters |
| FR-AI-005 | P1 | The system shall enforce per-user and per-plan AI usage quotas and cost controls. | B – Simulated | Per-user/plan quotas, cost ceilings, kill switch |
| FR-AI-006 | P0 | The system shall avoid sending sensitive personal, financial or confidential business data to AI providers unl | C – UI / architecture only | Data minimisation + redaction pipeline; DPIA (TBD-09) |
| FR-AI-007 | P1 | The system shall log AI model/provider, prompt template version, timestamp, token/cost metadata and safety out | C – UI / architecture only | AIUsageEvent logging |
| FR-ANL-005 | P1 | The system shall provide configurable date filters and CSV/XLSX export for authorized reports. | B – Simulated | Server-side export with audit |
| FR-ANL-006 | P1 | The system shall support anonymized or aggregated impact reporting for approved programmes. | B – Simulated | Anonymisation / suppression rules |
| FR-ANL-007 | P2 | The system shall maintain metric definitions and version changes to prevent silent KPI restatement. | C – UI / architecture only | Metric catalogue governance |
| FR-ADM-001 | P0 | The system shall provide an administrative console protected by MFA and privileged role controls. | B – Simulated | MFA + privileged roles enforced server-side |
| FR-ADM-006 | P2 | The system shall support configurable content banners, announcements, help pages and FAQs. | C – UI / architecture only | CMS |
| FR-ADM-007 | P1 | The system shall provide feature flags to enable or disable modules and categories by environment or cohort. | C – UI / architecture only | Flag service with audit |
| FR-ADM-008 | P1 | The system shall support data export and account closure workflows subject to retention and legal hold rules. | C – UI / architecture only | Time-limited authenticated exports; legal hold checks |
| FR-GOV-001 | P0 | The system shall maintain audit events for authentication, authorization failures, consent, profile changes, m | B – Simulated | Audit pipeline with correlation IDs |
| FR-GOV-003 | P0 | The system shall apply configurable retention schedules to personal data, learning records, financial records, | C – UI / architecture only | Retention jobs with deletion/anonymisation logs; schedule per TBD-09 |
| FR-GOV-004 | P1 | The system shall support legal hold on records subject to dispute, audit or legal preservation. | C – UI / architecture only | Legal hold flag blocking deletion jobs |
| FR-GOV-005 | P1 | The system shall record data export events and alert on suspicious bulk extraction patterns where configured. | C – UI / architecture only | Export audit + anomaly alerting |

## 6. Non-functional requirements
All 38 NFRs (23 P0 / 15 P1) stay production requirements. The prototype demonstrates the user-visible parts only: responsive layout from 360 px (§2.4), Bangla/English (FR-IAM-003), WCAG 2.2 AA (UI requirements), DEMO labelling. Performance, availability, DR, security testing and data-residency NFRs are production work (see the Traceability Matrix, status C/D).

## 7. Out of scope for the prototype
Real payments or money movement, real SMS/email, real AI provider, real identity verification, server-side storage, production credentials, real personal data, native mobile apps (A-02), wallet/escrow/payouts (BR-012), mentorship and incubation logic (AP-05).

## 8. Scope limits that depend on your decisions
Gate-1 approvals (must be decided before prototype development): AP-02, AP-03, AP-05, AP-08, AP-15, AP-16, AP-17, AP-19, AP-20, AP-21, AP-22. See document 13.

## 9. Acceptance
Each screen has prototype acceptance criteria in the workbook sheet *Screen & Journey Spec*. The prototype as a whole is accepted when WF-01 (golden path) can be demonstrated end-to-end by switching personas, every simulated step shows a DEMO label, and the stakeholder walkthroughs of SRS §10.2 have been run.

# API Design Catalogue

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Conventions
* **Base and contract:** `/api/v1`, JSON only, OpenAPI 3.1 contract generated from code (SRS §5.2). The prototype mock layer serves the same contract.
* **Authentication:** session cookie (HttpOnly, Secure, SameSite=Lax) and a CSRF token for browser clients; scoped service credentials for integrations.
* **Context:** the active organization and role come from the session, never from the request body. `POST /me/context` switches them.
* **Authorization:** permission check on every endpoint against the proposed role-permission matrix (AP-08). A tenant mismatch returns 403 and writes an audit event.
* **Validation:** Zod schemas shared with the front end. Errors use RFC 9457 `application/problem+json`, with field errors and a correlation ID.
* **Pagination:** `?page=&pageSize=` (maximum 100), and `sort=field,-field`.
* **Idempotency:** an `Idempotency-Key` header is required on payment, order and refund POSTs. PSP callbacks are deduplicated on the provider event ID (FR-PAY-004).
* **Audit:** every endpoint marked *Audit = Yes* writes an `audit_events` row with actor, role, organization, before and after values, IP and correlation ID (FR-GOV-001).
* **Rate limits:** applied to OTP, login, search and AI endpoints.
* **Versioning:** breaking changes go to `/api/v2`; deprecations are announced through the API changelog.

## 2. Endpoint summary
| Module | Endpoints |
|---|---|
| ADM | 7 |
| AI | 4 |
| ANL | 7 |
| BIZ | 13 |
| COM | 8 |
| ENT | 8 |
| GOV | 6 |
| IAM | 19 |
| LMS | 20 |
| MKT | 12 |
| ORD | 17 |
| ORG | 9 |
| PAY | 14 |
| SUB | 7 |

## 3. Full catalogue
Request and response details per endpoint are in the workbook sheet *API Catalogue*.

| ID | Method | Path | Purpose | Access | Validation | Audit | SRS refs |
|---|---|---|---|---|---|---|---|
| EP-001 | POST | /api/v1/auth/register | Register with mobile or email + password, record consents | VIS | E.164 BD mobile or RFC email; password policy; consent versions required; duplicate → generic message | Yes | FR-IAM-001, FR-IAM-009 |
| EP-002 | POST | /api/v1/auth/otp/send | Send verification / login / reset code | VIS, any | Rate limit per identifier and IP; purpose enum | Yes | FR-IAM-002, FR-IAM-005 |
| EP-003 | POST | /api/v1/auth/otp/verify | Verify code | VIS, any | 6 digits; expiry; max attempts | Yes | FR-IAM-002 |
| EP-004 | POST | /api/v1/auth/login | Password or passwordless login; returns MFA challenge if required | VIS | Lockout policy; generic errors | Yes | FR-IAM-004, FR-IAM-006 |
| EP-005 | POST | /api/v1/auth/mfa/verify | Complete MFA step | any | TOTP/OTP window | Yes | FR-IAM-006, FR-ADM-001 |
| EP-006 | POST | /api/v1/auth/logout | Revoke current session | any | — | Yes | FR-IAM-004 |
| EP-007 | POST | /api/v1/auth/password/reset | Reset password after verified OTP | VIS, any | OTP token; password policy | Yes | FR-IAM-005 |
| EP-008 | GET | /api/v1/me | Current user, role assignments, active org/role, locale | any | — | No  | FR-IAM-003, FR-IAM-008 |
| EP-009 | PATCH | /api/v1/me | Update permitted profile fields and preferences | self | Field allowlist; locale bn\|en | Yes | FR-IAM-010, FR-COM-003 |
| EP-010 | POST | /api/v1/me/context | Switch active organization and role | self | Must hold an active assignment for that org/role | Yes | FR-IAM-008, FR-ORG-007 |
| EP-011 | GET | /api/v1/me/sessions | List sessions and login history | self | — | No  | FR-IAM-012 (P2) |
| EP-012 | DELETE | /api/v1/me/sessions/{id} | Revoke a session | self | Own sessions only | Yes | FR-IAM-004 |
| EP-013 | GET | /api/v1/me/consents | Consent history | self | — | No  | FR-GOV-002 |
| EP-014 | POST | /api/v1/me/data-requests | Submit access/correction/export/closure request | self | Kind enum | Yes | FR-GOV-002, FR-IAM-011 |
| EP-015 | GET | /api/v1/admin/users | Search users | ADM, SUP (masked), AUD (read) | Pagination; masked fields for SUP | No  | FR-IAM-011 |
| EP-016 | POST | /api/v1/admin/users/{id}/status | Suspend / reactivate / restrict / close | ADM | Reason required; MFA step-up | Yes | FR-IAM-011, BR-014 |
| EP-017 | GET | /api/v1/roles | Roles and permission matrix (proposed, AP-08) | ADM, AUD | — | No  | FR-IAM-007 |
| EP-018 | POST | /api/v1/role-assignments | Grant a role (privileged → approval request) | ADM, INS (org-scoped) | Maker-checker for privileged; time-bound option | Yes | FR-IAM-007, FR-ADM-004, FR-ORG-003 |
| EP-019 | DELETE | /api/v1/role-assignments/{id} | Revoke a role | ADM, INS (org-scoped) | Cannot revoke own last admin role | Yes | FR-IAM-007 |
| EP-020 | POST | /api/v1/organizations | Create organization profile | any authenticated | Type enum; required legal fields | Yes | FR-ORG-001, FR-ORG-002 |
| EP-021 | GET | /api/v1/organizations/{orgId} | Get organization | org members, OPS, ADM, AUD | Tenant check | No  | FR-ORG-001, FR-ORG-007 |
| EP-022 | PATCH | /api/v1/organizations/{orgId} | Update organization profile | org owner | Material changes re-open verification | Yes | FR-ORG-001 |
| EP-023 | POST | /api/v1/organizations/{orgId}/verification | Submit / resubmit for verification with evidence | org owner | Evidence files scanned clean | Yes | FR-ORG-004, FR-ORG-005 |
| EP-024 | GET | /api/v1/organizations/{orgId}/members | List members | org owner, org members (read) | Tenant check | No  | FR-ORG-003 |
| EP-025 | POST | /api/v1/organizations/{orgId}/invitations | Invite member with org-scoped role | org owner | Identifier format; role allowed for org type | Yes | FR-ORG-003 |
| EP-026 | GET | /api/v1/organizations/{orgId}/units | List campuses/departments | INS | — | No  | FR-ORG-006 (P2) |
| EP-027 | GET | /api/v1/ops/verification-cases | Verification queue | OPS, ADM, AUD (read) | Filters: subject type, status, age | No  | FR-ADM-003, FR-ORG-004 |
| EP-028 | POST | /api/v1/ops/verification-cases/{id}/decision | Approve / reject / request resubmission | OPS | Reason required on reject; reviewer ≠ subject | Yes | FR-ORG-005, BR-003 |
| EP-029 | GET | /api/v1/me/entrepreneur-profile | Get onboarding profile and draft | ENT | — | No  | FR-ENT-001, FR-ENT-005 |
| EP-030 | PUT | /api/v1/me/entrepreneur-profile | Save onboarding answers / draft | ENT | Step schema; partial allowed when draft | No  | FR-ENT-001, FR-ENT-002, FR-ENT-005 |
| EP-031 | POST | /api/v1/me/readiness-assessments | Calculate readiness score and action plan | ENT | Criteria version pinned | No  | FR-ENT-003, FR-ENT-004 |
| EP-032 | PATCH | /api/v1/me/action-tasks/{id} | Update task state | ENT | State enum | No  | FR-ENT-004 |
| EP-033 | GET | /api/v1/me/portfolio | List portfolio items | ENT, SEL | — | No  | FR-ENT-006 |
| EP-034 | POST | /api/v1/me/portfolio | Add portfolio item | ENT, SEL | Kind enum; file scanned | No  | FR-ENT-006 |
| EP-035 | GET | /api/v1/me/milestones | Milestone events | ENT | — | No  | FR-ENT-007 |
| EP-036 | POST | /api/v1/me/milestones | Record launch milestone evidence | ENT | Revenue milestone only system-created from verified payment | Yes | FR-ENT-007 |
| EP-037 | GET | /api/v1/courses | Public course catalogue | VIS, any | Filters: language, level, format | No  | §1.4, §2.3 |
| EP-038 | POST | /api/v1/courses | Create course | ADM, content manager (TRN assigned) | Required metadata BN/EN | Yes | FR-LMS-001, FR-LMS-003 |
| EP-039 | PUT | /api/v1/courses/{id}/versions/{v}/structure | Save modules, lessons, resources, assessments | ADM, TRN (assigned) | Draft versions only | Yes | FR-LMS-002, FR-LMS-010…012 |
| EP-040 | POST | /api/v1/courses/{id}/versions/{v}/transition | Submit / approve / publish / retire version | ADM (reviewer) | Reviewer ≠ author | Yes | FR-LMS-016 |
| EP-041 | GET | /api/v1/programmes | List programmes (tenant) | INS, ADM, AUD | Tenant scope | No  | FR-LMS-004 |
| EP-042 | POST | /api/v1/programmes | Create programme | INS | Linked contract optional | Yes | FR-LMS-004 |
| EP-043 | POST | /api/v1/cohorts | Request / create cohort | INS | Seats > 0; dates; approved programme | Yes | FR-LMS-004, FR-LMS-007 |
| EP-044 | GET | /api/v1/cohorts/{id} | Cohort detail and dashboard metrics | INS, TRN (assigned), ADM, AUD | Tenant + assignment check | No  | FR-LMS-014, FR-ANL-003 |
| EP-045 | PUT | /api/v1/cohorts/{id}/staff | Assign trainers, mentors, coordinators | INS, ADM | Users must hold TRN role | Yes | FR-LMS-005 |
| EP-046 | POST | /api/v1/cohorts/{id}/enrolments | Nominate / invite / self-enrol | INS, ENT (self) | Capacity, window, eligibility | Yes | FR-LMS-006, FR-LMS-007 |
| EP-047 | POST | /api/v1/cohorts/{id}/imports | Validate bulk import file (dry run) | INS | Approved template; checksum; row errors returned | Yes | FR-LMS-006, §6.5 |
| EP-048 | POST | /api/v1/imports/{id}/apply | Apply or roll back an import | INS | Only validated batch | Yes | FR-LMS-006, §6.5 |
| EP-049 | PUT | /api/v1/cohorts/{id}/attendance | Record attendance for a session date | TRN (assigned), INS coordinator | Enrolled learners only | Yes | FR-LMS-008 |
| EP-050 | GET | /api/v1/me/enrolments | My courses and progress | ENT/learner | — | No  | FR-LMS-009 |
| EP-051 | POST | /api/v1/me/enrolments/{id}/progress | Mark lesson complete | learner | Lesson belongs to enrolled version | No  | FR-LMS-009 |
| EP-052 | POST | /api/v1/assessments/{id}/attempts | Submit quiz / assignment / capstone | learner | Due date; attempts; file types | Yes | FR-LMS-010…012 |
| EP-053 | POST | /api/v1/attempts/{id}/marking | Mark with rubric and feedback | TRN (assigned) | Score within rubric | Yes | FR-LMS-011, FR-LMS-012 |
| EP-054 | GET | /api/v1/certificates/verify/{code} | Public certificate verification | VIS | Rate limited | No  | FR-LMS-013 |
| EP-055 | GET | /api/v1/cohorts/{id}/export | Export cohort report (CSV/XLSX) | INS, ADM | Field-level masking; logged | Yes | FR-LMS-015, FR-GOV-005 |
| EP-056 | POST | /api/v1/courses/{id}/feedback | Course feedback | learner | P2 | No  | FR-LMS-017 (P2) |
| EP-057 | GET | /api/v1/workspaces/{id} | Workspace overview | ENT (owner), mentor (shared), SME | Owner or shared | No  | FR-BIZ-001 |
| EP-058 | POST | /api/v1/workspaces | Create business workspace | ENT, SME | One per business profile | No  | FR-BIZ-001 |
| EP-059 | PUT | /api/v1/workspaces/{id}/canvas | Save canvas version | ENT | Field lengths | No  | FR-BIZ-002 |
| EP-060 | PUT | /api/v1/workspaces/{id}/personas/{pid} | Save persona | ENT | — | No  | FR-BIZ-003 |
| EP-061 | POST | /api/v1/workspaces/{id}/offers | Create offer draft | ENT, SEL | Price ≥ 0; lead time ≥ 0 | No  | FR-BIZ-004 |
| EP-062 | POST | /api/v1/offers/{id}/submit | Submit offer for review / capstone | ENT, SEL | Required fields complete | Yes | FR-BIZ-004, FR-LMS-012 |
| EP-063 | PUT | /api/v1/workspaces/{id}/worksheets/{wid} | Save pricing & cost worksheet | ENT, SME | Numeric | No  | FR-BIZ-005 |
| EP-064 | GET | /api/v1/templates | Content templates by kind and locale | any | — | No  | FR-BIZ-006 |
| EP-065 | POST | /api/v1/workspaces/{id}/documents | Upload document with classification | ENT, SME | Allowlisted MIME; size; scan | Yes | FR-BIZ-007, §5.6 |
| EP-066 | PATCH | /api/v1/launch-tasks/{id} | Update launch task | ENT | — | No  | FR-BIZ-008 |
| EP-067 | POST | /api/v1/workspaces/{id}/mentor-comments | Mentor comment with action items | TRN (assigned mentor) | Workspace shared with mentor | Yes | FR-BIZ-010 |
| EP-068 | POST | /api/v1/sme/readiness-checks | Run SME digital-readiness check | SME | Answer schema | No  | FR-BIZ-009 |
| EP-069 | POST | /api/v1/workspaces/{id}/publish | Publish approved profile/portfolio | ENT, SEL | Profile approved; consent to publish | Yes | FR-BIZ-011 |
| EP-070 | GET | /api/v1/categories | Category tree | any | — | No  | FR-MKT-001 |
| EP-071 | PUT | /api/v1/admin/categories/{id} | Create / edit category | ADM | Slug unique; attribute schema valid | Yes | FR-MKT-001, FR-ADM-002 |
| EP-072 | GET | /api/v1/listings | Public search | VIS, any | Keyword, category, location, price range, attributes; published only | No  | FR-MKT-006 |
| EP-073 | GET | /api/v1/listings/{id} | Listing detail with current version and fee notice | VIS, any | Published or owner | No  | FR-MKT-003, FR-MKT-008 |
| EP-074 | POST | /api/v1/listings | Create listing draft | SEL (verified) | Seller verified; category active | Yes | FR-MKT-002, BR-003 |
| EP-075 | POST | /api/v1/listings/{id}/versions | Save new version (revision history) | SEL (owner) | Material-term lock when active orders | Yes | FR-MKT-003, FR-MKT-004, FR-MKT-010 |
| EP-076 | POST | /api/v1/listings/{id}/submit | Submit for moderation | SEL (owner) | Required fields | Yes | FR-MKT-005 |
| EP-077 | GET | /api/v1/ops/moderation | Moderation queue | OPS, ADM, AUD (read) | Filters | No  | FR-MKT-005, FR-ADM-003 |
| EP-078 | POST | /api/v1/ops/moderation/{subjectType}/{id} | Approve / reject / request revision / suspend / expire | OPS | Reason code; segregation of duties | Yes | FR-MKT-005 |
| EP-079 | PUT | /api/v1/me/saved-listings/{listingId} | Save / unsave listing | BUY, ENT, SME | Eligible listing | No  | FR-MKT-007 |
| EP-080 | POST | /api/v1/listings/{id}/reports | Report listing | any authenticated | One open report per user/listing | Yes | FR-MKT-009 |
| EP-081 | GET | /api/v1/ops/reports | Reports queue | OPS | — | No  | FR-MKT-009 |
| EP-082 | POST | /api/v1/rfqs | Create RFQ | BUY, ENT, SME, INS | Budget min ≤ max; future deadline; pilot flag (AP-15) | Yes | FR-ORD-001 |
| EP-083 | POST | /api/v1/rfqs/{id}/distribution | Distribute RFQ to eligible providers | OPS, system rule | Eligible verified sellers only | Yes | FR-ORD-002 |
| EP-084 | GET | /api/v1/me/rfq-invitations | Seller RFQ inbox | SEL | Invited only | No  | FR-ORD-002 |
| EP-085 | POST | /api/v1/rfqs/{id}/quotes | Submit quotation | SEL (invited) | Validity date; one active quote | Yes | FR-ORD-003 |
| EP-086 | POST | /api/v1/quotes/{id}/accept | Accept quote and create order from snapshot | BUY (RFQ owner) | Quote valid; snapshot frozen | Yes | FR-ORD-004 |
| EP-087 | POST | /api/v1/orders | Create order from fixed-price listing (checkout) | BUY, ENT, SME, INS | Listing published; terms accepted; fee snapshot | Yes | FR-ORD-005, UI-008 |
| EP-088 | GET | /api/v1/orders | My orders (buying / selling) | order parties; OPS, SUP (masked), FIN, AUD (read) | Party or scoped role | No  | FR-ORD-006 |
| EP-089 | GET | /api/v1/orders/{id} | Order detail with timeline and terms snapshot | order parties, OPS, SUP, FIN, AUD | Party or scoped role | No  | FR-ORD-006, FR-MKT-010 |
| EP-090 | POST | /api/v1/orders/{id}/transition | Seller accept/decline, start, deliver; buyer confirm/raise issue | order parties | State machine; response and acceptance windows | Yes | FR-ORD-006, FR-ORD-007, FR-ORD-009 |
| EP-091 | POST | /api/v1/orders/{id}/milestones | Add / update milestone with evidence | SEL (party), BUY (accept) | Evidence scanned | Yes | FR-ORD-008 |
| EP-092 | GET | /api/v1/orders/{id}/messages | Order thread | order parties, OPS, SUP | Party or assigned staff | No  | FR-ORD-010 |
| EP-093 | POST | /api/v1/orders/{id}/messages | Post message | order parties, OPS, SUP | Attachment scan | No  | FR-ORD-010 |
| EP-094 | POST | /api/v1/orders/{id}/cancellation-requests | Request cancellation | order parties | Policy applies | Yes | FR-ORD-011, BR-011 |
| EP-095 | POST | /api/v1/orders/{id}/disputes | Raise dispute | order parties | Reason code; evidence | Yes | FR-ORD-012 |
| EP-096 | POST | /api/v1/ops/disputes/{id}/resolution | Resolve dispute (may request refund) | OPS | Outcome + reason (BR-011) | Yes | FR-ORD-012, BR-011 |
| EP-097 | POST | /api/v1/orders/{id}/reviews | Rate completed order | order parties | Completed only; once per party | Yes | FR-ORD-013 |
| EP-098 | POST | /api/v1/orders/{id}/repeat | Repeat order | BUY | P2; listing active | Yes | FR-ORD-014 (P2) |
| EP-099 | POST | /api/v1/payments/intents | Initiate payment for order / subscription / invoice | payer | Amount from server; idempotency key | Yes | FR-PAY-002 |
| EP-100 | GET | /api/v1/payments/intents/{id} | Payment status (never trusts redirect) | payer, FIN | — | No  | FR-PAY-002, BR-008, §2.5 |
| EP-101 | POST | /api/v1/psp/{psp}/callbacks | PSP callback (server-to-server) | PSP (signed) | Signature verification; idempotent on event id | Yes | FR-PAY-003, FR-PAY-004 |
| EP-102 | POST | /api/v1/finance/reconciliation-runs | Run reconciliation (inquiry / settlement report) | FIN | Period; source | Yes | FR-PAY-005 |
| EP-103 | POST | /api/v1/finance/reconciliation-exceptions/{id}/resolve | Resolve exception | FIN | Resolution note required | Yes | FR-PAY-005 |
| EP-104 | GET | /api/v1/finance/fee-schedules | Fee schedules | FIN, ADM, AUD | — | No  | FR-PAY-006 |
| EP-105 | POST | /api/v1/finance/fee-schedules | Propose new effective-dated fee schedule | FIN, ADM | Future effective date; maker-checker | Yes | FR-PAY-006, BR-010, FR-ADM-004 |
| EP-106 | GET | /api/v1/finance/ledger | Ledger entries (append-only) | FIN, AUD (read) | Filters | No  | FR-PAY-007, FR-PAY-012 |
| EP-107 | GET | /api/v1/me/settlements | Seller fee and settlement records | SEL | Own only | No  | FR-PAY-007, BR-012 |
| EP-108 | POST | /api/v1/finance/refunds | Initiate refund | FIN (maker), OPS (request) | Amount ≤ captured; approval | Yes | FR-PAY-008, BR-011 |
| EP-109 | POST | /api/v1/finance/adjustments | Manual reconciliation entry | FIN | Reason + evidence; maker-checker | Yes | FR-PAY-011 |
| EP-110 | GET | /api/v1/invoices | Invoices and receipts | payer, INS, FIN | Own / org / finance scope | No  | FR-PAY-009 |
| EP-111 | GET | /api/v1/invoices/{id}/document | Download invoice/receipt | payer, INS, FIN | — | Yes | FR-PAY-009 |
| EP-112 | GET | /api/v1/finance/reports/{report} | Payment, fee, refund, reconciliation, exception reports | FIN, AUD | Date range; GMV separated from fee revenue | Yes | FR-PAY-010 |
| EP-113 | GET | /api/v1/plans | Plans and feature comparison | VIS, any | Active plans | No  | FR-SUB-002 |
| EP-114 | PUT | /api/v1/admin/plans/{code} | Create / edit plan | ADM | Maker-checker for price changes | Yes | FR-SUB-001 |
| EP-115 | POST | /api/v1/subscriptions | Start subscription checkout | ENT, SME, INS | Eligible audience | Yes | FR-SUB-003 |
| EP-116 | POST | /api/v1/subscriptions/{id}/change | Upgrade / downgrade / cancel | subscriber | Rules per FR-SUB-005 | Yes | FR-SUB-005 |
| EP-117 | GET | /api/v1/me/entitlements | Entitlements and usage | any | — | No  | FR-SUB-004 |
| EP-118 | GET | /api/v1/organizations/{orgId}/contracts | Institution contracts and milestones | INS, FIN, ADM | Tenant scope | No  | FR-SUB-006 |
| EP-119 | POST | /api/v1/organizations/{orgId}/contracts | Create contract with billing milestones | ADM, FIN | Seats; dates; amounts | Yes | FR-SUB-006 |
| EP-120 | GET | /api/v1/me/notifications | In-app notifications | any | — | No  | FR-COM-001 |
| EP-121 | POST | /api/v1/me/notifications/read | Mark read | any | Own only | No  | FR-COM-001 |
| EP-122 | GET | /api/v1/admin/notification-templates | Templates BN/EN | ADM | — | No  | FR-COM-004 |
| EP-123 | PUT | /api/v1/admin/notification-templates/{code} | Edit template version | ADM | Placeholders valid; OTP templates separate | Yes | FR-COM-004, §5.4 |
| EP-124 | GET | /api/v1/admin/outbound-messages | Delivery status log | ADM, SUP (masked) | — | No  | FR-COM-002, FR-COM-005 |
| EP-125 | POST | /api/v1/support/tickets | Create ticket | any authenticated, VIS (enquiry) | Category, severity, description | Yes | FR-COM-006, §13.3 |
| EP-126 | GET | /api/v1/support/tickets | Ticket queue / my tickets | SUP, requester | Masked data for SUP | No  | FR-COM-006 |
| EP-127 | POST | /api/v1/support/tickets/{id}/actions | Assign, comment, escalate, resolve | SUP, OPS, FIN (escalations) | Resolution note on resolve | Yes | FR-COM-006 |
| EP-128 | POST | /api/v1/ai/drafts | Request AI draft (description, listing, explanation, task guidance) | ENT, SEL, SME, TRN | Quota; input validation; sensitive-data filter; template version | Yes | FR-AI-001, FR-AI-003, FR-AI-005, FR-AI-006 |
| EP-129 | POST | /api/v1/ai/requests/{id}/report | Report unsafe or inaccurate response | any | Reason | Yes | FR-AI-008 |
| EP-130 | GET | /api/v1/admin/ai/usage | AI usage, cost and safety log | ADM, AUD | — | No  | FR-AI-007 |
| EP-131 | PUT | /api/v1/admin/ai/settings | Quotas and kill switch | ADM | MFA step-up | Yes | FR-AI-005 |
| EP-132 | GET | /api/v1/dashboards/{dashboardId} | Dashboard widgets for D01–D20 (one framework, RBAC-filtered) | role per dashboard | Only authorised widgets returned | No  | FR-ANL-001 |
| EP-133 | GET | /api/v1/analytics/funnel | Registration → first transaction funnel | ADM, OPS, INS (org) | Date filter | No  | FR-ANL-002 |
| EP-134 | GET | /api/v1/analytics/cohorts | Institutional cohort outcomes | INS (org), ADM | Tenant scope | No  | FR-ANL-003 |
| EP-135 | GET | /api/v1/analytics/marketplace | Marketplace supply/demand/fulfilment | ADM, OPS | — | No  | FR-ANL-004 |
| EP-136 | POST | /api/v1/analytics/exports | Export authorised report CSV/XLSX | authorised report viewers | Field masking; logged; bulk-pattern alert | Yes | FR-ANL-005, FR-GOV-005 |
| EP-137 | GET | /api/v1/analytics/impact | Anonymised / aggregated impact report | INS (approved programmes), ADM | k-anonymity threshold | No  | FR-ANL-006 |
| EP-138 | GET | /api/v1/admin/metrics | Metric definitions and versions | ADM, AUD | — | No  | FR-ANL-007 (P2) |
| EP-139 | GET | /api/v1/admin/parameters | Platform parameters | ADM | — | No  | FR-ADM-002 |
| EP-140 | PUT | /api/v1/admin/parameters/{key} | Change parameter (sensitive → approval) | ADM | Schema per key | Yes | FR-ADM-002, FR-ADM-004 |
| EP-141 | GET | /api/v1/admin/approvals | Pending maker-checker requests | ADM, FIN | — | No  | FR-ADM-004 |
| EP-142 | POST | /api/v1/admin/approvals/{id}/decision | Approve / reject request | ADM, FIN (checker) | Checker ≠ maker; MFA step-up | Yes | FR-ADM-004, BR-014 |
| EP-143 | GET | /api/v1/audit/events | Search audit log | ADM, AUD; scoped for OPS/FIN/SUP | Filters; read-only | Yes | FR-ADM-005, FR-GOV-001 |
| EP-144 | PUT | /api/v1/admin/feature-flags/{key} | Toggle feature flag | ADM | Environment / cohort scope | Yes | FR-ADM-007 |
| EP-145 | PUT | /api/v1/admin/content/{id} | Banners, announcements, help, FAQ | ADM | Locale versions | Yes | FR-ADM-006 (P2) |
| EP-146 | GET | /api/v1/admin/data-requests | Data export / closure requests | ADM | — | No  | FR-ADM-008 |
| EP-147 | POST | /api/v1/admin/data-requests/{id}/complete | Complete request (blocked by legal hold) | ADM | Retention + legal hold check | Yes | FR-ADM-008, FR-GOV-004 |
| EP-148 | PUT | /api/v1/admin/retention-policies/{class} | Edit retention policy | ADM | Legal basis (TBD-09) | Yes | FR-GOV-003 |
| EP-149 | POST | /api/v1/admin/legal-holds | Place / release legal hold | ADM | Reason | Yes | FR-GOV-004 |
| EP-150 | GET | /api/v1/audit/security-alerts | Suspicious bulk export alerts | AUD, ADM | — | No  | FR-GOV-005 |
| EP-151 | POST | /api/v1/files | Upload file (pre-signed URL, then scan) | any authenticated | MIME allowlist; size; checksum; classification | Yes | §5.6, FR-BIZ-007 |

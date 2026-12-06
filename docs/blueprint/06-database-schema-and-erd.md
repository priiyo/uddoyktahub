# Database Schema & ERD

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Conventions
* PostgreSQL. Every table has `id uuid` primary key, `created_at`, `updated_at`.
* Money is `numeric(12,2)` in BDT. Timestamps are `timestamptz` stored in UTC.
* Enumerations are `CHECK` constraints, matching SRS status lists (for example the 10 order statuses of FR-ORD-006).
* Soft delete only where retention rules allow (FR-GOV-003). Financial and audit tables are append-only: corrections are reversing entries (FR-PAY-012).
* 102 tables and 952 columns. Full column list: workbook sheets *DB Tables* and *DB Columns*.

## 2. Tenant isolation rules
| Scope | Meaning | Tables |
|---|---|---|
| T – tenant-owned | `org_id NOT NULL`, RLS policy `org_id = current_setting('app.org_id')::uuid` | org_members, org_units, programmes, cohorts, cohort_staff, enrolments, import_batches, lesson_progress, attendance_records, assessment_attempts, certificates, course_feedback, sme_readiness_checks, incubation_applications, institution_contracts, contract_milestones |
| X – mixed | `org_id` nullable: set for organization records, null for individuals; RLS when set, owner checks otherwise | role_assignments, verification_cases, verification_evidence, business_workspaces, business_canvases, personas, offers, cost_worksheets, workspace_documents, launch_tasks, mentor_comments, mentorship_sessions, listings, listing_versions, listing_reports, rfqs, rfq_invitations, quotes, orders, order_status_history, order_milestones, message_threads, messages, cancellation_requests, disputes, reviews, payment_intents, ledger_entries, seller_settlements, refunds, invoices, subscriptions, entitlement_usage, support_tickets, ticket_comments, outcome_events, report_exports, audit_events, files |
| U – user-owned | Access by `user_id` = session user, or a permitted staff role | users, user_identities, credentials, sessions, mfa_factors, otp_challenges, consent_records, entrepreneur_profiles, readiness_assessments, action_plans, action_tasks, portfolio_items, milestone_events, mentor_profiles, saved_listings, notifications, outbound_messages, ai_requests, ai_reports, data_requests |
| P – platform | Reference and configuration data; writes by ADM (often maker-checker) | roles, permissions, role_permissions, organizations, courses, course_versions, course_modules, lessons, assessments, content_templates, categories, moderation_actions, psp_callback_events, fee_schedules, manual_adjustments, reconciliation_runs, reconciliation_exceptions, plans, notification_templates, announcements, metric_definitions, platform_parameters, feature_flags, approval_requests, retention_policies, legal_holds, security_alerts |

Cross-tenant access by OPS, FIN, SUP, ADM and AUD uses a separate database role with explicit policies, and every such read is audited.

## 3. No wallet, escrow or stored value
There is no balance, wallet or escrow table. `ledger_entries` and `seller_settlements` are accounting references: they record fees, payables and evidence of payouts made outside the platform (FR-PAY-007, BR-012, C-02, AP-02). The workbook check *V4-D* confirms that no wallet, escrow or balance column exists.

## 4. Appendix-only tables
`mentor_profiles`, `mentorship_sessions` and `incubation_applications` come from the App E ERD (p.44). There are no FRs behind them, so they are reserved and used only by UI-only screens until AP-05 is decided.

## 5. Table inventory
| Table | Module | Scope | Release | Indexes | SRS refs |
|---|---|---|---|---|---|
| users | IAM | U | MVP | status | FR-IAM-001, FR-IAM-003, FR-IAM-011 |
| user_identities | IAM | U | MVP | UNIQUE(kind,value_normalized); user_id | FR-IAM-001, FR-IAM-002, §6.4 |
| credentials | IAM | U | MVP | user_id | FR-IAM-004, FR-IAM-005 |
| sessions | IAM | U | MVP | user_id; expires_at | FR-IAM-004, FR-IAM-008, FR-IAM-012 |
| mfa_factors | IAM | U | MVP | user_id | FR-IAM-006 |
| otp_challenges | IAM | U | MVP | identity_id; expires_at | FR-IAM-002, FR-IAM-005 |
| consent_records | IAM | U | MVP | user_id; document | FR-IAM-009, FR-COM-003, FR-GOV-002 |
| roles | IAM | P | MVP | code | §2.3, FR-IAM-007 |
| permissions | IAM | P | MVP | code | FR-IAM-007, App A (AP-08) |
| role_permissions | IAM | P | MVP | UNIQUE(role_id,permission_id) | FR-IAM-007, AP-08 |
| role_assignments | IAM | X | MVP | user_id; UNIQUE(user_id,role_id,org_id) WHERE revoked_at IS NULL | FR-IAM-007, FR-IAM-008, BR-001, BR-014 |
| organizations | ORG | P | MVP | type; status | FR-ORG-001, FR-ORG-002, FR-ORG-005 |
| org_members | ORG | T | MVP | UNIQUE(org_id,user_id) | FR-ORG-003 |
| org_units | ORG | T | R2 | org_id | FR-ORG-006 (P2) |
| verification_cases | ORG | X | MVP | status; subject_type,subject_id | FR-ORG-004, FR-ADM-003, BR-003, §8.3 |
| verification_evidence | ORG | X | MVP | case_id | FR-ORG-004, §5.6 |
| entrepreneur_profiles | ENT | U | MVP | user_id | FR-ENT-001, FR-ENT-002, FR-ENT-005 |
| readiness_assessments | ENT | U | MVP | profile_id | FR-ENT-003 |
| action_plans | ENT | U | MVP | profile_id | FR-ENT-004 |
| action_tasks | ENT | U | MVP | plan_id | FR-ENT-004, FR-BIZ-008 |
| portfolio_items | ENT | U | MVP | profile_id | FR-ENT-006 |
| milestone_events | ENT | U | MVP | profile_id; kind | FR-ENT-007, BO-02 |
| programmes | LMS | T | MVP | org_id | FR-LMS-004, App E ERD |
| courses | LMS | P | MVP | status | FR-LMS-001, FR-LMS-003, FR-LMS-016 |
| course_versions | LMS | P | MVP | UNIQUE(course_id,version) | FR-LMS-016 |
| course_modules | LMS | P | MVP | course_version_id | FR-LMS-002 |
| lessons | LMS | P | MVP | module_id | FR-LMS-002 |
| cohorts | LMS | T | MVP | org_id; programme_id | FR-LMS-004, FR-LMS-007, E2E-01 |
| cohort_staff | LMS | T | MVP | UNIQUE(cohort_id,user_id,role) | FR-LMS-005 |
| enrolments | LMS | T | MVP | UNIQUE(cohort_id,user_id) | FR-LMS-006, FR-LMS-007 |
| import_batches | LMS | T | MVP | org_id | FR-LMS-006, §6.5 |
| lesson_progress | LMS | T | MVP | UNIQUE(enrolment_id,lesson_id) | FR-LMS-009 |
| attendance_records | LMS | T | MVP | UNIQUE(enrolment_id,session_date) | FR-LMS-008 |
| assessments | LMS | P | MVP | course_version_id | FR-LMS-010, FR-LMS-011, FR-LMS-012 |
| assessment_attempts | LMS | T | MVP | enrolment_id; assessment_id | FR-LMS-009…012 |
| certificates | LMS | T | MVP | verification_code | FR-LMS-013 |
| course_feedback | LMS | T | R2 | enrolment_id | FR-LMS-017 (P2) |
| business_workspaces | BIZ | X | MVP | owner_user_id | FR-BIZ-001, FR-BIZ-011 |
| business_canvases | BIZ | X | MVP | workspace_id | FR-BIZ-002 |
| personas | BIZ | X | MVP | workspace_id | FR-BIZ-003 |
| offers | BIZ | X | MVP | workspace_id; status | FR-BIZ-004, FR-LMS-012, FR-AI-004 |
| cost_worksheets | BIZ | X | MVP | workspace_id | FR-BIZ-005 |
| content_templates | BIZ | P | MVP | kind,locale | FR-BIZ-006, FR-ADM-002 |
| workspace_documents | BIZ | X | MVP | workspace_id | FR-BIZ-007 |
| launch_tasks | BIZ | X | MVP | workspace_id | FR-BIZ-008 |
| mentor_comments | BIZ | X | MVP | workspace_id | FR-BIZ-010 |
| sme_readiness_checks | BIZ | T | MVP | org_id | FR-BIZ-009 |
| mentor_profiles | MEN | U | APPX | user_id | App E §3D, ERD p.44 (no FR; AP-05) |
| mentorship_sessions | MEN | X | APPX | mentor_id; mentee_user_id | App E §3D, ERD p.44 (no FR; AP-05) |
| incubation_applications | INC | T | APPX | org_id | App D, ERD p.44 Incubation (no FR; AP-05) |
| categories | MKT | P | MVP | parent_id | FR-MKT-001, FR-ADM-002, TBD-02 |
| listings | MKT | X | MVP | status; category_id; seller_user_id | FR-MKT-002…005, BR-003, BR-004 |
| listing_versions | MKT | X | MVP | UNIQUE(listing_id,version) | FR-MKT-003, FR-MKT-004, FR-MKT-010 |
| saved_listings | MKT | U | MVP | UNIQUE(user_id,listing_id) | FR-MKT-007 |
| listing_reports | MKT | X | MVP | status | FR-MKT-009 |
| moderation_actions | MKT | P | MVP | subject_type,subject_id | FR-MKT-005, FR-ADM-003, FR-GOV-001 |
| rfqs | ORD | X | MVP | status; buyer_user_id | FR-ORD-001 (P1, TBD-10) |
| rfq_invitations | ORD | X | MVP | UNIQUE(rfq_id,seller_user_id) | FR-ORD-002 |
| quotes | ORD | X | MVP | rfq_id | FR-ORD-003, FR-ORD-004 |
| orders | ORD | X | MVP | status; buyer_user_id; seller_user_id | FR-ORD-004…009, FR-MKT-010, BR-008 |
| order_status_history | ORD | X | MVP | order_id | FR-ORD-006, FR-GOV-001 |
| order_milestones | ORD | X | MVP | order_id | FR-ORD-008 |
| message_threads | ORD | X | MVP | order_id | FR-ORD-010 |
| messages | ORD | X | MVP | thread_id | FR-ORD-010 |
| cancellation_requests | ORD | X | MVP | order_id | FR-ORD-011, BR-011 |
| disputes | ORD | X | MVP | status; order_id | FR-ORD-012, BR-011, FR-GOV-004 |
| reviews | ORD | X | MVP | UNIQUE(order_id,author_id) | FR-ORD-013 |
| payment_intents | PAY | X | MVP | status; purpose,purpose_id | FR-PAY-002, BR-008, §5.7 |
| psp_callback_events | PAY | P | MVP | UNIQUE(psp,event_id) | FR-PAY-003, FR-PAY-004 |
| fee_schedules | PAY | P | MVP | effective_from | FR-PAY-006, BR-010, TBD-06 |
| ledger_entries | PAY | X | MVP | order_id; entry_type | FR-PAY-007, FR-PAY-012 (append-only; no wallet, BR-012) |
| seller_settlements | PAY | X | MVP | seller_user_id | FR-PAY-007, BR-012 (records only, AP-02) |
| refunds | PAY | X | MVP | status | FR-PAY-008, BR-011 |
| manual_adjustments | PAY | P | MVP | maker_id | FR-PAY-011, FR-ADM-004 |
| invoices | PAY | X | MVP | status | FR-PAY-009, FR-SUB-006 |
| reconciliation_runs | PAY | P | MVP | period | FR-PAY-005 |
| reconciliation_exceptions | PAY | P | MVP | status | FR-PAY-005, FR-PAY-010 |
| plans | SUB | P | MVP | audience | FR-SUB-001, FR-SUB-002, TBD-06 |
| subscriptions | SUB | X | MVP | status | FR-SUB-003, FR-SUB-005 |
| entitlement_usage | SUB | X | MVP | UNIQUE(subscription_id,feature,period) | FR-SUB-004, FR-AI-005 |
| institution_contracts | SUB | T | MVP | org_id | FR-SUB-006 |
| contract_milestones | SUB | T | MVP | contract_id | FR-SUB-006 |
| notification_templates | COM | P | MVP | UNIQUE(code,channel,locale,version) | FR-COM-004, §5.4 |
| notifications | COM | U | MVP | user_id; read_at | FR-COM-001 |
| outbound_messages | COM | U | MVP | status | FR-COM-002, FR-COM-005 |
| support_tickets | COM | X | MVP | status; assignee_id | FR-COM-006, §13.3 |
| ticket_comments | COM | X | MVP | ticket_id | FR-COM-006 |
| announcements | COM | P | R2 | kind | FR-ADM-006 (P2) |
| ai_requests | AI | U | MVP | user_id; created_at | FR-AI-001, FR-AI-003, FR-AI-005, FR-AI-007 |
| ai_reports | AI | U | MVP | status | FR-AI-008 |
| metric_definitions | ANL | P | R2 | UNIQUE(code,version) | FR-ANL-007 (P2), BO-01…06 |
| outcome_events | ANL | X | MVP | event; occurred_at | FR-ANL-002…004, FR-ENT-007 |
| report_exports | ANL | X | MVP | requested_by | FR-ANL-005, FR-LMS-015, FR-GOV-005 |
| platform_parameters | ADM | P | MVP | key | FR-ADM-002 |
| feature_flags | ADM | P | MVP | UNIQUE(key,environment,cohort_id) | FR-ADM-007 |
| approval_requests | ADM | P | MVP | status | FR-ADM-004, BR-014 |
| audit_events | GOV | X | MVP | subject_type,subject_id; actor_id; created_at | FR-GOV-001, FR-ADM-005 (append-only) |
| data_requests | GOV | U | MVP | status | FR-GOV-002, FR-ADM-008 |
| retention_policies | GOV | P | MVP | record_class | FR-GOV-003 |
| legal_holds | GOV | P | MVP | subject_type,subject_id | FR-GOV-004 |
| security_alerts | GOV | P | MVP | status | FR-GOV-005 |
| files | GOV | X | MVP | owner_user_id; scan_status | §5.6, FR-BIZ-007, §6.3 |

## 6. ERD by domain
### Identity, organizations and access

```mermaid
erDiagram
  users { uuid id PK }
  user_identities { uuid id PK }
  users ||--o{ user_identities : "user_id"
  credentials { uuid id PK }
  users ||--o{ credentials : "user_id"
  sessions { uuid id PK }
  users ||--o{ sessions : "user_id"
  organizations ||--o{ sessions : "active_org_id"
  mfa_factors { uuid id PK }
  users ||--o{ mfa_factors : "user_id"
  otp_challenges { uuid id PK }
  user_identities ||--o{ otp_challenges : "identity_id"
  consent_records { uuid id PK }
  users ||--o{ consent_records : "user_id"
  roles { uuid id PK }
  permissions { uuid id PK }
  role_permissions { uuid id PK }
  roles ||--o{ role_permissions : "role_id"
  permissions ||--o{ role_permissions : "permission_id"
  role_assignments { uuid id PK }
  users ||--o{ role_assignments : "user_id"
  roles ||--o{ role_assignments : "role_id"
  users ||--o{ role_assignments : "granted_by"
  organizations { uuid id PK }
  org_members { uuid id PK }
  users ||--o{ org_members : "user_id"
  users ||--o{ org_members : "invited_by"
  org_units { uuid id PK }
  org_units ||--o{ org_units : "parent_id"
  verification_cases { uuid id PK }
  users ||--o{ verification_cases : "reviewer_id"
  verification_evidence { uuid id PK }
  verification_cases ||--o{ verification_evidence : "case_id"
```

### Entrepreneur, Academy and programmes

```mermaid
erDiagram
  entrepreneur_profiles { uuid id PK }
  users ||--o{ entrepreneur_profiles : "user_id"
  readiness_assessments { uuid id PK }
  entrepreneur_profiles ||--o{ readiness_assessments : "profile_id"
  action_plans { uuid id PK }
  entrepreneur_profiles ||--o{ action_plans : "profile_id"
  readiness_assessments ||--o{ action_plans : "assessment_id"
  action_tasks { uuid id PK }
  action_plans ||--o{ action_tasks : "plan_id"
  portfolio_items { uuid id PK }
  entrepreneur_profiles ||--o{ portfolio_items : "profile_id"
  milestone_events { uuid id PK }
  entrepreneur_profiles ||--o{ milestone_events : "profile_id"
  programmes { uuid id PK }
  courses { uuid id PK }
  organizations ||--o{ courses : "owner_org_id"
  course_versions { uuid id PK }
  courses ||--o{ course_versions : "course_id"
  users ||--o{ course_versions : "reviewer_id"
  course_modules { uuid id PK }
  course_versions ||--o{ course_modules : "course_version_id"
  lessons { uuid id PK }
  course_modules ||--o{ lessons : "module_id"
  cohorts { uuid id PK }
  programmes ||--o{ cohorts : "programme_id"
  course_versions ||--o{ cohorts : "course_version_id"
  cohort_staff { uuid id PK }
  cohorts ||--o{ cohort_staff : "cohort_id"
  users ||--o{ cohort_staff : "user_id"
  enrolments { uuid id PK }
  cohorts ||--o{ enrolments : "cohort_id"
  users ||--o{ enrolments : "user_id"
  import_batches ||--o{ enrolments : "import_batch_id"
  import_batches { uuid id PK }
  users ||--o{ import_batches : "uploaded_by"
  lesson_progress { uuid id PK }
  enrolments ||--o{ lesson_progress : "enrolment_id"
  lessons ||--o{ lesson_progress : "lesson_id"
  attendance_records { uuid id PK }
  cohorts ||--o{ attendance_records : "cohort_id"
  enrolments ||--o{ attendance_records : "enrolment_id"
  users ||--o{ attendance_records : "recorded_by"
  assessments { uuid id PK }
  course_versions ||--o{ assessments : "course_version_id"
  assessment_attempts { uuid id PK }
  assessments ||--o{ assessment_attempts : "assessment_id"
  enrolments ||--o{ assessment_attempts : "enrolment_id"
  users ||--o{ assessment_attempts : "assessed_by"
  certificates { uuid id PK }
  enrolments ||--o{ certificates : "enrolment_id"
  course_feedback { uuid id PK }
  enrolments ||--o{ course_feedback : "enrolment_id"
```

### Business Studio, mentorship and incubation

```mermaid
erDiagram
  business_workspaces { uuid id PK }
  users ||--o{ business_workspaces : "owner_user_id"
  business_canvases { uuid id PK }
  business_workspaces ||--o{ business_canvases : "workspace_id"
  personas { uuid id PK }
  business_workspaces ||--o{ personas : "workspace_id"
  offers { uuid id PK }
  business_workspaces ||--o{ offers : "workspace_id"
  cost_worksheets { uuid id PK }
  business_workspaces ||--o{ cost_worksheets : "workspace_id"
  offers ||--o{ cost_worksheets : "offer_id"
  content_templates { uuid id PK }
  workspace_documents { uuid id PK }
  business_workspaces ||--o{ workspace_documents : "workspace_id"
  launch_tasks { uuid id PK }
  business_workspaces ||--o{ launch_tasks : "workspace_id"
  mentor_comments { uuid id PK }
  business_workspaces ||--o{ mentor_comments : "workspace_id"
  users ||--o{ mentor_comments : "mentor_id"
  sme_readiness_checks { uuid id PK }
  mentor_profiles { uuid id PK }
  users ||--o{ mentor_profiles : "user_id"
  mentorship_sessions { uuid id PK }
  mentor_profiles ||--o{ mentorship_sessions : "mentor_id"
  users ||--o{ mentorship_sessions : "mentee_user_id"
  incubation_applications { uuid id PK }
  business_workspaces ||--o{ incubation_applications : "workspace_id"
```

### Marketplace, RFQ and orders

```mermaid
erDiagram
  categories { uuid id PK }
  categories ||--o{ categories : "parent_id"
  listings { uuid id PK }
  users ||--o{ listings : "seller_user_id"
  categories ||--o{ listings : "category_id"
  listing_versions ||--o{ listings : "current_version_id"
  listing_versions { uuid id PK }
  listings ||--o{ listing_versions : "listing_id"
  saved_listings { uuid id PK }
  users ||--o{ saved_listings : "user_id"
  listings ||--o{ saved_listings : "listing_id"
  listing_reports { uuid id PK }
  listings ||--o{ listing_reports : "listing_id"
  users ||--o{ listing_reports : "reporter_id"
  moderation_actions { uuid id PK }
  users ||--o{ moderation_actions : "actor_id"
  rfqs { uuid id PK }
  users ||--o{ rfqs : "buyer_user_id"
  categories ||--o{ rfqs : "category_id"
  rfq_invitations { uuid id PK }
  rfqs ||--o{ rfq_invitations : "rfq_id"
  users ||--o{ rfq_invitations : "seller_user_id"
  users ||--o{ rfq_invitations : "distributed_by"
  quotes { uuid id PK }
  rfqs ||--o{ quotes : "rfq_id"
  users ||--o{ quotes : "seller_user_id"
  orders { uuid id PK }
  users ||--o{ orders : "buyer_user_id"
  users ||--o{ orders : "seller_user_id"
  listings ||--o{ orders : "listing_id"
  quotes ||--o{ orders : "quote_id"
  listing_versions ||--o{ orders : "listing_version_id"
  order_status_history { uuid id PK }
  orders ||--o{ order_status_history : "order_id"
  users ||--o{ order_status_history : "actor_id"
  order_milestones { uuid id PK }
  orders ||--o{ order_milestones : "order_id"
  message_threads { uuid id PK }
  orders ||--o{ message_threads : "order_id"
  messages { uuid id PK }
  message_threads ||--o{ messages : "thread_id"
  users ||--o{ messages : "sender_id"
  cancellation_requests { uuid id PK }
  orders ||--o{ cancellation_requests : "order_id"
  users ||--o{ cancellation_requests : "requested_by"
  users ||--o{ cancellation_requests : "decided_by"
  disputes { uuid id PK }
  orders ||--o{ disputes : "order_id"
  users ||--o{ disputes : "raised_by"
  users ||--o{ disputes : "reviewer_id"
  reviews { uuid id PK }
  orders ||--o{ reviews : "order_id"
  users ||--o{ reviews : "author_id"
  users ||--o{ reviews : "subject_user_id"
```

### Payments, fees, settlements and subscriptions

```mermaid
erDiagram
  payment_intents { uuid id PK }
  users ||--o{ payment_intents : "payer_user_id"
  psp_callback_events { uuid id PK }
  fee_schedules { uuid id PK }
  ledger_entries { uuid id PK }
  payment_intents ||--o{ ledger_entries : "payment_intent_id"
  ledger_entries ||--o{ ledger_entries : "reverses_entry_id"
  seller_settlements { uuid id PK }
  users ||--o{ seller_settlements : "seller_user_id"
  refunds { uuid id PK }
  payment_intents ||--o{ refunds : "payment_intent_id"
  users ||--o{ refunds : "requested_by"
  manual_adjustments { uuid id PK }
  ledger_entries ||--o{ manual_adjustments : "ledger_entry_id"
  users ||--o{ manual_adjustments : "maker_id"
  invoices { uuid id PK }
  organizations ||--o{ invoices : "bill_to_org_id"
  users ||--o{ invoices : "bill_to_user_id"
  reconciliation_runs { uuid id PK }
  reconciliation_exceptions { uuid id PK }
  reconciliation_runs ||--o{ reconciliation_exceptions : "run_id"
  payment_intents ||--o{ reconciliation_exceptions : "payment_intent_id"
  plans { uuid id PK }
  subscriptions { uuid id PK }
  plans ||--o{ subscriptions : "plan_id"
  users ||--o{ subscriptions : "subscriber_user_id"
  entitlement_usage { uuid id PK }
  subscriptions ||--o{ entitlement_usage : "subscription_id"
  institution_contracts { uuid id PK }
  contract_milestones { uuid id PK }
  institution_contracts ||--o{ contract_milestones : "contract_id"
  invoices ||--o{ contract_milestones : "invoice_id"
```

### Communications, AI, analytics, administration and governance

```mermaid
erDiagram
  notification_templates { uuid id PK }
  notifications { uuid id PK }
  users ||--o{ notifications : "user_id"
  outbound_messages { uuid id PK }
  users ||--o{ outbound_messages : "user_id"
  support_tickets { uuid id PK }
  users ||--o{ support_tickets : "requester_id"
  users ||--o{ support_tickets : "assignee_id"
  ticket_comments { uuid id PK }
  support_tickets ||--o{ ticket_comments : "ticket_id"
  users ||--o{ ticket_comments : "author_id"
  announcements { uuid id PK }
  ai_requests { uuid id PK }
  users ||--o{ ai_requests : "user_id"
  ai_reports { uuid id PK }
  ai_requests ||--o{ ai_reports : "ai_request_id"
  users ||--o{ ai_reports : "reporter_id"
  metric_definitions { uuid id PK }
  outcome_events { uuid id PK }
  users ||--o{ outcome_events : "subject_user_id"
  report_exports { uuid id PK }
  users ||--o{ report_exports : "requested_by"
  files ||--o{ report_exports : "file_id"
  platform_parameters { uuid id PK }
  approval_requests ||--o{ platform_parameters : "approval_request_id"
  feature_flags { uuid id PK }
  approval_requests { uuid id PK }
  users ||--o{ approval_requests : "maker_id"
  users ||--o{ approval_requests : "checker_id"
  audit_events { uuid id PK }
  users ||--o{ audit_events : "actor_id"
  data_requests { uuid id PK }
  users ||--o{ data_requests : "user_id"
  users ||--o{ data_requests : "handled_by"
  retention_policies { uuid id PK }
  legal_holds { uuid id PK }
  users ||--o{ legal_holds : "placed_by"
  security_alerts { uuid id PK }
  users ||--o{ security_alerts : "actor_id"
  files { uuid id PK }
  users ||--o{ files : "owner_user_id"
```


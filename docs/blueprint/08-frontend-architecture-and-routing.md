# Frontend Architecture & Routing

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. One application, role-based workspaces
One Next.js app (App Router). Route groups:
* `(public)` for visitors: SSR, SEO.
* `(auth)` for login, registration and reset.
* `app/` for authenticated workspaces.

All routes are locale-prefixed (`/bn/...`, `/en/...`). The workspace navigation is built from the active role's permissions. A user with several roles sees a role switcher rather than separate apps.

## 2. Shared layouts
* **Public layout:** header with language toggle, login/register, footer with disclaimers (BR-018).
* **App shell (S-01):**
  * Top bar: organization switcher, role chip, language toggle, notification bell, account menu, and a persistent **DEMO ribbon** in the prototype.
  * Side navigation per workspace, which collapses to a bottom tab bar below 768 px.
* **Dashboard framework:** one page template renders D01–D20 from a widget configuration: KPI tile, trend chart, queue table, funnel, list and alert. Each widget declares its permission, data source and empty/loading/error states.
* **Dialog layout:** for report, cancellation and review dialogs (M-05, Q-08, Q-10).

## 3. Workspaces and dashboards
| Dashboard | Name (App F) | Route | Mapped class | Prototype status |
|---|---|---|---|---|
| D01 | Super Admin | /app/admin | Platform administrator (ADM) | A – Interactive |
| D02 | Operations & Governance | /app/ops | Marketplace operations (OPS) | Mixed – A×3, C×1 (see Dashboard Functions) |
| D03 | Institution / Programme | /app/institution | Institution / programme sponsor (INS) | Mixed – A×4, C×1 (see Dashboard Functions) |
| D04 | Trainer / Mentor | /app/train | Trainer / mentor (TRN) | Mixed – A×4, C×1 (1 A-function(s) have UI-only parts) (see Dashboard Functions) |
| D05 | Learner / Student | /app/learn/dashboard | Entrepreneur / learner (ENT) – learner context | A – Interactive |
| D06 | Entrepreneur | /app/start | Entrepreneur / learner (ENT) – business context | Mixed – A×4 (2 A-function(s) have UI-only parts) (see Dashboard Functions) |
| D07 | Freelancer | /app/sell/freelancer | Entrepreneur / learner + Seller (ENT/SEL) – freelancer pathway | Mixed – A×3, E×1 (see Dashboard Functions) |
| D08 | SME / Business Owner | /app/sme | SME client (SME); also Seller when selling | Mixed – A×3, C×1, D×1 (see Dashboard Functions) |
| D09 | Business Studio | /app/studio/dashboard | ENT, SME | Mixed – A×2, B×1, C×1 (see Dashboard Functions) |
| D10 | Marketplace / Seller | /app/sell | Seller / service provider (SEL) | Mixed – A×3, D×1, E×1 (see Dashboard Functions) |
| D11 | Buyer / Corporate | /app/buy | Buyer / corporate buyer (BUY) | Mixed – A×2, E×2 (see Dashboard Functions) |
| D12 | Incubation & Accelerator | /app/incubation/dashboard | No SRS user class (Programme managers = INS/OPS; startups = ENT) | C – UI / architecture only |
| D13 | Payment & Finance | /app/finance | Finance / billing operator (FIN); users see own summaries | Mixed – A×2, B×2, E×1 (see Dashboard Functions) |
| D14 | Customer Support | /app/support/dashboard | Customer support (SUP) | Mixed – A×4, C×1 (see Dashboard Functions) |
| D15 | Analytics & Impact | /app/analytics/impact | ADM, OPS, INS (own scope), AUD (read) | Mixed – A×4, C×1 (see Dashboard Functions) |
| D16 | Content & Knowledge | /app/content | Platform administrator (content) — no separate SRS class | A – Interactive |
| D17 | Marketing & Engagement | /app/admin/marketing/dashboard | No SRS user class; FR-COM-003 (preferences) only | Mixed – A×2, C×3 (1 A-function(s) have UI-only parts) (see Dashboard Functions) |
| D18 | API & Integration Monitoring | /app/admin/integrations/dashboard | Platform administrator (technical) — no separate SRS class | Mixed – B×3, C×1 (see Dashboard Functions) |
| D19 | Security & Audit | /app/audit | Auditor / compliance reviewer (AUD) + security lead | Mixed – A×2, B×1, C×1 (see Dashboard Functions) |
| D20 | System & DevOps | /app/admin/devops/dashboard | No SRS user class (engineering) | C – UI / architecture only |

## 4. Organization and role switching
The org switcher lists memberships. Choosing one calls `POST /me/context`. On success the query cache is cleared, the navigation is rebuilt and the user lands on that role's dashboard. Deep links to records of another organization show a 403 state with a "switch organization" action when the user is a member.

## 5. Reusable components
AppShell, WorkspaceNav, OrgSwitcher, RoleChip, LanguageToggle, DemoBadge/DemoRibbon, PageHeader, KpiTile, TrendChart, DataTable (sort, filter, column chooser, export), StatusChip (A–E and domain statuses), Timeline (order/verification), Stepper, FileUploader (with scan state), MoneyBDT, DateDhaka, EmptyState, ErrorState, SkeletonLoader, ConfirmDialog (with reason field), MakerCheckerPanel, AuditTrail, AIAssistPanel (notice, insert, report), PermissionGate, ConsentCheckbox, OTPInput, ScoreRing, CanvasBoard, KanbanList, CompareTable.

## 6. Forms and validation
React Hook Form with Zod schemas from the shared contracts package. Validation runs on blur and on submit. Messages are bilingual. Long forms save drafts automatically (FR-ENT-005). Server errors (problem+json) map to fields. Destructive or privileged actions need a confirmation dialog with a reason field.

## 7. State management
* **TanStack Query:** API data, with query keys scoped by `activeOrgId`.
* **Zustand:** session, active context, UI preferences and the DEMO time-travel control.
* **URL search params:** filters and pagination, so views can be shared.
* No global store mirrors server data.

## 8. Responsive behaviour
* **Breakpoints:** 360 / 768 / 1024 / 1280 / 1536 px.
* **Below 768 px:**
  * Tables become stacked cards that keep their primary action.
  * The side navigation becomes a bottom tab bar plus a "More" sheet.
  * Dashboards use a single column with KPI tiles first.
* Touch targets are at least 44 px. Pages are tested on mid-range Android Chrome, the main device in Bangladesh.

## 9. Loading, empty and error states
* **Loading:** every route has a skeleton.
* **Empty:** every list has an empty state with the next action (for example "Create your first offer").
* **Errors:** 403, 404, offline and failure states use plain bilingual messages, a correlation ID and a retry. Simulated failures (payment failure, provider down) use the same components and are labelled DEMO.

## 10. Route map
Full table with guards: workbook sheet *Routes* (128 routes).

| Route | Screen | Name | Workspace | Guard |
|---|---|---|---|---|
| / | P-01 | Home / landing | public | None (public) |
| /programmes | P-02 | Programmes & course catalogue | public | None (public) |
| /marketplace | P-03 | Marketplace search | public | None (public) |
| /marketplace/[listingSlug] | P-04 | Listing detail | public | None (public) |
| /sellers/[slug] | P-05 | Seller public profile | public | None (public) |
| /plans | P-06 | Plans & pricing | public | None (public) |
| /verify-certificate | P-07 | Certificate verification | public | None (public) |
| /help | P-08 | Help centre & FAQ | public | None (public) |
| /legal/[doc] | P-09 | Terms, privacy, AI & cookie notices | public | None (public) |
| /register | P-10 | Register (+ consent) | public | None (public) |
| /register/verify | P-11 | Verify OTP | public | None (public) |
| /login | P-12 | Login (+ MFA step) | public | None (public) |
| /reset-password | P-13 | Password reset | public | None (public) |
| /contact | P-14 | Contact / programme enquiry | public | None (public) |
| (layout) /app/* | S-01 | App shell: role & org switcher, language toggle, notifications bell | shell | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/notifications | S-02 | Notification centre + simulated email/SMS outbox | shell | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/account | S-03 | Account: profile, preferences, security & sessions, consent history, data requests, close account | shell | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/orders/[orderId]/messages | S-04 | Messages (order threads) | shell | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/support | S-05 | My support tickets | shell | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/start/onboarding | E-01 | Onboarding questionnaire | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/start/pathways | E-02 | Pathway selection | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/start/readiness | E-03 | Readiness score & action plan | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/portfolio | E-04 | Portfolio | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/milestones | E-05 | Milestones & outcomes | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn | L-01 | My learning | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/[courseId]/[lessonId] | L-02 | Course player (lessons, resources, live link) | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/[courseId]/quiz/[assessmentId] | L-03 | Quiz | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/[courseId]/assignment/[assessmentId] | L-04 | Assignment submission | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/[courseId]/capstone | L-05 | Capstone submission | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/certificates | L-06 | My certificates | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/learn/[courseId]/feedback | L-07 | Course feedback | learner | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/train/cohorts/[cohortId]/attendance | L-10 | Cohort roster & attendance | trainer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/train/marking | L-11 | Marking queue | trainer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/train/capstones/[attemptId] | L-12 | Capstone assessment | trainer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/content/courses/[courseId]/edit | L-20 | Course builder | content | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/content/courses/[courseId]/versions | L-21 | Course review & versions | content | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/institution/programmes | L-30 | Programme & cohort setup, staff assignment | institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/institution/cohorts/[cohortId]/learners | L-31 | Learner invite & bulk import | institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/institution/cohorts/[cohortId] | L-32 | Cohort dashboard | institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/institution/reports | L-33 | Reports & exports | institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/org/profile | O-01 | Organization profile & verification | org | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/org/members | O-02 | Members & roles | org | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/org/units | O-03 | Campuses & departments | org | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/org/contracts | O-04 | Contracts & invoices | institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio | B-01 | Workspace home | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/canvas | B-02 | Business model canvas | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/persona | B-03 | Persona & target market | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/offers/[offerId] | B-04 | Offer builder (+ AI draft) | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/pricing | B-05 | Pricing & cost worksheet | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/templates | B-06 | Templates (BN/EN) | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/documents | B-07 | Documents | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/launch | B-08 | Launch tasks | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/sme-readiness | B-09 | SME digital readiness & packages | sme | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/feedback | B-10 | Mentor feedback | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/studio/publish | B-11 | Publish public profile | studio | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/onboarding | M-01 | Seller onboarding & verification | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/listings | M-02 | My listings | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/listings/[listingId]/edit | M-03 | Listing editor + revision history | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/buy/saved | M-04 | Saved & compare | buyer | Authenticated + role/org guard (proposed matrix, AP-08) |
| (dialog) report listing | M-05 | Report listing | all | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/buy/rfqs/new | Q-01 | Create RFQ | buyer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/rfqs | Q-02 | Seller RFQ inbox | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/rfqs/[rfqId]/quote | Q-03 | Quote composer | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/buy/rfqs/[rfqId] | Q-04 | Compare & accept quotes | buyer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/checkout/[orderId] | Q-05 | Checkout (fees & terms shown) | buyer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/orders/[orderId] | Q-06 | Order detail: timeline, milestones, evidence, acceptance, snapshot | buyer/seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/orders | Q-07 | Orders list | buyer/seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| (dialog) /app/orders/[orderId]/cancel | Q-08 | Cancellation request | buyer/seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/orders/[orderId]/dispute | Q-09 | Dispute | buyer/seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| (dialog) review | Q-10 | Review | buyer/seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/payments/[intentId] | F-01 | Payment status & receipt (simulated PSP page) | buyer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/sell/earnings | F-02 | Seller fees & settlement records | seller | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/billing/invoices | F-03 | Invoices & receipts | buyer/institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/billing/subscription | F-04 | Subscription: subscribe / manage | entrepreneur/sme | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/transactions | F-10 | Transactions ledger | finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/reconciliation | F-11 | Reconciliation & exceptions | finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/refunds | F-12 | Refunds | finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/fees | F-13 | Fee schedule (effective-dated) | finance/admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/adjustments | F-14 | Manual adjustments (maker-checker) | finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/finance/reports | F-15 | Finance reports | finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/mentors | N-01 | Mentor directory | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/mentors/[mentorId]/book | N-02 | Mentoring session booking | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/mentoring/sessions | N-03 | Session records | trainer | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/incubation | I-01 | Incubation applications | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/incubation/progress | I-02 | Incubation milestones & funding readiness | entrepreneur | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/ops/verifications | X-01 | Verification queue (users & orgs) | ops | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/ops/moderation | X-02 | Listing moderation & RFQ distribution | ops | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/ops/reports | X-03 | Reports queue | ops | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/ops/disputes | X-04 | Disputes queue | ops | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/taxonomy | X-05 | Categories & taxonomy | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/configuration | X-06 | Plans, parameters, templates | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/users | X-07 | Users & organizations | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/roles | X-08 | Roles & permissions | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/approvals | X-09 | Maker-checker approvals | admin/finance | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/audit/log | X-10 | Audit log | admin/auditor | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/content | X-11 | Banners, announcements, help & FAQ | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/flags | X-12 | Feature flags | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/data | X-13 | Data export, account closure & legal hold | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/retention | X-14 | Retention policies | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/ai | X-15 | AI governance: usage, quotas, reports, kill switch | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/templates | X-16 | Notification templates | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/support/console | X-17 | Support console | support | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/integrations | X-18 | Integration monitor (PSP callbacks, messaging, AI) | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/audit/security | X-19 | Security events & exports | auditor | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/devops | X-20 | DevOps: environments, backups, incidents (view) | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/marketing | X-21 | Marketing campaigns (view) | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin/metrics | X-22 | Metric catalogue | admin | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/analytics | X-23 | Analytics reports & exports | admin/ops/institution | Authenticated + role/org guard (proposed matrix, AP-08) |
| /app/admin | D01 | Super Admin dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/ops | D02 | Operations & Governance dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/institution | D03 | Institution / Programme dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/train | D04 | Trainer / Mentor dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/learn/dashboard | D05 | Learner / Student dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/start | D06 | Entrepreneur dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/sell/freelancer | D07 | Freelancer dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/sme | D08 | SME / Business Owner dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/studio/dashboard | D09 | Business Studio dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/sell | D10 | Marketplace / Seller dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/buy | D11 | Buyer / Corporate dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/incubation/dashboard | D12 | Incubation & Accelerator dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/finance | D13 | Payment & Finance dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/support/dashboard | D14 | Customer Support dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/analytics/impact | D15 | Analytics & Impact dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/content | D16 | Content & Knowledge dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/admin/marketing/dashboard | D17 | Marketing & Engagement dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/admin/integrations/dashboard | D18 | API & Integration Monitoring dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/audit | D19 | Security & Audit dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |
| /app/admin/devops/dashboard | D20 | System & DevOps dashboard (App F) | dashboard | Authenticated + role guard; widgets filtered by RBAC (FR-ANL-001) |

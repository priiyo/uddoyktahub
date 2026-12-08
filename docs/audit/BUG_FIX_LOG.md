# Bug fix log

Generated 08 Dec 2026 15:01 UTC. Commits are on branch `claude/project-thread-5w8n0m` (see `git log`).

| ID | Severity | Fix | Files | Retest |
|---|---|---|---|---|
| BUG-001 | MEDIUM | Codes are now issued per purpose with a 5-minute expiry and a used flag (checkOtp); pages show 'expired' / 'already used' messages | prototype/src/services/auth.ts, src/app/(auth)/register/page.tsx, login/page.tsx, reset-password/page.tsx | PASS: AUTH-REG-09, AUTH-RST-03, AUTH-LOG-05 |
| BUG-002 | LOW | 'Resend code' added; it issues a fresh code and confirms with a toast | src/app/(auth)/register/page.tsx, reset-password/page.tsx | PASS: AUTH-REG-09, AUTH-RST-03 |
| BUG-003 | LOW | Shared PasswordInput with show/hide used on all password fields | src/components/shared/password-input.tsx (new), register, reset-password, account pages | PASS: AUTH-REG-05/06 |
| BUG-004 | MEDIUM | Reset and change now use the registration rule and message | reset-password/page.tsx, account/page.tsx | PASS: AUTH-RST-01/02/04/05/06, ID-ACC-04 |
| BUG-005 | MEDIUM | BD format check, duplicate check, then OTP dialog; saved only after the code is verified; audited | src/app/app/account/page.tsx, src/services/auth.ts | PASS: ID-ACC-02 |
| BUG-006 | LOW | Revoked device is removed from the list | src/app/app/account/page.tsx | PASS: ID-ACC-05/06 |
| BUG-007 | LOW | Shows 'Request sent' instead of the button while a request is open | src/app/app/account/page.tsx | PASS: ID-ACC-07/08 |
| BUG-008 | MEDIUM | Store-driven content renders after the store loads, with the route's loading skeleton meanwhile | src/components/shared/after-hydration.tsx (new), the three page.tsx files | PASS: hydration check on the three routes in dev build (no errors). Production-build regression pending |
| BUG-009 | HIGH | Invitations stored on the org with status; pending list with Cancel; duplicate/member checks; invitee notified and accepts or declines from Account; acceptance adds the membership and notifies the inviter; all audited | src/services/org.ts (new), src/data/types.ts (Org.invites), org/members/page.tsx, account/page.tsx | PASS: ID-ORG-03/04, ID-ORG-05 |
| BUG-010 | MEDIUM | At least one role required; own current role protected | src/app/app/org/members/page.tsx | PASS: ID-ORG-06 |
| BUG-011 | LOW | Error toast | src/app/app/org/units/page.tsx | PASS: ID-ORG-07 |
| BUG-012 | MEDIUM | Acting on a ticket pins it as the selected ticket | src/app/app/support/console/page.tsx | PASS: scripts/audit/retest-012-013.mjs (08 Dec) + crawl-run2 |
| BUG-013 | LOW | Payment rows are links only for the payer and finance/admin/auditor | src/app/app/orders/[orderId]/page.tsx | PASS: scripts/audit/retest-012-013.mjs (08 Dec) + crawl-run2 |
| BUG-014 | LOW | Saved courses stored per user in the persisted store; visitors get a sign-in prompt; toast feedback | src/store/index.ts (savedCourses), src/components/academy/catalogue.tsx | PASS: ACA-CAT-03 |
| BUG-015 | MEDIUM | Waitlist enrolment is treated as preview in the frame and ignored by completeLesson() | src/components/academy/course-frame.tsx, src/services/academy.ts | PASS: ACA-ENR-03 |
| BUG-016 | MEDIUM | Auto-check waits for the store and reads the live state | src/app/(public)/verify-certificate/page.tsx | PASS: ACA-LRN-01..04 |
| BUG-017 | MEDIUM | Price must be > 0, days integer 1..365, budget amounts positive | src/app/app/sell/rfqs/[rfqId]/quote/page.tsx, src/app/app/buy/rfqs/new/page.tsx | PASS: MKT-RFQ-01 |
| BUG-018 | HIGH | Added paid->cancelled 'decline' by seller with mandatory reason (5+ chars), refund request and notification. The configured response window (auto-expiry) is NOT built: its length is a business decision (BLOCKED) | src/services/market.ts, src/app/app/orders/[orderId]/page.tsx | PASS: MKT-ORD-01 |
| BUG-019 | HIGH | orderAction resolves the actor's party (buyer/seller/ops) and throws + audits order.action_denied on a mismatch. Frontend-only simulation: real enforcement must be server-side | src/services/market.ts | PASS: MKT-ORD-03 |
| BUG-020 | LOW | Store the readable reason | src/app/app/orders/[orderId]/dispute/page.tsx | PASS: MKT-ORD-04 |
| BUG-021 | LOW | DataTable shows the StatusBadge label (EN/BN) when an option label equals its value | src/components/shared/data-table.tsx | PASS: INS-INV-01 |
| BUG-022 | LOW | Shows 'Pick a score for at least one criterion.' | src/components/institution/incubation-review.tsx | PASS: INC-01 (regression) |
| BUG-023 | MEDIUM | NumInput keeps the typed text, accepts only digits (and one dot for hours), never stores negatives | src/app/app/studio/pricing/page.tsx | PASS: STU-PRC-01 |
| BUG-024 | LOW | Values rounded and clamped (price/revisions/minutes >= 0, days >= 1) | src/app/app/studio/offers/[offerId]/page.tsx, src/app/app/content/courses/[courseId]/edit/page.tsx, src/components/academy/lesson-media.tsx | PASS: tsc + crawl (no dedicated e2e) |
| BUG-025 | MEDIUM | Amount clamped to 0..order amount; confirm refuses < ৳1 with a message | src/app/app/ops/disputes/page.tsx | NOT RETESTED BY E2E (code review + tsc) |
| BUG-026 | MEDIUM | aiQuotaReached() checks today's AI log count; refusal shows a message and audits ai.quota_exceeded | src/services/studio.ts, src/components/shared/ai-mark.tsx, src/components/studio/ai-panel.tsx, canvas/templates/offer pages, src/components/academy/ai-tutor.tsx | PASS: STU-CNV-01 |
| BUG-027 | MEDIUM | otpTtlMs() reads config.otpTtlSec; login message uses it | src/services/auth.ts, src/app/(auth)/login/page.tsx | PASS: ADM-CFG-01 |
| BUG-028 | MEDIUM | AppShell tracks activity and signs out after the configured idle minutes (audit auth.session_timeout). Frontend simulation only | src/components/layout/app-shell.tsx | PASS: ADM-SES-01 |
| BUG-029 | LOW | Duplicate and too-short names refused with a message; field restored | src/app/app/admin/taxonomy/page.tsx | PASS: ADM-TAX-01 |
| BUG-030 | MEDIUM | Budget > 0, target positive whole number, capacity 1..1000, start 0..365 days, with field errors | src/app/app/institution/programmes/page.tsx | PASS: J5 |
| BUG-031 | HIGH | decideModeration refuses approval (audited, error shown) while the owner is unverified; queue shows a BR-003 warning with a link to verifications; editor tells unverified sellers; seed now has approved verifications for sellers with live listings and a pending one for Mitu (her offer is in the queue). Existing tests updated to verify Babul first | src/services/ops.ts, src/components/ops/moderation-queue.tsx, src/app/app/sell/listings/[listingId]/edit/page.tsx, src/data/seed/platform.ts, e2e/platform.spec.ts, e2e/commerce.spec.ts | PASS: platform Moderation, commerce Seller onboarding, J3 |
| BUG-032 | MEDIUM | Added completed historical orders ORD-2026-1085/1092/1097 (with their auto-generated verified payments) for those reviews and a verified bKash payment for INV-2026-0215 | src/data/seed/commerce.ts | PASS: integrity.mjs 563 checks, 0 issues; DC-06 |
| BUG-033 | HIGH | guard() checks the active role is allowed and really held in the active organization, or that the user owns the record; refusals are audited as access.denied. 33 actions guarded. FRONTEND SIMULATION: a real backend must repeat these checks | src/services/core.ts (guard), ops.ts, admin.ts, billing.ts, incubation.ts, support.ts, academy.ts, mentor.ts, seller.ts; src/lib/test-hooks.ts | PASS: SEC-01..04, SEC-06 |
| BUG-034 | HIGH | New pausedBySeller flag; resume only when set; ops decisions clear it; Resume button hidden otherwise; saveListing can no longer change status except withdraw-to-draft | src/data/types.ts, src/services/seller.ts, src/services/ops.ts, src/app/app/sell/listings/page.tsx | PASS: SEC-05 |
| BUG-035 | HIGH | canViewOrder: buyer, seller, same buyer organization, or order staff (OPS/SUP/ADM/FIN/AUD) | src/services/market.ts (canViewOrder), src/app/app/orders/[orderId]/page.tsx, .../messages/page.tsx | PASS: SEC-08, idor.mjs |
| BUG-036 | HIGH | Record rules: RFQ = buyer/buyer org/staff; course = its trainer/ADM/AUD; cohort = INS of the cohort's org, its trainer, ADM/AUD; capstone = course trainer; offer = owner/OPS/ADM/AUD | src/lib/access.ts + the 8 pages | PASS: idor.mjs 14/14 blocked, SEC-08 |
| BUG-037 | LOW | Compact search icon until lg, full search box from lg | src/components/layout/topbar.tsx | PASS: sweep 768 en, 135 pages, no issues |
| BUG-038 | LOW | Use minmax(0,1fr) for the main column | 22 files using lg:grid-cols-[1fr_Npx] | PASS: sweep 1024 en, 135 pages, no issues |
| BUG-039 | LOW | Use nameBn when language is Bangla | components/academy/ai-entry.tsx, assistant-page.tsx, market/sme-home.tsx, support/support-centre.tsx | PASS: e2e RD-AI-05 |
| BUG-040 | MEDIUM | resetDemo runs registered reset hooks; AI chat store clears itself | store/index.ts (onDemoReset), hooks/use-ai-chats.ts | PASS: e2e RD-AI-06 |
| BUG-041 | HIGH | Actions shown only to FIN; Admin and Auditor read-only | app/app/finance/adjustments/reconciliation/refunds/page.tsx | PASS: e2e RD-FIN-01 (Admin read-only, no page errors; Finance actions still work) |

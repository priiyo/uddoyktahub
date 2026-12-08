# Bug register

Generated 08 Dec 2026 15:01 UTC from `docs/audit/data/bugs.json`. 41 bugs: CRITICAL 0, HIGH 9, MEDIUM 17, LOW 15. Fixed 41; open 0.

| ID | Severity | Status | Module | Function | Route |
|---|---|---|---|---|---|
| BUG-001 | MEDIUM | FIXED | Identity (IAM) | One-time codes expire and are single-use (FR-IAM-002 P0, FR-IAM-005 P0) | `/register, /login (mobile OTP), /reset-password` |
| BUG-002 | LOW | FIXED | Identity (IAM) | Resend verification code | `/register (step 4), /reset-password (step 2)` |
| BUG-003 | LOW | FIXED | Identity (IAM) | Password visibility toggle | `/register, /reset-password, /app/account (Security)` |
| BUG-004 | MEDIUM | FIXED | Identity (IAM) | Same password rule everywhere | `/reset-password, /app/account` |
| BUG-005 | MEDIUM | FIXED | Identity (IAM) | Change mobile number (FR-IAM-010: validated, protected identifiers re-verified) | `/app/account` |
| BUG-006 | LOW | FIXED | Identity (IAM) | Sign out another device | `/app/account > Security` |
| BUG-007 | LOW | FIXED | Governance | Account deletion request | `/app/account > Privacy and data` |
| BUG-008 | MEDIUM | FIXED | Marketplace, Academy | Page renders without errors | `/sellers/[slug], /marketplace/[listingSlug], /programmes/[slug]` |
| BUG-009 | HIGH | FIXED | Organization management | Invite member, invitee accepts | `/app/org/members, /app/account` |
| BUG-010 | MEDIUM | FIXED | Organization management | Edit member roles | `/app/org/members` |
| BUG-011 | LOW | FIXED | Organization management | Add unit | `/app/org/units` |
| BUG-012 | MEDIUM | FIXED | Support | Change ticket status / priority / assign / resolve | `/app/support/console` |
| BUG-013 | LOW | FIXED | Marketplace | Payment link on an order | `/app/orders/ord2 -> /app/payments/pay_ord2` |
| BUG-014 | LOW | FIXED | Academy | Save course (heart) | `/programmes` |
| BUG-015 | MEDIUM | FIXED | Academy | Waitlisted learner cannot progress until a seat opens | `/programmes/[slug] -> /app/learn/[courseId]/[lessonId]` |
| BUG-016 | MEDIUM | FIXED | Academy | Verify link with ?code= | `/verify-certificate?code=UH-CRT-...` |
| BUG-017 | MEDIUM | FIXED | RFQ | Submit quote / post RFQ | `/app/sell/rfqs/[id]/quote, /app/buy/rfqs/new` |
| BUG-018 | HIGH | FIXED | Orders | Decline a paid order with reason | `/app/orders/[id]` |
| BUG-019 | HIGH | FIXED | Orders | orderAction party check | `service layer` |
| BUG-020 | LOW | FIXED | Disputes | Dispute reason label | `/app/orders/[id]/dispute, /app/ops/disputes` |
| BUG-021 | LOW | FIXED | Shared tables | Filter dropdown labels | `/app/institution/cohorts/[id]/learners, /app/payments, /app/finance/*, /app/audit/log, /app/content, /app/admin/marketing` |
| BUG-022 | LOW | FIXED | Incubation | Save scores | `/app/incubation/dashboard` |
| BUG-023 | MEDIUM | FIXED | Business Studio | Cost / hours / competitor inputs | `/app/studio/pricing` |
| BUG-024 | LOW | FIXED | Studio offers / course editor | Price, days, revisions, minutes | `/app/studio/offers/[id], /app/content/courses/[id]/edit` |
| BUG-025 | MEDIUM | FIXED | Disputes | Refund amount | `/app/ops/disputes` |
| BUG-026 | MEDIUM | FIXED | AI | Daily AI limit | `/app/studio/*, course AI tutor` |
| BUG-027 | MEDIUM | FIXED | IAM | OTP validity | `/login, /register, /reset-password` |
| BUG-028 | MEDIUM | FIXED | IAM | Idle timeout | `/app/*` |
| BUG-029 | LOW | FIXED | Admin | Add / rename category | `/app/admin/taxonomy` |
| BUG-030 | MEDIUM | FIXED | Institution | Create programme / add cohort | `/app/institution/programmes` |
| BUG-031 | HIGH | FIXED | Marketplace | Seller verification before publishing | `/app/ops/moderation, /app/sell/listings/[id]/edit` |
| BUG-032 | MEDIUM | FIXED | Sample data | Seed integrity | `/marketplace/*, /app/billing/invoices` |
| BUG-033 | HIGH | FIXED | Security (FR-IAM-007) | Privileged actions | `service layer (no route)` |
| BUG-034 | HIGH | FIXED | Marketplace | Resume | `/app/sell/listings` |
| BUG-035 | HIGH | FIXED | Orders | Open by URL | `/app/orders/[id], /app/orders/[id]/messages` |
| BUG-036 | HIGH | FIXED | Several | Open another user's or organization's record by URL | `/app/buy/rfqs/[id], /app/content/courses/[id]/edit and /versions, /app/institution/cohorts/[id] and /learners, /app/train/capstones/[id], /app/train/cohorts/[id]/attendance, /app/studio/offers/[id]` |
| BUG-037 | LOW | FIXED | Layout | App header at tablet width | `/app/* (84 pages)` |
| BUG-038 | LOW | FIXED | Orders | Order detail at 1024 px | `/app/orders/[id] (+21 two-column layouts)` |
| BUG-039 | LOW | FIXED | AI assistant / Support | Bangla greeting name | `/app/start, /app/learn/dashboard, /app/assistant, /app/sme, /app/support` |
| BUG-040 | MEDIUM | FIXED | AI assistant | Reset demo | `/app/start, /app/assistant` |
| BUG-041 | HIGH | FIXED | Finance | Finance-only actions shown to Admin | `/app/finance/adjustments, /app/finance/reconciliation, /app/finance/refunds` |

## BUG-001 (MEDIUM, FIXED)

- User class: All (visitor, every user)
- Dashboard: Public auth
- Module / submodule: Identity (IAM) / Verification
- Function: One-time codes expire and are single-use (FR-IAM-002 P0, FR-IAM-005 P0)
- Route: `/register, /login (mobile OTP), /reset-password`
- Steps: Request a code, wait more than 5 minutes (or reuse an already used code), enter 246810
- Expected: Expired or already-used code is rejected
- Actual: Any time later the fixed DEMO code was accepted; codes never expired and could be reused
- Root cause: services/auth.ts verifyOtp() only compared the value; the expiresAt returned by sendOtp() was never checked
- Files: prototype/src/services/auth.ts, src/app/(auth)/register/page.tsx, login/page.tsx, reset-password/page.tsx
- Fix: Codes are now issued per purpose with a 5-minute expiry and a used flag (checkOtp); pages show 'expired' / 'already used' messages
- Retest: PASS: AUTH-REG-09, AUTH-RST-03, AUTH-LOG-05

## BUG-002 (LOW, FIXED)

- User class: Visitor
- Dashboard: Public auth
- Module / submodule: Identity (IAM) / Verification
- Function: Resend verification code
- Route: `/register (step 4), /reset-password (step 2)`
- Steps: Reach the code step of sign-up or password reset
- Expected: A way to get a new code (needed once codes expire)
- Actual: No resend option on sign-up or reset (only on mobile sign-in)
- Root cause: Not built on those two pages
- Files: src/app/(auth)/register/page.tsx, reset-password/page.tsx
- Fix: 'Resend code' added; it issues a fresh code and confirms with a toast
- Retest: PASS: AUTH-REG-09, AUTH-RST-03

## BUG-003 (LOW, FIXED)

- User class: Visitor, all users
- Dashboard: Public auth / Account
- Module / submodule: Identity (IAM) / Registration, reset, account security
- Function: Password visibility toggle
- Route: `/register, /reset-password, /app/account (Security)`
- Steps: Type a password
- Expected: Show/hide control like the sign-in form
- Actual: Only the sign-in form had one
- Root cause: Plain password inputs
- Files: src/components/shared/password-input.tsx (new), register, reset-password, account pages
- Fix: Shared PasswordInput with show/hide used on all password fields
- Retest: PASS: AUTH-REG-05/06

## BUG-004 (MEDIUM, FIXED)

- User class: All users
- Dashboard: Public auth / Account
- Module / submodule: Identity (IAM) / Password rules
- Function: Same password rule everywhere
- Route: `/reset-password, /app/account`
- Steps: Reset or change a password to 'lowercase1'
- Expected: Rejected, as on registration (8+ chars, upper and lower case, a number)
- Actual: Accepted by reset (8 + number) and account change (letters + numbers)
- Root cause: Three different hand-written rules
- Files: reset-password/page.tsx, account/page.tsx
- Fix: Reset and change now use the registration rule and message
- Retest: PASS: AUTH-RST-01/02/04/05/06, ID-ACC-04

## BUG-005 (MEDIUM, FIXED)

- User class: All signed-in users
- Dashboard: Account (shared)
- Module / submodule: Identity (IAM) / Profile
- Function: Change mobile number (FR-IAM-010: validated, protected identifiers re-verified)
- Route: `/app/account`
- Steps: Type '12345' or another user's number in Mobile, Save profile
- Expected: Invalid or taken numbers rejected; new number confirmed with a code
- Actual: Any text saved immediately, including another account's number
- Root cause: Save wrote the field straight to the store
- Files: src/app/app/account/page.tsx, src/services/auth.ts
- Fix: BD format check, duplicate check, then OTP dialog; saved only after the code is verified; audited
- Retest: PASS: ID-ACC-02

## BUG-006 (LOW, FIXED)

- User class: All signed-in users
- Dashboard: Account (shared)
- Module / submodule: Identity (IAM) / Sessions (FR-IAM-012)
- Function: Sign out another device
- Route: `/app/account > Security`
- Steps: Click Sign out next to 'Android · Chrome'
- Expected: Device leaves the list
- Actual: Toast said signed out but the device stayed listed
- Root cause: Only an audit entry was written
- Files: src/app/app/account/page.tsx
- Fix: Revoked device is removed from the list
- Retest: PASS: ID-ACC-05/06

## BUG-007 (LOW, FIXED)

- User class: All signed-in users
- Dashboard: Account (shared)
- Module / submodule: Governance / Data subject requests
- Function: Account deletion request
- Route: `/app/account > Privacy and data`
- Steps: Request deletion twice
- Expected: One request; the page says it was sent
- Actual: Each click created another support ticket
- Root cause: No check for an open request
- Files: src/app/app/account/page.tsx
- Fix: Shows 'Request sent' instead of the button while a request is open
- Retest: PASS: ID-ACC-07/08

## BUG-008 (MEDIUM, FIXED)

- User class: Visitor, all users
- Dashboard: Public marketplace / academy
- Module / submodule: Marketplace, Academy / Seller profile, listing detail, course detail
- Function: Page renders without errors
- Route: `/sellers/[slug], /marketplace/[listingSlug], /programmes/[slug]`
- Steps: Open a seller profile on a day after the build
- Expected: No console errors
- Actual: React hydration error #418 ('Member since' and other dates differ between server seed and browser data); React re-rendered the whole page
- Root cause: Pages read the browser's saved demo store on the first render while the server rendered the seed
- Files: src/components/shared/after-hydration.tsx (new), the three page.tsx files
- Fix: Store-driven content renders after the store loads, with the route's loading skeleton meanwhile
- Retest: PASS: hydration check on the three routes in dev build (no errors). Production-build regression pending

## BUG-009 (HIGH, FIXED)

- User class: INS, SME, BUY (org owners) and invitees
- Dashboard: D03 / D08 / D11 org pages
- Module / submodule: Organization management / Invitations (FR-ORG-003 P0)
- Function: Invite member, invitee accepts
- Route: `/app/org/members, /app/account`
- Steps: Invite a member by email
- Expected: Invitation is listed as pending; the invitee must accept; then gets access to that organization only
- Actual: Toast only. Nothing was stored, the invitee could never accept, and no member was added; same contact could be invited again and again
- Root cause: invite() only wrote an outbox message and an audit entry
- Files: src/services/org.ts (new), src/data/types.ts (Org.invites), org/members/page.tsx, account/page.tsx
- Fix: Invitations stored on the org with status; pending list with Cancel; duplicate/member checks; invitee notified and accepts or declines from Account; acceptance adds the membership and notifies the inviter; all audited
- Retest: PASS: ID-ORG-03/04, ID-ORG-05

## BUG-010 (MEDIUM, FIXED)

- User class: INS, SME, BUY org admins
- Dashboard: Org members
- Module / submodule: Organization management / Role assignment
- Function: Edit member roles
- Route: `/app/org/members`
- Steps: Open a member, untick every role, Save; or untick your own current role
- Expected: A member keeps at least one role; an admin cannot lock themselves out
- Actual: Saved a membership with no roles; admin could remove their own admin role
- Root cause: No validation in saveRoles()
- Files: src/app/app/org/members/page.tsx
- Fix: At least one role required; own current role protected
- Retest: PASS: ID-ORG-06

## BUG-011 (LOW, FIXED)

- User class: INS
- Dashboard: D03
- Module / submodule: Organization management / Units (FR-ORG-006)
- Function: Add unit
- Route: `/app/org/units`
- Steps: Type one character and press Enter
- Expected: A message
- Actual: Nothing happened
- Root cause: Silent return
- Files: src/app/app/org/units/page.tsx
- Fix: Error toast
- Retest: PASS: ID-ORG-07

## BUG-012 (MEDIUM, FIXED)

- User class: SUP, ADM
- Dashboard: D14 Customer Support
- Module / submodule: Support / Ticket console
- Function: Change ticket status / priority / assign / resolve
- Route: `/app/support/console`
- Steps: With the first ticket shown by default, change Status to 'pending'
- Expected: The same ticket stays open with the new status
- Actual: The panel silently jumped to a different ticket (the changed one left the filtered list), so the change looked lost
- Root cause: Selected ticket defaulted to rows[0] and was not pinned when acted on
- Files: src/app/app/support/console/page.tsx
- Fix: Acting on a ticket pins it as the selected ticket
- Retest: PASS: scripts/audit/retest-012-013.mjs (08 Dec) + crawl-run2

## BUG-013 (LOW, FIXED)

- User class: SEL / ENT (as seller)
- Dashboard: Orders
- Module / submodule: Marketplace / Order detail
- Function: Payment link on an order
- Route: `/app/orders/ord2 -> /app/payments/pay_ord2`
- Steps: As the seller, open an order and click its payment
- Expected: Either the payment opens or it is not a link
- Actual: Link opened 'Payment not found' (payments are visible to the payer and finance only)
- Root cause: Link shown to every viewer
- Files: src/app/app/orders/[orderId]/page.tsx
- Fix: Payment rows are links only for the payer and finance/admin/auditor
- Retest: PASS: scripts/audit/retest-012-013.mjs (08 Dec) + crawl-run2

## BUG-014 (LOW, FIXED)

- User class: ENT (learner), visitor
- Dashboard: Public academy
- Module / submodule: Academy / Course catalogue
- Function: Save course (heart)
- Route: `/programmes`
- Steps: Click the heart on a course, reload the page
- Expected: Saved state kept; visitors asked to sign in
- Actual: Heart state lived only in the page and was lost on reload or navigation; visitors could 'save' without an account
- Root cause: Local useState in catalogue.tsx
- Files: src/store/index.ts (savedCourses), src/components/academy/catalogue.tsx
- Fix: Saved courses stored per user in the persisted store; visitors get a sign-in prompt; toast feedback
- Retest: PASS: ACA-CAT-03

## BUG-015 (MEDIUM, FIXED)

- User class: ENT (learner)
- Dashboard: D05 Learner
- Module / submodule: Academy / Cohort enrolment / waitlist
- Function: Waitlisted learner cannot progress until a seat opens
- Route: `/programmes/[slug] -> /app/learn/[courseId]/[lessonId]`
- Steps: Enrol in a full cohort (goes to waitlist), open a lesson, Mark complete
- Expected: Preview only; no progress or certificate while waitlisted
- Actual: Lessons could be completed and a certificate issued while still on the waitlist
- Root cause: Course frame and completeLesson() treated any non-withdrawn enrolment as active
- Files: src/components/academy/course-frame.tsx, src/services/academy.ts
- Fix: Waitlist enrolment is treated as preview in the frame and ignored by completeLesson()
- Retest: PASS: ACA-ENR-03

## BUG-016 (MEDIUM, FIXED)

- User class: Visitor, ENT, SEL
- Dashboard: Public
- Module / submodule: Academy / Certificate verification (FR-LMS certificate verification)
- Function: Verify link with ?code=
- Route: `/verify-certificate?code=UH-CRT-...`
- Steps: Complete a course, open the verification link of the new certificate (as linked from seller profiles)
- Expected: 'Valid certificate'
- Actual: 'No certificate found with that code' for every certificate issued in the browser (only seed certificates verified)
- Root cause: The automatic check ran on mount against the seed snapshot used during hydration, before the saved store loaded
- Files: src/app/(public)/verify-certificate/page.tsx
- Fix: Auto-check waits for the store and reads the live state
- Retest: PASS: ACA-LRN-01..04

## BUG-017 (MEDIUM, FIXED)

- User class: SEL, BUY
- Dashboard: D10 / D11
- Module / submodule: RFQ / Quotes and RFQ form (FR-ORD-002/003)
- Function: Submit quote / post RFQ
- Route: `/app/sell/rfqs/[id]/quote, /app/buy/rfqs/new`
- Steps: Enter price 0 or -100, or delivery days -3 or 9999; or RFQ budget -500
- Expected: Validation error
- Actual: Quote or RFQ saved with negative or zero values
- Root cause: Only empty-field checks
- Files: src/app/app/sell/rfqs/[rfqId]/quote/page.tsx, src/app/app/buy/rfqs/new/page.tsx
- Fix: Price must be > 0, days integer 1..365, budget amounts positive
- Retest: PASS: MKT-RFQ-01

## BUG-018 (HIGH, FIXED)

- User class: SEL
- Dashboard: D10
- Module / submodule: Orders / Seller accept/decline (FR-ORD-007, P0)
- Function: Decline a paid order with reason
- Route: `/app/orders/[id]`
- Steps: As seller open a newly paid order
- Expected: Accept (start) or decline with reason; decline cancels and requests refund, buyer notified
- Actual: No decline option; seller could only start work
- Root cause: Order state machine had no decline transition
- Files: src/services/market.ts, src/app/app/orders/[orderId]/page.tsx
- Fix: Added paid->cancelled 'decline' by seller with mandatory reason (5+ chars), refund request and notification. The configured response window (auto-expiry) is NOT built: its length is a business decision (BLOCKED)
- Retest: PASS: MKT-ORD-01

## BUG-019 (HIGH, FIXED)

- User class: BUY, SEL
- Dashboard: D10 / D11
- Module / submodule: Orders / Order state machine
- Function: orderAction party check
- Route: `service layer`
- Steps: Call orderAction as the buyer with a seller action (e.g. start) via the store
- Expected: Refused and audited
- Actual: Any signed-in user could run any order transition; only the buttons were hidden
- Root cause: orderAction checked the transition but not who was acting
- Files: src/services/market.ts
- Fix: orderAction resolves the actor's party (buyer/seller/ops) and throws + audits order.action_denied on a mismatch. Frontend-only simulation: real enforcement must be server-side
- Retest: PASS: MKT-ORD-03

## BUG-020 (LOW, FIXED)

- User class: BUY, OPS, SUP
- Dashboard: D05 / D16
- Module / submodule: Disputes / Open dispute (FR-ORD dispute)
- Function: Dispute reason label
- Route: `/app/orders/[id]/dispute, /app/ops/disputes`
- Steps: Buyer opens a dispute with reason 'Not delivered on time'; ops opens the dispute queue
- Expected: Readable reason
- Actual: Raw key 'not_delivered' shown to ops, support and the buyer
- Root cause: Form passed the option value instead of its label
- Files: src/app/app/orders/[orderId]/dispute/page.tsx
- Fix: Store the readable reason
- Retest: PASS: MKT-ORD-04

## BUG-021 (LOW, FIXED)

- User class: INS, FIN, ADM, AUD, OPS, TRN
- Dashboard: D03, D14, D18, D19
- Module / submodule: Shared tables / Status filter
- Function: Filter dropdown labels
- Route: `/app/institution/cohorts/[id]/learners, /app/payments, /app/finance/*, /app/audit/log, /app/content, /app/admin/marketing`
- Steps: Open the Status filter on any of 8 tables; switch to Bangla
- Expected: Readable, translated status names
- Actual: Raw keys such as 'partially_refunded', 'on_hold' in English in both languages
- Root cause: Pages passed option values as labels
- Files: src/components/shared/data-table.tsx
- Fix: DataTable shows the StatusBadge label (EN/BN) when an option label equals its value
- Retest: PASS: INS-INV-01

## BUG-022 (LOW, FIXED)

- User class: INS
- Dashboard: D12
- Module / submodule: Incubation / Selection and scoring
- Function: Save scores
- Route: `/app/incubation/dashboard`
- Steps: Open an applicant, press Save scores without picking any score
- Expected: Message saying a score is needed
- Actual: Nothing happened
- Root cause: Silent early return
- Files: src/components/institution/incubation-review.tsx
- Fix: Shows 'Pick a score for at least one criterion.'
- Retest: PASS: INC-01 (regression)

## BUG-023 (MEDIUM, FIXED)

- User class: ENT
- Dashboard: D02
- Module / submodule: Business Studio / Pricing calculator (FR-BIZ-004)
- Function: Cost / hours / competitor inputs
- Route: `/app/studio/pricing`
- Steps: Type -200 as cost; type 1.5 as hours
- Expected: Negatives refused; 1.5 hours accepted
- Actual: Negative cost stored (chart breaks); '1.' collapsed to '1', so 1.5 became 15
- Root cause: Inputs stored Number(text) on every key
- Files: src/app/app/studio/pricing/page.tsx
- Fix: NumInput keeps the typed text, accepts only digits (and one dot for hours), never stores negatives
- Retest: PASS: STU-PRC-01

## BUG-024 (LOW, FIXED)

- User class: ENT, TRN
- Dashboard: D02, D04
- Module / submodule: Studio offers / course editor / Package and lesson numbers
- Function: Price, days, revisions, minutes
- Route: `/app/studio/offers/[id], /app/content/courses/[id]/edit`
- Steps: Type -3 in Days or -100 in Price
- Expected: Not stored
- Actual: Negative values stored (days -3)
- Root cause: No lower bound
- Files: src/app/app/studio/offers/[offerId]/page.tsx, src/app/app/content/courses/[courseId]/edit/page.tsx, src/components/academy/lesson-media.tsx
- Fix: Values rounded and clamped (price/revisions/minutes >= 0, days >= 1)
- Retest: PASS: tsc + crawl (no dedicated e2e)

## BUG-025 (MEDIUM, FIXED)

- User class: OPS
- Dashboard: D16
- Module / submodule: Disputes / Resolve for buyer
- Function: Refund amount
- Route: `/app/ops/disputes`
- Steps: Resolve for buyer, set refund 0 or -500, confirm
- Expected: Refused
- Actual: Dispute resolved with a zero or negative refund
- Root cause: Only an upper bound
- Files: src/app/app/ops/disputes/page.tsx
- Fix: Amount clamped to 0..order amount; confirm refuses < ৳1 with a message
- Retest: NOT RETESTED BY E2E (code review + tsc)

## BUG-026 (MEDIUM, FIXED)

- User class: ENT, SEL, all AI users
- Dashboard: D02, D06
- Module / submodule: AI / Usage quota (FR-AI-005, P1)
- Function: Daily AI limit
- Route: `/app/studio/*, course AI tutor`
- Steps: Set 'AI uses per user per day' to 0 in configuration, ask for an AI suggestion
- Expected: Refused gracefully and logged
- Actual: Suggestion produced; the configured quota did nothing
- Root cause: aiSuggest/tutor never read config.aiQuotaPerDay
- Files: src/services/studio.ts, src/components/shared/ai-mark.tsx, src/components/studio/ai-panel.tsx, canvas/templates/offer pages, src/components/academy/ai-tutor.tsx
- Fix: aiQuotaReached() checks today's AI log count; refusal shows a message and audits ai.quota_exceeded
- Retest: PASS: STU-CNV-01

## BUG-027 (MEDIUM, FIXED)

- User class: All
- Dashboard: Auth
- Module / submodule: IAM / OTP expiry (FR-IAM-002) vs configuration (FR-ADM-002)
- Function: OTP validity
- Route: `/login, /register, /reset-password`
- Steps: Set OTP validity to 120 s in configuration, request a login code
- Expected: Code expires after 2 minutes and the message says so
- Actual: Fixed 5-minute expiry and text, whatever the setting
- Root cause: TTL hard-coded
- Files: src/services/auth.ts, src/app/(auth)/login/page.tsx
- Fix: otpTtlMs() reads config.otpTtlSec; login message uses it
- Retest: PASS: ADM-CFG-01

## BUG-028 (MEDIUM, FIXED)

- User class: All signed-in
- Dashboard: All
- Module / submodule: IAM / Session control (FR-IAM-004)
- Function: Idle timeout
- Route: `/app/*`
- Steps: Set session timeout to 5 minutes; stay idle 6 minutes
- Expected: Signed out, sent to login, audited
- Actual: Session never ended; the setting did nothing
- Root cause: No idle check existed
- Files: src/components/layout/app-shell.tsx
- Fix: AppShell tracks activity and signs out after the configured idle minutes (audit auth.session_timeout). Frontend simulation only
- Retest: PASS: ADM-SES-01

## BUG-029 (LOW, FIXED)

- User class: ADM
- Dashboard: D18
- Module / submodule: Admin / Taxonomy (FR-ADM-002 validated changes)
- Function: Add / rename category
- Route: `/app/admin/taxonomy`
- Steps: Add 'event photography' when 'Event Photography' exists; or clear a name and leave the field
- Expected: Refused
- Actual: Duplicate category created; blank name saved
- Root cause: No validation
- Files: src/app/app/admin/taxonomy/page.tsx
- Fix: Duplicate and too-short names refused with a message; field restored
- Retest: PASS: ADM-TAX-01

## BUG-030 (MEDIUM, FIXED)

- User class: INS
- Dashboard: D03
- Module / submodule: Institution / Programme and cohort setup
- Function: Create programme / add cohort
- Route: `/app/institution/programmes`
- Steps: New programme with budget -50000; add cohort with capacity -5
- Expected: Validation errors
- Actual: Programme with negative budget and cohort with capacity -5 saved
- Root cause: Checks only tested Number(x) truthiness
- Files: src/app/app/institution/programmes/page.tsx
- Fix: Budget > 0, target positive whole number, capacity 1..1000, start 0..365 days, with field errors
- Retest: PASS: J5

## BUG-031 (HIGH, FIXED)

- User class: SEL, ENT, OPS
- Dashboard: D05, D10
- Module / submodule: Marketplace / Listing publication (BR-003, UC-05, FR-MKT-002)
- Function: Seller verification before publishing
- Route: `/app/ops/moderation, /app/sell/listings/[id]/edit`
- Steps: Register a new seller, submit verification (pending), create listing, ops approves listing
- Expected: Listing cannot go public until the seller's verification is approved
- Actual: Listing went public with verification still pending; 9 seed sellers had live listings with no verification record
- Root cause: Moderation approval never checked seller verification; seed lacked verification records
- Files: src/services/ops.ts, src/components/ops/moderation-queue.tsx, src/app/app/sell/listings/[listingId]/edit/page.tsx, src/data/seed/platform.ts, e2e/platform.spec.ts, e2e/commerce.spec.ts
- Fix: decideModeration refuses approval (audited, error shown) while the owner is unverified; queue shows a BR-003 warning with a link to verifications; editor tells unverified sellers; seed now has approved verifications for sellers with live listings and a pending one for Mitu (her offer is in the queue). Existing tests updated to verify Babul first
- Retest: PASS: platform Moderation, commerce Seller onboarding, J3

## BUG-032 (MEDIUM, FIXED)

- User class: BUY, SEL, FIN, AUD
- Dashboard: D10, D11, D14
- Module / submodule: Sample data / Reviews and invoices (FR-ORD-013, paid-only-from-PSP rule)
- Function: Seed integrity
- Route: `/marketplace/*, /app/billing/invoices`
- Steps: Run scripts/audit/integrity.mjs on fresh sample data
- Expected: Every review belongs to a completed order; every paid invoice has a verified payment
- Actual: Reviews rv4-rv6 pointed to non-existent orders 'x','y','z'; invoice INV-2026-0215 was paid with no payment record
- Root cause: Placeholder ids in seed
- Files: src/data/seed/commerce.ts
- Fix: Added completed historical orders ORD-2026-1085/1092/1097 (with their auto-generated verified payments) for those reviews and a verified bKash payment for INV-2026-0215
- Retest: PASS: integrity.mjs 563 checks, 0 issues; DC-06

## BUG-033 (HIGH, FIXED)

- User class: All signed-in
- Dashboard: All
- Module / submodule: Security (FR-IAM-007) / Service-layer authorization
- Function: Privileged actions
- Route: `service layer (no route)`
- Steps: As a learner, call the moderation/verification/dispute/admin/finance services directly (e.g. from the browser console)
- Expected: Refused and audited
- Actual: All actions ran: only the buttons were hidden. A tampered session role was also trusted
- Root cause: Services had no permission checks
- Files: src/services/core.ts (guard), ops.ts, admin.ts, billing.ts, incubation.ts, support.ts, academy.ts, mentor.ts, seller.ts; src/lib/test-hooks.ts
- Fix: guard() checks the active role is allowed and really held in the active organization, or that the user owns the record; refusals are audited as access.denied. 33 actions guarded. FRONTEND SIMULATION: a real backend must repeat these checks
- Retest: PASS: SEC-01..04, SEC-06

## BUG-034 (HIGH, FIXED)

- User class: SEL, OPS
- Dashboard: D05, D10
- Module / submodule: Marketplace / Listing pause/resume (BR-004)
- Function: Resume
- Route: `/app/sell/listings`
- Steps: Ops removes a listing (suspended); seller presses Resume
- Expected: Only a listing the seller paused can be resumed; ops suspensions need a new review
- Actual: Seller could resume an ops-suspended listing straight to public, skipping moderation
- Root cause: Pause and ops suspension shared one status with no record of who did it
- Files: src/data/types.ts, src/services/seller.ts, src/services/ops.ts, src/app/app/sell/listings/page.tsx
- Fix: New pausedBySeller flag; resume only when set; ops decisions clear it; Resume button hidden otherwise; saveListing can no longer change status except withdraw-to-draft
- Retest: PASS: SEC-05

## BUG-035 (HIGH, FIXED)

- User class: SME, BUY, any signed-in
- Dashboard: D08, D11
- Module / submodule: Orders / Order detail and messages
- Function: Open by URL
- Route: `/app/orders/[id], /app/orders/[id]/messages`
- Steps: As Karim (SME) open /app/orders/ord2 (Sadia's order)
- Expected: Not shown
- Actual: Full order, amounts, files and the message thread were shown
- Root cause: No record-level check on these pages
- Files: src/services/market.ts (canViewOrder), src/app/app/orders/[orderId]/page.tsx, .../messages/page.tsx
- Fix: canViewOrder: buyer, seller, same buyer organization, or order staff (OPS/SUP/ADM/FIN/AUD)
- Retest: PASS: SEC-08, idor.mjs

## BUG-036 (HIGH, FIXED)

- User class: BUY, TRN, INS, ENT
- Dashboard: D03, D04, D11, D02
- Module / submodule: Several / Detail pages
- Function: Open another user's or organization's record by URL
- Route: `/app/buy/rfqs/[id], /app/content/courses/[id]/edit and /versions, /app/institution/cohorts/[id] and /learners, /app/train/capstones/[id], /app/train/cohorts/[id]/attendance, /app/studio/offers/[id]`
- Steps: Run node scripts/audit/idor.mjs
- Expected: Each blocked with a clear message
- Actual: 8 pages showed (and some let you edit) records of other buyers, trainers, entrepreneurs and organizations
- Root cause: Pages only checked the record existed
- Files: src/lib/access.ts + the 8 pages
- Fix: Record rules: RFQ = buyer/buyer org/staff; course = its trainer/ADM/AUD; cohort = INS of the cohort's org, its trainer, ADM/AUD; capstone = course trainer; offer = owner/OPS/ADM/AUD
- Retest: PASS: idor.mjs 14/14 blocked, SEC-08

## BUG-037 (LOW, FIXED)

- User class: All signed-in roles
- Dashboard: All
- Module / submodule: Layout / Top bar
- Function: App header at tablet width
- Route: `/app/* (84 pages)`
- Steps: node scripts/sweep.mjs 768 en
- Expected: No sideways scroll at 768 px
- Actual: Header right side 8 to 24 px wider than the screen (full search box + name + role at tablet width)
- Root cause: Wide search box shown from md (768) while the sidebar only appears at lg
- Files: src/components/layout/topbar.tsx
- Fix: Compact search icon until lg, full search box from lg
- Retest: PASS: sweep 768 en, 135 pages, no issues

## BUG-038 (LOW, FIXED)

- User class: BUY (and any two-column page)
- Dashboard: D11
- Module / submodule: Orders / Order detail
- Function: Order detail at 1024 px
- Route: `/app/orders/[id] (+21 two-column layouts)`
- Steps: node scripts/sweep.mjs 1024 en
- Expected: No sideways scroll
- Actual: Order page 121 px wider than the screen; side panel pushed off-screen
- Root cause: Grid column 1fr kept its content's minimum width
- Files: 22 files using lg:grid-cols-[1fr_Npx]
- Fix: Use minmax(0,1fr) for the main column
- Retest: PASS: sweep 1024 en, 135 pages, no issues

## BUG-039 (LOW, FIXED)

- User class: ENT, SME (any Bangla user)
- Dashboard: D05/D06/D09
- Module / submodule: AI assistant / Support / Greeting
- Function: Bangla greeting name
- Route: `/app/start, /app/learn/dashboard, /app/assistant, /app/sme, /app/support`
- Steps: Switch to Bangla as Rahima, open Home
- Expected: হ্যালো রহিমা (Bangla name, as in the page header)
- Actual: হ্যালো Rahima (English name inside Bangla text)
- Root cause: Greeting used user.name instead of nameBn in Bangla
- Files: components/academy/ai-entry.tsx, assistant-page.tsx, market/sme-home.tsx, support/support-centre.tsx
- Fix: Use nameBn when language is Bangla
- Retest: PASS: e2e RD-AI-05

## BUG-040 (MEDIUM, FIXED)

- User class: ENT
- Dashboard: D05
- Module / submodule: AI assistant / Chat history
- Function: Reset demo
- Route: `/app/start, /app/assistant`
- Steps: Ask the assistant, then Reset demo
- Expected: Fresh demo with no old chats
- Actual: Old chats stayed and pointed at AI log records that the reset deleted (report/rate would hit a missing record)
- Root cause: Chats live in a separate device store that resetDemo did not clear
- Files: store/index.ts (onDemoReset), hooks/use-ai-chats.ts
- Fix: resetDemo runs registered reset hooks; AI chat store clears itself
- Retest: PASS: e2e RD-AI-06

## BUG-041 (HIGH, FIXED)

- User class: ADM
- Dashboard: D13
- Module / submodule: Finance / Settlements, reconciliation, refunds
- Function: Finance-only actions shown to Admin
- Route: `/app/finance/adjustments, /app/finance/reconciliation, /app/finance/refunds`
- Steps: Sign in as Admin, open Settlements, click Hold / Issue / Release / Confirm settled
- Expected: Admin views only (actions are Finance's job, as the service guard says)
- Actual: Buttons shown; click threw 'Not allowed: settlement.status' as an uncaught page error, no feedback
- Root cause: Pages hid actions only for Auditor; service guard allows FIN only
- Files: app/app/finance/adjustments|reconciliation|refunds/page.tsx
- Fix: Actions shown only to FIN; Admin and Auditor read-only
- Retest: PASS: e2e RD-FIN-01 (Admin read-only, no page errors; Finance actions still work)

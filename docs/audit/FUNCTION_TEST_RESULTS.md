# Function test results

Generated 08 Dec 2026 15:01 UTC. Source: final run of the whole Playwright suite on the production build (`e2e-merged.json`). Each row is one test case; most check several sub-functions (validation, state change, feedback, persistence).

Totals: 219 test cases. PASS 219, FAIL 0, NOT TESTED 0.


## Academy

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | ACA-CAT-01 search, empty state and clear filters | audit-academy.spec.ts |  |
| PASS | ACA-CAT-02 price, level and language filters and sort change the results | audit-academy.spec.ts |  |
| PASS | ACA-CAT-03 saving a course persists after reload; visitors are asked to sign in | audit-academy.spec.ts |  |
| PASS | ACA-DET-01 course detail: syllabus expands; visitor enrol goes to sign-in and back | audit-academy.spec.ts |  |
| PASS | ACA-ENR-01 free self-paced enrolment opens the first lesson, notifies, and cannot be duplicated | audit-academy.spec.ts |  |
| PASS | ACA-ENR-02 paid course: failed payment does not enrol; verified payment enrols | audit-academy.spec.ts |  |
| PASS | ACA-ENR-03 a full cohort puts the learner on the waitlist and a waitlisted learner cannot progress | audit-academy.spec.ts |  |
| PASS | ACA-LRN-01..04 lessons: mark complete, progress updates, next/previous, quiz fail then pass, course completes with a verifiable certificate | audit-academy.spec.ts |  |
| PASS | ACA-ASG-01 assignment: learner submits, trainer marks it, learner sees the grade | audit-academy.spec.ts |  |

## Authentication and registration

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | AUTH-REG-01/02 intent selection and step-1 details are required | audit-auth.spec.ts |  |
| PASS | AUTH-REG-03 empty account form shows every required-field error and does not send a code | audit-auth.spec.ts |  |
| PASS | AUTH-REG-04 email and Bangladesh mobile validation | audit-auth.spec.ts |  |
| PASS | AUTH-REG-05/06 password strength rule and visibility toggle | audit-auth.spec.ts |  |
| PASS | AUTH-REG-07 terms and seller terms are required | audit-auth.spec.ts |  |
| PASS | AUTH-REG-08 wrong OTP is rejected; correct OTP creates one account with consents and opens onboarding | audit-auth.spec.ts |  |
| PASS | AUTH-REG-09 expired code is rejected (FR-IAM-002) | audit-auth.spec.ts |  |
| PASS | AUTH-REG-11 duplicate email and duplicate (normalised) phone are rejected with a safe message | audit-auth.spec.ts |  |
| PASS | AUTH-REG-12 SEL onboarding path creates the right workspace | audit-auth.spec.ts |  |
| PASS | AUTH-REG-12 BUY onboarding path creates the right workspace | audit-auth.spec.ts |  |
| PASS | AUTH-REG-12 INS onboarding path creates the right workspace | audit-auth.spec.ts |  |
| PASS | AUTH-REG-13 a new account can sign out and sign in again with its password | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-01/02 empty credentials and wrong password / unknown account give the same safe message | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-03/04 valid login lands on the role home; password toggle works; ?next= is honoured | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-05 mobile OTP: bad number, wrong code, resend, correct code | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-06 five wrong passwords lock the account | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-07 finance (privileged) needs MFA; wrong MFA code rejected | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-09/10 unauthenticated app routes redirect to sign-in; sign out from the account menu clears the session | audit-auth.spec.ts |  |
| PASS | AUTH-LOG-11 suspended account cannot sign in | audit-auth.spec.ts |  |
| PASS | AUTH-RST-03 an expired reset code is rejected and a new one can be sent | audit-auth.spec.ts |  |
| PASS | AUTH-RST-01/02/04/05/06 reset: empty id, wrong code, single-use code, password rules, then sign in with the new password only | audit-auth.spec.ts |  |
| PASS | AUTH-RST-07 unknown account sees the same message (no account disclosure) | audit-auth.spec.ts |  |

## Data consistency

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | DC-01 profile name change shows in the top bar, the public seller profile and after reload | audit-consistency.spec.ts |  |
| PASS | DC-02 data survives reload and navigation (RFQ draft list, saved course, wishlist) | audit-consistency.spec.ts |  |
| PASS | DC-03 switching organization changes the active context and what the org pages show | audit-consistency.spec.ts |  |
| PASS | DC-04 switching role changes the navigation and accessible pages | audit-consistency.spec.ts |  |
| PASS | DC-05 one order shows the same status, amount and payment to buyer, seller, finance and on the payment record | audit-consistency.spec.ts |  |
| PASS | DC-06 seed data passes the relational integrity check (no orphan references, duplicates or impossible states) | audit-consistency.spec.ts |  |

## Dashboards

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | DASH-D01-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D01-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D02-OPS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D02-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D02-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D03-INS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D03-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D04-TRN loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D04-DENY other roles cannot open it (ENT,SEL,BUY,SME,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D05-ENT loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D05-DENY other roles cannot open it (SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D06-ENT loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D06-DENY other roles cannot open it (SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D07-SEL loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D07-DENY other roles cannot open it (ENT,BUY,SME,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D08-SME loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D08-DENY other roles cannot open it (ENT,SEL,BUY,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D09-ENT loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D09-SME loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D09-DENY other roles cannot open it (SEL,BUY,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D10-SEL loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D10-DENY other roles cannot open it (ENT,BUY,SME,TRN,INS,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D11-BUY loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D11-SME loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D11-INS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D11-ENT loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D11-DENY other roles cannot open it (SEL,TRN,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D12-ENT loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D12-INS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D12-DENY other roles cannot open it (SEL,BUY,SME,TRN,OPS,FIN,SUP,ADM,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D13-FIN loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D13-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D13-AUD loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D13-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,SUP) | audit-dashboards.spec.ts |  |
| PASS | DASH-D14-SUP loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D14-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D14-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D15-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D15-OPS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D15-INS loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D15-AUD loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D15-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,FIN,SUP) | audit-dashboards.spec.ts |  |
| PASS | DASH-D16-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D16-TRN loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D16-DENY other roles cannot open it (ENT,SEL,BUY,SME,INS,OPS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D17-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D17-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D18-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D18-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |
| PASS | DASH-D19-AUD loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D19-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D19-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,SUP) | audit-dashboards.spec.ts |  |
| PASS | DASH-D20-ADM loads with title, user, navigation, no errors, no overflow at 360px, Bangla | audit-dashboards.spec.ts |  |
| PASS | DASH-D20-DENY other roles cannot open it (ENT,SEL,BUY,SME,TRN,INS,OPS,FIN,SUP,AUD) | audit-dashboards.spec.ts |  |

## Identity, organization, roles

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | ID-ACC-01/03 profile name and language preference save and show across the app | audit-identity.spec.ts |  |
| PASS | ID-ACC-02 mobile change: format, duplicate and re-verification (FR-IAM-010) | audit-identity.spec.ts |  |
| PASS | ID-ACC-04 password change: wrong current rejected, weak blocked, success lets the new password sign in | audit-identity.spec.ts |  |
| PASS | ID-ACC-05/06 two-step toggle persists and is audited; signing out another device removes it | audit-identity.spec.ts |  |
| PASS | ID-ACC-07/08 data export downloads JSON; deletion request is sent once | audit-identity.spec.ts |  |
| PASS | ID-ORG-01/02 profile validation, save, verification submit needs licence and a document, lands in the ops queue | audit-identity.spec.ts |  |
| PASS | ID-ORG-03/04 invite: validation, pending list, duplicate blocked, invitee accepts and can switch into the organization (FR-ORG-003) | audit-identity.spec.ts |  |
| PASS | ID-ORG-05 invitations can be declined and cancelled | audit-identity.spec.ts |  |
| PASS | ID-ORG-06 member roles: at least one role, own role protected, change saved and audited, remove member | audit-identity.spec.ts |  |
| PASS | ID-ORG-07 units: empty name feedback, add, duplicate blocked, remove | audit-identity.spec.ts |  |
| PASS | ID-WS-01 workspace switching changes role, navigation and accessible pages (FR-IAM-008) | audit-identity.spec.ts |  |

## End-to-end journeys

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | J1 new entrepreneur: register, verify, onboarding, sign out, sign in, enrol, learn, progress on dashboard | audit-journeys.spec.ts |  |
| PASS | J2 trainer: dashboard, course management, cohort, learner progress, marking | audit-journeys.spec.ts |  |
| PASS | J3 seller: register as seller, verification, listing with packages, moderation approval, public search, order arrives | audit-journeys.spec.ts |  |
| PASS | J4 buyer: search, listing details, RFQ, seller quote, accept quotation, pay, order in progress | audit-journeys.spec.ts |  |
| PASS | J5 institution: create programme, activate, add cohort, invite participant, monitor cohort, report | audit-journeys.spec.ts |  |
| PASS | J6 business studio: setup wizard, plan builder save, edit, reload persistence, progress tracking | audit-journeys.spec.ts |  |
| PASS | J7 administrator: dashboard, users, roles, organization, moderation, reports, audit log | audit-journeys.spec.ts |  |
| PASS | J8 finance operator: workspace, payment records, transaction status, settlements, reports | audit-journeys.spec.ts |  |

## Marketplace, RFQ, orders

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | MKT-SRCH-01 search, filters and sort change the listing results; empty state | audit-market.spec.ts |  |
| PASS | MKT-WISH-01 saving a listing shows it under Saved; it can be removed | audit-market.spec.ts |  |
| PASS | MKT-RFQ-01 RFQ validation, publish, seller inbox, quote validation, buyer sees the quote | audit-market.spec.ts |  |
| PASS | MKT-ORD-01 seller declines a paid order with a reason (FR-ORD-007): order cancelled, refund requested, buyer notified | audit-market.spec.ts |  |
| PASS | MKT-ORD-02 buyer cancels a paid order before work starts; refund requested | audit-market.spec.ts |  |
| PASS | MKT-ORD-03 the service blocks actions by the wrong party (seller cannot complete, buyer cannot start) | audit-market.spec.ts |  |
| PASS | MKT-ORD-04 revision loop and dispute: buyer asks for a revision, seller redelivers, buyer opens a dispute that ops can see | audit-market.spec.ts |  |
| PASS | MKT-MSG-01 order messages reach the other party | audit-market.spec.ts |  |

## Trainer

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | TRN-MARK-01 grade validation, then grade an assignment; learner sees score and a notification | audit-modules.spec.ts |  |
| PASS | TRN-MARK-02 return for changes moves work to the Returned tab | audit-modules.spec.ts |  |
| PASS | TRN-ATT-01 attendance: mark one learner, mark rest present, add a new session | audit-modules.spec.ts |  |

## Mentorship

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | MEN-01 learner books a slot; mentor accepts; mentor completes with notes and a follow-up task | audit-modules.spec.ts |  |
| PASS | MEN-02 a booked slot cannot be booked twice; request button disabled until slot and topic | audit-modules.spec.ts |  |

## Institution

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | INS-INV-01 invite a learner to a cohort: validation, success, invitee listed as invited, cancel | audit-modules.spec.ts |  |
| PASS | INS-REP-01 institution reports page shows cohort outcomes without errors | audit-modules.spec.ts |  |

## Incubation

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | INC-01 learner applies; reviewer scores and accepts; applicant notified | audit-modules.spec.ts |  |

## Business Studio

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | STU-PRC-01 pricing calculator: decimal hours, no negatives, price formula and fee from configuration | audit-platform.spec.ts |  |
| PASS | STU-CNV-01 canvas AI suggestion is labelled, logged, and refused once the daily AI quota (configuration) is used up | audit-platform.spec.ts |  |
| PASS | STU-PUB-01 publish: confirmation required, then submit sends the offer to moderation | audit-platform.spec.ts |  |
| PASS | STU-DOC-01 upload a document; it appears with its type | audit-platform.spec.ts |  |

## Communication

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | COM-NOT-01 mark all read clears the unread count | audit-platform.spec.ts |  |

## Administration

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | ADM-CFG-01 configuration validates ranges, saves with audit, and OTP validity drives the login message | audit-platform.spec.ts |  |
| PASS | ADM-TAX-01 categories: add, refuse duplicate, hide stops it in the offer editor | audit-platform.spec.ts |  |
| PASS | ADM-SES-01 idle session ends after the configured minutes | audit-platform.spec.ts |  |

## audit-policy.spec.ts

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | POL-ORD-01 paid order unanswered for 49 h expires: cancelled, refund requested, both notified, audited | audit-policy.spec.ts |  |
| PASS | POL-ORD-02 within the window both sides see the deadline and the seller can still start | audit-policy.spec.ts |  |
| PASS | POL-ORD-03 the service refuses to start an order whose window has passed (even before the sweep runs) | audit-policy.spec.ts |  |
| PASS | POL-DSP-01 delivered 8 days ago: window closed in UI and refused by the service | audit-policy.spec.ts |  |
| PASS | POL-DSP-02 buyer opens within the window, seller replies before the deadline, buyer is told | audit-policy.spec.ts |  |
| PASS | POL-DSP-03 only the order's seller can reply; a stranger cannot open a dispute | audit-policy.spec.ts |  |
| PASS | POL-DSP-04 seller reply overdue after 3 days: operations alerted once and shown in the queue | audit-policy.spec.ts |  |
| PASS | POL-CFG-01 admin sees 48 h / 7 d / 3 d and a change applies to the deadline | audit-policy.spec.ts |  |

## Permissions and security

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | SEC-01 a learner cannot approve moderation, verify sellers, resolve disputes, suspend users or change config | audit-security.spec.ts |  |
| PASS | SEC-02 a tampered session role that the user does not hold is refused (role spoofing) | audit-security.spec.ts |  |
| PASS | SEC-03 finance actions need Finance: ops and auditor cannot approve refunds, settle, reconcile or change fees | audit-security.spec.ts |  |
| PASS | SEC-04 ownership: another seller cannot edit, submit or pause a listing; another trainer cannot grade; another user cannot answer a mentor request | audit-security.spec.ts |  |
| PASS | SEC-05 a seller cannot lift a suspension made by operations (resume only what they paused) | audit-security.spec.ts |  |
| PASS | SEC-06 order actions: the wrong party is refused by the service (BUG-019 regression) | audit-security.spec.ts |  |
| PASS | SEC-07 direct URLs: signed-out users go to login; other roles get the restricted page | audit-security.spec.ts |  |
| PASS | SEC-08 another buyer's order, another org's cohort and another user's invoice are not shown | audit-security.spec.ts |  |
| PASS | SEC-09 sign out clears the session and protected pages need sign-in again | audit-security.spec.ts |  |

## Original suite: commerce

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | WF buyer: listing → order → failed then successful payment → seller delivers → buyer accepts → review | commerce.spec.ts |  |
| PASS | RFQ: buyer compares quotes and accepts one → order awaiting payment | commerce.spec.ts |  |
| PASS | Seller: create listing draft → edit → submit to moderation | commerce.spec.ts |  |
| PASS | Seller verification: off-platform contact is blocked in listing copy | commerce.spec.ts |  |
| PASS | Seller onboarding submits a verification to the ops queue | commerce.spec.ts |  |

## Original suite: finance

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | Subscription: pay overdue invoice → plan becomes active, receipt issued | finance.spec.ts |  |
| PASS | Subscription: upgrade issues an invoice and applies the plan only after verified payment | finance.spec.ts |  |
| PASS | Refund maker-checker: requester cannot approve; second finance user approves and runs PSP refund | finance.spec.ts |  |
| PASS | Fee change needs a second approver (maker-checker) | finance.spec.ts |  |
| PASS | PSP simulator (blueprint addition) moves a pending order payment to paid | finance.spec.ts |  |
| PASS | Auditor sees finance read-only | finance.spec.ts |  |

## mobile-touch.spec.ts

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | public menu, language switch and sign-in by tapping | mobile-touch.spec.ts |  |
| PASS | workspace drawer navigation by tapping | mobile-touch.spec.ts |  |
| PASS | bottom dialog fits the screen, fields are 16px, close works | mobile-touch.spec.ts |  |
| PASS | portfolio delete button is visible without hover | mobile-touch.spec.ts |  |
| PASS | marketplace filters sheet and sort on a phone | mobile-touch.spec.ts |  |
| PASS | order chat input stays on screen | mobile-touch.spec.ts |  |
| PASS | Bangla pages keep to the screen width | mobile-touch.spec.ts |  |
| PASS | public menu, language switch and sign-in by tapping | mobile-touch.spec.ts |  |
| PASS | workspace drawer navigation by tapping | mobile-touch.spec.ts |  |
| PASS | bottom dialog fits the screen, fields are 16px, close works | mobile-touch.spec.ts |  |
| PASS | portfolio delete button is visible without hover | mobile-touch.spec.ts |  |
| PASS | marketplace filters sheet and sort on a phone | mobile-touch.spec.ts |  |
| PASS | order chat input stays on screen | mobile-touch.spec.ts |  |
| PASS | Bangla pages keep to the screen width | mobile-touch.spec.ts |  |
| PASS | public menu, language switch and sign-in by tapping | mobile-touch.spec.ts |  |
| PASS | workspace drawer navigation by tapping | mobile-touch.spec.ts |  |
| PASS | bottom dialog fits the screen, fields are 16px, close works | mobile-touch.spec.ts |  |
| PASS | portfolio delete button is visible without hover | mobile-touch.spec.ts |  |
| PASS | marketplace filters sheet and sort on a phone | mobile-touch.spec.ts |  |
| PASS | order chat input stays on screen | mobile-touch.spec.ts |  |
| PASS | Bangla pages keep to the screen width | mobile-touch.spec.ts |  |
| PASS | public menu, language switch and sign-in by tapping | mobile-touch.spec.ts |  |
| PASS | workspace drawer navigation by tapping | mobile-touch.spec.ts |  |
| PASS | bottom dialog fits the screen, fields are 16px, close works | mobile-touch.spec.ts |  |
| PASS | portfolio delete button is visible without hover | mobile-touch.spec.ts |  |
| PASS | marketplace filters sheet and sort on a phone | mobile-touch.spec.ts |  |
| PASS | order chat input stays on screen | mobile-touch.spec.ts |  |
| PASS | Bangla pages keep to the screen width | mobile-touch.spec.ts |  |
| PASS | public menu, language switch and sign-in by tapping | mobile-touch.spec.ts |  |
| PASS | workspace drawer navigation by tapping | mobile-touch.spec.ts |  |
| PASS | bottom dialog fits the screen, fields are 16px, close works | mobile-touch.spec.ts |  |
| PASS | portfolio delete button is visible without hover | mobile-touch.spec.ts |  |
| PASS | marketplace filters sheet and sort on a phone | mobile-touch.spec.ts |  |
| PASS | order chat input stays on screen | mobile-touch.spec.ts |  |
| PASS | Bangla pages keep to the screen width | mobile-touch.spec.ts |  |

## Original suite: platform

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | Login: privileged admin signs in with password then MFA code (DEMO) | platform.spec.ts |  |
| PASS | Login: wrong password is rejected and audited | platform.spec.ts |  |
| PASS | Role access follows the PROPOSED matrix: a learner cannot open finance, auditor cannot open admin | platform.spec.ts |  |
| PASS | Moderation: ops approves a pending listing and it goes public; decision is audited | platform.spec.ts |  |
| PASS | Support: learner opens a ticket, agent replies, learner sees the reply | platform.spec.ts |  |
| PASS | Admin: suspending a user locks them out; wallet flag cannot be enabled | platform.spec.ts |  |
| PASS | Integrations: replaying a duplicate PSP callback is logged and changes nothing | platform.spec.ts |  |
| PASS | Auditor: audit export needs a reason and is itself recorded | platform.spec.ts |  |
| PASS | Public contact form creates an enquiry that marketing can see | platform.spec.ts |  |
| PASS | Bangla: language toggle switches the interface and numerals | platform.spec.ts |  |

## audit-redesign.spec.ts

| Status | Test case | Spec | Note |
|---|---|---|---|
| PASS | RD-AI-01 home card: chip asks, answer shows with AI label, log written, full chat continues the same conversation | audit-redesign.spec.ts |  |
| PASS | RD-AI-02 typed question with a phone number is redacted before logging; report goes to AI review | audit-redesign.spec.ts |  |
| PASS | RD-AI-03 lesson page: 'Ask about this lesson' opens the side sheet and answers | audit-redesign.spec.ts |  |
| PASS | RD-AI-04 flag off hides the card and blocks /app/assistant; other roles never see the card | audit-redesign.spec.ts |  |
| PASS | RD-AI-06 Reset demo also clears the device's chat history (no chats pointing at wiped AI logs) | audit-redesign.spec.ts |  |
| PASS | RD-AI-05 Bangla: card and full chat render in Bangla and answer in Bangla | audit-redesign.spec.ts |  |
| PASS | RD-CRT-01 open certificate, download PNG (file + audit), PDF button works | audit-redesign.spec.ts |  |
| PASS | RD-CRT-02 public verify page accepts the code | audit-redesign.spec.ts |  |
| PASS | RD-NAV-01 sign-in page tabs reach sign-up role cards and password reset | audit-redesign.spec.ts |  |
| PASS | RD-NAV-02 phone: public dock and workspace dock menu open and navigate | audit-redesign.spec.ts |  |
| PASS | RD-NAV-03 plans page: monthly/yearly toggle changes prices; Growth is marked most popular and sample | audit-redesign.spec.ts |  |
| PASS | RD-FIN-01 Admin sees settlements, reconciliation and refunds read-only (no crash); Finance keeps the actions | audit-redesign.spec.ts |  |

## Interaction crawler (every control on every page, per role)

Outcome meanings: RESPONDED = state or UI changed; NAVIGATED = went to a valid page; LINK = link target checked; NO-RESPONSE = nothing changed (triaged: pre-selected rows/tabs, active filters, scroll-only links, locked published forms, wallet flag locked by design (BR-012)); CLICK-FAILED = control not clickable (triaged: locked published forms, continuously animated cards).

| Role | Run | Pages open | Controls | RESPONDED | NAVIGATED | LINK | NO-RESPONSE | CLICK-FAILED | Page errors |
|---|---|---|---|---|---|---|---|---|---|
| VIS | crawl-run3 | 16 | 291 | 136 | 14 | 125 | 2 | 0 | 0 |
| ENT | crawl-run3 | 55 | 765 | 310 | 40 | 311 | 1 | 0 | 0 |
| TRN | crawl-run3 | 16 | 250 | 109 | 17 | 59 | 4 | 0 | 0 |
| INS | crawl-run3 | 31 | 270 | 154 | 13 | 65 | 0 | 0 | 0 |
| SME | crawl-run3 | 41 | 511 | 228 | 26 | 209 | 0 | 1 | 0 |
| SEL | crawl-run3 | 26 | 313 | 133 | 17 | 86 | 0 | 46 | 0 |
| BUY | crawl-run3 | 26 | 264 | 137 | 11 | 79 | 0 | 1 | 0 |
| OPS | crawl-run3 | 16 | 161 | 76 | 4 | 58 | 4 | 0 | 0 |
| FIN | crawl-run3 | 19 | 187 | 95 | 6 | 61 | 0 | 0 | 0 |
| SUP | crawl-run3 | 13 | 134 | 65 | 4 | 43 | 3 | 0 | 0 |
| ADM | crawl-run3 | 57 | 572 | 349 | 23 | 129 | 6 | 12 | 0 |
| AUD | crawl-run3 | 22 | 168 | 93 | 6 | 47 | 0 | 0 | 0 |

## Direct-URL access probe (scripts/audit/idor.mjs)

```
BLOCKED u_karim/BUY | another buyer's RFQ | /app/buy/rfqs/rfq1 | RFQ not found You can only open your organization's RFQs.
BLOCKED u_priya/SEL | another seller's listing editor | /app/sell/listings/l_logo/edit | Listing not found It may belong to another seller. Back to l
BLOCKED u_rahima/ENT | another entrepreneur's studio offer | /app/studio/offers/of_foreign | Business Studio Rahima's Nakshi Studio Saved 16 hours ago AI
BLOCKED u_hasan/TRN | another trainer's course editor | /app/content/courses/c_found/edit | Course not found You can only edit courses you teach.
BLOCKED u_hasan/TRN | another trainer's course versions | /app/content/courses/c_found/versions | Course not found You can only see versions of courses you te
BLOCKED u_nusrat/INS | another organization's cohort | /app/institution/cohorts/ch_foreign | Cohort not found This cohort belongs to another organization
BLOCKED u_nusrat/INS | another organization's cohort learners | /app/institution/cohorts/ch_foreign/learners | Cohort not found This cohort belongs to another organization
BLOCKED u_hasan/TRN | another trainer's capstone | /app/train/capstones/sb4 | Capstone not found Only the course trainer can review this c
BLOCKED u_hasan/TRN | another trainer's attendance | /app/train/cohorts/ch_foreign/attendance | Cohort not found This cohort belongs to another organization
BLOCKED u_karim/SME | another buyer's order | /app/orders/ord2 | Order not found You can only open orders you are part of. Al
BLOCKED u_karim/SME | another buyer's order messages | /app/orders/ord2/messages | Order not found
BLOCKED u_karim/SME | another buyer's dispute page | /app/orders/ord2/dispute | Only the buyer or seller can open a dispute
BLOCKED u_karim/SME | another buyer's cancel page | /app/orders/ord2/cancel | Order not found You can only open orders you are part of. Al
BLOCKED u_karim/SME | another buyer's checkout | /app/checkout/ord2 | Order not found My orders
```

## Responsive sweep

| Width | Language | Pages | Overflow | Console errors |
|---|---|---|---|---|
| 320 | en | 136 | 0 | 0 |
| 360 | en | 136 | 0 | 0 |
| 390 | en | 136 | 0 | 0 |
| 768 | en | 136 | 0 | 0 |
| 1024 | en | 136 | 0 | 0 |
| 1440 | en | 136 | 0 | 0 |
| 320 | bn | 136 | 0 | 0 |
| 360 | bn | 136 | 0 | 0 |
| 390 | bn | 136 | 0 | 0 |
| 768 | bn | 136 | 0 | 0 |
| 1024 | bn | 136 | 0 | 0 |
| 1440 | bn | 136 | 0 | 0 |

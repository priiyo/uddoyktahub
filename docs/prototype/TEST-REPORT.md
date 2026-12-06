# UddoyktaHub prototype: test report

Run date 2026-12-06 (DEMO prototype, commit after phase 10). Commands are run from `prototype/`.

## Summary

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | Pass, 0 errors |
| Production build | `npx next build` | Pass, 137 routes |
| End-to-end tests | `BASE_URL=http://localhost:3100 npx playwright test` against `next start` | **21 passed, 0 failed, 0 flaky** (33 s) |
| 360px layout sweep | `node scripts/sweep.mjs 360 en` and `… 360 bn` | 132 pages, no issues in EN or BN after fixes |
| Visual QA | `node scripts/shot.mjs` screenshots of every dashboard and new screen | No console errors on any screen checked |

## End-to-end tests

Each test starts from fresh seed data and signs in as the persona named. Assertions read the stored state, not just the screen.

| Spec | Test | Result | Time (s) |
|---|---|---|---|
| commerce.spec.ts | WF buyer: listing → order → failed then successful payment → seller delivers → buyer accepts → review | passed | 12.6 |
| commerce.spec.ts | RFQ: buyer compares quotes and accepts one → order awaiting payment | passed | 1.4 |
| commerce.spec.ts | Seller: create listing draft → edit → submit to moderation | passed | 2.1 |
| commerce.spec.ts | Seller verification: off-platform contact is blocked in listing copy | passed | 0.6 |
| commerce.spec.ts | Seller onboarding submits a verification to the ops queue | passed | 3.6 |
| finance.spec.ts | Subscription: pay overdue invoice → plan becomes active, receipt issued | passed | 4.2 |
| finance.spec.ts | Subscription: upgrade issues an invoice and applies the plan only after verified payment | passed | 5.0 |
| finance.spec.ts | Refund maker-checker: requester cannot approve; second finance user approves and runs PSP refund | passed | 4.0 |
| finance.spec.ts | Fee change needs a second approver (maker-checker) | passed | 1.0 |
| finance.spec.ts | PSP simulator (blueprint addition) moves a pending order payment to paid | passed | 1.0 |
| finance.spec.ts | Auditor sees finance read-only | passed | 0.6 |
| platform.spec.ts | Login: privileged admin signs in with password then MFA code (DEMO) | passed | 3.0 |
| platform.spec.ts | Login: wrong password is rejected and audited | passed | 1.7 |
| platform.spec.ts | Role access follows the PROPOSED matrix: a learner cannot open finance, auditor cannot open admin | passed | 0.9 |
| platform.spec.ts | Moderation: ops approves a pending listing and it goes public; decision is audited | passed | 1.4 |
| platform.spec.ts | Support: learner opens a ticket, agent replies, learner sees the reply | passed | 2.2 |
| platform.spec.ts | Admin: suspending a user locks them out; wallet flag cannot be enabled | passed | 1.9 |
| platform.spec.ts | Integrations: replaying a duplicate PSP callback is logged and changes nothing | passed | 0.8 |
| platform.spec.ts | Auditor: audit export needs a reason and is itself recorded | passed | 1.3 |
| platform.spec.ts | Public contact form creates an enquiry that marketing can see | passed | 1.6 |
| platform.spec.ts | Bangla: language toggle switches the interface and numerals | passed | 1.6 |

### What the tests cover

- Workflows: buyer order with failed then successful payment, delivery, acceptance and review; RFQ to order; seller draft to moderation; seller verification.
- Money rules: paid only after a verified provider callback; duplicate callbacks change nothing; refunds and fee changes need a second approver; auditor is read-only in finance.
- Identity: password + MFA sign-in, failed sign-in audited, suspension locks the account out, role access follows the proposed matrix.
- Operations and support: moderation decision publishes a listing and is audited; ticket round trip with notification.
- Governance: audit export needs a reason and is itself logged; wallet flag cannot be enabled.
- Public and language: contact form validation and lead creation; Bangla toggle switches text and numerals.

## 360px sweep

`scripts/sweep.mjs` opens every static route plus the first concrete link it finds for each dynamic route, as a suitable persona, at 360 px, in English and Bangla. It fails a page on horizontal overflow outside scroll containers, on console errors, or on an access-denied screen.

Issues found and fixed in this phase: the app top bar was 44 px too wide on phones; grid items and card headers could not shrink on 10 dashboards; the public header button overflowed when signed in.

Dynamic routes the crawler did not reach (reached only through actions such as starting checkout): `/app/checkout/[orderId]`, `/app/content/articles/[articleId]`, `/app/orders/[orderId]/cancel`, `/app/sell/rfqs/[rfqId]/quote`. The first and last are exercised by the e2e tests at desktop width.

## Not tested

- No unit tests; business rules are covered through the e2e flows above.
- No cross-browser run (Chrome only), no Safari/iOS check.
- No automated accessibility scan (axe) or screen-reader pass.
- No performance, load, security or recovery testing; these NFRs are deferred and need a real backend.
- The academy, Business Studio, institution and trainer journeys were checked by screenshot and manual walkthrough during earlier phases, not by e2e tests.

## Known flakiness

Against the dev server with 2 workers, the long buyer workflow test failed once (dev-server compile latency) and passed on three re-runs and on the production build. No other test has failed after its final fix.


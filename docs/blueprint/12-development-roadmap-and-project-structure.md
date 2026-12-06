# Development Roadmap & Project Structure

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Phases
Prototype phases (PH-0…PH-6) start only after AP-20. Production releases (R0…R4) follow SRS §2.7 and §14.

| ID | Phase | Timing | Scope | Deliverable | Testing checkpoint | Estimated effort | Track |
|---|---|---|---|---|---|---|---|
| PH-0 | Approval gate | Week 0 | AP-20 and the 11 gate-1 approvals decided; repository created (private) | Signed decision register | — | Your written approval | Prototype |
| PH-1 | Foundation | Weeks 1–2 | Repo scaffold, design tokens, BN/EN i18n, app shell (S-01), mock service layer + seed data for 12 classes, persona login (SIM-01…04), DEMO labelling | Running shell with role/org switching | Unit tests for mock store; a11y lint | 5 dev-days ×2 | Prototype |
| PH-2 | Discover & Learn | Weeks 3–4 | P-01…P-14, E-01…E-05, L-01…L-12, L-20…L-33, D03–D05, D16 | Learner and institution journeys end-to-end | Journey tests WF-01 (learn part), WF-03, WF-04 | 8 dev-days ×2 | Prototype |
| PH-3 | Build & Launch | Weeks 5–6 | B-01…B-11, O-01…O-04, M-01…M-05, X-01…X-03, D06, D07, D09, D10 | Offer → moderation → listing published | Journey tests WF-05; moderation audit trail | 8 dev-days ×2 | Prototype |
| PH-4 | Earn | Weeks 7–8 | Q-01…Q-10, F-01…F-04, F-10…F-15, S-04, X-04, X-18, D11, D13 | Order → simulated payment → fee and settlement records → review | Journey tests WF-06, WF-07, WF-10; idempotency demo | 8 dev-days ×2 | Prototype |
| PH-5 | Scale & govern | Weeks 9–10 | X-05…X-23, N-/I- placeholders, D01, D02, D08, D12, D14, D15, D17–D20, analytics and exports | All 20 dashboards reachable; governance screens | Role-permission matrix tests; responsive and a11y checks | 8 dev-days ×2 | Prototype |
| PH-6 | Validation | Weeks 11–12 | Stakeholder walkthroughs, usability sessions (SRS §10.2, §15.3), fixes, TBD register update | Validated prototype + findings report | UAT script per persona | 5 dev-days ×2 + facilitator | Prototype |
| R0 | Discovery & requirements (production) | M1–M2 | Resolve TBD-01…12, ADR-001…008, SRS baseline sign-off | Approved SRS baseline | §10.3 gates | Per SRS §2.7 | Production |
| R1 | Core MVP (production) | M3–M5 | All P0 (74 FR + 23 NFR) and P1 per §14.2 or formally deferred; real IAM, PSP, SMS/email, storage, audit | MVP release | §14.4 NFR gate; security test; DR test | Per SRS §2.7 | Production |
| R2 | Pilot & commercial launch | M6–M9 | Expanded RFQ, subscriptions, SME bundles, advanced dashboards, reviews, dispute automation | Pilot evidence | §14.3 entry criteria | Per SRS §2.7 | Production |
| R3 | Scale & optimisation | M10–M18 | AI copilot, enhanced analytics, partner API, product categories, incubation (if approved) | Scale release | Unit economics, AI governance | Per SRS §2.7 | Production |
| R4 | Advanced AI / regional scale | M19+ | Native apps, regional expansion, advanced integrations | — | Legal review, board investment | Per SRS §2.7 | Production |

Effort assumes two front-end developers with design support; estimates are planning figures to be confirmed.

## 2. Module dependencies and build sequence
* **Foundation first:** shell, i18n, mock layer, RBAC data and personas (PH-1). Everything else depends on them.
* **Academy:**
  * LMS depends on ORG (institutions, cohorts) and IAM (roles).
  * Capstone (L-05) depends on Business Studio offers (B-04), so B-04's data model ships in PH-2 and its UI in PH-3.
* **Marketplace:** depends on seller verification (M-01, X-01) and categories (X-05).
* **Earn:**
  * Orders depend on listings.
  * Payments depend on orders and the fee schedule (F-13).
  * Settlement records depend on payments.
* **Analytics and dashboards:** depend on events from all modules, so they are completed last (PH-5). KPI tiles are stubbed earlier.

## 3. Definition of Done (prototype, per phase)
1. All screens for the phase reachable from the correct workspace nav for each mapped role
2. Every simulated interaction shows a DEMO label; no network call leaves the browser except static assets
3. Bangla and English strings complete; no hard-coded text
4. WCAG 2.2 AA checks pass (axe, keyboard, contrast) at 360 px and 1280 px
5. Prototype acceptance criteria in the Screen & Journey Spec met and demoed
6. Traceability updated: screen status in workbook matches what was built
7. Reviewed by product owner; no open S1/S2 defects

## 4. Risks
| ID | Risk | Mitigation | Level |
|---|---|---|---|
| RK-01 | Approvals arrive late or change scope mid-build | Gate-1 approvals before PH-1; change log per sprint | High |
| RK-02 | Prototype mistaken for production-ready | DEMO ribbon, labels, watermarks; no real credentials (AP-16) | High |
| RK-03 | Bangla rendering and mixed-script layout defects | Bangla-first typography tests on Android Chrome at 360 px | Medium |
| RK-04 | Permission matrix still unapproved (AP-08) | Matrix loaded from one config file so it can change without code edits | Medium |
| RK-05 | Mock layer diverges from API catalogue | Mock handlers generated from the OpenAPI contract; contract tests | Medium |
| RK-06 | Scope creep from appendix features | AP-21 decision; appendix features stay UI-only | Medium |

## 5. Repository structure (proposed)
```
uddoyktahub/
├─ README.md
├─ docs/
│  ├─ blueprint/                 # this package (v4) + workbook
│  ├─ adr/                       # ADR-001…008 as they are decided
│  └─ decisions/                 # approval records (AP-xx) with dates
├─ apps/
│  ├─ web/                       # Next.js app (prototype → production)   [after AP-20]
│  │  ├─ src/app/[locale]/(public)/...
│  │  ├─ src/app/[locale]/(auth)/...
│  │  ├─ src/app/[locale]/app/<workspace>/...
│  │  ├─ src/features/<module>/   # iam, org, ent, lms, biz, mkt, ord, pay, sub, com, ai, anl, adm, gov
│  │  ├─ src/dashboards/          # D01–D20 widget configs
│  │  └─ messages/bn.json, en.json
│  └─ api/                       # NestJS modular monolith              [production track, R0/R1]
├─ packages/
│  ├─ contracts/                 # OpenAPI 3.1 + Zod schemas (single source of truth)
│  ├─ mock/                      # MSW handlers, in-browser store, seed data, simulations SIM-01…19
│  ├─ ui/                        # design system components + tokens
│  ├─ rbac/                      # role-permission matrix as data (AP-08)
│  └─ config/                    # eslint, tsconfig, tailwind preset
├─ e2e/                          # Playwright journeys WF-01…WF-14
└─ .github/workflows/            # CI: lint, typecheck, test, a11y, build
```

## 6. Repository setup plan
1. **Now:** the private GitHub repository `Tahsin0909/uddoyktahub` holds `README.md` and `docs/blueprint/` (this package and the workbook). There is no application code until AP-20 is approved.
2. **After AP-20:**
   * Scaffold the pnpm + Turborepo workspace with `apps/web` and `packages/*`.
   * Pin versions, enable TypeScript strict mode, ESLint and Prettier.
   * Add the CI workflow (lint, typecheck, unit tests, Playwright smoke test, axe).
3. **Branching:**
   * `main` is protected: pull requests only, one review, green CI.
   * Feature branches are named `feat/<screen-or-module>`.
   * Commits follow Conventional Commits and reference screen codes and SRS IDs (for example `feat(Q-06): order timeline – FR-ORD-006`).
4. **Decision records:**
   * Each approval you give is recorded in `docs/decisions/` with its date.
   * ADRs go in `docs/adr/` as they are decided.
5. **Production track:** `apps/api` and the infrastructure code are added only after SRS baseline sign-off (App C), ADR-001…008 and TBD resolution.

## 7. Prototype vs production
The prototype validates journeys with simulated services; production builds the B, C and D rows of the Traceability Matrix, real integrations and all P0 NFRs, and passes the SRS §10.3 gates. Nothing in the prototype is claimed as production-ready.

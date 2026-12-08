# UddoyktaHub Bangladesh

B2B2C entrepreneurship platform: Learn → Build → Launch → Earn → Scale.

> **Status: DEMO prototype + backend foundation.** The web app is a front-end interactive prototype built after the written go-ahead for the prototype build (AP-20, 06 Dec 2026); its data still lives in the browser and everything simulated is marked DEMO. The API (`apps/api`) is being built now: it has all 102 blueprint database tables, phone-OTP sign-in with sessions, the Academy APIs (courses, cohorts, enrolment, progress, certificates), the 12 roles with the PROPOSED permission matrix (AP-08), consent records and an audit trail. No SMS gateway is connected yet: sign-in codes are printed in the API log. There is no real payment, message or personal data, and no wallet or escrow. This is not a production system and makes no claim of SRS compliance.

## What is where (one repository, frontend and backend together)

```
uddoyktahub/
├─ apps/
│  ├─ web/              Next.js 16 web app (the prototype; deployed on Vercel)
│  └─ api/              NestJS 12 API: REST/JSON, OpenAPI docs, PostgreSQL via Drizzle
├─ packages/
│  └─ contracts/        Shared Zod schemas: the API's request/response shapes, used by both sides
├─ docs/                Blueprint (rev 4), prototype reports, audit
├─ docker-compose.yml   web + api + PostgreSQL together
├─ pnpm-workspace.yaml  pnpm workspaces
└─ turbo.json           Turborepo task pipeline
```

Stack follows [docs/blueprint/05-technology-stack-decision.md](docs/blueprint/05-technology-stack-decision.md): NestJS modular monolith, PostgreSQL, Drizzle ORM, REST + OpenAPI, pnpm + Turborepo. Better Auth (phone OTP) is the next step.

## Run on your computer

Needs Node.js 22+ and pnpm (`corepack enable` once).

```bash
pnpm install
pnpm dev:web          # web app only            -> http://localhost:3000
docker compose up -d db                         # PostgreSQL on :5432 (needs Docker)
cp apps/api/.env.example apps/api/.env          # once
pnpm dev:api          # API only                -> http://localhost:4000/api/docs
pnpm dev              # both at once
```

Sign in on the web app with any persona on /login (password Demo@1234, code 246810).

Checks:

```bash
pnpm typecheck                             # all packages
pnpm build                                 # all packages
pnpm --filter @uddoyktahub/api test        # API unit + e2e tests (uses DATABASE_URL if set)
cd apps/web && npx playwright test         # web e2e (needs the web server on :3000, Chrome at /usr/bin/google-chrome)
cd apps/web && node scripts/sweep.mjs 360 en   # 360px layout sweep
```

### Database

- Tables are **generated** from the blueprint workbook: `pnpm --filter @uddoyktahub/api schema:gen` (needs Python + openpyxl) rewrites `apps/api/src/db/schema/*.ts`; then `pnpm db:generate` writes a SQL migration to `apps/api/drizzle/`. Don't edit the schema files by hand.
- `pnpm db:migrate` applies migrations. `pnpm --filter @uddoyktahub/api db:seed` loads the 12 roles and the proposed permission matrix; `db:seed:demo` also loads the fictional DEMO organizations and personas (same phone numbers as the web prototype, e.g. Admin = 01710001010).

### Sign in to the API (phone OTP)

```bash
curl -X POST localhost:4000/api/v1/auth/otp/send   -H 'content-type: application/json' -d '{"phoneNumber":"01710001010"}'
# the 6-digit code appears in the API log (no SMS gateway yet)
curl -X POST localhost:4000/api/v1/auth/otp/verify -H 'content-type: application/json' -c cookies.txt \
     -d '{"phoneNumber":"01710001010","code":"123456"}'
curl localhost:4000/api/v1/me -b cookies.txt
```

New numbers need `"acceptTerms":true,"acceptPrivacy":true` on verify; they start as Entrepreneur (ENT). Endpoints and request/response shapes: http://localhost:4000/api/docs.

### Online demo: website sign-in on the real API

The live site's **Mobile OTP** sign-in talks to the hosted API (Vercel project `uddoyktahub-api`, database on Neon). The web app proxies `/api/v1/*` to the API when it is built with `API_ORIGIN` set, so the session cookie stays on the site's own domain. No SMS gateway is connected, so the API runs with `OTP_DEMO_ECHO=true` and the login page shows the code, labelled DEMO. Password and persona sign-in still use the in-browser demo, and the workspaces still use in-browser sample data. The API's Vercel build migrates the database and loads the DEMO data (`node dist/db/cli.js deploy`).

### Academy API (SRS §4.4, blueprint EP-037..054)

Courses with versions and review (draft → in review → published → retired; the reviewer is never the submitter), programmes, cohorts with seats/enrolment window/self-enrol policy, staff, nomination/invitation/self-enrolment with institution override, attendance with reasons for changes, lesson progress, auto-scored quizzes, rubric marking, and certificates with a public check at `GET /api/v1/certificates/verify/{code}`. The DEMO seed adds one published course and an open cohort (Jamuna University, trainer Tanvir 01810000202, learner Rahima 01710000101). Rules the SRS leaves open (who approves programmes, eligibility beyond self-enrol, the certificate rule TBD-07) are working assumptions marked in the code. Not built yet: bulk import (EP-047/048), cohort export (EP-055), feedback (EP-056).

## Run with Docker

Everything (web + API + database) with one command:

```bash
git pull
docker compose up --build    # web http://localhost:3000 · API http://localhost:4000/api/docs
docker compose logs api      # sign-in codes also show up here
```

The website talks to the local API through its own `/api/v1` proxy, so **Mobile OTP** sign-in works: the DEMO code is shown on the login page (no SMS is sent). Use a DEMO persona's phone, e.g. buyer Sadia `01310000606`, seller Farhan `01510000505`, learner Rahima `01710000101`. Data stays in the `db-data` volume; `docker compose down -v` starts from a fresh DEMO database. Stop with `Ctrl+C` or `docker compose down`.

Ready-made images (published by GitHub Actions on every push to `main`):

```bash
docker run --rm -p 3000:3000 ghcr.io/priiyo/uddoyktahub:latest       # web app
docker run --rm -p 4000:4000 ghcr.io/priiyo/uddoyktahub-api:latest   # API (add -e DATABASE_URL=... for a database)
```

Reports: [feature coverage](docs/prototype/COVERAGE.md) · [test report](docs/prototype/TEST-REPORT.md) · in the app at `/app/coverage`.

## Docs

- [`docs/prototype/`](docs/prototype/) – coverage and test reports
- [`docs/blueprint/`](docs/blueprint/) – revision 4 package: 14 deliverables (start with [00-README.md](docs/blueprint/00-README.md))
  - `UddoyktaHub_SRS_Traceability_Blueprint_v4.xlsx` – traceability workbook (SRS matrix, screens, dashboards, permissions, approvals, API, DB, routes, design tokens)
  - `02-final-audit-report.md` … `14-change-log.md`

The source documents (SRS v1.1, Concept Proposal, Feasibility Study) are not modified and are not stored in this repository. Anything not citing an SRS ID is a proposal awaiting approval, not an SRS requirement.

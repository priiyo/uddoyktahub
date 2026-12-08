# UddoyktaHub Bangladesh

B2B2C entrepreneurship platform: Learn → Build → Launch → Earn → Scale.

> **Status: DEMO prototype + backend foundation.** The web app is a front-end interactive prototype built after the written go-ahead for the prototype build (AP-20, 06 Dec 2026); its data still lives in the browser and everything simulated is marked DEMO. The API (`apps/api`) is being built now: so far it has the project skeleton, database connection and a health endpoint, but no business features yet. There is no real payment, message or personal data, and no wallet or escrow. This is not a production system and makes no claim of SRS compliance.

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

Database tables go in `apps/api/src/db/schema/`; `pnpm db:generate` writes a migration to `apps/api/drizzle/`, `pnpm db:migrate` applies it.

## Run with Docker

Everything (web + API + database) with one command:

```bash
docker compose up --build    # web http://localhost:3000 · API http://localhost:4000/api/docs
```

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

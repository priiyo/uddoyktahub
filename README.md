# UddoyktaHub Bangladesh

B2B2C entrepreneurship platform: Learn → Build → Launch → Earn → Scale.

> **Status: DEMO prototype.** A front-end-only interactive prototype was built after the written go-ahead for the prototype build (AP-20, 06 Dec 2026). All other blueprint decisions are still open and appear in the app as labelled working assumptions. Everything simulated is marked DEMO. There is no backend, no real payment, message or personal data, and no wallet or escrow. This is not a production system and makes no claim of SRS compliance.

## Run the prototype

```bash
cd prototype
pnpm install
pnpm dev            # http://localhost:3000, sign in with any persona on /login (password Demo@1234, code 246810)
npx tsc --noEmit    # type check
pnpm build          # production build
npx playwright test # e2e tests (needs the server on :3000, Chrome at /usr/bin/google-chrome)
node scripts/sweep.mjs 360 en   # 360px layout sweep
```

## Run with Docker

Ready-made image (published by GitHub Actions on every push to `main`):

```bash
docker run --rm -p 3000:3000 ghcr.io/priiyo/uddoyktahub:latest   # open http://localhost:3000
```

Or build it yourself from this repo:

```bash
docker compose up --build      # http://localhost:3000
# or: docker build -t uddoyktahub ./prototype && docker run --rm -p 3000:3000 uddoyktahub
```

Reports: [feature coverage](docs/prototype/COVERAGE.md) · [test report](docs/prototype/TEST-REPORT.md) · in the app at `/app/coverage`.

## Contents

- [`prototype/`](prototype/) – Next.js DEMO prototype (all 12 user classes, 20 dashboards, Bangla/English)
- [`docs/prototype/`](docs/prototype/) – coverage and test reports
- [`docs/blueprint/`](docs/blueprint/) – revision 4 package: 14 deliverables (start with [00-README.md](docs/blueprint/00-README.md))
  - `UddoyktaHub_SRS_Traceability_Blueprint_v4.xlsx` – traceability workbook (SRS matrix, screens, dashboards, permissions, approvals, API, DB, routes, design tokens)
  - `02-final-audit-report.md` … `14-change-log.md`

The source documents (SRS v1.1, Concept Proposal, Feasibility Study) are not modified and are not stored in this repository. Anything not citing an SRS ID is a proposal awaiting approval, not an SRS requirement.

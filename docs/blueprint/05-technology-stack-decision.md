# Technology Stack Decision

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

Recommendations are proposals for your approval and feed ADR-001…008 (SRS §9.6). The criteria, in order, are security, maintainability, development speed, scalability and operating cost. Versions are pinned at repository setup: Next.js 16 and NestJS 12 are the current major lines in December 2026.

| Layer | Recommendation | Alternatives considered | Why |
|---|---|---|---|
| Frontend framework | Next.js 16 (App Router, React, TypeScript) | React Router 7 / Remix; Vite SPA; Angular | Server rendering for the public catalogue (SEO, §9.3), file-based routing for 128 routes, mature PWA and i18n support, largest hiring pool in Bangladesh |
| UI components | Tailwind CSS v4 + shadcn/ui on Radix primitives | MUI; Ant Design; Chakra UI | Accessible primitives; we own the component code, so the design system is ours and does not look like a template |
| State management | TanStack Query (server state) + Zustand (session/UI state) + URL search params | Redux Toolkit; SWR | Clear split between cached API data and small client state; less boilerplate |
| Forms & validation | React Hook Form + Zod schemas shared with the API contract | Formik; Yup | One schema validates in the browser, the mock layer and the server |
| i18n | next-intl, ICU messages, locale-prefixed routes | react-i18next | Built for the App Router; plural and number rules for Bangla |
| Prototype mock layer | Mock Service Worker (MSW) + in-browser store (IndexedDB) + seed scripts | JSON server; hand-written fakes | Intercepts the real API calls, so the prototype code is production-shaped; no backend needed (AP-22) |
| Backend (production) | NestJS 12 modular monolith (TypeScript, Node.js LTS) | Next.js route handlers only; Fastify; Django; Laravel; Spring Boot | Modules map 1:1 to SRS modules; guards and interceptors for RBAC and audit; OpenAPI generation; one language across the stack |
| API | REST/JSON, OpenAPI 3.1, problem+json errors | GraphQL; tRPC | SRS §5.2 specifies REST/JSON with OpenAPI; GraphQL deferred (CF-18, AP-21) |
| Database | PostgreSQL (managed, current major) with row-level security | MySQL; MongoDB | Relational source of truth (§6.1); RLS gives tenant isolation in the database; JSONB for flexible fields (CF-19) |
| ORM & migrations | Drizzle ORM + drizzle-kit | Prisma; TypeORM | SQL-first, expresses RLS policies and partial indexes in the schema, light runtime; Prisma is the close alternative |
| Authentication | Better Auth (self-hosted) with phone-number OTP, two-factor and organization plugins | Keycloak; Auth0 / Clerk; Supabase Auth | Data stays in our database (privacy, TBD-09); mobile OTP fits Bangladesh; no per-user SaaS fee. Final choice is ADR-003 |
| File storage | S3-compatible object storage, pre-signed uploads, ClamAV scanning | Local disk; Cloudinary | Standard, inexpensive, works with malware scanning and retention (§5.6, §6.6) |
| Jobs & messaging | BullMQ on Redis | RabbitMQ; cloud queues | Retries and idempotency for SMS/email, scans, exports and reconciliation |
| Hosting – prototype | Vercel preview (password-protected), or any static host | Netlify; GitHub Pages | Zero-ops previews for stakeholder walkthroughs; no data stored server-side |
| Hosting – production | AWS ap-south-1 (Mumbai): ECS Fargate, RDS PostgreSQL, S3, CloudFront; Singapore as alternative | Azure; GCP; local Bangladeshi data centre | Closest major region with managed services; data-residency decision is TBD-04 / ADR-002 |
| Testing | Vitest + Testing Library; Playwright end-to-end; axe-core accessibility; OpenAPI contract tests; k6 load tests (production) | Jest; Cypress | Fast unit tests; reliable cross-browser end-to-end tests including mobile viewports |
| Monitoring & logging | OpenTelemetry traces, Sentry errors, structured JSON logs (pino), Grafana / CloudWatch dashboards | Datadog; New Relic | Open standard, affordable; covers NFR monitoring and §13.2 incident needs |
| Tooling | pnpm workspaces + Turborepo; ESLint, Prettier, TypeScript strict; GitHub Actions CI | npm; Nx | Fast monorepo builds for web, contracts, mock and (later) api packages |

## Prototype stack (after AP-20)
Next.js + TypeScript + Tailwind + shadcn/ui + TanStack Query + Zustand + React Hook Form + Zod + next-intl + MSW mock layer + Vitest/Playwright. No database, no backend, no credentials.

## Production additions (R0/R1)
NestJS API, PostgreSQL with row-level security, Drizzle, Better Auth (or the identity provider chosen in ADR-003), S3 and ClamAV, BullMQ/Redis, PSP adapter (TBD-03), SMS/email gateways, AI gateway (TBD-11), OpenTelemetry/Sentry.

## Cost note
The prototype runs on free or low-cost preview hosting. The production baseline (one small container service, a managed PostgreSQL instance, storage, CDN and Redis) is a modest fixed monthly cost. It must be sized against the approved NFR targets (TBD-12, AP-07) before any commitment.

## Sources checked (December 2026)
* [Next.js blog](https://nextjs.org/blog)
* [NestJS releases](https://newreleases.io/project/npm/@nestjs/core/release/12.6.3)
* [Better Auth phone-number plugin](https://better-auth.com/docs/plugins/phone-number)
* [Prisma vs Drizzle comparison](https://www.bytebase.com/blog/drizzle-vs-prisma)
* [AWS Asia Pacific (Mumbai)](https://aws.amazon.com/blogs/aws/now-open-aws-asia-pacific-mumbai-region/)
* [Noto Sans Bengali](https://fontsource.org/fonts/noto-sans-bengali/about)

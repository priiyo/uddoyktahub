# System Architecture

UddoyktaHub Bangladesh · Prototype-ready package, revision 4 · 06 Dec 2026

> **Status: DRAFT for approval. AP-20 is NOT APPROVED.** Nothing in this document is an approved requirement unless it cites an SRS ID. Designs, technologies and recommendations are proposals for your decision. No application code exists.

## 1. Two tracks
| | Prototype (after AP-20, AP-22) | Production (R1+, after SRS baseline sign-off) |
|---|---|---|
| Purpose | Validate journeys with stakeholders (SRS §10.2) | Operate the MVP (SRS §14.2) |
| Front end | Next.js app, all screens, BN/EN | Same app, hardened |
| Back end | None: in-browser mock service layer implementing the same API contract | NestJS modular monolith (SRS §9.1, ADR-001) |
| Data | Seeded sample data in browser storage; reset button | PostgreSQL with row-level security |
| Integrations | Simulated (SIM-01…19), labelled DEMO | PSP, SMS/email, AI gateway, object storage, malware scanning through adapters (§5, §9.5) |

The prototype uses the same routes, components, types and API contract as production, so it is not thrown away: only the mock layer is replaced by real HTTP calls.

## 2. Overall architecture (production target)
```mermaid
flowchart TB
  subgraph Clients
    W[Responsive web / PWA<br/>Bangla + English]
  end
  subgraph Edge
    CDN[CDN + WAF]
  end
  subgraph App[Next.js web app]
    SSR[Public pages SSR/SEO]
    WS[Role-based workspaces<br/>+ dashboard framework D01–D20]
  end
  subgraph API[NestJS modular monolith · REST /api/v1 · OpenAPI 3.1]
    IAM & ORG & ENT & LMS & BIZ & MKT & ORD & PAY & SUB & COM & AI & ANL & ADM & GOV
    G[Guards: auth · org context · RBAC · audit interceptor]
  end
  subgraph Data
    PG[(PostgreSQL + RLS)]
    OBJ[(Object storage)]
    Q[[Job queue]]
  end
  subgraph Ext[External adapters]
    PSP[PSP – TBD-03]
    SMS[SMS / email gateways]
    LLM[AI provider via gateway – TBD-11]
    AV[Malware scan]
  end
  W --> CDN --> App --> API
  API --> PG & OBJ & Q
  Q --> SMS & AV
  API --> PSP & LLM
  PSP -- signed callbacks --> API
```

## 3. Front-end architecture
One Next.js application (App Router) with route groups for the public site and the authenticated app. Workspaces (Learn, Studio, Sell, Buy, Institution, Train, Ops, Finance, Support, Admin, Audit, SME) are sections of the same app, shown according to the active role and organization. The 20 App F dashboards are configurations of one dashboard framework (App F §4 recommendation): a dashboard is a list of widgets, each widget declares the permission it needs and the API it reads. Details: document 08.

## 4. Back-end architecture (production)
A modular monolith (SRS §9.1) with one NestJS module per SRS module (IAM, ORG, ENT, LMS, BIZ, MKT, ORD, PAY, SUB, COM, AI, ANL, ADM, GOV). Modules talk through service interfaces and domain events, never through each other's tables. Cross-cutting guards apply to every request: authentication, active organization context, permission check, and an audit interceptor on every write (FR-GOV-001). Long-running work (messages, scans, exports, reconciliation) runs on a job queue.

## 5. API-first design
REST/JSON under `/api/v1`, described in OpenAPI 3.1 and generated from code (SRS §5.2). The OpenAPI file is the single contract for the web app, the prototype mock layer and contract tests. Conventions and the full catalogue: document 07.

## 6. Multi-tenancy
* An **organization** is the tenant (institution, corporate buyer, SME, seller business, training partner).
* Tenant-owned tables carry `org_id NOT NULL`; mixed tables carry a nullable `org_id` (individual entrepreneurs act without an organization).
* PostgreSQL row-level security policies compare `org_id` with `current_setting('app.org_id')`, set per transaction from the verified session context, so a bug in application code still cannot return another tenant's rows (FR-ORG-007, §2.5).
* Platform staff (OPS, FIN, SUP, ADM, AUD) use explicit cross-tenant permissions, and every cross-tenant read is audited.

## 7. Role-based access control
* Roles are the 12 SRS classes (§2.3). Permissions are capability codes (for example `listing.moderate`) with a scope rule: own, assigned, org, platform, masked or read.
* The role-permission matrix is the **proposed** matrix (AP-08), stored as data, not code, so decisions on the 161 open cells change configuration only.
* Checks run on the server (production) and in the mock layer (prototype); the UI only hides what the server would refuse.
* Privileged grants and sensitive changes need maker-checker approval (FR-ADM-004, BR-014).

## 8. Authentication and authorization
* Registration with mobile (E.164, +880) or email plus password, verified by OTP (FR-IAM-001/002).
* Sessions are server-side and revocable (FR-IAM-004).
* MFA (TOTP or SMS OTP) is required for privileged roles (ADM, FIN, OPS, AUD) and step-up for sensitive actions (FR-IAM-006, FR-ADM-001).
* Passwords are hashed with argon2id, with lockout and rate limits.
* Identity-provider choice: ADR-003.

## 9. Organization and workspace context
The session holds `activeOrgId` and `activeRole`. Switching (FR-IAM-008) is an explicit API call that checks the user's assignments, rotates the session context, and reloads navigation and data. URLs never carry another tenant's IDs without a server check; a mismatch returns 403 and an audit event.

## 10. Bangla and English
* Locale-prefixed routes (`/bn`, `/en`); Bangla is the default for Bangladesh.
* All strings live in message catalogues; templates are versioned per locale (FR-COM-004).
* User preference is stored per account (FR-IAM-003).
* Dates and times are shown in Asia/Dhaka and stored in UTC; numbers and BDT are formatted with locale rules (§2.4).
* Bangla typography rules: document 11.

## 11. Responsive web / PWA
Mobile-first from 360 px (§2.4). Installable PWA with an offline shell and cached static assets; no offline transactions. Public catalogue pages are server-rendered for SEO (§9.3). No native apps (A-02, AP-03).

## 12. Security and audit
* OWASP ASVS-aligned controls (§1.7, §8.1).
* TLS everywhere; secrets in a managed vault; least privilege (BR-014).
* Input validation with shared schemas.
* File uploads use pre-signed URLs; files are quarantined until a malware scan passes (§5.6).
* PSP callbacks are signature-verified and idempotent (FR-PAY-003/004). Financial records are append-only (FR-PAY-012).
* AI requests go through a gateway that redacts sensitive data and enforces quotas (FR-AI-003/005/006).
* An append-only `audit_events` table records authentication, authorization failures, consent, profile, moderation, order, financial and admin events (FR-GOV-001).
* Exports are logged and alert on bulk patterns (FR-GOV-005).

## 13. Architecture decisions still open
ADR-001…008 (SRS §9.6) and AP-21 decide the production choices. The recommendations in document 05 are inputs to those ADRs, not approved decisions.

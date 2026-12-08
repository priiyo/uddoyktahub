# Regression test results

Generated 08 Dec 2026 15:01 UTC. Full suite (original 21 tests + all audit specs) on the production build (`next build` + `next start`), after all fixes.

| Spec | Tests | PASS | FAIL |
|---|---|---|---|
| audit-academy.spec.ts | 9 | 9 | 0 |
| audit-auth.spec.ts | 22 | 22 | 0 |
| audit-consistency.spec.ts | 6 | 6 | 0 |
| audit-dashboards.spec.ts | 54 | 54 | 0 |
| audit-identity.spec.ts | 11 | 11 | 0 |
| audit-journeys.spec.ts | 8 | 8 | 0 |
| audit-market.spec.ts | 8 | 8 | 0 |
| audit-modules.spec.ts | 8 | 8 | 0 |
| audit-platform.spec.ts | 8 | 8 | 0 |
| audit-policy.spec.ts | 8 | 8 | 0 |
| audit-security.spec.ts | 9 | 9 | 0 |
| commerce.spec.ts | 5 | 5 | 0 |
| finance.spec.ts | 6 | 6 | 0 |
| mobile-touch.spec.ts | 35 | 35 | 0 |
| platform.spec.ts | 10 | 10 | 0 |
| audit-redesign.spec.ts | 12 | 12 | 0 |
| **Total** | **219** | **219** | **0** |

## Other regression checks

- TypeScript: `npx tsc --noEmit` clean.
- Production build: `next build` succeeded, no warnings.
- Seed integrity: `node scripts/audit/integrity.mjs` 563 checks, 0 issues.
- Direct-URL probe: `node scripts/audit/idor.mjs` 14 of 14 foreign records blocked.
- Responsive sweep: 320px en: 0 overflow, 0 errors on 136 pages; 360px en: 0 overflow, 0 errors on 136 pages; 390px en: 0 overflow, 0 errors on 136 pages; 768px en: 0 overflow, 0 errors on 136 pages; 1024px en: 0 overflow, 0 errors on 136 pages; 1440px en: 0 overflow, 0 errors on 136 pages; 320px bn: 0 overflow, 0 errors on 136 pages; 360px bn: 0 overflow, 0 errors on 136 pages; 390px bn: 0 overflow, 0 errors on 136 pages; 768px bn: 0 overflow, 0 errors on 136 pages; 1024px bn: 0 overflow, 0 errors on 136 pages; 1440px bn: 0 overflow, 0 errors on 136 pages.

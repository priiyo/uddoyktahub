/** Hours ago as ISO (fractional days in daysFromNow are truncated, so use hours here). */
const ago = (days: number) => new Date(Date.now() + days * 864e5).toISOString();

/** D20 / X-20 sample data. SRS has no FR for DevOps (§9.3, §9.4, §13.2, NFR-DR only): everything here is UI-only (status C) and simulated. */
export type Deployment = { id: string; version: string; env: "production" | "staging" | "preview"; by: string; at: string; status: "succeeded" | "failed" | "rolled_back" | "running"; note: string; durationSec: number };
export type Backup = { id: string; kind: "database" | "files"; at: string; sizeGb: number; status: "ok" | "failed"; restoreTested: boolean };
export type Incident = { id: string; code: string; title: string; severity: "SEV1" | "SEV2" | "SEV3"; status: "open" | "mitigated" | "resolved"; openedAt: string; service: string; note: string };

export const deployments: Deployment[] = [
  { id: "dp1", version: "v0.9.4", env: "production", by: "CI (DEMO)", at: ago(-0.3), status: "succeeded", note: "Marketplace filters, Bangla numerals in invoices", durationSec: 312 },
  { id: "dp2", version: "v0.9.4-rc2", env: "staging", by: "CI (DEMO)", at: ago(-1), status: "succeeded", note: "Release candidate", durationSec: 298 },
  { id: "dp3", version: "v0.9.3", env: "production", by: "CI (DEMO)", at: ago(-6), status: "rolled_back", note: "Rolled back: checkout latency regression", durationSec: 340 },
  { id: "dp4", version: "v0.9.2", env: "production", by: "CI (DEMO)", at: ago(-9), status: "succeeded", note: "Refund maker-checker", durationSec: 287 },
  { id: "dp5", version: "pr-218", env: "preview", by: "CI (DEMO)", at: ago(-0.1), status: "failed", note: "Type check failed", durationSec: 74 },
];

export const backups: Backup[] = [
  { id: "bk1", kind: "database", at: ago(-0.2), sizeGb: 4.2, status: "ok", restoreTested: false },
  { id: "bk2", kind: "files", at: ago(-0.25), sizeGb: 38.6, status: "ok", restoreTested: false },
  { id: "bk3", kind: "database", at: ago(-1.2), sizeGb: 4.1, status: "ok", restoreTested: true },
  { id: "bk4", kind: "database", at: ago(-2.2), sizeGb: 4.1, status: "failed", restoreTested: false },
];

export const incidentsSeed: Incident[] = [
  { id: "inc1", code: "INC-2026-007", title: "SMS gateway slow (OTP delays)", severity: "SEV2", status: "mitigated", openedAt: ago(-0.5), service: "sms", note: "Fallback to email OTP offered (DEMO)" },
  { id: "inc2", code: "INC-2026-006", title: "Checkout p95 latency above 3 s", severity: "SEV2", status: "resolved", openedAt: ago(-6), service: "web", note: "Rolled back v0.9.3" },
];

/** 14 days of simulated p95 latency (ms) and uptime (%). */
export const latencySeries = [820, 790, 860, 910, 1340, 2980, 1100, 870, 840, 800, 830, 900, 880, 850];
export const uptimeSeries = [100, 100, 99.98, 100, 99.9, 99.2, 99.95, 100, 100, 99.99, 100, 100, 99.97, 100];

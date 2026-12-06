import type { AppState } from "@/store";

export const PAID_ORDER = ["paid", "in_progress", "delivered", "revision", "completed"] as const;
export const isPaidOrder = (s: string) => (PAID_ORDER as readonly string[]).includes(s);

/** Month keys (YYYY-MM, Asia/Dhaka) for the last n months, oldest first. */
export function lastMonths(n: number) {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

/**
 * Historic sample baseline so charts are readable. Clearly labelled "sample history" in the UI.
 * Live prototype activity (orders, invoices) is added on top for the current months.
 */
const BASE_GMV = [210000, 265000, 318000, 352000, 401000, 0];
const BASE_REV = [96000, 118000, 131000, 149000, 162000, 0];

/** Platform KPIs (FR-ANL-001/004). GMV is never shown as revenue. */
export function platformKpis(st: AppState) {
  const months = lastMonths(6);
  const paidOrders = st.orders.filter((o) => isPaidOrder(o.status));
  const gmv = paidOrders.reduce((a, o) => a + o.amount, 0);
  const commission = paidOrders.reduce((a, o) => a + Math.round((o.amount * o.feePct) / 100), 0);
  const paidInv = st.invoices.filter((i) => i.status === "paid" && i.kind !== "order");
  const otherRevenue = paidInv.reduce((a, i) => a + i.amount, 0);
  const users = st.users.length;
  const learners = new Set(st.enrollments.map((e) => e.userId)).size;
  const sellers = new Set(st.memberships.filter((m) => m.roles.includes("SEL")).map((m) => m.userId)).size;
  const revSellers = new Set(paidOrders.map((o) => o.sellerId)).size;
  const contracts = st.contracts.filter((c) => c.status === "active").length;
  const monthOf = (iso: string) => iso.slice(0, 7);
  const gmvSeries = months.map((m, i) => BASE_GMV[i] + paidOrders.filter((o) => monthOf(o.createdAt) === m).reduce((a, o) => a + o.amount, 0));
  const revSeries = months.map((m, i) => BASE_REV[i] + paidOrders.filter((o) => monthOf(o.createdAt) === m).reduce((a, o) => a + Math.round((o.amount * o.feePct) / 100), 0) + paidInv.filter((x) => monthOf(x.issuedAt) === m).reduce((a, x) => a + x.amount, 0));
  const completions = st.enrollments.filter((e) => e.status === "completed").length;
  return { months, gmv, commission, otherRevenue, revenue: commission + otherRevenue, users, learners, sellers, revSellers, contracts, gmvSeries, revSeries, completions, paidOrders };
}

/** FS Year-1 targets (projections, not results). */
export const FS_Y1 = { users: 10000, learners: 3000, sellers: 500, revSellers: 300, contracts: 12 };

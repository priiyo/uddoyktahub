import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, isNull, lte, or } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { feeSchedules, organizations, roleAssignments, roles, users } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import type { AuthContext } from '../iam/auth.guard.js';

/**
 * Order and dispute windows DECIDED BY THE PROJECT OWNER on 08 Dec 2026 (same numbers as the web prototype,
 * apps/web/src/services/policy.ts). They are not SRS numbers: the SRS says "configured window" (FR-ORD-007, FR-ORD-012).
 */
export const SELLER_RESPONSE_HOURS = 48;
export const DISPUTE_WINDOW_DAYS = 7;
const HOUR = 3_600_000;
export const responseDue = (from = new Date()) => new Date(from.getTime() + SELLER_RESPONSE_HOURS * HOUR);
export const disputeWindowEnd = (deliveredAt: Date) => new Date(deliveredAt.getTime() + DISPUTE_WINDOW_DAYS * 24 * HOUR);

export const toNum = (v: string | number | null | undefined) => (v === null || v === undefined ? null : Number(v));
export const money = (v: number) => (Math.round(v * 100) / 100).toFixed(2);

/** Shared checks for the marketplace: who is a verified seller (BR-003), which fee applies (BR-010), audit. */
@Injectable()
export class MarketPolicy {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  /** BR-003: a seller may list or quote only while they hold the SEL role in an organization that operations verified. */
  async verifiedSellerOrg(userId: string, orgId?: string | null) {
    const rows = await this.db
      .select({ orgId: organizations.id, status: organizations.status })
      .from(roleAssignments)
      .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
      .innerJoin(organizations, eq(organizations.id, roleAssignments.orgId))
      .where(and(eq(roleAssignments.userId, userId), eq(roles.code, 'SEL'), isNull(roleAssignments.revokedAt), orgId ? eq(organizations.id, orgId) : undefined));
    return rows.find((r) => r.status === 'verified')?.orgId ?? null;
  }

  /** BR-010: the fee schedule in force now; a category-specific schedule wins over the platform default. */
  async currentFee(categoryId: string | null) {
    const now = new Date();
    const rows = await this.db
      .select()
      .from(feeSchedules)
      .where(
        and(
          lte(feeSchedules.effectiveFrom, now),
          or(isNull(feeSchedules.effectiveTo), gt(feeSchedules.effectiveTo, now)),
          or(isNull(feeSchedules.categoryId), categoryId ? eq(feeSchedules.categoryId, categoryId) : undefined),
        ),
      )
      .orderBy(desc(feeSchedules.effectiveFrom));
    const pick = rows.find((r) => r.categoryId && r.categoryId === categoryId) ?? rows.find((r) => !r.categoryId);
    if (!pick) return null;
    return { id: pick.id, basis: pick.basis as 'percent' | 'flat', rate: Number(pick.rate) };
  }

  feeFor(amount: number, fee: { basis: 'percent' | 'flat'; rate: number }) {
    return Math.min(amount, fee.basis === 'percent' ? Math.round(amount * fee.rate) / 100 : fee.rate);
  }

  async displayName(userId: string) {
    const [u] = await this.db.select({ name: users.displayName }).from(users).where(eq(users.id, userId));
    return u?.name ?? 'Member';
  }

  log(auth: AuthContext | null, action: string, subjectType: string, subjectId: string | null, after: unknown, ip?: string, outcome: 'success' | 'denied' = 'success') {
    return this.audit.record({ actorId: auth?.userId ?? null, actorRole: auth?.activeRole ?? 'SYSTEM', orgId: auth?.activeOrgId ?? null, action, subjectType, subjectId, outcome, after, ip });
  }
}

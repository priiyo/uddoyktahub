import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Me, RoleCode } from '@uddoyktahub/contracts';
import { and, asc, eq, gt, isNull, or } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { organizations, permissions, roleAssignments, rolePermissions, roles, sessions, users } from '../db/schema/index.js';

/**
 * Who the signed-in user is, which roles they hold (in which organization), and what the active role may do.
 * Permissions come from the PROPOSED role-permission matrix (AP-08) loaded by the seed.
 */
@Injectable()
export class AccessService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async assignments(userId: string) {
    const now = new Date();
    return this.db
      .select({ id: roleAssignments.id, role: roles.code, orgId: roleAssignments.orgId, orgName: organizations.legalName })
      .from(roleAssignments)
      .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
      .leftJoin(organizations, eq(organizations.id, roleAssignments.orgId))
      .where(
        and(
          eq(roleAssignments.userId, userId),
          isNull(roleAssignments.revokedAt),
          or(isNull(roleAssignments.validUntil), gt(roleAssignments.validUntil, now)),
        ),
      )
      .orderBy(asc(roleAssignments.createdAt));
  }

  async grants(role: RoleCode) {
    return this.db
      .select({ capability: permissions.code, scope: rolePermissions.scopeRule })
      .from(rolePermissions)
      .innerJoin(roles, eq(roles.id, rolePermissions.roleId))
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(eq(roles.code, role))
      .orderBy(asc(permissions.code));
  }

  async me(userId: string, sessionId: string): Promise<Me> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId));
    if (!user) throw new ForbiddenException('Account not found');
    const [session] = await this.db
      .select({ activeRole: sessions.activeRole, activeOrgId: sessions.activeOrgId })
      .from(sessions)
      .where(eq(sessions.id, sessionId));
    const roleRows = await this.assignments(userId);
    const held = roleRows.map((r) => ({ ...r, role: r.role as RoleCode }));
    // The stored context is used only while the user still holds that role (a revoked role drops out).
    const stored = held.find((r) => r.role === session?.activeRole && r.orgId === (session?.activeOrgId ?? null));
    const active = stored ?? held[0] ?? null;
    const grants = active ? await this.grants(active.role) : [];
    return {
      user: {
        id: user.id,
        displayName: user.displayName,
        phoneNumber: user.phoneNumber ?? null,
        preferredLocale: user.preferredLocale === 'en' ? 'en' : 'bn',
        status: user.status,
      },
      roles: held.map((r) => ({ id: r.id, role: r.role, orgId: r.orgId, orgName: r.orgName })),
      activeRole: active?.role ?? null,
      activeOrgId: active?.orgId ?? null,
      permissions: grants.map((g) => ({ capability: g.capability ?? '', scope: g.scope ?? '' })),
    };
  }

  /** FR-IAM-008: switch only to a role/organization the user actually holds. */
  async switchContext(userId: string, sessionId: string, role: RoleCode, orgId: string | null) {
    const held = await this.assignments(userId);
    const match = held.find((r) => r.role === role && (orgId === null ? true : r.orgId === orgId));
    if (!match) return false;
    await this.db
      .update(sessions)
      .set({ activeRole: role, activeOrgId: match.orgId })
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
    return true;
  }
}

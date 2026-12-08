import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../database.module.js';
import { orgMembers, organizations, permissions, roleAssignments, rolePermissions, roles, userIdentities, users } from '../schema/index.js';
import { normalizeBdMobile } from '../../iam/phone.js';
import { seedDemoAcademy } from './demo-academy.js';
import { seedDemoMarket } from './demo-market.js';
import { seedDemoModules } from './demo-modules.js';
import { seedTemplates } from './templates.js';
import { DEMO_ORGS, DEMO_PEOPLE, ROLE_DEFS } from './demo-data.js';
import { PERMISSION_MATRIX } from './permission-matrix.js';

/** Reference data every environment needs: the 12 roles and the PROPOSED permission matrix (AP-08). */
export async function seedReference(db: Database) {
  for (const r of ROLE_DEFS) {
    await db
      .insert(roles)
      .values({ code: r.code, nameEn: r.en, nameBn: r.bn, scope: r.scope, privileged: r.privileged })
      .onConflictDoUpdate({ target: roles.code, set: { nameEn: r.en, nameBn: r.bn, scope: r.scope, privileged: r.privileged } });
  }
  const roleIds = new Map((await db.select({ id: roles.id, code: roles.code }).from(roles)).map((r) => [r.code, r.id]));
  for (const cap of PERMISSION_MATRIX) {
    const [perm] = await db
      .insert(permissions)
      .values({ code: cap.code, description: cap.capability, module: cap.basis })
      .onConflictDoUpdate({ target: permissions.code, set: { description: cap.capability, module: cap.basis } })
      .returning({ id: permissions.id });
    await db.delete(rolePermissions).where(eq(rolePermissions.permissionId, perm.id));
    const rows = Object.entries(cap.grants).map(([role, scope]) => ({ roleId: roleIds.get(role)!, permissionId: perm.id, scopeRule: scope }));
    if (rows.length) await db.insert(rolePermissions).values(rows);
  }
  await seedTemplates(db);
}

/** DEMO organizations and personas. Idempotent: re-running updates instead of duplicating. */
export async function seedDemo(db: Database) {
  const orgIds = new Map<string, string>();
  for (const o of DEMO_ORGS) {
    const [found] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.legalName, o.legalName));
    const values = {
      legalName: o.legalName,
      tradingName: o.tradingName,
      type: o.type,
      status: o.status,
      address: { district: o.district, country: 'BD' },
      verifiedAt: o.status === 'verified' ? new Date() : null,
    };
    // Re-seeding keeps a status that operations changed since (e.g. a seller verified in the demo).
    const { status: _status, verifiedAt: _verifiedAt, ...keep } = values;
    const id = found
      ? (await db.update(organizations).set(keep).where(eq(organizations.id, found.id)).returning({ id: organizations.id }))[0].id
      : (await db.insert(organizations).values(values).returning({ id: organizations.id }))[0].id;
    orgIds.set(o.key, id);
  }
  const roleIds = new Map((await db.select({ id: roles.id, code: roles.code }).from(roles)).map((r) => [r.code, r.id]));

  for (const p of DEMO_PEOPLE) {
    const phone = normalizeBdMobile(p.phone)!;
    const email = `${phone.replace(/\D/g, '')}@phone.invalid`;
    const [user] = await db
      .insert(users)
      .values({ displayName: p.name, preferredLocale: p.locale, status: 'active', email, phoneNumber: phone, phoneNumberVerified: true })
      .onConflictDoUpdate({ target: users.phoneNumber, set: { displayName: p.name, preferredLocale: p.locale, status: 'active', phoneNumberVerified: true } })
      .returning({ id: users.id });
    await db
      .insert(userIdentities)
      .values({ userId: user.id, kind: 'mobile', valueNormalized: phone, verifiedAt: new Date(), isPrimary: true })
      .onConflictDoNothing();
    for (const ra of p.roles) {
      const orgId = ra.org ? orgIds.get(ra.org)! : null;
      const roleId = roleIds.get(ra.role)!;
      const [exists] = await db
        .select({ id: roleAssignments.id })
        .from(roleAssignments)
        .where(
          and(
            eq(roleAssignments.userId, user.id),
            eq(roleAssignments.roleId, roleId),
            orgId ? eq(roleAssignments.orgId, orgId) : isNull(roleAssignments.orgId),
            isNull(roleAssignments.revokedAt),
          ),
        );
      if (!exists) await db.insert(roleAssignments).values({ userId: user.id, roleId, orgId, validFrom: new Date() });
      if (orgId) await db.insert(orgMembers).values({ orgId, userId: user.id, status: 'active' }).onConflictDoNothing();
    }
  }
  await seedDemoAcademy(db, orgIds);
  await seedDemoMarket(db, orgIds);
  await seedDemoModules(db);
  return { orgs: DEMO_ORGS.length, people: DEMO_PEOPLE.length };
}

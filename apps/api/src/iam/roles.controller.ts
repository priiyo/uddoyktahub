import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleMatrixSchema, type RoleCode } from '@uddoyktahub/contracts';
import { asc, eq } from 'drizzle-orm';
import { openapi } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { permissions, rolePermissions, roles } from '../db/schema/index.js';
import { AuthGuard, RequireRoles } from './auth.guard.js';

/** EP-017: roles and the PROPOSED permission matrix (AP-08). */
@ApiTags('roles')
@Controller('roles')
@UseGuards(AuthGuard)
export class RolesController {
  constructor(@Inject(DB) private readonly db: Database) {}

  @Get()
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Roles and the proposed permission matrix (EP-017); Admin and Auditor only' })
  @ApiOkResponse({ schema: openapi(RoleMatrixSchema) })
  async list() {
    const roleRows = await this.db.select().from(roles).orderBy(asc(roles.createdAt));
    const grants = await this.db
      .select({ role: roles.code, capability: permissions.code, scope: rolePermissions.scopeRule })
      .from(rolePermissions)
      .innerJoin(roles, eq(roles.id, rolePermissions.roleId))
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId));
    return {
      status: 'PROPOSED – NOT APPROVED (AP-08)' as const,
      roles: roleRows.map((r) => ({ code: r.code as RoleCode, nameEn: r.nameEn ?? '', nameBn: r.nameBn ?? '', scope: r.scope ?? '', privileged: r.privileged ?? false })),
      grants: grants.map((g) => ({ role: g.role as RoleCode, capability: g.capability ?? '', scope: g.scope ?? '' })),
    };
  }
}

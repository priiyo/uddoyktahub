import {
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RoleGrantRequestSchema,
  RoleRevokeRequestSchema,
  UserStatusRequestSchema,
} from '@uddoyktahub/contracts';
import { and, asc, count, eq, ilike, inArray, isNull, or } from 'drizzle-orm';
import type { z } from 'zod';
import { NotifyService } from '../com/notify.js';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  approvalRequests,
  organizations,
  roleAssignments,
  roles,
  sessions,
  users,
} from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import {
  AuthGuard,
  RequireRoles,
  type AuthContext,
  type AuthedRequest,
} from '../iam/auth.guard.js';
import { maskPhone } from '../iam/phone.js';

/** Roles an institution admin may grant inside their own organization (working assumption, AP-08 matrix is PROPOSED). */
const INS_GRANTABLE = new Set(['TRN', 'ENT']);

/** User and role administration (EP-015..019, FR-IAM-007, FR-IAM-011, BR-014). */
@Injectable()
export class AdminUsersService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  private log(
    auth: AuthContext,
    action: string,
    subjectType: string,
    subjectId: string | null,
    after: unknown,
    ip?: string,
    orgId?: string | null,
  ) {
    return this.audit.record({
      actorId: auth.userId,
      actorRole: auth.activeRole,
      orgId: orgId ?? auth.activeOrgId,
      action,
      subjectType,
      subjectId,
      outcome: 'success',
      after,
      ip,
    });
  }

  private async assignmentsOf(userIds: string[]) {
    if (!userIds.length) return [];
    return this.db
      .select({
        id: roleAssignments.id,
        userId: roleAssignments.userId,
        role: roles.code,
        orgId: roleAssignments.orgId,
        orgName: organizations.tradingName,
        validUntil: roleAssignments.validUntil,
      })
      .from(roleAssignments)
      .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
      .leftJoin(organizations, eq(organizations.id, roleAssignments.orgId))
      .where(
        and(
          inArray(roleAssignments.userId, userIds),
          isNull(roleAssignments.revokedAt),
        ),
      );
  }

  /** EP-015: Support sees masked contact details; Auditor reads; Admin sees all. */
  async search(
    auth: AuthContext,
    q: { q?: string; status?: string; role?: string; page?: string },
  ) {
    const page = Math.max(1, Number(q.page) || 1);
    const size = 25;
    const term = q.q?.trim();
    const where = and(
      term
        ? or(
            ilike(users.displayName, `%${term}%`),
            ilike(users.phoneNumber, `%${term.replace(/^0/, '')}%`),
          )
        : undefined,
      q.status ? eq(users.status, q.status) : undefined,
      q.role
        ? inArray(
            users.id,
            this.db
              .select({ id: roleAssignments.userId })
              .from(roleAssignments)
              .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
              .where(
                and(eq(roles.code, q.role), isNull(roleAssignments.revokedAt)),
              ),
          )
        : undefined,
    );
    const [rows, [{ n }]] = await Promise.all([
      this.db
        .select()
        .from(users)
        .where(where)
        .orderBy(asc(users.displayName))
        .limit(size)
        .offset((page - 1) * size),
      this.db.select({ n: count() }).from(users).where(where),
    ]);
    const ras = await this.assignmentsOf(rows.map((u) => u.id));
    const masked = auth.activeRole === 'SUP';
    return {
      page,
      total: n,
      items: rows.map((u) => ({
        id: u.id,
        name: u.displayName,
        phone: u.phoneNumber
          ? masked
            ? maskPhone(u.phoneNumber)
            : u.phoneNumber
          : null,
        status: u.status,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        roles: ras
          .filter((r) => r.userId === u.id)
          .map(({ userId: _u, ...r }) => r),
      })),
    };
  }

  /** EP-016: suspend / reactivate / restrict / close, with a reason; suspension and closure end all sessions. */
  async setStatus(
    auth: AuthContext,
    id: string,
    body: z.infer<typeof UserStatusRequestSchema>,
    ip?: string,
  ) {
    if (id === auth.userId)
      throw new UnprocessableEntityException(
        'You cannot change your own account status',
      );
    const [u] = await this.db.select().from(users).where(eq(users.id, id));
    if (!u) throw new NotFoundException('User not found');
    if (u.status === 'closed')
      throw new UnprocessableEntityException(
        'A closed account cannot be changed',
      );
    await this.db
      .update(users)
      .set({ status: body.status })
      .where(eq(users.id, id));
    if (['suspended', 'closed'].includes(body.status))
      await this.db.delete(sessions).where(eq(sessions.userId, id));
    await this.audit.record({
      actorId: auth.userId,
      actorRole: auth.activeRole,
      action: `user.${body.status}`,
      subjectType: 'user',
      subjectId: id,
      outcome: 'success',
      after: { from: u.status, to: body.status, reason: body.reason },
      ip,
    });
    return { id, status: body.status };
  }

  /** EP-018: privileged roles need a second person (approval request); others are granted at once. */
  async grant(
    auth: AuthContext,
    body: z.infer<typeof RoleGrantRequestSchema>,
    ip?: string,
  ) {
    const [role] = await this.db
      .select()
      .from(roles)
      .where(eq(roles.code, body.role));
    if (!role) throw new NotFoundException('Role not found');
    if (auth.activeRole === 'INS') {
      if (
        !body.orgId ||
        body.orgId !== auth.activeOrgId ||
        !INS_GRANTABLE.has(body.role)
      )
        throw new ForbiddenException(
          'Institution admins can grant trainer or learner roles in their own organization only',
        );
    }
    if (role.scope === 'organization' && !body.orgId)
      throw new UnprocessableEntityException('This role needs an organization');
    if (role.privileged && body.orgId)
      throw new UnprocessableEntityException(
        'This is a platform role: leave the organization empty',
      );
    const [u] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, body.userId));
    if (!u) throw new NotFoundException('User not found');
    const [dup] = await this.db
      .select({ id: roleAssignments.id })
      .from(roleAssignments)
      .where(
        and(
          eq(roleAssignments.userId, body.userId),
          eq(roleAssignments.roleId, role.id),
          body.orgId
            ? eq(roleAssignments.orgId, body.orgId)
            : isNull(roleAssignments.orgId),
          isNull(roleAssignments.revokedAt),
        ),
      );
    if (dup) throw new ConflictException('This person already has this role');
    const payload = {
      userId: body.userId,
      roleId: role.id,
      role: role.code,
      orgId: body.orgId,
      validUntil: body.validUntil ?? null,
      reason: body.reason,
    };
    if (role.privileged) {
      const [ar] = await this.db
        .insert(approvalRequests)
        .values({
          action: 'role_grant',
          payload,
          makerId: auth.userId,
          status: 'pending',
        })
        .returning();
      await this.log(
        auth,
        'role.grant_requested',
        'user',
        body.userId,
        payload,
        ip,
        body.orgId,
      );
      return {
        status: 'pending_approval',
        approvalRequestId: ar.id,
        note: 'Privileged role: a second admin must approve (BR-014).',
      };
    }
    const [ra] = await this.db
      .insert(roleAssignments)
      .values({
        userId: body.userId,
        roleId: role.id,
        orgId: body.orgId,
        grantedBy: auth.userId,
        validFrom: new Date(),
        validUntil: body.validUntil ? new Date(body.validUntil) : null,
      })
      .returning();
    await this.notify.send([body.userId], 'role.granted', {
      role: role.code,
      orgId: body.orgId,
    });
    await this.log(
      auth,
      'role.granted',
      'user',
      body.userId,
      payload,
      ip,
      body.orgId,
    );
    return { status: 'granted', assignmentId: ra.id };
  }

  /** EP-019: nobody can remove their own last admin role. */
  async revoke(
    auth: AuthContext,
    id: string,
    body: z.infer<typeof RoleRevokeRequestSchema>,
    ip?: string,
  ) {
    const [ra] = await this.db
      .select({ a: roleAssignments, code: roles.code })
      .from(roleAssignments)
      .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
      .where(eq(roleAssignments.id, id));
    if (!ra || ra.a.revokedAt)
      throw new NotFoundException('Role assignment not found');
    if (
      auth.activeRole === 'INS' &&
      (ra.a.orgId !== auth.activeOrgId || !INS_GRANTABLE.has(ra.code ?? ''))
    )
      throw new ForbiddenException('Not a role you manage');
    if (ra.a.userId === auth.userId && ra.code === 'ADM')
      throw new UnprocessableEntityException(
        'You cannot remove your own admin role',
      );
    await this.db
      .update(roleAssignments)
      .set({ revokedAt: new Date() })
      .where(eq(roleAssignments.id, id));
    await this.log(
      auth,
      'role.revoked',
      'user',
      ra.a.userId,
      { role: ra.code, orgId: ra.a.orgId, reason: body.reason },
      ip,
      ra.a.orgId,
    );
    return { id, revoked: true };
  }
}

@ApiTags('admin')
@Controller()
@UseGuards(AuthGuard)
export class AdminUsersController {
  constructor(private readonly svc: AdminUsersService) {}

  @Get('admin/users')
  @RequireRoles('ADM', 'SUP', 'AUD')
  @ApiOperation({
    summary: 'Search users; Support sees masked phones (EP-015, FR-IAM-011)',
  })
  search(
    @Req() req: AuthedRequest,
    @Query() q: { q?: string; status?: string; role?: string; page?: string },
  ) {
    return this.svc.search(req.auth, q);
  }

  @Post('admin/users/:id/status')
  @HttpCode(200)
  @RequireRoles('ADM')
  @ApiOperation({
    summary:
      'Suspend, reactivate, restrict or close an account, with a reason (EP-016)',
  })
  @ApiBody({ schema: openapi(UserStatusRequestSchema) })
  status(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(UserStatusRequestSchema))
    body: z.infer<typeof UserStatusRequestSchema>,
  ) {
    return this.svc.setStatus(req.auth, id, body, req.ip);
  }

  @Post('role-assignments')
  @RequireRoles('ADM', 'INS')
  @ApiOperation({
    summary:
      'Grant a role; privileged roles wait for a second admin (EP-018, BR-014)',
  })
  @ApiBody({ schema: openapi(RoleGrantRequestSchema) })
  grant(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(RoleGrantRequestSchema))
    body: z.infer<typeof RoleGrantRequestSchema>,
  ) {
    return this.svc.grant(req.auth, body, req.ip);
  }

  @Delete('role-assignments/:id')
  @RequireRoles('ADM', 'INS')
  @ApiOperation({ summary: 'Revoke a role, with a reason (EP-019)' })
  @ApiBody({ schema: openapi(RoleRevokeRequestSchema) })
  revoke(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(RoleRevokeRequestSchema))
    body: z.infer<typeof RoleRevokeRequestSchema>,
  ) {
    return this.svc.revoke(req.auth, id, body, req.ip);
  }
}

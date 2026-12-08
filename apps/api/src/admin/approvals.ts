import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApprovalDecisionSchema,
  FeatureFlagRequestSchema,
  FeeScheduleRequestSchema,
  ParameterRequestSchema,
} from '@uddoyktahub/contracts';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { NotifyService } from '../com/notify.js';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  approvalRequests,
  categories,
  featureFlags,
  feeSchedules,
  platformParameters,
  roleAssignments,
  users,
} from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import {
  AuthGuard,
  RequireRoles,
  type AuthContext,
  type AuthedRequest,
} from '../iam/auth.guard.js';
import { SubService } from '../sub/sub.js';

type Approval = typeof approvalRequests.$inferSelect;
type Payload = Record<string, unknown>;

/** Parameters that apply at once (no money, access or retention effect); every other key needs a checker. */
const DIRECT_PREFIXES = ['ui.', 'ai.'];

/**
 * Maker-checker desk (FR-ADM-002/004/007, FR-PAY-006/011, BR-014): parameters, feature flags, fee schedules, manual
 * and privileged role grants. Manual adjustments (EP-109) need an evidence file, so they wait for file storage. A request is applied only when a different ADM or FIN approves it.
 * Refunds keep their own Finance desk (EP-108). MFA step-up for checkers comes with FR-IAM-006.
 */
@Injectable()
export class ApprovalsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
    private readonly subs: SubService,
  ) {}

  private log(
    auth: AuthContext,
    action: string,
    subjectType: string,
    subjectId: string | null,
    after: unknown,
    ip?: string,
  ) {
    return this.audit.record({
      actorId: auth.userId,
      actorRole: auth.activeRole,
      orgId: null,
      action,
      subjectType,
      subjectId,
      outcome: 'success',
      after,
      ip,
    });
  }

  private async request(
    auth: AuthContext,
    action: Approval['action'],
    payload: Payload,
    ip?: string,
  ) {
    const [ar] = await this.db
      .insert(approvalRequests)
      .values({ action, payload, makerId: auth.userId, status: 'pending' })
      .returning();
    await this.log(
      auth,
      'approval.requested',
      'approval_request',
      ar.id,
      { action, payload },
      ip,
    );
    return {
      status: 'pending_approval',
      approvalRequestId: ar.id,
      note: 'A second person (Admin or Finance) must approve this (BR-014).',
    };
  }

  view(a: Approval, maker?: string | null) {
    return {
      id: a.id,
      action: a.action,
      payload: a.payload,
      makerId: a.makerId,
      maker: maker ?? null,
      checkerId: a.checkerId,
      status: a.status,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }

  /** EP-141 */
  async list(status = 'pending') {
    const rows = await this.db
      .select({ a: approvalRequests, maker: users.displayName })
      .from(approvalRequests)
      .leftJoin(users, eq(users.id, approvalRequests.makerId))
      .where(status === 'all' ? undefined : eq(approvalRequests.status, status))
      .orderBy(asc(approvalRequests.createdAt))
      .limit(200);
    return { items: rows.map(({ a, maker }) => this.view(a, maker)) };
  }

  /** EP-142: the checker is never the maker; approval applies the change in the same transaction. */
  async decide(
    auth: AuthContext,
    id: string,
    body: z.infer<typeof ApprovalDecisionSchema>,
    ip?: string,
  ) {
    const [a] = await this.db
      .select()
      .from(approvalRequests)
      .where(eq(approvalRequests.id, id));
    if (!a) throw new NotFoundException('Approval request not found');
    if (a.status !== 'pending')
      throw new UnprocessableEntityException('This request is already decided');
    if (a.makerId === auth.userId)
      throw new ForbiddenException(
        'You made this request: another person must check it (BR-014)',
      );
    if (a.action === 'refund')
      throw new UnprocessableEntityException(
        'Refunds are decided on the Finance refunds desk',
      );
    if (a.action === 'manual_adjustment')
      throw new UnprocessableEntityException(
        'Manual adjustments need an evidence file: they wait for file storage',
      );
    const p = (a.payload ?? {}) as Payload;
    if (body.decision === 'reject') {
      const [row] = await this.db
        .update(approvalRequests)
        .set({ status: 'rejected', checkerId: auth.userId })
        .where(eq(approvalRequests.id, id))
        .returning();
      await this.notify.send([a.makerId], 'approval.rejected', {
        approvalRequestId: id,
        action: a.action,
        note: body.note,
      });
      await this.log(
        auth,
        'approval.rejected',
        'approval_request',
        id,
        { action: a.action, note: body.note },
        ip,
      );
      return this.view(row);
    }
    if (a.action === 'parameter_change' && p.kind === 'plan_price')
      await this.subs.applyPlanPrice(String(p.planCode), Number(p.to));
    await this.db.transaction(async (tx) => {
      if (a.action === 'role_grant') {
        await tx
          .insert(roleAssignments)
          .values({
            userId: String(p.userId),
            roleId: String(p.roleId),
            orgId: (p.orgId as string | null) ?? null,
            grantedBy: a.makerId,
            approvalRequestId: a.id,
            validFrom: new Date(),
            validUntil:
              typeof p.validUntil === 'string' ? new Date(p.validUntil) : null,
          });
      } else if (a.action === 'parameter_change' && p.kind !== 'plan_price') {
        await tx
          .insert(platformParameters)
          .values({
            key: String(p.key),
            value: p.value,
            version: 1,
            approvalRequestId: a.id,
          })
          .onConflictDoUpdate({
            target: platformParameters.key,
            set: {
              value: p.value,
              approvalRequestId: a.id,
              version: sql`coalesce(${platformParameters.version}, 0) + 1`,
            },
          });
      } else if (a.action === 'fee_change') {
        await tx
          .insert(feeSchedules)
          .values({
            categoryId: (p.categoryId as string | null) ?? null,
            basis: p.basis as 'percent' | 'flat',
            rate: String(p.rate),
            effectiveFrom: new Date(String(p.effectiveFrom)),
            approvalRequestId: a.id,
          });
      }
      await tx
        .update(approvalRequests)
        .set({ status: 'approved', checkerId: auth.userId })
        .where(eq(approvalRequests.id, id));
    });
    if (a.action === 'role_grant')
      await this.notify.send([String(p.userId)], 'role.granted', {
        role: p.role,
        orgId: p.orgId,
      });
    await this.notify.send([a.makerId], 'approval.approved', {
      approvalRequestId: id,
      action: a.action,
    });
    await this.log(
      auth,
      'approval.approved',
      'approval_request',
      id,
      { action: a.action, payload: p, note: body.note },
      ip,
    );
    const [row] = await this.db
      .select()
      .from(approvalRequests)
      .where(eq(approvalRequests.id, id));
    return this.view(row);
  }

  /** EP-139 */
  async parameters() {
    const rows = await this.db
      .select()
      .from(platformParameters)
      .orderBy(asc(platformParameters.key));
    const pending = await this.db
      .select()
      .from(approvalRequests)
      .where(
        and(
          eq(approvalRequests.action, 'parameter_change'),
          eq(approvalRequests.status, 'pending'),
        ),
      );
    return {
      items: rows.map((r) => ({
        key: r.key,
        value: r.value,
        version: r.version,
        updatedAt: r.updatedAt,
      })),
      pending: pending.map((a) => this.view(a)),
    };
  }

  /** EP-140: low-risk keys apply at once; every other key becomes an approval request. */
  async setParameter(
    auth: AuthContext,
    key: string,
    body: z.infer<typeof ParameterRequestSchema>,
    ip?: string,
  ) {
    if (!/^[a-z][a-z0-9_.]{2,80}$/.test(key))
      throw new UnprocessableEntityException(
        'Key: lowercase letters, digits, dots and _',
      );
    if (DIRECT_PREFIXES.some((p) => key.startsWith(p))) {
      await this.db
        .insert(platformParameters)
        .values({ key, value: body.value, version: 1 })
        .onConflictDoUpdate({
          target: platformParameters.key,
          set: {
            value: body.value,
            version: sql`coalesce(${platformParameters.version}, 0) + 1`,
          },
        });
      await this.log(
        auth,
        'parameter.changed',
        'platform_parameter',
        null,
        { key, value: body.value, reason: body.reason },
        ip,
      );
      return { status: 'applied', key, value: body.value };
    }
    return this.request(
      auth,
      'parameter_change',
      { key, value: body.value, reason: body.reason },
      ip,
    );
  }

  async flags() {
    const rows = await this.db
      .select()
      .from(featureFlags)
      .orderBy(asc(featureFlags.key));
    return {
      items: rows.map((f) => ({
        key: f.key,
        environment: f.environment,
        cohortId: f.cohortId,
        enabled: !!f.enabled,
        updatedAt: f.updatedAt,
      })),
    };
  }

  /** EP-144 (FR-ADM-007): per environment and optionally per cohort; audited. */
  async setFlag(
    auth: AuthContext,
    key: string,
    body: z.infer<typeof FeatureFlagRequestSchema>,
    ip?: string,
  ) {
    if (!/^[a-z][a-z0-9_.]{2,80}$/.test(key))
      throw new UnprocessableEntityException(
        'Key: lowercase letters, digits, dots and _',
      );
    const match = and(
      eq(featureFlags.key, key),
      eq(featureFlags.environment, body.environment),
      body.cohortId
        ? eq(featureFlags.cohortId, body.cohortId)
        : isNull(featureFlags.cohortId),
    );
    const [existing] = await this.db.select().from(featureFlags).where(match);
    if (existing)
      await this.db
        .update(featureFlags)
        .set({ enabled: body.enabled })
        .where(eq(featureFlags.id, existing.id));
    else
      await this.db
        .insert(featureFlags)
        .values({
          key,
          environment: body.environment,
          cohortId: body.cohortId,
          enabled: body.enabled,
        });
    await this.log(
      auth,
      'feature_flag.changed',
      'feature_flag',
      null,
      { key, ...body, before: existing?.enabled ?? null },
      ip,
    );
    return { key, ...body };
  }

  /** EP-105: a future, effective-dated fee schedule waits for a checker. */
  async proposeFee(
    auth: AuthContext,
    body: z.infer<typeof FeeScheduleRequestSchema>,
    ip?: string,
  ) {
    if (new Date(body.effectiveFrom).getTime() <= Date.now())
      throw new UnprocessableEntityException(
        'A new fee must start in the future (BR-010: orders keep the fee they were placed with)',
      );
    if (body.basis === 'percent' && body.rate > 100)
      throw new UnprocessableEntityException(
        'A percentage fee cannot be over 100',
      );
    if (body.categoryId) {
      const [c] = await this.db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, body.categoryId));
      if (!c) throw new NotFoundException('Category not found');
    }
    return this.request(auth, 'fee_change', { ...body }, ip);
  }
}

@ApiTags('admin')
@Controller()
@UseGuards(AuthGuard)
export class ApprovalsController {
  constructor(private readonly svc: ApprovalsService) {}

  @Get('admin/approvals')
  @RequireRoles('ADM', 'FIN', 'AUD')
  @ApiOperation({
    summary:
      'Maker-checker requests; ?status=pending|approved|rejected|all (EP-141)',
  })
  list(@Query('status') status?: string) {
    return this.svc.list(status ?? 'pending');
  }

  @Post('admin/approvals/:id/decision')
  @HttpCode(200)
  @RequireRoles('ADM', 'FIN')
  @ApiOperation({
    summary: 'Approve or reject; checker is never the maker (EP-142, BR-014)',
  })
  @ApiBody({ schema: openapi(ApprovalDecisionSchema) })
  decide(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(ApprovalDecisionSchema))
    body: z.infer<typeof ApprovalDecisionSchema>,
  ) {
    return this.svc.decide(req.auth, id, body, req.ip);
  }

  @Get('admin/parameters')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Platform parameters and pending changes (EP-139)' })
  parameters() {
    return this.svc.parameters();
  }

  @Put('admin/parameters/:key')
  @RequireRoles('ADM')
  @ApiOperation({
    summary: 'Change a parameter; sensitive keys wait for a checker (EP-140)',
  })
  @ApiBody({ schema: openapi(ParameterRequestSchema) })
  setParameter(
    @Req() req: AuthedRequest,
    @Param('key') key: string,
    @Body(new ZodPipe(ParameterRequestSchema))
    body: z.infer<typeof ParameterRequestSchema>,
  ) {
    return this.svc.setParameter(req.auth, key, body, req.ip);
  }

  @Get('admin/feature-flags')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Feature flags (FR-ADM-007)' })
  flags() {
    return this.svc.flags();
  }

  @Get('feature-flags')
  @ApiOperation({
    summary: 'Flags for the signed-in app (production environment)',
  })
  publicFlags() {
    return this.svc.flags();
  }

  @Put('admin/feature-flags/:key')
  @RequireRoles('ADM')
  @ApiOperation({
    summary: 'Turn a feature on or off, per environment / cohort (EP-144)',
  })
  @ApiBody({ schema: openapi(FeatureFlagRequestSchema) })
  setFlag(
    @Req() req: AuthedRequest,
    @Param('key') key: string,
    @Body(new ZodPipe(FeatureFlagRequestSchema))
    body: z.infer<typeof FeatureFlagRequestSchema>,
  ) {
    return this.svc.setFlag(req.auth, key, body, req.ip);
  }

  @Post('finance/fee-schedules')
  @RequireRoles('FIN', 'ADM')
  @ApiOperation({
    summary:
      'Propose a future fee schedule; applies after a checker approves (EP-105, BR-010)',
  })
  @ApiBody({ schema: openapi(FeeScheduleRequestSchema) })
  proposeFee(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(FeeScheduleRequestSchema))
    body: z.infer<typeof FeeScheduleRequestSchema>,
  ) {
    return this.svc.proposeFee(req.auth, body, req.ip);
  }
}

import {
  Body,
  ConflictException,
  Controller,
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
  DataRequestCompleteSchema,
  DataRequestSchema,
  LegalHoldRequestSchema,
} from '@uddoyktahub/contracts';
import { and, desc, eq, gte, inArray, isNull, lte } from 'drizzle-orm';
import type { z } from 'zod';
import { NotifyService } from '../com/notify.js';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  auditEvents,
  dataRequests,
  legalHolds,
  securityAlerts,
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

/** Which audit subjects each operational role may read (EP-143 "scoped for OPS/FIN/SUP"); ADM and AUD read all. */
const AUDIT_SCOPE: Record<string, string[]> = {
  OPS: [
    'listing',
    'verification_case',
    'organization',
    'order',
    'dispute',
    'report',
    'rfq',
  ],
  FIN: ['payment', 'refund', 'order', 'approval_request', 'fee_schedule'],
  SUP: ['support_ticket', 'user', 'order'],
};
/** Large audit reads are flagged for the auditor (FR-GOV-005). SAMPLE threshold. */
const BULK_READ_ROWS = 500;

@Injectable()
export class GovService {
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
  ) {
    return this.audit.record({
      actorId: auth.userId,
      actorRole: auth.activeRole,
      orgId: auth.activeOrgId,
      action,
      subjectType,
      subjectId,
      outcome: 'success',
      after,
      ip,
    });
  }

  /** EP-143 (FR-ADM-005, FR-GOV-001): read-only search. */
  async events(
    auth: AuthContext,
    q: {
      actorId?: string;
      action?: string;
      subjectType?: string;
      subjectId?: string;
      outcome?: string;
      from?: string;
      to?: string;
      limit?: string;
    },
    ip?: string,
  ) {
    const limit = Math.min(Math.max(Number(q.limit) || 100, 1), 1000);
    const scope = AUDIT_SCOPE[auth.activeRole ?? ''];
    const rows = await this.db
      .select({ e: auditEvents, actor: users.displayName })
      .from(auditEvents)
      .leftJoin(users, eq(users.id, auditEvents.actorId))
      .where(
        and(
          scope ? inArray(auditEvents.subjectType, scope) : undefined,
          q.actorId ? eq(auditEvents.actorId, q.actorId) : undefined,
          q.action ? eq(auditEvents.action, q.action) : undefined,
          q.subjectType
            ? eq(auditEvents.subjectType, q.subjectType)
            : undefined,
          q.subjectId ? eq(auditEvents.subjectId, q.subjectId) : undefined,
          q.outcome ? eq(auditEvents.outcome, q.outcome) : undefined,
          q.from ? gte(auditEvents.createdAt, new Date(q.from)) : undefined,
          q.to ? lte(auditEvents.createdAt, new Date(q.to)) : undefined,
        ),
      )
      .orderBy(desc(auditEvents.createdAt))
      .limit(limit);
    if (rows.length >= BULK_READ_ROWS) {
      await this.db
        .insert(securityAlerts)
        .values({
          kind: 'bulk_export',
          details: {
            actorId: auth.userId,
            role: auth.activeRole,
            rows: rows.length,
            what: 'audit_events',
          },
          status: 'open',
        });
    }
    await this.log(
      auth,
      'audit.searched',
      'audit_events',
      null,
      { filters: q, rows: rows.length },
      ip,
    );
    return {
      scope: scope ?? 'all',
      items: rows.map(({ e, actor }) => ({
        id: e.id,
        at: e.createdAt,
        actorId: e.actorId,
        actor,
        actorRole: e.actorRole,
        orgId: e.orgId,
        action: e.action,
        subjectType: e.subjectType,
        subjectId: e.subjectId,
        outcome: e.outcome,
        after: e.after,
      })),
    };
  }

  /** EP-150 (FR-GOV-005) */
  async alerts() {
    const rows = await this.db
      .select()
      .from(securityAlerts)
      .orderBy(desc(securityAlerts.createdAt))
      .limit(200);
    return {
      items: rows.map((a) => ({
        id: a.id,
        kind: a.kind,
        details: a.details,
        status: a.status,
        at: a.createdAt,
      })),
    };
  }

  async closeAlert(auth: AuthContext, id: string, ip?: string) {
    const [a] = await this.db
      .update(securityAlerts)
      .set({ status: 'closed' })
      .where(eq(securityAlerts.id, id))
      .returning();
    if (!a) throw new NotFoundException('Alert not found');
    await this.log(auth, 'security_alert.closed', 'security_alert', id, {}, ip);
    return { id, status: 'closed' };
  }

  // ---------- Data requests (FR-GOV-002, FR-ADM-008) ----------

  /** EP-014 */
  async request(
    auth: AuthContext,
    body: z.infer<typeof DataRequestSchema>,
    ip?: string,
  ) {
    const [open] = await this.db
      .select()
      .from(dataRequests)
      .where(
        and(
          eq(dataRequests.userId, auth.userId),
          eq(dataRequests.kind, body.kind),
          eq(dataRequests.status, 'submitted'),
        ),
      );
    if (open)
      throw new ConflictException(
        'You already have an open request of this kind',
      );
    const [row] = await this.db
      .insert(dataRequests)
      .values({ userId: auth.userId, kind: body.kind, status: 'submitted' })
      .returning();
    if (body.kind === 'closure')
      await this.db
        .update(users)
        .set({ status: 'closure_requested' })
        .where(and(eq(users.id, auth.userId), eq(users.status, 'active')));
    await this.log(
      auth,
      'data_request.submitted',
      'user',
      auth.userId,
      { id: row.id, kind: body.kind, details: body.details },
      ip,
    );
    return {
      id: row.id,
      kind: row.kind,
      status: row.status,
      createdAt: row.createdAt,
    };
  }

  async mine(auth: AuthContext) {
    const rows = await this.db
      .select()
      .from(dataRequests)
      .where(eq(dataRequests.userId, auth.userId))
      .orderBy(desc(dataRequests.createdAt));
    return {
      items: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        status: r.status,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    };
  }

  /** EP-146 */
  async list(status?: string) {
    const rows = await this.db
      .select({ r: dataRequests, name: users.displayName })
      .from(dataRequests)
      .leftJoin(users, eq(users.id, dataRequests.userId))
      .where(status ? eq(dataRequests.status, status) : undefined)
      .orderBy(desc(dataRequests.createdAt))
      .limit(200);
    const held = await this.heldUsers(rows.map(({ r }) => r.userId!));
    return {
      items: rows.map(({ r, name }) => ({
        id: r.id,
        userId: r.userId,
        name,
        kind: r.kind,
        status: r.status,
        legalHold: held.has(r.userId!),
        createdAt: r.createdAt,
      })),
    };
  }

  private async heldUsers(ids: string[]) {
    if (!ids.length) return new Set<string>();
    const rows = await this.db
      .select({ id: legalHolds.subjectId })
      .from(legalHolds)
      .where(
        and(
          eq(legalHolds.subjectType, 'user'),
          inArray(legalHolds.subjectId, ids),
          isNull(legalHolds.releasedAt),
        ),
      );
    return new Set(rows.map((r) => r.id!));
  }

  /** EP-147 (FR-GOV-004): a legal hold blocks closure. Export files wait for file storage, so DEMO completion = recorded. */
  async complete(
    auth: AuthContext,
    id: string,
    body: z.infer<typeof DataRequestCompleteSchema>,
    ip?: string,
  ) {
    const [r] = await this.db
      .select()
      .from(dataRequests)
      .where(eq(dataRequests.id, id));
    if (!r) throw new NotFoundException('Request not found');
    if (r.status !== 'submitted')
      throw new UnprocessableEntityException('This request is already handled');
    if (r.kind === 'closure' && (await this.heldUsers([r.userId!])).size)
      throw new ConflictException(
        'A legal hold is on this account: closure is blocked until it is released',
      );
    await this.db
      .update(dataRequests)
      .set({ status: 'completed', handledBy: auth.userId })
      .where(eq(dataRequests.id, id));
    if (r.kind === 'closure') {
      await this.db
        .update(users)
        .set({ status: 'closed' })
        .where(eq(users.id, r.userId!));
      await this.db.delete(sessions).where(eq(sessions.userId, r.userId!));
    }
    await this.notify.send([r.userId], 'data_request.completed', {
      id,
      kind: r.kind,
    });
    await this.log(
      auth,
      'data_request.completed',
      'user',
      r.userId,
      { id, kind: r.kind, note: body.note },
      ip,
    );
    return { id, status: 'completed' };
  }

  // ---------- Legal holds (EP-149) ----------

  async holds() {
    const rows = await this.db
      .select()
      .from(legalHolds)
      .orderBy(desc(legalHolds.createdAt))
      .limit(200);
    return {
      items: rows.map((h) => ({
        id: h.id,
        subjectType: h.subjectType,
        subjectId: h.subjectId,
        reason: h.reason,
        placedBy: h.placedBy,
        releasedAt: h.releasedAt,
        at: h.createdAt,
      })),
    };
  }

  async placeHold(
    auth: AuthContext,
    body: z.infer<typeof LegalHoldRequestSchema>,
    ip?: string,
  ) {
    const [row] = await this.db
      .insert(legalHolds)
      .values({
        subjectType: body.subjectType,
        subjectId: body.subjectId,
        reason: body.reason,
        placedBy: auth.userId,
      })
      .returning();
    await this.log(
      auth,
      'legal_hold.placed',
      body.subjectType,
      body.subjectId,
      { id: row.id, reason: body.reason },
      ip,
    );
    return {
      id: row.id,
      subjectType: row.subjectType,
      subjectId: row.subjectId,
      reason: row.reason,
    };
  }

  async releaseHold(auth: AuthContext, id: string, ip?: string) {
    const [h] = await this.db
      .update(legalHolds)
      .set({ releasedAt: new Date() })
      .where(and(eq(legalHolds.id, id), isNull(legalHolds.releasedAt)))
      .returning();
    if (!h) throw new NotFoundException('Active hold not found');
    await this.log(
      auth,
      'legal_hold.released',
      h.subjectType ?? 'unknown',
      h.subjectId,
      { id },
      ip,
    );
    return { id, releasedAt: h.releasedAt };
  }
}

@ApiTags('governance')
@Controller()
@UseGuards(AuthGuard)
export class GovController {
  constructor(private readonly svc: GovService) {}

  @Get('audit/events')
  @RequireRoles('ADM', 'AUD', 'OPS', 'FIN', 'SUP')
  @ApiOperation({
    summary:
      'Search the audit log; OPS/FIN/SUP see their own areas only (EP-143)',
  })
  events(@Req() req: AuthedRequest, @Query() q: Record<string, string>) {
    return this.svc.events(req.auth, q, req.ip);
  }

  @Get('audit/security-alerts')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({
    summary: 'Bulk-read and other security alerts (EP-150, FR-GOV-005)',
  })
  alerts() {
    return this.svc.alerts();
  }

  @Post('audit/security-alerts/:id/close')
  @HttpCode(200)
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Close a reviewed alert' })
  closeAlert(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.svc.closeAlert(req.auth, id, req.ip);
  }

  @Post('me/data-requests')
  @ApiOperation({
    summary:
      'Ask for your data, a correction, an export or account closure (EP-014, FR-GOV-002)',
  })
  @ApiBody({ schema: openapi(DataRequestSchema) })
  request(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(DataRequestSchema))
    body: z.infer<typeof DataRequestSchema>,
  ) {
    return this.svc.request(req.auth, body, req.ip);
  }

  @Get('me/data-requests')
  @ApiOperation({ summary: 'My data requests' })
  mine(@Req() req: AuthedRequest) {
    return this.svc.mine(req.auth);
  }

  @Get('admin/data-requests')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Data requests with legal-hold flag (EP-146)' })
  list(@Query('status') status?: string) {
    return this.svc.list(status);
  }

  @Post('admin/data-requests/:id/complete')
  @HttpCode(200)
  @RequireRoles('ADM')
  @ApiOperation({
    summary: 'Complete a request; closure is blocked by a legal hold (EP-147)',
  })
  @ApiBody({ schema: openapi(DataRequestCompleteSchema) })
  complete(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(DataRequestCompleteSchema))
    body: z.infer<typeof DataRequestCompleteSchema>,
  ) {
    return this.svc.complete(req.auth, id, body, req.ip);
  }

  @Get('admin/legal-holds')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({ summary: 'Legal holds' })
  holds() {
    return this.svc.holds();
  }

  @Post('admin/legal-holds')
  @RequireRoles('ADM')
  @ApiOperation({ summary: 'Place a legal hold (EP-149, FR-GOV-004)' })
  @ApiBody({ schema: openapi(LegalHoldRequestSchema) })
  place(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(LegalHoldRequestSchema))
    body: z.infer<typeof LegalHoldRequestSchema>,
  ) {
    return this.svc.placeHold(req.auth, body, req.ip);
  }

  @Post('admin/legal-holds/:id/release')
  @HttpCode(200)
  @RequireRoles('ADM')
  @ApiOperation({ summary: 'Release a legal hold' })
  release(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.svc.releaseHold(req.auth, id, req.ip);
  }
}

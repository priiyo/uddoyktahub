import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Inject, NotFoundException, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConsentListSchema, MeSchema, SessionListSchema, SwitchContextRequestSchema } from '@uddoyktahub/contracts';
import { and, desc, eq, gt } from 'drizzle-orm';
import { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { consentRecords, sessions } from '../db/schema/index.js';
import { AccessService } from './access.service.js';
import { AuditService } from './audit.service.js';
import { AuthGuard, type AuthedRequest } from './auth.guard.js';

/** EP-008, EP-010, EP-011, EP-012, EP-013: the signed-in user's own account. */
@ApiTags('me')
@Controller('me')
@UseGuards(AuthGuard)
export class MeController {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly access: AccessService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Current user, roles, active role/organization and its permissions (EP-008)' })
  @ApiOkResponse({ schema: openapi(MeSchema) })
  me(@Req() req: AuthedRequest) {
    return this.access.me(req.auth.userId, req.auth.sessionId);
  }

  @Post('context')
  @HttpCode(200)
  @ApiOperation({ summary: 'Switch active role and organization (EP-010, FR-IAM-008)' })
  @ApiBody({ schema: openapi(SwitchContextRequestSchema) })
  @ApiOkResponse({ schema: openapi(MeSchema) })
  async context(@Req() req: AuthedRequest, @Body(new ZodPipe(SwitchContextRequestSchema)) body: z.infer<typeof SwitchContextRequestSchema>) {
    const ok = await this.access.switchContext(req.auth.userId, req.auth.sessionId, body.role, body.orgId ?? null);
    await this.audit.record({
      actorId: req.auth.userId,
      actorRole: req.auth.activeRole,
      orgId: body.orgId ?? null,
      action: 'session.context_switch',
      subjectType: 'session',
      subjectId: req.auth.sessionId,
      outcome: ok ? 'success' : 'denied',
      after: body,
      ip: req.ip,
    });
    if (!ok) throw new ForbiddenException('You do not hold that role in that organization');
    return this.access.me(req.auth.userId, req.auth.sessionId);
  }

  @Get('sessions')
  @ApiOperation({ summary: 'Active sessions (EP-011, FR-IAM-012)' })
  @ApiOkResponse({ schema: openapi(SessionListSchema) })
  async sessions(@Req() req: AuthedRequest) {
    const rows = await this.db
      .select({ id: sessions.id, createdAt: sessions.createdAt, expiresAt: sessions.expiresAt, userAgent: sessions.userAgent, ip: sessions.ip })
      .from(sessions)
      .where(and(eq(sessions.userId, req.auth.userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.createdAt));
    return rows.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      ip: s.ip || null,
      current: s.id === req.auth.sessionId,
    }));
  }

  @Delete('sessions/:id')
  @ApiOperation({ summary: 'Sign out one of your sessions (EP-012, FR-IAM-004)' })
  async revoke(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    const deleted = await this.db
      .delete(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.userId, req.auth.userId)))
      .returning({ id: sessions.id });
    if (!deleted.length) throw new NotFoundException('Session not found');
    await this.audit.record({ actorId: req.auth.userId, actorRole: req.auth.activeRole, action: 'session.revoked', subjectType: 'session', subjectId: id, outcome: 'success', ip: req.ip });
    return { revoked: true };
  }

  @Get('consents')
  @ApiOperation({ summary: 'Consent history (EP-013, FR-IAM-009)' })
  @ApiOkResponse({ schema: openapi(ConsentListSchema) })
  async consents(@Req() req: AuthedRequest) {
    const rows = await this.db
      .select({ document: consentRecords.document, documentVersion: consentRecords.documentVersion, accepted: consentRecords.accepted, channel: consentRecords.channel, createdAt: consentRecords.createdAt })
      .from(consentRecords)
      .where(eq(consentRecords.userId, req.auth.userId))
      .orderBy(desc(consentRecords.createdAt));
    return rows.map((c) => ({ ...c, document: c.document ?? '', accepted: c.accepted ?? false, createdAt: c.createdAt.toISOString() }));
  }
}

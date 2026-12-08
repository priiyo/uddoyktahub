import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Inject, NotFoundException, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateProgrammeRequestSchema } from '@uddoyktahub/contracts';
import { and, desc, eq } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { institutionContracts, programmes } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthedRequest } from '../iam/auth.guard.js';

/** EP-041/042 (FR-LMS-004): programmes a sponsored cohort is created against. */
@ApiTags('academy: programmes')
@Controller('programmes')
@UseGuards(AuthGuard)
export class ProgrammesController {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @RequireRoles('INS', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Programmes: an institution admin sees their own organization, admin/auditor see all (EP-041)' })
  list(@Req() req: AuthedRequest) {
    const scoped = req.auth.activeRole === 'INS';
    if (scoped && !req.auth.activeOrgId) return [];
    return this.db
      .select()
      .from(programmes)
      .where(scoped ? eq(programmes.orgId, req.auth.activeOrgId!) : undefined)
      .orderBy(desc(programmes.createdAt));
  }

  @Post()
  @RequireRoles('INS')
  @ApiOperation({ summary: 'Create a programme in your organization; starts as draft (EP-042)' })
  @ApiBody({ schema: openapi(CreateProgrammeRequestSchema) })
  async create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateProgrammeRequestSchema)) body: z.infer<typeof CreateProgrammeRequestSchema>) {
    const orgId = req.auth.activeOrgId;
    if (!orgId) throw new ForbiddenException('Switch to your institution first');
    if (body.sponsorContractId) {
      const [contract] = await this.db
        .select({ id: institutionContracts.id })
        .from(institutionContracts)
        .where(and(eq(institutionContracts.id, body.sponsorContractId), eq(institutionContracts.orgId, orgId)));
      if (!contract) throw new NotFoundException('Contract not found in your organization');
    }
    const [row] = await this.db
      .insert(programmes)
      .values({ orgId, name: body.name, sponsorContractId: body.sponsorContractId ?? null, budgetNote: body.budgetNote ?? null, status: 'draft' })
      .returning();
    await this.audit.record({ actorId: req.auth.userId, actorRole: 'INS', orgId, action: 'programme.created', subjectType: 'programme', subjectId: row.id, outcome: 'success', after: body, ip: req.ip });
    return row;
  }

  /**
   * Not a separate catalogue row: FR-LMS-004 needs an "approved programme", so someone has to approve it.
   * Working assumption: the platform admin approves.
   */
  @Post(':id/approve')
  @HttpCode(200)
  @RequireRoles('ADM')
  @ApiOperation({ summary: 'Approve a draft programme so cohorts can be created against it (FR-LMS-004; approver = admin, working assumption)' })
  async approve(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    const [row] = await this.db.select().from(programmes).where(eq(programmes.id, id));
    if (!row) throw new NotFoundException('Programme not found');
    if (row.status !== 'draft') throw new ConflictException(`Programme is already ${row.status}`);
    const [updated] = await this.db.update(programmes).set({ status: 'approved', updatedAt: new Date() }).where(eq(programmes.id, id)).returning();
    await this.audit.record({ actorId: req.auth.userId, actorRole: 'ADM', orgId: row.orgId, action: 'programme.approved', subjectType: 'programme', subjectId: id, outcome: 'success', after: { status: 'approved' }, ip: req.ip });
    return updated;
  }
}

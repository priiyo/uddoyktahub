import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Query, Req, UnprocessableEntityException, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateOrganizationSchema, VerificationDecisionSchema, VerificationSubmitSchema } from '@uddoyktahub/contracts';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { orgMembers, organizations, roleAssignments, roles, sessions, verificationCases, verificationEvidence } from '../db/schema/index.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { MarketPolicy } from './policy.js';

const OPEN = ['pending', 'in_review'];
/** Which role the creator holds in a self-service organization (FR-ORG-001/002, FR-IAM-007). */
const ORG_ROLE = { seller_business: 'SEL', corporate_buyer: 'BUY', sme: 'SME' } as const;

/** Organization / seller verification (FR-ORG-004/005, FR-ADM-003, BR-003): EP-023, EP-027, EP-028. */
@Injectable()
export class VerificationService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly policy: MarketPolicy,
  ) {}

  private async isMember(userId: string, orgId: string) {
    const rows = await this.db.select({ id: roleAssignments.id }).from(roleAssignments).where(and(eq(roleAssignments.userId, userId), eq(roleAssignments.orgId, orgId), isNull(roleAssignments.revokedAt)));
    return rows.length > 0;
  }

  /**
   * EP-020: create an organization profile. The creator becomes its first active member with the matching role
   * (seller business -> SEL, corporate buyer -> BUY, SME -> SME); a role they held without an organization moves
   * into it, and the session switches to it. One seller business per person (working assumption).
   */
  async create(auth: AuthContext, body: z.infer<typeof CreateOrganizationSchema>, ip?: string) {
    const roleCode = ORG_ROLE[body.type];
    const [role] = await this.db.select({ id: roles.id }).from(roles).where(eq(roles.code, roleCode));
    if (!role) throw new UnprocessableEntityException('Role not configured');
    const held = await this.db
      .select({ id: roleAssignments.id, orgId: roleAssignments.orgId, type: organizations.type })
      .from(roleAssignments)
      .leftJoin(organizations, eq(organizations.id, roleAssignments.orgId))
      .where(and(eq(roleAssignments.userId, auth.userId), eq(roleAssignments.roleId, role.id), isNull(roleAssignments.revokedAt)));
    if (body.type === 'seller_business' && held.some((h) => h.type === 'seller_business')) throw new ConflictException('You already have a seller business');
    const org = await this.db.transaction(async (tx) => {
      const [o] = await tx
        .insert(organizations)
        .values({ legalName: body.legalName, tradingName: body.tradingName ?? null, type: body.type, status: 'draft', address: body.district ? { district: body.district } : null })
        .returning();
      await tx.insert(orgMembers).values({ orgId: o.id, userId: auth.userId, status: 'active' });
      const loose = held.find((h) => h.orgId === null);
      if (loose) await tx.update(roleAssignments).set({ orgId: o.id }).where(eq(roleAssignments.id, loose.id));
      else await tx.insert(roleAssignments).values({ userId: auth.userId, roleId: role.id, orgId: o.id, validFrom: new Date() });
      await tx.update(sessions).set({ activeRole: roleCode, activeOrgId: o.id }).where(eq(sessions.id, auth.sessionId));
      return o;
    });
    await this.policy.log(auth, 'organization.created', 'organization', org.id, { type: body.type, legalName: body.legalName, role: roleCode }, ip);
    return this.view(auth, org.id);
  }

  /** EP-021: organization profile with its latest verification case (members, operations, admin, audit). */
  async view(auth: AuthContext, orgId: string) {
    const [org] = await this.db.select().from(organizations).where(eq(organizations.id, orgId));
    if (!org) throw new NotFoundException('Organization not found');
    if (!['OPS', 'ADM', 'AUD'].includes(auth.activeRole ?? '') && !(await this.isMember(auth.userId, orgId))) throw new ForbiddenException('Not your organization');
    const [last] = await this.db.select().from(verificationCases).where(eq(verificationCases.subjectId, orgId)).orderBy(desc(verificationCases.createdAt)).limit(1);
    const evidence = last ? await this.db.select({ type: verificationEvidence.evidenceType }).from(verificationEvidence).where(eq(verificationEvidence.caseId, last.id)) : [];
    return {
      id: org.id,
      legalName: org.legalName,
      tradingName: org.tradingName,
      type: org.type,
      status: org.status,
      verifiedAt: org.verifiedAt,
      verification: last ? { id: last.id, status: last.status, level: last.level, reason: last.reason, submittedAt: last.createdAt, decidedAt: last.decidedAt, evidence: evidence.map((e) => e.type) } : null,
    };
  }

  /** EP-023: a member of the organization submits (or resubmits) it with evidence. One open case at a time. */
  async submit(auth: AuthContext, orgId: string, body: z.infer<typeof VerificationSubmitSchema>, ip?: string) {
    const [org] = await this.db.select().from(organizations).where(eq(organizations.id, orgId));
    if (!org) throw new NotFoundException('Organization not found');
    if (!(await this.isMember(auth.userId, orgId))) throw new ForbiddenException('Only members of this organization can submit it');
    if (org.status === 'verified') throw new UnprocessableEntityException('This organization is already verified');
    const open = await this.db.select().from(verificationCases).where(and(eq(verificationCases.subjectId, orgId), inArray(verificationCases.status, OPEN)));
    if (open.length) throw new UnprocessableEntityException('A verification case is already waiting for review');
    const subjectType = org.type === 'seller_business' ? 'seller' : 'organization';
    const row = await this.db.transaction(async (tx) => {
      const [c] = await tx.insert(verificationCases).values({ orgId, subjectType, subjectId: orgId, level: body.level, status: 'pending', reason: null }).returning();
      await tx.insert(verificationEvidence).values(body.evidence.map((e) => ({ orgId, caseId: c.id, evidenceType: e.evidenceType, scanStatus: 'pending' as const })));
      await tx.update(organizations).set({ status: 'submitted' }).where(eq(organizations.id, orgId));
      return c;
    });
    await this.policy.log(auth, 'verification.submitted', 'organization', orgId, { caseId: row.id, level: body.level, evidence: body.evidence }, ip);
    return { id: row.id, status: row.status, subjectType, orgId };
  }

  /** EP-027: queue for operations, oldest first. */
  async queue(status?: string) {
    const rows = await this.db
      .select({ id: verificationCases.id, status: verificationCases.status, subjectType: verificationCases.subjectType, level: verificationCases.level, createdAt: verificationCases.createdAt, reason: verificationCases.reason, orgId: organizations.id, orgName: organizations.legalName, orgType: organizations.type })
      .from(verificationCases)
      .innerJoin(organizations, eq(organizations.id, verificationCases.subjectId))
      .where(status ? eq(verificationCases.status, status) : inArray(verificationCases.status, OPEN))
      .orderBy(asc(verificationCases.createdAt));
    const evidence = rows.length ? await this.db.select().from(verificationEvidence).where(inArray(verificationEvidence.caseId, rows.map((r) => r.id))) : [];
    return { items: rows.map((r) => ({ ...r, evidence: evidence.filter((e) => e.caseId === r.id).map((e) => ({ type: e.evidenceType, scanStatus: e.scanStatus })) })) };
  }

  /** EP-028: approve / reject / ask for resubmission. The reviewer can never be a member of the organization. */
  async decide(auth: AuthContext, caseId: string, body: z.infer<typeof VerificationDecisionSchema>, ip?: string) {
    const [c] = await this.db.select().from(verificationCases).where(eq(verificationCases.id, caseId));
    if (!c) throw new NotFoundException('Verification case not found');
    if (!OPEN.includes(c.status ?? '')) throw new UnprocessableEntityException('This case is already decided');
    if (c.subjectId && (await this.isMember(auth.userId, c.subjectId))) {
      await this.policy.log(auth, 'verification.decision_refused', 'organization', c.subjectId, { reason: 'reviewer is a member' }, ip, 'denied');
      throw new ForbiddenException('You cannot review your own organization');
    }
    const status = body.decision === 'approve' ? 'approved' : body.decision === 'reject' ? 'rejected' : 'resubmission';
    const orgStatus = body.decision === 'approve' ? 'verified' : body.decision === 'reject' ? 'rejected' : 'draft';
    await this.db.transaction(async (tx) => {
      await tx.update(verificationCases).set({ status, reviewerId: auth.userId, reason: body.reason ?? null, decidedAt: new Date() }).where(eq(verificationCases.id, caseId));
      await tx.update(organizations).set({ status: orgStatus, verifiedAt: body.decision === 'approve' ? new Date() : null }).where(eq(organizations.id, c.subjectId!));
    });
    await this.policy.log(auth, `verification.${status}`, 'organization', c.subjectId, { caseId, reason: body.reason }, ip);
    return { id: caseId, status, orgStatus };
  }
}

@ApiTags('organizations: verification')
@Controller()
@UseGuards(AuthGuard)
export class VerificationController {
  constructor(private readonly svc: VerificationService) {}

  @Post('organizations')
  @ApiOperation({ summary: 'Create a seller business, corporate buyer or SME organization profile (EP-020, FR-ORG-001/002)' })
  @ApiBody({ schema: openapi(CreateOrganizationSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateOrganizationSchema)) body: z.infer<typeof CreateOrganizationSchema>) {
    return this.svc.create(req.auth, body, req.ip);
  }

  @Get('organizations/:orgId')
  @ApiOperation({ summary: 'Organization profile and latest verification case (EP-021, FR-ORG-001/007)' })
  view(@Req() req: AuthedRequest, @Param('orgId', new ParseUUIDPipe()) orgId: string) {
    return this.svc.view(req.auth, orgId);
  }

  @Post('organizations/:orgId/verification')
  @ApiOperation({ summary: 'Submit / resubmit an organization or seller business for verification (EP-023, FR-ORG-004)' })
  @ApiBody({ schema: openapi(VerificationSubmitSchema) })
  submit(@Req() req: AuthedRequest, @Param('orgId', new ParseUUIDPipe()) orgId: string, @Body(new ZodPipe(VerificationSubmitSchema)) body: z.infer<typeof VerificationSubmitSchema>) {
    return this.svc.submit(req.auth, orgId, body, req.ip);
  }

  @Get('ops/verification-cases')
  @RequireRoles('OPS', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Verification queue (EP-027, FR-ADM-003); open cases unless ?status= is given' })
  queue(@Query('status') status?: string) {
    return this.svc.queue(status);
  }

  @Post('ops/verification-cases/:id/decision')
  @HttpCode(200)
  @RequireRoles('OPS')
  @ApiOperation({ summary: 'Approve / reject / ask for resubmission (EP-028, FR-ORG-005, BR-003); reason required except approve' })
  @ApiBody({ schema: openapi(VerificationDecisionSchema) })
  decide(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(VerificationDecisionSchema)) body: z.infer<typeof VerificationDecisionSchema>) {
    return this.svc.decide(req.auth, id, body, req.ip);
  }
}

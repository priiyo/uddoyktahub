import { Body, Controller, ForbiddenException, Get, Inject, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActionTaskUpdateSchema, EntProfileRequestSchema, MilestoneRequestSchema, PortfolioItemRequestSchema } from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  actionPlans,
  actionTasks,
  businessCanvases,
  businessWorkspaces,
  cohorts,
  costWorksheets,
  enrolments,
  entrepreneurProfiles,
  launchTasks,
  lessonProgress,
  listings,
  milestoneEvents,
  offers,
  organizations,
  portfolioItems,
  readinessAssessments,
  roleAssignments,
  roles,
} from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';
import { lessonIds } from '../lms/structure.js';

/**
 * FR-ENT-003 readiness criteria. The SRS asks for "configurable criteria" but does not give them: these weights are a
 * WORKING ASSUMPTION (same as the web prototype, apps/web/src/services/ent.ts) until the criteria are approved.
 * Every criterion is computed from the person's own records, so the score cannot be self-declared.
 */
export const READINESS_CRITERIA_VERSION = 'v1-working-assumption';
const CRITERIA = [
  { key: 'profile', weight: 10, task: 'Finish your onboarding profile' },
  { key: 'course', weight: 15, task: 'Complete at least 60% of a course' },
  { key: 'canvas', weight: 15, task: 'Fill in your business model canvas' },
  { key: 'pricing', weight: 10, task: 'Work out your price in a cost worksheet' },
  { key: 'plan', weight: 15, task: 'Plan your launch tasks' },
  { key: 'documents', weight: 10, task: 'Get your business verified' },
  { key: 'offer', weight: 10, task: 'Get an offer approved by your mentor' },
  { key: 'listing', weight: 15, task: 'Publish a marketplace listing' },
] as const;
const band = (score: number) => (score >= 70 ? 'ready' : score >= 40 ? 'developing' : 'starter');

/** Entrepreneur onboarding, readiness, action plan, portfolio and milestones (EP-029..036). */
@Injectable()
export class EntService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  private log(auth: AuthContext, action: string, subjectId: string | null, after: unknown, ip?: string) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: auth.activeOrgId, action, subjectType: 'entrepreneur_profile', subjectId, outcome: 'success', after, ip });
  }

  async profileFor(userId: string) {
    const [p] = await this.db.select().from(entrepreneurProfiles).where(eq(entrepreneurProfiles.userId, userId));
    return p ?? null;
  }
  private async mustProfile(userId: string) {
    const p = await this.profileFor(userId);
    if (!p) throw new NotFoundException('Start onboarding first');
    return p;
  }

  /** EP-029 */
  async get(auth: AuthContext) {
    const p = await this.profileFor(auth.userId);
    if (!p) return { state: 'not_started' };
    const [latest] = await this.db.select().from(readinessAssessments).where(eq(readinessAssessments.profileId, p.id)).orderBy(desc(readinessAssessments.createdAt)).limit(1);
    return { ...this.view(p), readiness: latest ? { score: Number(latest.score), band: latest.band, at: latest.createdAt, criteriaVersion: latest.criteriaVersion } : null };
  }
  private view(p: typeof entrepreneurProfiles.$inferSelect) {
    return { id: p.id, state: p.onboardingState, district: p.district, skills: p.skills ?? [], experienceYears: p.experienceYears, interests: p.interests ?? [], pathways: p.pathways ?? [], draft: p.draft ?? {} };
  }

  /** EP-030: save a step (draft) or finish onboarding (FR-ENT-001/002/005). */
  async save(auth: AuthContext, body: z.infer<typeof EntProfileRequestSchema>, ip?: string) {
    const values = {
      district: body.district,
      skills: body.skills,
      experienceYears: body.experienceYears,
      interests: body.interests,
      pathways: body.pathways,
      draft: body.draft,
      ...(body.complete ? { onboardingState: 'completed' as const } : {}),
    };
    const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined));
    const [row] = await this.db
      .insert(entrepreneurProfiles)
      .values({ userId: auth.userId, onboardingState: 'draft', ...clean })
      .onConflictDoUpdate({ target: entrepreneurProfiles.userId, set: clean })
      .returning();
    await this.log(auth, body.complete ? 'onboarding.completed' : 'onboarding.saved', row.id, { complete: body.complete }, ip);
    return this.view(row);
  }

  /** Each criterion from the person's own records. */
  private async evidence(userId: string, p: typeof entrepreneurProfiles.$inferSelect) {
    const ws = await this.db.select({ id: businessWorkspaces.id }).from(businessWorkspaces).where(eq(businessWorkspaces.ownerUserId, userId));
    const wsIds = ws.map((w) => w.id);
    const any = async (q: Promise<{ n: number }[]>) => ((await q)[0]?.n ?? 0) > 0;
    const canvasDone = wsIds.length
      ? (await this.db.select({ f: businessCanvases.fields }).from(businessCanvases).where(inArray(businessCanvases.workspaceId, wsIds))).some((c) => Object.values((c.f as Record<string, string>) ?? {}).filter((v) => v?.trim()).length >= 6)
      : false;
    let coursePct = 0;
    const ens = await this.db.select({ e: enrolments, versionId: cohorts.courseVersionId }).from(enrolments).innerJoin(cohorts, eq(cohorts.id, enrolments.cohortId)).where(eq(enrolments.userId, userId));
    for (const { e, versionId } of ens) {
      if (e.status === 'completed') coursePct = 100;
      else if (e.status === 'enrolled' && versionId) {
        const total = (await lessonIds(this.db, versionId)).length;
        const [{ n }] = await this.db.select({ n: count() }).from(lessonProgress).where(eq(lessonProgress.enrolmentId, e.id));
        if (total) coursePct = Math.max(coursePct, Math.round((n / total) * 100));
      }
    }
    const verifiedOrg = (
      await this.db
        .select({ status: organizations.status })
        .from(roleAssignments)
        .innerJoin(organizations, eq(organizations.id, roleAssignments.orgId))
        .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
        .where(and(eq(roleAssignments.userId, userId), inArray(roles.code, ['SEL', 'SME'])))
    ).some((o) => o.status === 'verified');
    return {
      profile: p.onboardingState === 'completed',
      course: coursePct >= 60,
      canvas: canvasDone,
      pricing: wsIds.length ? await any(this.db.select({ n: count() }).from(costWorksheets).where(inArray(costWorksheets.workspaceId, wsIds))) : false,
      plan: wsIds.length ? ((await this.db.select({ n: count() }).from(launchTasks).where(inArray(launchTasks.workspaceId, wsIds)))[0]?.n ?? 0) >= 3 : false,
      documents: verifiedOrg,
      offer: wsIds.length ? await any(this.db.select({ n: count() }).from(offers).where(and(inArray(offers.workspaceId, wsIds), eq(offers.status, 'approved')))) : false,
      listing: await any(this.db.select({ n: count() }).from(listings).where(and(eq(listings.sellerUserId, userId), eq(listings.status, 'published')))),
      coursePct,
    };
  }

  /** EP-031 (FR-ENT-003/004): score, band and an action plan with one task for each criterion not yet met. */
  async assess(auth: AuthContext, ip?: string) {
    const p = await this.mustProfile(auth.userId);
    const ev = await this.evidence(auth.userId, p);
    const met = Object.fromEntries(CRITERIA.map((c) => [c.key, ev[c.key]]));
    const score = CRITERIA.reduce((a, c) => a + (met[c.key] ? c.weight : 0), 0);
    const result = await this.db.transaction(async (tx) => {
      const [a] = await tx.insert(readinessAssessments).values({ profileId: p.id, criteriaVersion: READINESS_CRITERIA_VERSION, answers: { met, coursePct: ev.coursePct }, score: String(score), band: band(score) }).returning();
      const [plan] = await tx.insert(actionPlans).values({ profileId: p.id, assessmentId: a.id }).returning();
      const due = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
      const todo = CRITERIA.filter((c) => !met[c.key]);
      if (todo.length) await tx.insert(actionTasks).values(todo.map((c, i) => ({ planId: plan.id, title: c.task, dueDate: due(7 * (i + 1)), state: 'todo' as const })));
      return { a, plan };
    });
    await this.log(auth, 'readiness.assessed', p.id, { score, met }, ip);
    return { id: result.a.id, score, band: band(score), criteriaVersion: READINESS_CRITERIA_VERSION, criteria: CRITERIA.map((c) => ({ key: c.key, weight: c.weight, met: met[c.key] })), planId: result.plan.id, note: 'Criteria and weights are a working assumption until approved.' };
  }

  /** Current action plan (the latest). */
  async plan(auth: AuthContext) {
    const p = await this.mustProfile(auth.userId);
    const [plan] = await this.db.select().from(actionPlans).where(eq(actionPlans.profileId, p.id)).orderBy(desc(actionPlans.createdAt)).limit(1);
    if (!plan) return { planId: null, tasks: [] };
    const tasks = await this.db.select().from(actionTasks).where(eq(actionTasks.planId, plan.id)).orderBy(asc(actionTasks.dueDate));
    return { planId: plan.id, tasks: tasks.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, state: t.state })) };
  }

  /** EP-032 */
  async updateTask(auth: AuthContext, id: string, body: z.infer<typeof ActionTaskUpdateSchema>, ip?: string) {
    const p = await this.mustProfile(auth.userId);
    const [t] = await this.db.select({ t: actionTasks, profileId: actionPlans.profileId }).from(actionTasks).innerJoin(actionPlans, eq(actionPlans.id, actionTasks.planId)).where(eq(actionTasks.id, id));
    if (!t || t.profileId !== p.id) throw new NotFoundException('Task not found');
    const [row] = await this.db.update(actionTasks).set({ state: body.state }).where(eq(actionTasks.id, id)).returning();
    await this.log(auth, 'action_task.updated', p.id, { taskId: id, state: body.state }, ip);
    return { id: row.id, title: row.title, dueDate: row.dueDate, state: row.state };
  }

  /** EP-033 / EP-034 */
  async portfolio(auth: AuthContext) {
    const p = await this.mustProfile(auth.userId);
    const rows = await this.db.select().from(portfolioItems).where(eq(portfolioItems.profileId, p.id)).orderBy(desc(portfolioItems.createdAt));
    return { items: rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, visibility: r.visibility, at: r.createdAt })) };
  }
  async addPortfolio(auth: AuthContext, body: z.infer<typeof PortfolioItemRequestSchema>, ip?: string) {
    const p = await this.mustProfile(auth.userId);
    const [row] = await this.db.insert(portfolioItems).values({ profileId: p.id, ...body }).returning();
    await this.log(auth, 'portfolio.added', p.id, body, ip);
    return { id: row.id, kind: row.kind, title: row.title, visibility: row.visibility };
  }

  /** EP-035 / EP-036 (FR-ENT-007): revenue milestones are only created from verified payments (see payments callback). */
  async milestones(auth: AuthContext) {
    const p = await this.mustProfile(auth.userId);
    const rows = await this.db.select().from(milestoneEvents).where(eq(milestoneEvents.profileId, p.id)).orderBy(asc(milestoneEvents.createdAt));
    return { items: rows.map((r) => ({ id: r.id, kind: r.kind, evidenceRef: r.evidenceRef, orderId: r.orderId, verified: !!r.verifiedAt, at: r.createdAt })) };
  }
  async addMilestone(auth: AuthContext, body: z.infer<typeof MilestoneRequestSchema>, ip?: string) {
    const p = await this.mustProfile(auth.userId);
    if (body.kind === 'first_listing') {
      const [{ n }] = await this.db.select({ n: count() }).from(listings).where(and(eq(listings.sellerUserId, auth.userId), eq(listings.status, 'published')));
      if (!n) throw new ForbiddenException('First listing is recorded once you have a published listing');
    }
    const [row] = await this.db.insert(milestoneEvents).values({ profileId: p.id, kind: body.kind, evidenceRef: body.evidenceRef, verifiedAt: body.kind === 'first_listing' ? new Date() : null }).returning();
    await this.log(auth, 'milestone.recorded', p.id, body, ip);
    return { id: row.id, kind: row.kind, verified: !!row.verifiedAt };
  }
}

@ApiTags('entrepreneur')
@Controller('me')
@UseGuards(AuthGuard)
@RequireRoles('ENT')
export class EntController {
  constructor(private readonly svc: EntService) {}

  @Get('entrepreneur-profile')
  @ApiOperation({ summary: 'Onboarding profile, draft and latest readiness (EP-029, FR-ENT-001/005)' })
  get(@Req() req: AuthedRequest) {
    return this.svc.get(req.auth);
  }

  @Put('entrepreneur-profile')
  @ApiOperation({ summary: 'Save onboarding answers or finish onboarding (EP-030, FR-ENT-001/002/005)' })
  @ApiBody({ schema: openapi(EntProfileRequestSchema) })
  save(@Req() req: AuthedRequest, @Body(new ZodPipe(EntProfileRequestSchema)) body: z.infer<typeof EntProfileRequestSchema>) {
    return this.svc.save(req.auth, body, req.ip);
  }

  @Post('readiness-assessments')
  @ApiOperation({ summary: 'Readiness score from your own records + action plan (EP-031, FR-ENT-003/004); criteria = working assumption' })
  assess(@Req() req: AuthedRequest) {
    return this.svc.assess(req.auth, req.ip);
  }

  @Get('action-plan')
  @ApiOperation({ summary: 'Latest action plan and its tasks (FR-ENT-004)' })
  plan(@Req() req: AuthedRequest) {
    return this.svc.plan(req.auth);
  }

  @Patch('action-tasks/:id')
  @ApiOperation({ summary: 'Update a task state (EP-032)' })
  @ApiBody({ schema: openapi(ActionTaskUpdateSchema) })
  task(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ActionTaskUpdateSchema)) body: z.infer<typeof ActionTaskUpdateSchema>) {
    return this.svc.updateTask(req.auth, id, body, req.ip);
  }

  @Get('portfolio')
  @ApiOperation({ summary: 'Portfolio items (EP-033, FR-ENT-006)' })
  portfolio(@Req() req: AuthedRequest) {
    return this.svc.portfolio(req.auth);
  }

  @Post('portfolio')
  @ApiOperation({ summary: 'Add a portfolio item (EP-034); file upload comes with file storage' })
  @ApiBody({ schema: openapi(PortfolioItemRequestSchema) })
  addPortfolio(@Req() req: AuthedRequest, @Body(new ZodPipe(PortfolioItemRequestSchema)) body: z.infer<typeof PortfolioItemRequestSchema>) {
    return this.svc.addPortfolio(req.auth, body, req.ip);
  }

  @Get('milestones')
  @ApiOperation({ summary: 'Launch and revenue milestones (EP-035, FR-ENT-007)' })
  milestones(@Req() req: AuthedRequest) {
    return this.svc.milestones(req.auth);
  }

  @Post('milestones')
  @ApiOperation({ summary: 'Record a launch milestone; revenue milestones come only from verified payments (EP-036)' })
  @ApiBody({ schema: openapi(MilestoneRequestSchema) })
  addMilestone(@Req() req: AuthedRequest, @Body(new ZodPipe(MilestoneRequestSchema)) body: z.infer<typeof MilestoneRequestSchema>) {
    return this.svc.addMilestone(req.auth, body, req.ip);
  }
}

@Module({ imports: [IamModule], controllers: [EntController], providers: [EntService], exports: [EntService] })
export class EntModule {}

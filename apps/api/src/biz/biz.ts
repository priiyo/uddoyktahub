import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CanvasRequestSchema,
  CreateWorkspaceRequestSchema,
  LaunchTaskRequestSchema,
  LaunchTaskUpdateSchema,
  MentorCommentRequestSchema,
  OfferRequestSchema,
  OfferReviewSchema,
  PersonaRequestSchema,
  PublishRequestSchema,
  SME_QUESTIONS,
  SmeReadinessRequestSchema,
  WorksheetRequestSchema,
} from '@uddoyktahub/contracts';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  businessCanvases,
  businessWorkspaces,
  contentTemplates,
  costWorksheets,
  launchTasks,
  mentorComments,
  mentorProfiles,
  mentorshipSessions,
  offers,
  personas,
  smeReadinessChecks,
  users,
} from '../db/schema/index.js';
import { NotifyService } from '../com/notify.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';

/** A mentor sees a workspace once they have a confirmed or completed session with its owner (working assumption, FR-BIZ-010). */
const MENTOR_LINK = ['confirmed', 'completed'];
const num = (v: string | null) => (v === null ? null : Number(v));

/** Business Studio (SRS §4.5, FR-BIZ-001..011; EP-057..069 except EP-065 documents, which wait for file storage). */
@Injectable()
export class BizService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  private log(auth: AuthContext, action: string, subjectId: string | null, after: unknown, ip?: string) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: auth.activeOrgId, action, subjectType: 'workspace', subjectId, outcome: 'success', after, ip });
  }

  /** Owner can edit; a linked mentor (TRN) can read and comment; admins / auditors can read. */
  private async access(auth: AuthContext, id: string, need: 'read' | 'edit' | 'mentor') {
    const [w] = await this.db.select().from(businessWorkspaces).where(eq(businessWorkspaces.id, id));
    if (!w) throw new NotFoundException('Workspace not found');
    if (w.ownerUserId === auth.userId && need !== 'mentor') return w;
    if (need !== 'edit' && auth.activeRole === 'TRN') {
      const linked = await this.db
        .select({ id: mentorshipSessions.id })
        .from(mentorshipSessions)
        .innerJoin(mentorProfiles, eq(mentorProfiles.id, mentorshipSessions.mentorId))
        .where(and(eq(mentorProfiles.userId, auth.userId), eq(mentorshipSessions.menteeUserId, w.ownerUserId!), inArray(mentorshipSessions.status, MENTOR_LINK)));
      if (linked.length) return w;
    }
    if (need === 'read' && ['ADM', 'AUD'].includes(auth.activeRole ?? '')) return w;
    throw new ForbiddenException(need === 'mentor' ? 'Only a mentor linked to this entrepreneur can do this' : 'Not your workspace');
  }

  /** EP-058: one workspace per owner and organization context. */
  async create(auth: AuthContext, body: z.infer<typeof CreateWorkspaceRequestSchema>, ip?: string) {
    const mine = await this.db.select().from(businessWorkspaces).where(eq(businessWorkspaces.ownerUserId, auth.userId));
    if (mine.some((w) => (w.orgId ?? null) === (auth.activeOrgId ?? null))) throw new ConflictException('You already have a workspace for this business');
    const [row] = await this.db.insert(businessWorkspaces).values({ orgId: auth.activeOrgId, ownerUserId: auth.userId, name: body.name, stage: body.stage, isPublic: false }).returning();
    await this.log(auth, 'workspace.created', row.id, body, ip);
    return this.overview(auth, row.id);
  }

  async mine(auth: AuthContext) {
    const rows = await this.db.select().from(businessWorkspaces).where(eq(businessWorkspaces.ownerUserId, auth.userId)).orderBy(asc(businessWorkspaces.createdAt));
    return { items: rows.map((w) => ({ id: w.id, name: w.name, stage: w.stage, isPublic: w.isPublic, publicSlug: w.publicSlug })) };
  }

  /** EP-057: everything in the workspace in one call. */
  async overview(auth: AuthContext, id: string) {
    const w = await this.access(auth, id, 'read');
    const [canvas] = await this.db.select().from(businessCanvases).where(eq(businessCanvases.workspaceId, id)).orderBy(desc(businessCanvases.version)).limit(1);
    const [ps, os, ws, ts, cs] = await Promise.all([
      this.db.select().from(personas).where(eq(personas.workspaceId, id)).orderBy(asc(personas.createdAt)),
      this.db.select().from(offers).where(eq(offers.workspaceId, id)).orderBy(desc(offers.createdAt)),
      this.db.select().from(costWorksheets).where(eq(costWorksheets.workspaceId, id)),
      this.db.select().from(launchTasks).where(eq(launchTasks.workspaceId, id)).orderBy(asc(launchTasks.dueDate)),
      this.db.select({ c: mentorComments, mentor: users.displayName }).from(mentorComments).leftJoin(users, eq(users.id, mentorComments.mentorId)).where(eq(mentorComments.workspaceId, id)).orderBy(desc(mentorComments.createdAt)),
    ]);
    return {
      id: w.id,
      name: w.name,
      stage: w.stage,
      ownerUserId: w.ownerUserId,
      isPublic: w.isPublic,
      publicSlug: w.publicSlug,
      canvas: canvas ? { version: canvas.version, fields: canvas.fields, at: canvas.createdAt } : null,
      personas: ps.map((p) => ({ id: p.id, name: p.name, fields: p.fields })),
      offers: os.map((o) => this.offerView(o)),
      worksheets: ws.map((x) => ({ id: x.id, offerId: x.offerId, revenue: num(x.revenue), directCost: num(x.directCost), overhead: num(x.overhead), margin: num(x.margin) })),
      launchTasks: ts.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, state: t.state, milestone: t.milestone })),
      mentorComments: cs.map(({ c, mentor }) => ({ id: c.id, mentor, targetType: c.targetType, targetId: c.targetId, body: c.body, actionItems: c.actionItems, at: c.createdAt })),
    };
  }

  /** EP-059: every save is a new canvas version (history kept). */
  async canvas(auth: AuthContext, id: string, body: z.infer<typeof CanvasRequestSchema>, ip?: string) {
    await this.access(auth, id, 'edit');
    const [last] = await this.db.select({ v: businessCanvases.version }).from(businessCanvases).where(eq(businessCanvases.workspaceId, id)).orderBy(desc(businessCanvases.version)).limit(1);
    const version = (last?.v ?? 0) + 1;
    await this.db.insert(businessCanvases).values({ workspaceId: id, version, fields: body.fields });
    await this.log(auth, 'canvas.saved', id, { version }, ip);
    return { version, fields: body.fields };
  }

  /** EP-060: create or update a persona (the client picks the id for a new one). */
  async persona(auth: AuthContext, id: string, pid: string, body: z.infer<typeof PersonaRequestSchema>, ip?: string) {
    await this.access(auth, id, 'edit');
    const [existing] = await this.db.select().from(personas).where(eq(personas.id, pid));
    if (existing && existing.workspaceId !== id) throw new ForbiddenException('That persona belongs to another workspace');
    const [row] = existing
      ? await this.db.update(personas).set({ name: body.name, fields: body.fields }).where(eq(personas.id, pid)).returning()
      : await this.db.insert(personas).values({ id: pid, workspaceId: id, name: body.name, fields: body.fields }).returning();
    await this.log(auth, 'persona.saved', id, { personaId: pid }, ip);
    return { id: row.id, name: row.name, fields: row.fields };
  }

  private offerView(o: typeof offers.$inferSelect) {
    return { id: o.id, name: o.name, description: o.description, scope: o.scope, deliverables: o.deliverables ?? [], priceBdt: num(o.priceBdt), leadTimeDays: o.leadTimeDays, terms: o.terms, aiAssisted: o.aiAssisted, status: o.status };
  }

  /** EP-061 */
  async createOffer(auth: AuthContext, id: string, body: z.infer<typeof OfferRequestSchema>, ip?: string) {
    await this.access(auth, id, 'edit');
    const [row] = await this.db.insert(offers).values({ workspaceId: id, ...body, priceBdt: body.priceBdt.toFixed(2), status: 'draft' }).returning();
    await this.log(auth, 'offer.created', id, { offerId: row.id }, ip);
    return this.offerView(row);
  }

  private async offer(id: string) {
    const [o] = await this.db.select().from(offers).where(eq(offers.id, id));
    if (!o) throw new NotFoundException('Offer not found');
    return o;
  }

  /** Edit a draft or returned offer. */
  async updateOffer(auth: AuthContext, offerId: string, body: z.infer<typeof OfferRequestSchema>, ip?: string) {
    const o = await this.offer(offerId);
    await this.access(auth, o.workspaceId!, 'edit');
    if (!['draft', 'returned'].includes(o.status ?? '')) throw new UnprocessableEntityException('Only a draft or returned offer can be edited');
    const [row] = await this.db.update(offers).set({ ...body, priceBdt: body.priceBdt.toFixed(2), status: 'draft' }).where(eq(offers.id, offerId)).returning();
    await this.log(auth, 'offer.updated', o.workspaceId, { offerId }, ip);
    return this.offerView(row);
  }

  /** EP-062 */
  async submitOffer(auth: AuthContext, offerId: string, ip?: string) {
    const o = await this.offer(offerId);
    await this.access(auth, o.workspaceId!, 'edit');
    if (!['draft', 'returned'].includes(o.status ?? '')) throw new UnprocessableEntityException(`A ${o.status} offer cannot be submitted`);
    if (!o.description || o.priceBdt === null || o.leadTimeDays === null) throw new UnprocessableEntityException('Fill in the description, price and lead time first');
    const [row] = await this.db.update(offers).set({ status: 'submitted' }).where(eq(offers.id, offerId)).returning();
    await this.log(auth, 'offer.submitted', o.workspaceId, { offerId }, ip);
    return this.offerView(row);
  }

  /** The linked mentor approves or returns a submitted offer, with a note (recorded as a mentor comment). */
  async reviewOffer(auth: AuthContext, offerId: string, body: z.infer<typeof OfferReviewSchema>, ip?: string) {
    const o = await this.offer(offerId);
    await this.access(auth, o.workspaceId!, 'mentor');
    if (o.status !== 'submitted') throw new UnprocessableEntityException('Only a submitted offer can be reviewed');
    const status = body.decision === 'approve' ? 'approved' : 'returned';
    const [row] = await this.db.transaction(async (tx) => {
      await tx.insert(mentorComments).values({ workspaceId: o.workspaceId, targetType: 'offer', targetId: offerId, mentorId: auth.userId, body: body.note, actionItems: [] });
      return tx.update(offers).set({ status }).where(eq(offers.id, offerId)).returning();
    });
    const [ws] = await this.db.select({ owner: businessWorkspaces.ownerUserId }).from(businessWorkspaces).where(eq(businessWorkspaces.id, o.workspaceId!));
    await this.notify.send([ws?.owner], `offer.${status}`, { offerId, note: body.note });
    await this.log(auth, `offer.${status}`, o.workspaceId, { offerId, note: body.note }, ip);
    return this.offerView(row);
  }

  /** EP-063: margin is computed by the database (revenue - direct cost - overhead). */
  async worksheet(auth: AuthContext, id: string, wid: string, body: z.infer<typeof WorksheetRequestSchema>, ip?: string) {
    await this.access(auth, id, 'edit');
    if (body.offerId) {
      const o = await this.offer(body.offerId);
      if (o.workspaceId !== id) throw new UnprocessableEntityException('That offer is in another workspace');
    }
    const values = { offerId: body.offerId ?? null, revenue: String(body.revenue), directCost: String(body.directCost), overhead: String(body.overhead) };
    const [existing] = await this.db.select().from(costWorksheets).where(eq(costWorksheets.id, wid));
    if (existing && existing.workspaceId !== id) throw new ForbiddenException('That worksheet belongs to another workspace');
    const [row] = existing ? await this.db.update(costWorksheets).set(values).where(eq(costWorksheets.id, wid)).returning() : await this.db.insert(costWorksheets).values({ id: wid, workspaceId: id, ...values }).returning();
    await this.log(auth, 'worksheet.saved', id, { worksheetId: wid }, ip);
    return { id: row.id, offerId: row.offerId, revenue: num(row.revenue), directCost: num(row.directCost), overhead: num(row.overhead), margin: num(row.margin) };
  }

  /** EP-064 */
  async templates(kind?: string, locale?: string) {
    const rows = await this.db
      .select()
      .from(contentTemplates)
      .where(and(kind ? eq(contentTemplates.kind, kind) : undefined, locale ? eq(contentTemplates.locale, locale) : undefined))
      .orderBy(asc(contentTemplates.kind), desc(contentTemplates.version));
    return { items: rows.map((t) => ({ id: t.id, kind: t.kind, locale: t.locale, title: t.title, body: t.body, version: t.version })) };
  }

  /** EP-066 (+ create) */
  async addTask(auth: AuthContext, id: string, body: z.infer<typeof LaunchTaskRequestSchema>, ip?: string) {
    await this.access(auth, id, 'edit');
    const [row] = await this.db.insert(launchTasks).values({ workspaceId: id, title: body.title, dueDate: body.dueDate ?? null, milestone: body.milestone, state: 'todo' }).returning();
    await this.log(auth, 'launch_task.created', id, { taskId: row.id }, ip);
    return { id: row.id, title: row.title, dueDate: row.dueDate, state: row.state, milestone: row.milestone };
  }
  async updateTask(auth: AuthContext, taskId: string, body: z.infer<typeof LaunchTaskUpdateSchema>, ip?: string) {
    const [t] = await this.db.select().from(launchTasks).where(eq(launchTasks.id, taskId));
    if (!t) throw new NotFoundException('Task not found');
    await this.access(auth, t.workspaceId!, 'edit');
    const [row] = await this.db.update(launchTasks).set(Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined))).where(eq(launchTasks.id, taskId)).returning();
    await this.log(auth, 'launch_task.updated', t.workspaceId, { taskId, ...body }, ip);
    return { id: row.id, title: row.title, dueDate: row.dueDate, state: row.state, milestone: row.milestone };
  }

  /** EP-067 */
  async comment(auth: AuthContext, id: string, body: z.infer<typeof MentorCommentRequestSchema>, ip?: string) {
    await this.access(auth, id, 'mentor');
    const [row] = await this.db.insert(mentorComments).values({ workspaceId: id, targetType: body.targetType, targetId: body.targetId ?? null, mentorId: auth.userId, body: body.body, actionItems: body.actionItems }).returning();
    await this.log(auth, 'mentor_comment.created', id, { commentId: row.id }, ip);
    return { id: row.id, body: row.body, actionItems: row.actionItems };
  }

  /**
   * EP-068 (FR-BIZ-009): SME digital-readiness. Score = share of the maximum answer total; recommendations name the
   * weakest areas. Scoring and wording are a working assumption.
   */
  async smeCheck(auth: AuthContext, body: z.infer<typeof SmeReadinessRequestSchema>, ip?: string) {
    if (!auth.activeOrgId) throw new ForbiddenException('Switch to your business first');
    const answers = body.answers as Record<string, number>;
    const score = Math.round((SME_QUESTIONS.reduce((a, q) => a + answers[q], 0) / (SME_QUESTIONS.length * 4)) * 100);
    const weakest = [...SME_QUESTIONS].sort((a, b) => answers[a] - answers[b]).filter((q) => answers[q] < 3).slice(0, 3);
    const [row] = await this.db.insert(smeReadinessChecks).values({ orgId: auth.activeOrgId, answers, score: String(score), recommendedPackageIds: [] }).returning();
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: auth.activeOrgId, action: 'sme_readiness.checked', subjectType: 'organization', subjectId: auth.activeOrgId, outcome: 'success', after: { score }, ip });
    return { id: row.id, score, focusAreas: weakest, note: 'Scoring is a working assumption until approved.' };
  }

  /** EP-069 (FR-BIZ-011): publish needs an approved offer and the owner's consent. */
  async publish(auth: AuthContext, id: string, body: z.infer<typeof PublishRequestSchema>, ip?: string) {
    const w = await this.access(auth, id, 'edit');
    const approved = await this.db.select({ id: offers.id }).from(offers).where(and(eq(offers.workspaceId, id), eq(offers.status, 'approved')));
    if (!approved.length) throw new UnprocessableEntityException('Get at least one offer approved by your mentor before publishing');
    const [taken] = await this.db.select({ id: businessWorkspaces.id }).from(businessWorkspaces).where(eq(businessWorkspaces.publicSlug, body.slug));
    if (taken && taken.id !== id) throw new ConflictException('That address is taken');
    await this.db.update(businessWorkspaces).set({ isPublic: true, publicSlug: body.slug, publishedAt: w.publishedAt ?? new Date() }).where(eq(businessWorkspaces.id, id));
    await this.log(auth, 'workspace.published', id, { slug: body.slug, consent: true }, ip);
    return { id, isPublic: true, publicSlug: body.slug };
  }

  async unpublish(auth: AuthContext, id: string, ip?: string) {
    await this.access(auth, id, 'edit');
    await this.db.update(businessWorkspaces).set({ isPublic: false }).where(eq(businessWorkspaces.id, id));
    await this.log(auth, 'workspace.unpublished', id, {}, ip);
    return { id, isPublic: false };
  }

  /** Public profile: approved offers only; nothing private (canvas, worksheets, comments) is shown. */
  async publicProfile(slug: string) {
    const [w] = await this.db.select({ w: businessWorkspaces, owner: users.displayName }).from(businessWorkspaces).leftJoin(users, eq(users.id, businessWorkspaces.ownerUserId)).where(and(eq(businessWorkspaces.publicSlug, slug), eq(businessWorkspaces.isPublic, true)));
    if (!w) throw new NotFoundException('Profile not found');
    const os = await this.db.select().from(offers).where(and(eq(offers.workspaceId, w.w.id), eq(offers.status, 'approved')));
    return { name: w.w.name, owner: w.owner, stage: w.w.stage, publishedAt: w.w.publishedAt, offers: os.map((o) => ({ name: o.name, description: o.description, deliverables: o.deliverables ?? [], priceBdt: num(o.priceBdt), leadTimeDays: o.leadTimeDays })) };
  }

  /** Offers waiting for the calling mentor. */
  async mentorQueue(auth: AuthContext) {
    const mentees = await this.db.select({ id: mentorshipSessions.menteeUserId }).from(mentorshipSessions).innerJoin(mentorProfiles, eq(mentorProfiles.id, mentorshipSessions.mentorId)).where(and(eq(mentorProfiles.userId, auth.userId), inArray(mentorshipSessions.status, MENTOR_LINK)));
    const ids = [...new Set(mentees.map((m) => m.id!))];
    if (!ids.length) return { items: [] };
    const rows = await this.db
      .select({ o: offers, ws: businessWorkspaces.name, owner: users.displayName })
      .from(offers)
      .innerJoin(businessWorkspaces, eq(businessWorkspaces.id, offers.workspaceId))
      .leftJoin(users, eq(users.id, businessWorkspaces.ownerUserId))
      .where(and(inArray(businessWorkspaces.ownerUserId, ids), eq(offers.status, 'submitted')));
    return { items: rows.map(({ o, ws, owner }) => ({ ...this.offerView(o), workspaceId: o.workspaceId, workspace: ws, owner })) };
  }
}

@ApiTags('business studio')
@Controller()
export class BizController {
  constructor(private readonly svc: BizService) {}

  @Post('workspaces')
  @UseGuards(AuthGuard)
  @RequireRoles('ENT', 'SME')
  @ApiOperation({ summary: 'Create a business workspace (EP-058, FR-BIZ-001)' })
  @ApiBody({ schema: openapi(CreateWorkspaceRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateWorkspaceRequestSchema)) body: z.infer<typeof CreateWorkspaceRequestSchema>) {
    return this.svc.create(req.auth, body, req.ip);
  }

  @Get('me/workspaces')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'My workspaces' })
  mine(@Req() req: AuthedRequest) {
    return this.svc.mine(req.auth);
  }

  @Get('workspaces/:id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Workspace overview: canvas, personas, offers, worksheets, tasks, mentor comments (EP-057)' })
  overview(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.overview(req.auth, id);
  }

  @Put('workspaces/:id/canvas')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Save a new canvas version (EP-059, FR-BIZ-002)' })
  @ApiBody({ schema: openapi(CanvasRequestSchema) })
  canvas(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(CanvasRequestSchema)) body: z.infer<typeof CanvasRequestSchema>) {
    return this.svc.canvas(req.auth, id, body, req.ip);
  }

  @Put('workspaces/:id/personas/:pid')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Create or update a customer persona (EP-060, FR-BIZ-003)' })
  @ApiBody({ schema: openapi(PersonaRequestSchema) })
  persona(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Param('pid', new ParseUUIDPipe()) pid: string, @Body(new ZodPipe(PersonaRequestSchema)) body: z.infer<typeof PersonaRequestSchema>) {
    return this.svc.persona(req.auth, id, pid, body, req.ip);
  }

  @Post('workspaces/:id/offers')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Create an offer draft (EP-061, FR-BIZ-004)' })
  @ApiBody({ schema: openapi(OfferRequestSchema) })
  offer(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(OfferRequestSchema)) body: z.infer<typeof OfferRequestSchema>) {
    return this.svc.createOffer(req.auth, id, body, req.ip);
  }

  @Put('offers/:id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Edit a draft or returned offer' })
  @ApiBody({ schema: openapi(OfferRequestSchema) })
  editOffer(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(OfferRequestSchema)) body: z.infer<typeof OfferRequestSchema>) {
    return this.svc.updateOffer(req.auth, id, body, req.ip);
  }

  @Post('offers/:id/submit')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Submit an offer for mentor review (EP-062, FR-BIZ-004)' })
  submit(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.submitOffer(req.auth, id, req.ip);
  }

  @Post('offers/:id/review')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('TRN')
  @ApiOperation({ summary: 'Linked mentor approves or returns an offer with a note (FR-BIZ-004/010)' })
  @ApiBody({ schema: openapi(OfferReviewSchema) })
  review(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(OfferReviewSchema)) body: z.infer<typeof OfferReviewSchema>) {
    return this.svc.reviewOffer(req.auth, id, body, req.ip);
  }

  @Get('me/mentor-review-queue')
  @UseGuards(AuthGuard)
  @RequireRoles('TRN')
  @ApiOperation({ summary: "Offers from the mentor's mentees waiting for review" })
  queue(@Req() req: AuthedRequest) {
    return this.svc.mentorQueue(req.auth);
  }

  @Put('workspaces/:id/worksheets/:wid')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Save a pricing and cost worksheet; margin computed (EP-063, FR-BIZ-005)' })
  @ApiBody({ schema: openapi(WorksheetRequestSchema) })
  worksheet(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Param('wid', new ParseUUIDPipe()) wid: string, @Body(new ZodPipe(WorksheetRequestSchema)) body: z.infer<typeof WorksheetRequestSchema>) {
    return this.svc.worksheet(req.auth, id, wid, body, req.ip);
  }

  @Get('templates')
  @ApiOperation({ summary: 'Content templates by kind and locale (EP-064, FR-BIZ-006)' })
  templates(@Query('kind') kind?: string, @Query('locale') locale?: string) {
    return this.svc.templates(kind, locale);
  }

  @Post('workspaces/:id/launch-tasks')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Add a launch task (FR-BIZ-008)' })
  @ApiBody({ schema: openapi(LaunchTaskRequestSchema) })
  addTask(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(LaunchTaskRequestSchema)) body: z.infer<typeof LaunchTaskRequestSchema>) {
    return this.svc.addTask(req.auth, id, body, req.ip);
  }

  @Patch('launch-tasks/:id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Update a launch task (EP-066, FR-BIZ-008)' })
  @ApiBody({ schema: openapi(LaunchTaskUpdateSchema) })
  task(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(LaunchTaskUpdateSchema)) body: z.infer<typeof LaunchTaskUpdateSchema>) {
    return this.svc.updateTask(req.auth, id, body, req.ip);
  }

  @Post('workspaces/:id/mentor-comments')
  @UseGuards(AuthGuard)
  @RequireRoles('TRN')
  @ApiOperation({ summary: 'Mentor comment with action items (EP-067, FR-BIZ-010)' })
  @ApiBody({ schema: openapi(MentorCommentRequestSchema) })
  comment(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(MentorCommentRequestSchema)) body: z.infer<typeof MentorCommentRequestSchema>) {
    return this.svc.comment(req.auth, id, body, req.ip);
  }

  @Post('sme/readiness-checks')
  @UseGuards(AuthGuard)
  @RequireRoles('SME')
  @ApiOperation({ summary: 'SME digital-readiness check (EP-068, FR-BIZ-009); scoring = working assumption' })
  @ApiBody({ schema: openapi(SmeReadinessRequestSchema) })
  sme(@Req() req: AuthedRequest, @Body(new ZodPipe(SmeReadinessRequestSchema)) body: z.infer<typeof SmeReadinessRequestSchema>) {
    return this.svc.smeCheck(req.auth, body, req.ip);
  }

  @Post('workspaces/:id/publish')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Publish the profile with approved offers; owner consent required (EP-069, FR-BIZ-011)' })
  @ApiBody({ schema: openapi(PublishRequestSchema) })
  publish(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(PublishRequestSchema)) body: z.infer<typeof PublishRequestSchema>) {
    return this.svc.publish(req.auth, id, body, req.ip);
  }

  @Post('workspaces/:id/unpublish')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Take the public profile down' })
  unpublish(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.unpublish(req.auth, id, req.ip);
  }

  @Get('public/profiles/:slug')
  @ApiOperation({ summary: 'Public business profile: approved offers only' })
  profile(@Param('slug') slug: string) {
    return this.svc.publicProfile(slug);
  }
}

@Module({ imports: [IamModule], controllers: [BizController], providers: [BizService] })
export class BizModule {}

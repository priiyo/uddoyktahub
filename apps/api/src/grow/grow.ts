import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Inject, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Req, UnprocessableEntityException, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  INCUBATION_CRITERIA,
  IncubationApplyRequestSchema,
  IncubationDecisionSchema,
  IncubationScoreRequestSchema,
  MentorProfileRequestSchema,
  SessionActionSchema,
  SessionRequestSchema,
} from '@uddoyktahub/contracts';
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm';
import type { z } from 'zod';
import { NotifyService } from '../com/notify.js';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { businessWorkspaces, incubationApplications, mentorProfiles, mentorshipSessions, programmes, users } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';

/**
 * Mentorship and incubation. The SRS names both only in its appendices (App D/E, ERD p.44) with no FRs or rules
 * (AP-05 open), so every rule here is a WORKING ASSUMPTION, matching the web prototype: session request -> mentor
 * confirms or declines -> completes with a note; incubation apply -> programme's institution scores 5 weighted
 * criteria (1-5 each) -> shortlist / accept / reject with a note.
 */
export const GROW_NOTICE = 'Appendix feature: rules are working assumptions until AP-05 is decided';
type Session = typeof mentorshipSessions.$inferSelect;
type Application = typeof incubationApplications.$inferSelect;

const total = (scores: Record<string, number>) => Math.round(INCUBATION_CRITERIA.reduce((a, c) => a + (scores[c.id] / 5) * c.weight, 0));

@Injectable()
export class GrowService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  private log(auth: AuthContext, action: string, subjectType: string, subjectId: string | null, after: unknown, ip?: string, orgId?: string | null) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: orgId ?? auth.activeOrgId, action, subjectType, subjectId, outcome: 'success', after, ip });
  }

  // ---------- Mentors ----------

  async mentors() {
    const rows = await this.db
      .select({ m: mentorProfiles, name: users.displayName })
      .from(mentorProfiles)
      .innerJoin(users, eq(users.id, mentorProfiles.userId))
      .orderBy(desc(mentorProfiles.isVerified), asc(users.displayName));
    return { notice: GROW_NOTICE, items: rows.map(({ m, name }) => ({ userId: m.userId, name, expertise: m.expertise ?? [], bio: m.bio, isVerified: !!m.isVerified })) };
  }

  async saveMentorProfile(auth: AuthContext, body: z.infer<typeof MentorProfileRequestSchema>, ip?: string) {
    const [row] = await this.db
      .insert(mentorProfiles)
      .values({ userId: auth.userId, expertise: body.expertise, bio: body.bio, isVerified: false })
      .onConflictDoUpdate({ target: mentorProfiles.userId, set: { expertise: body.expertise, bio: body.bio } })
      .returning();
    await this.log(auth, 'mentor_profile.saved', 'mentor_profile', row.id, body, ip);
    return { userId: row.userId, expertise: row.expertise, bio: row.bio, isVerified: !!row.isVerified };
  }

  private async sessionView(s: Session) {
    const [m] = await this.db.select({ userId: mentorProfiles.userId, name: users.displayName }).from(mentorProfiles).innerJoin(users, eq(users.id, mentorProfiles.userId)).where(eq(mentorProfiles.id, s.mentorId!));
    const [mentee] = await this.db.select({ name: users.displayName }).from(users).where(eq(users.id, s.menteeUserId!));
    return { id: s.id, mentor: m ?? null, mentee: { userId: s.menteeUserId, name: mentee?.name ?? null }, topic: s.topic, scheduledAt: s.scheduledAt, mode: s.mode, status: s.status, notes: s.notes };
  }

  async requestSession(auth: AuthContext, body: z.infer<typeof SessionRequestSchema>, ip?: string) {
    const [m] = await this.db.select().from(mentorProfiles).where(eq(mentorProfiles.userId, body.mentorUserId));
    if (!m) throw new NotFoundException('Mentor not found');
    if (m.userId === auth.userId) throw new UnprocessableEntityException('You cannot book yourself');
    const at = new Date(body.scheduledAt);
    if (at.getTime() < Date.now() + 60 * 60_000) throw new UnprocessableEntityException('Pick a time at least one hour from now');
    const [s] = await this.db.insert(mentorshipSessions).values({ mentorId: m.id, menteeUserId: auth.userId, topic: body.topic, scheduledAt: at, mode: body.mode, status: 'requested' }).returning();
    await this.notify.send([m.userId], 'mentorship.requested', { sessionId: s.id, topic: s.topic, scheduledAt: at });
    await this.log(auth, 'mentorship.requested', 'mentorship_session', s.id, { mentorUserId: m.userId, scheduledAt: at, mode: body.mode }, ip);
    return this.sessionView(s);
  }

  /** My sessions as mentee and as mentor, the next upcoming first (Boss asked for the next session on top). */
  async mySessions(auth: AuthContext) {
    const [m] = await this.db.select({ id: mentorProfiles.id }).from(mentorProfiles).where(eq(mentorProfiles.userId, auth.userId));
    const rows = await this.db
      .select()
      .from(mentorshipSessions)
      .where(or(eq(mentorshipSessions.menteeUserId, auth.userId), m ? eq(mentorshipSessions.mentorId, m.id) : undefined))
      .orderBy(asc(mentorshipSessions.scheduledAt));
    const now = Date.now();
    const open = (s: Session) => ['requested', 'confirmed'].includes(s.status ?? '') && s.scheduledAt!.getTime() >= now;
    const sorted = [...rows.filter(open), ...rows.filter((s) => !open(s)).reverse()];
    return { notice: GROW_NOTICE, items: await Promise.all(sorted.map((s) => this.sessionView(s))) };
  }

  async actOnSession(auth: AuthContext, id: string, body: z.infer<typeof SessionActionSchema>, ip?: string) {
    const [s] = await this.db.select().from(mentorshipSessions).where(eq(mentorshipSessions.id, id));
    if (!s) throw new NotFoundException('Session not found');
    const [m] = await this.db.select().from(mentorProfiles).where(eq(mentorProfiles.id, s.mentorId!));
    const isMentor = m?.userId === auth.userId;
    const isMentee = s.menteeUserId === auth.userId;
    if (!isMentor && !isMentee) throw new NotFoundException('Session not found');
    const rules: Record<string, { from: string[]; who: boolean; to: string }> = {
      confirm: { from: ['requested'], who: isMentor, to: 'confirmed' },
      decline: { from: ['requested'], who: isMentor, to: 'declined' },
      complete: { from: ['confirmed'], who: isMentor, to: 'completed' },
      cancel: { from: ['requested', 'confirmed'], who: true, to: 'cancelled' },
    };
    const r = rules[body.action];
    if (!r.who) throw new ForbiddenException('Only the mentor can do this');
    if (!r.from.includes(s.status ?? '')) throw new UnprocessableEntityException(`A ${s.status} session cannot be ${r.to}`);
    const notes = body.note ? [s.notes, `${r.to}: ${body.note}`].filter(Boolean).join('\n') : s.notes;
    const [row] = await this.db.update(mentorshipSessions).set({ status: r.to, notes }).where(eq(mentorshipSessions.id, id)).returning();
    await this.notify.send([isMentor ? s.menteeUserId : m?.userId], `mentorship.${r.to}`, { sessionId: id, topic: s.topic });
    await this.log(auth, `mentorship.${r.to}`, 'mentorship_session', id, { note: body.note }, ip);
    return this.sessionView(row);
  }

  // ---------- Incubation ----------

  private appView(a: Application, extra: { programme?: string | null; applicant?: string | null; workspace?: string | null } = {}) {
    return { id: a.id, programmeId: a.programmeId, programme: extra.programme ?? null, applicantUserId: a.applicantUserId, applicant: extra.applicant ?? null, workspaceId: a.workspaceId, workspace: extra.workspace ?? null, pitch: a.pitch, stage: a.stage, status: a.status, scores: a.scores, totalScore: a.totalScore, decisionNote: a.decisionNote, decidedAt: a.decidedAt, createdAt: a.createdAt };
  }

  /** Programmes open for applications = approved/active programmes (working assumption). */
  async openProgrammes() {
    const rows = await this.db.select({ id: programmes.id, name: programmes.name, orgId: programmes.orgId, status: programmes.status }).from(programmes).where(inArray(programmes.status, ['approved', 'active']));
    return { notice: GROW_NOTICE, items: rows };
  }

  async apply(auth: AuthContext, body: z.infer<typeof IncubationApplyRequestSchema>, ip?: string) {
    const [p] = await this.db.select().from(programmes).where(eq(programmes.id, body.programmeId));
    if (!p || !['approved', 'active'].includes(p.status ?? '')) throw new NotFoundException('Programme not open');
    if (body.workspaceId) {
      const [w] = await this.db.select().from(businessWorkspaces).where(eq(businessWorkspaces.id, body.workspaceId));
      if (!w || w.ownerUserId !== auth.userId) throw new ForbiddenException('Not your workspace');
    }
    const [dup] = await this.db.select().from(incubationApplications).where(and(eq(incubationApplications.programmeId, p.id), eq(incubationApplications.applicantUserId, auth.userId), inArray(incubationApplications.status, ['submitted', 'shortlisted', 'accepted'])));
    if (dup) throw new ConflictException('You already applied to this programme');
    const [a] = await this.db
      .insert(incubationApplications)
      .values({ orgId: p.orgId, programmeId: p.id, workspaceId: body.workspaceId, applicantUserId: auth.userId, pitch: body.pitch, stage: 'pre_incubation', status: 'submitted' })
      .returning();
    await this.log(auth, 'incubation.applied', 'incubation_application', a.id, { programmeId: p.id }, ip, p.orgId);
    return this.appView(a, { programme: p.name });
  }

  async myApplications(auth: AuthContext) {
    const rows = await this.db
      .select({ a: incubationApplications, programme: programmes.name })
      .from(incubationApplications)
      .leftJoin(programmes, eq(programmes.id, incubationApplications.programmeId))
      .where(eq(incubationApplications.applicantUserId, auth.userId))
      .orderBy(desc(incubationApplications.createdAt));
    // Scores are the reviewers' working notes; the applicant sees the status and the decision note.
    return { notice: GROW_NOTICE, items: rows.map(({ a, programme }) => ({ ...this.appView(a, { programme }), scores: undefined, totalScore: undefined })) };
  }

  /** Reviewer queue for the institution that runs the programme. */
  async queue(auth: AuthContext) {
    if (!auth.activeOrgId) throw new ForbiddenException('Switch to your institution first');
    const rows = await this.db
      .select({ a: incubationApplications, programme: programmes.name, applicant: users.displayName, workspace: businessWorkspaces.name })
      .from(incubationApplications)
      .leftJoin(programmes, eq(programmes.id, incubationApplications.programmeId))
      .leftJoin(users, eq(users.id, incubationApplications.applicantUserId))
      .leftJoin(businessWorkspaces, eq(businessWorkspaces.id, incubationApplications.workspaceId))
      .where(eq(incubationApplications.orgId, auth.activeOrgId))
      .orderBy(desc(incubationApplications.totalScore), asc(incubationApplications.createdAt));
    return { notice: GROW_NOTICE, criteria: INCUBATION_CRITERIA, items: rows.map(({ a, ...x }) => this.appView(a, x)) };
  }

  private async reviewable(auth: AuthContext, id: string) {
    const [a] = await this.db.select().from(incubationApplications).where(eq(incubationApplications.id, id));
    if (!a || a.orgId !== auth.activeOrgId) throw new NotFoundException('Application not found');
    return a;
  }

  async score(auth: AuthContext, id: string, body: z.infer<typeof IncubationScoreRequestSchema>, ip?: string) {
    const a = await this.reviewable(auth, id);
    if (['accepted', 'rejected'].includes(a.status ?? '')) throw new UnprocessableEntityException('A decided application cannot be re-scored');
    const totalScore = total(body.scores);
    const [row] = await this.db.update(incubationApplications).set({ scores: body.scores, totalScore, reviewedBy: auth.userId }).where(eq(incubationApplications.id, id)).returning();
    await this.log(auth, 'incubation.scored', 'incubation_application', id, { scores: body.scores, totalScore }, ip);
    return this.appView(row);
  }

  async decide(auth: AuthContext, id: string, body: z.infer<typeof IncubationDecisionSchema>, ip?: string) {
    const a = await this.reviewable(auth, id);
    if (['accepted', 'rejected'].includes(a.status ?? '')) throw new UnprocessableEntityException('This application is already decided');
    if (a.totalScore === null && body.decision !== 'reject') throw new UnprocessableEntityException('Score the application first');
    const status = { shortlist: 'shortlisted', accept: 'accepted', reject: 'rejected' }[body.decision];
    const final = body.decision !== 'shortlist';
    const [row] = await this.db
      .update(incubationApplications)
      .set({ status, decisionNote: body.note, reviewedBy: auth.userId, decidedAt: final ? new Date() : null, stage: body.decision === 'accept' ? 'incubation' : a.stage })
      .where(eq(incubationApplications.id, id))
      .returning();
    await this.notify.send([a.applicantUserId], `incubation.${status}`, { applicationId: id, note: body.note });
    await this.log(auth, `incubation.${status}`, 'incubation_application', id, { note: body.note, totalScore: a.totalScore }, ip);
    return this.appView(row);
  }
}

@ApiTags('mentorship-incubation')
@Controller()
@UseGuards(AuthGuard)
export class GrowController {
  constructor(private readonly svc: GrowService) {}

  @Get('mentors')
  @ApiOperation({ summary: 'Mentor directory (appendix feature, working assumption)' })
  mentors() {
    return this.svc.mentors();
  }

  @Put('me/mentor-profile')
  @RequireRoles('TRN')
  @ApiOperation({ summary: 'My mentor profile (appendix feature)' })
  @ApiBody({ schema: openapi(MentorProfileRequestSchema) })
  profile(@Req() req: AuthedRequest, @Body(new ZodPipe(MentorProfileRequestSchema)) body: z.infer<typeof MentorProfileRequestSchema>) {
    return this.svc.saveMentorProfile(req.auth, body, req.ip);
  }

  @Post('mentorship/sessions')
  @RequireRoles('ENT', 'SEL', 'SME')
  @ApiOperation({ summary: 'Request a session with a mentor (appendix feature)' })
  @ApiBody({ schema: openapi(SessionRequestSchema) })
  request(@Req() req: AuthedRequest, @Body(new ZodPipe(SessionRequestSchema)) body: z.infer<typeof SessionRequestSchema>) {
    return this.svc.requestSession(req.auth, body, req.ip);
  }

  @Get('me/mentorship/sessions')
  @ApiOperation({ summary: 'My sessions, next upcoming first' })
  sessions(@Req() req: AuthedRequest) {
    return this.svc.mySessions(req.auth);
  }

  @Post('mentorship/sessions/:id/actions')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirm, decline, complete (mentor) or cancel (either side)' })
  @ApiBody({ schema: openapi(SessionActionSchema) })
  act(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(SessionActionSchema)) body: z.infer<typeof SessionActionSchema>) {
    return this.svc.actOnSession(req.auth, id, body, req.ip);
  }

  @Get('incubation/programmes')
  @ApiOperation({ summary: 'Programmes open for incubation applications (appendix feature)' })
  programmes() {
    return this.svc.openProgrammes();
  }

  @Post('incubation/applications')
  @RequireRoles('ENT')
  @ApiOperation({ summary: 'Apply to an incubation programme (appendix feature)' })
  @ApiBody({ schema: openapi(IncubationApplyRequestSchema) })
  apply(@Req() req: AuthedRequest, @Body(new ZodPipe(IncubationApplyRequestSchema)) body: z.infer<typeof IncubationApplyRequestSchema>) {
    return this.svc.apply(req.auth, body, req.ip);
  }

  @Get('me/incubation/applications')
  @ApiOperation({ summary: 'My applications and their status' })
  mine(@Req() req: AuthedRequest) {
    return this.svc.myApplications(req.auth);
  }

  @Get('incubation/review-queue')
  @RequireRoles('INS')
  @ApiOperation({ summary: "Applications to my institution's programmes, best score first" })
  queue(@Req() req: AuthedRequest) {
    return this.svc.queue(req.auth);
  }

  @Post('incubation/applications/:id/score')
  @HttpCode(200)
  @RequireRoles('INS')
  @ApiOperation({ summary: 'Score 5 criteria 1-5; weights are a working assumption' })
  @ApiBody({ schema: openapi(IncubationScoreRequestSchema) })
  score(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(IncubationScoreRequestSchema)) body: z.infer<typeof IncubationScoreRequestSchema>) {
    return this.svc.score(req.auth, id, body, req.ip);
  }

  @Post('incubation/applications/:id/decision')
  @HttpCode(200)
  @RequireRoles('INS')
  @ApiOperation({ summary: 'Shortlist, accept or reject with a note; the applicant is notified' })
  @ApiBody({ schema: openapi(IncubationDecisionSchema) })
  decide(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(IncubationDecisionSchema)) body: z.infer<typeof IncubationDecisionSchema>) {
    return this.svc.decide(req.auth, id, body, req.ip);
  }
}

@Module({ imports: [IamModule], controllers: [GrowController], providers: [GrowService] })
export class GrowModule {}

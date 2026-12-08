import { Body, Controller, Get, HttpCode, Inject, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AI_FEATURES, AiDraftRequestSchema, AiFeedbackSchema, AiReportRequestSchema, AiSettingsRequestSchema } from '@uddoyktahub/contracts';
import { and, count, desc, eq, gte, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { aiReports, aiRequests, platformParameters } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';
import { SubModule, SubService } from '../sub/sub.js';

/**
 * AI assistant (SRS §4.11, FR-AI-001..008). Advisory only: it returns a draft the person edits and saves themselves;
 * it never publishes or changes anything (FR-AI-002). The AI provider is not chosen yet (TBD-11), so a DEMO template
 * provider writes the drafts. Prompts and answers are not stored, only usage metadata (FR-AI-005).
 */
export const AI_LABEL = 'AI draft: check and edit before you use it. Nothing is published automatically.';
const DEMO_PROVIDER = { provider: 'demo-template', model: 'none', templateVersion: 'demo-v1' };
const DEFAULT_QUOTA = 20; // SAMPLE daily quota when the plan sets none

/** FR-AI-006: personal data is removed before anything would reach a provider. */
export function redact(input: string) {
  return input
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/(\+?88)?0?1[3-9]\d{8}/g, '[phone]')
    .replace(/\b\d{10}(\d{3}|\d{7})?\b/g, '[id-number]');
}
// FR-AI-004: refuse requests that ask for these (simple list for the DEMO provider).
const BLOCKED = /\b(password|otp|nid number|bkash pin|hack|weapon|drugs?)\b/i;

const first = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n).trim()}...` : s);
const TEMPLATES: Record<(typeof AI_FEATURES)[number], { en: (i: string) => string; bn: (i: string) => string }> = {
  business_description: {
    en: (i) => `We help customers with ${first(i)}. We focus on clear prices, on-time delivery and friendly support. Tell us what you need and we will reply within 48 hours.`,
    bn: (i) => `আমরা ${first(i)} নিয়ে ক্রেতাদের সাহায্য করি। স্পষ্ট দাম, সময়মতো ডেলিভারি ও আন্তরিক সহায়তাই আমাদের লক্ষ্য। আপনার প্রয়োজন জানান, ৪৮ ঘণ্টার মধ্যে উত্তর দেব।`,
  },
  listing_draft: {
    en: (i) => `Title: ${first(i, 60)}\nWhat you get: a clear scope, one revision and delivery on the agreed date.\nWho it is for: small businesses that want ${first(i, 80)}.\nAdd your price, delivery days and coverage before you publish.`,
    bn: (i) => `শিরোনাম: ${first(i, 60)}\nযা পাবেন: স্পষ্ট কাজের পরিধি, একবার সংশোধন ও নির্ধারিত তারিখে ডেলিভারি।\nকাদের জন্য: যেসব ছোট ব্যবসা ${first(i, 80)} চায়।\nপ্রকাশের আগে দাম, ডেলিভারির দিন ও এলাকা যোগ করুন।`,
  },
  learning_explanation: {
    en: (i) => `In simple words: "${first(i, 80)}" means looking at the idea step by step. 1) What problem does it solve? 2) Who pays for it? 3) What does it cost you? Try one small example from your own business.`,
    bn: (i) => `সহজ কথায়: "${first(i, 80)}" মানে বিষয়টি ধাপে ধাপে দেখা। ১) এটি কোন সমস্যার সমাধান করে? ২) কে টাকা দেবে? ৩) আপনার খরচ কত? নিজের ব্যবসা থেকে একটি ছোট উদাহরণ নিয়ে চেষ্টা করুন।`,
  },
  task_guidance: {
    en: (i) => `Next steps for "${first(i, 80)}": 1) Write down the one result you want this week. 2) Break it into three small tasks. 3) Do the first task today and ask your mentor to check it.`,
    bn: (i) => `"${first(i, 80)}" এর পরের ধাপ: ১) এই সপ্তাহে কোন একটি ফল চান তা লিখুন। ২) তিনটি ছোট কাজে ভাগ করুন। ৩) প্রথম কাজটি আজই করুন ও মেন্টরকে দেখান।`,
  },
};

@Injectable()
export class AiService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly subs: SubService,
  ) {}

  private async param<T>(key: string, fallback: T): Promise<T> {
    const [p] = await this.db.select().from(platformParameters).where(eq(platformParameters.key, key));
    return (p?.value as T) ?? fallback;
  }

  private async quotaFor(userId: string) {
    const ent = await this.subs.entitlements(userId);
    const planQuota = ent.limits.aiPerDay;
    return typeof planQuota === 'number' ? planQuota : this.param('ai.quota_per_day', DEFAULT_QUOTA);
  }

  private async usedToday(userId: string) {
    const DHAKA = 6 * 3_600_000; // Asia/Dhaka is UTC+6, no daylight saving
    const local = new Date(Date.now() + DHAKA);
    local.setUTCHours(0, 0, 0, 0);
    const since = new Date(local.getTime() - DHAKA);
    const [r] = await this.db.select({ n: count() }).from(aiRequests).where(and(eq(aiRequests.userId, userId), gte(aiRequests.createdAt, since)));
    return r.n;
  }

  async status(auth: AuthContext) {
    const [enabled, quota, used] = await Promise.all([this.param('ai.enabled', true), this.quotaFor(auth.userId), this.usedToday(auth.userId)]);
    return { enabled, quotaPerDay: quota, usedToday: used, provider: DEMO_PROVIDER.provider, label: AI_LABEL };
  }

  /** EP-128 (FR-AI-001/003/004/006/007). */
  async draft(auth: AuthContext, body: z.infer<typeof AiDraftRequestSchema>) {
    if (!(await this.param('ai.enabled', true))) throw new ServiceUnavailableException('The AI assistant is switched off right now. You can keep working without it.');
    const quota = await this.quotaFor(auth.userId);
    if (quota !== -1 && (await this.usedToday(auth.userId)) >= quota) throw new HttpException(`Daily AI limit reached (${quota}). It resets at midnight.`, HttpStatus.TOO_MANY_REQUESTS);
    const clean = redact(body.input);
    const blocked = BLOCKED.test(clean);
    const text = blocked ? null : TEMPLATES[body.feature][body.locale](clean);
    const [row] = await this.db
      .insert(aiRequests)
      .values({ userId: auth.userId, feature: body.feature, promptTemplateVersion: DEMO_PROVIDER.templateVersion, provider: DEMO_PROVIDER.provider, model: DEMO_PROVIDER.model, tokensIn: Math.ceil(clean.length / 4), tokensOut: Math.ceil((text?.length ?? 0) / 4), costBdt: '0', safetyOutcome: blocked ? 'blocked' : clean !== body.input ? 'redacted' : 'allowed' })
      .returning();
    return {
      id: row.id,
      feature: body.feature,
      text,
      safety: row.safetyOutcome,
      message: blocked ? 'The assistant cannot help with this request.' : undefined,
      label: AI_LABEL,
      demo: 'DEMO: template text, no AI provider is connected yet (TBD-11).',
    };
  }

  private async own(auth: AuthContext, id: string) {
    const [r] = await this.db.select().from(aiRequests).where(eq(aiRequests.id, id));
    if (!r || r.userId !== auth.userId) throw new NotFoundException('AI request not found');
    return r;
  }

  async feedback(auth: AuthContext, id: string, body: z.infer<typeof AiFeedbackSchema>) {
    await this.own(auth, id);
    await this.db.update(aiRequests).set({ wasAccepted: body.accepted }).where(eq(aiRequests.id, id));
    return { id, accepted: body.accepted };
  }

  /** EP-129 (FR-AI-008): report an output; Support/Admin review it. */
  async report(auth: AuthContext, id: string, body: z.infer<typeof AiReportRequestSchema>, ip?: string) {
    await this.own(auth, id);
    const [row] = await this.db.insert(aiReports).values({ aiRequestId: id, reporterId: auth.userId, reason: body.details ? `${body.reason}: ${body.details}` : body.reason, status: 'open' }).returning();
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: auth.activeOrgId, action: 'ai.reported', subjectType: 'ai_request', subjectId: id, outcome: 'success', after: { reason: body.reason }, ip });
    return { id: row.id, status: row.status };
  }

  /** EP-130 (FR-AI-005): usage by feature for the last 30 days; no prompts or answers are kept. */
  async usage() {
    const since = new Date(Date.now() - 30 * 86_400_000);
    const rows = await this.db
      .select({ feature: aiRequests.feature, requests: count(), accepted: sql<number>`count(*) filter (where ${aiRequests.wasAccepted})`.mapWith(Number), blocked: sql<number>`count(*) filter (where ${aiRequests.safetyOutcome} = 'blocked')`.mapWith(Number), tokens: sql<number>`coalesce(sum(${aiRequests.tokensIn} + ${aiRequests.tokensOut}), 0)`.mapWith(Number) })
      .from(aiRequests)
      .where(gte(aiRequests.createdAt, since))
      .groupBy(aiRequests.feature);
    const reports = await this.db.select().from(aiReports).orderBy(desc(aiReports.createdAt)).limit(50);
    return { periodDays: 30, byFeature: rows, reports: reports.map((r) => ({ id: r.id, aiRequestId: r.aiRequestId, reason: r.reason, status: r.status, createdAt: r.createdAt })), settings: { enabled: await this.param('ai.enabled', true), quotaPerDay: await this.param('ai.quota_per_day', DEFAULT_QUOTA) } };
  }

  /** EP-131 (FR-AI-007): kill switch and default quota. Applied at once (safety), always audited. */
  async settings(auth: AuthContext, body: z.infer<typeof AiSettingsRequestSchema>, ip?: string) {
    for (const [key, value] of [['ai.enabled', body.enabled], ['ai.quota_per_day', body.quotaPerDay]] as const) {
      await this.db
        .insert(platformParameters)
        .values({ key, value, version: 1 })
        .onConflictDoUpdate({ target: platformParameters.key, set: { value, version: sql`coalesce(${platformParameters.version}, 0) + 1` } });
    }
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: null, action: 'ai.settings_changed', subjectType: 'platform_parameter', subjectId: null, outcome: 'success', after: body, ip });
    return body;
  }
}

@ApiTags('ai')
@Controller()
@UseGuards(AuthGuard)
export class AiController {
  constructor(private readonly svc: AiService) {}

  @Get('ai/status')
  @ApiOperation({ summary: 'Is the assistant on, and how much of my daily limit is left' })
  status(@Req() req: AuthedRequest) {
    return this.svc.status(req.auth);
  }

  @Post('ai/drafts')
  @HttpCode(200)
  @ApiOperation({ summary: 'Get an AI draft to edit; never auto-published (EP-128, FR-AI-001..007). DEMO provider.' })
  @ApiBody({ schema: openapi(AiDraftRequestSchema) })
  draft(@Req() req: AuthedRequest, @Body(new ZodPipe(AiDraftRequestSchema)) body: z.infer<typeof AiDraftRequestSchema>) {
    return this.svc.draft(req.auth, body);
  }

  @Post('ai/requests/:id/feedback')
  @HttpCode(200)
  @ApiOperation({ summary: 'Did you use the draft?' })
  @ApiBody({ schema: openapi(AiFeedbackSchema) })
  feedback(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(AiFeedbackSchema)) body: z.infer<typeof AiFeedbackSchema>) {
    return this.svc.feedback(req.auth, id, body);
  }

  @Post('ai/requests/:id/report')
  @ApiOperation({ summary: 'Report a harmful or wrong AI answer (EP-129, FR-AI-008)' })
  @ApiBody({ schema: openapi(AiReportRequestSchema) })
  report(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(AiReportRequestSchema)) body: z.infer<typeof AiReportRequestSchema>) {
    return this.svc.report(req.auth, id, body, req.ip);
  }

  @Get('admin/ai/usage')
  @RequireRoles('ADM', 'AUD', 'SUP')
  @ApiOperation({ summary: 'AI usage, safety and reports, last 30 days (EP-130, FR-AI-005)' })
  usage() {
    return this.svc.usage();
  }

  @Put('admin/ai/settings')
  @RequireRoles('ADM')
  @ApiOperation({ summary: 'Kill switch and default daily quota (EP-131, FR-AI-007)' })
  @ApiBody({ schema: openapi(AiSettingsRequestSchema) })
  settings(@Req() req: AuthedRequest, @Body(new ZodPipe(AiSettingsRequestSchema)) body: z.infer<typeof AiSettingsRequestSchema>) {
    return this.svc.settings(req.auth, body, req.ip);
  }
}

@Module({ imports: [IamModule, SubModule], controllers: [AiController], providers: [AiService] })
export class AiModule {}

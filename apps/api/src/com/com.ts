import {
  Body,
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
  Post,
  Put,
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  NotificationsReadSchema,
  TICKET_SLA_HOURS,
  TemplateRequestSchema,
  TicketActionSchema,
  TicketRequestSchema,
} from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, inArray, isNull, max } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import {
  notificationTemplates,
  notifications,
  outboundMessages,
  supportTickets,
  ticketComments,
  users,
} from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import {
  AuthGuard,
  RequireRoles,
  type AuthContext,
  type AuthedRequest,
} from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';
import { NotifyService } from './notify.js';

type Ticket = typeof supportTickets.$inferSelect;
const STAFF = new Set(['SUP', 'OPS', 'FIN', 'ADM']);
const placeholders = (s: string) =>
  new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const fill = (s: string, p: Record<string, unknown>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = p[k];
    return typeof v === 'string' ||
      typeof v === 'number' ||
      typeof v === 'boolean'
      ? String(v)
      : `{${k}}`;
  });
const BUMP: Record<string, 'S1' | 'S2' | 'S3' | 'S4'> = {
  S4: 'S3',
  S3: 'S2',
  S2: 'S1',
  S1: 'S1',
};

/** Notifications, message templates and support tickets (SRS §4.10, FR-COM-001..006). */
@Injectable()
export class ComService {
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

  /** Latest in-app template text per code and locale. */
  private async latestTemplates(codes: string[], locale: string) {
    if (!codes.length)
      return new Map<string, { subject: string | null; body: string | null }>();
    const rows = await this.db
      .select()
      .from(notificationTemplates)
      .where(
        and(
          inArray(notificationTemplates.code, codes),
          eq(notificationTemplates.channel, 'in_app'),
          eq(notificationTemplates.locale, locale),
        ),
      )
      .orderBy(asc(notificationTemplates.version));
    return new Map(
      rows.map((t) => [t.code!, { subject: t.subject, body: t.body }]),
    );
  }

  /** EP-120: rendered with the template version current when read; unknown codes show their code. */
  async myNotifications(auth: AuthContext, locale = 'en') {
    const rows = await this.db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, auth.userId))
      .orderBy(desc(notifications.createdAt))
      .limit(100);
    const t = await this.latestTemplates(
      [...new Set(rows.map((r) => r.templateCode!))],
      locale === 'bn' ? 'bn' : 'en',
    );
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, auth.userId),
          isNull(notifications.readAt),
        ),
      );
    return {
      unread: n,
      items: rows.map((r) => {
        const tpl = t.get(r.templateCode!);
        const p = (r.payload ?? {}) as Record<string, unknown>;
        return {
          id: r.id,
          code: r.templateCode,
          title: tpl?.subject ? fill(tpl.subject, p) : r.templateCode,
          body: tpl?.body ? fill(tpl.body, p) : null,
          payload: p,
          readAt: r.readAt,
          at: r.createdAt,
        };
      }),
    };
  }

  /** EP-121 */
  async markRead(
    auth: AuthContext,
    body: z.infer<typeof NotificationsReadSchema>,
  ) {
    const rows = await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.userId, auth.userId),
          isNull(notifications.readAt),
          body.ids?.length ? inArray(notifications.id, body.ids) : undefined,
        ),
      )
      .returning({ id: notifications.id });
    return { marked: rows.length };
  }

  /** EP-122: latest version of each template; OTP templates are listed but edited only by release (§5.4). */
  async templates() {
    const rows = await this.db
      .select()
      .from(notificationTemplates)
      .orderBy(
        asc(notificationTemplates.code),
        asc(notificationTemplates.channel),
        asc(notificationTemplates.locale),
        desc(notificationTemplates.version),
      );
    const seen = new Set<string>();
    const items = rows.filter((t) => {
      const k = `${t.code}|${t.channel}|${t.locale}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return {
      items: items.map((t) => ({
        code: t.code,
        channel: t.channel,
        locale: t.locale,
        subject: t.subject,
        body: t.body,
        version: t.version,
        isOtp: !!t.isOtp,
        placeholders: [...placeholders(`${t.subject ?? ''} ${t.body ?? ''}`)],
      })),
    };
  }

  /** EP-123 (FR-COM-004): saves a NEW version; every placeholder of the current version must stay. */
  async saveTemplate(
    auth: AuthContext,
    code: string,
    body: z.infer<typeof TemplateRequestSchema>,
    ip?: string,
  ) {
    const where = and(
      eq(notificationTemplates.code, code),
      eq(notificationTemplates.channel, body.channel),
      eq(notificationTemplates.locale, body.locale),
    );
    const [cur] = await this.db
      .select()
      .from(notificationTemplates)
      .where(where)
      .orderBy(desc(notificationTemplates.version))
      .limit(1);
    if (cur?.isOtp)
      throw new ForbiddenException(
        'Sign-in code messages are changed only with a release (§5.4)',
      );
    if (cur) {
      const before = placeholders(`${cur.subject ?? ''} ${cur.body}`);
      const after = placeholders(`${body.subject ?? ''} ${body.body}`);
      const missing = [...before].filter((p) => !after.has(p));
      if (missing.length)
        throw new UnprocessableEntityException(
          `Keep these placeholders: ${missing.map((m) => `{${m}}`).join(', ')}`,
        );
    }
    const [{ v }] = await this.db
      .select({ v: max(notificationTemplates.version) })
      .from(notificationTemplates)
      .where(where);
    const [row] = await this.db
      .insert(notificationTemplates)
      .values({
        code,
        channel: body.channel,
        locale: body.locale,
        subject: body.subject,
        body: body.body,
        version: (v ?? 0) + 1,
        isOtp: false,
      })
      .returning();
    await this.log(
      auth,
      'template.saved',
      'notification_template',
      row.id,
      {
        code,
        channel: body.channel,
        locale: body.locale,
        version: row.version,
      },
      ip,
    );
    return {
      code,
      channel: row.channel,
      locale: row.locale,
      version: row.version,
    };
  }

  /** EP-124: delivery log. Empty until an SMS/email provider is chosen; Support sees masked recipients. */
  async outbound(auth: AuthContext) {
    const rows = await this.db
      .select()
      .from(outboundMessages)
      .orderBy(desc(outboundMessages.createdAt))
      .limit(200);
    const mask = (r: string | null) =>
      r && auth.activeRole === 'SUP' ? `${r.slice(0, 6)}•••${r.slice(-3)}` : r;
    return {
      note: 'No SMS/email provider is connected yet (decision pending): messages are not sent.',
      items: rows.map((m) => ({
        id: m.id,
        channel: m.channel,
        to: mask(m.recipientNormalized),
        template: m.templateCode,
        provider: m.provider,
        status: m.status,
        attempts: m.attempts,
        at: m.createdAt,
      })),
    };
  }

  // ---------- Support tickets (FR-COM-006) ----------

  private async ticketView(t: Ticket, staff: boolean) {
    const comments = await this.db
      .select({ c: ticketComments, author: users.displayName })
      .from(ticketComments)
      .leftJoin(users, eq(users.id, ticketComments.authorId))
      .where(
        and(
          eq(ticketComments.ticketId, t.id),
          staff ? undefined : eq(ticketComments.isInternal, false),
        ),
      )
      .orderBy(asc(ticketComments.createdAt));
    const [req] = await this.db
      .select({ name: users.displayName })
      .from(users)
      .where(eq(users.id, t.requesterId!));
    return {
      id: t.id,
      code: `TK-${t.id.slice(0, 6).toUpperCase()}`,
      category: t.category,
      severity: t.severity,
      subject: t.subject,
      description: t.description,
      reference: t.reference,
      status: t.status,
      requester: { id: t.requesterId, name: req?.name ?? null },
      assigneeId: t.assigneeId,
      slaDueAt: t.slaDueAt,
      overdue:
        !!t.slaDueAt &&
        !['resolved', 'closed'].includes(t.status ?? '') &&
        t.slaDueAt.getTime() < Date.now(),
      resolvedAt: t.resolvedAt,
      createdAt: t.createdAt,
      comments: comments.map(({ c, author }) => ({
        id: c.id,
        author,
        authorId: c.authorId,
        body: c.body,
        internal: !!c.isInternal,
        at: c.createdAt,
      })),
      slaNote: 'Response targets are a working assumption (TBD-08).',
    };
  }

  /** EP-125 */
  async createTicket(
    auth: AuthContext,
    body: z.infer<typeof TicketRequestSchema>,
    ip?: string,
  ) {
    const [t] = await this.db
      .insert(supportTickets)
      .values({
        orgId: auth.activeOrgId,
        requesterId: auth.userId,
        category: body.category,
        severity: body.severity,
        subject: body.subject,
        description: body.description,
        reference: body.reference,
        status: 'new',
        slaDueAt: new Date(
          Date.now() + TICKET_SLA_HOURS[body.severity] * 3_600_000,
        ),
      })
      .returning();
    await this.log(
      auth,
      'ticket.created',
      'support_ticket',
      t.id,
      { category: t.category, severity: t.severity },
      ip,
    );
    return this.ticketView(t, false);
  }

  /** EP-126: staff see the queue (open first, then by SLA); everyone else sees their own tickets. */
  async tickets(auth: AuthContext, q: { status?: string; mine?: string }) {
    const staff = STAFF.has(auth.activeRole ?? '') && q.mine !== 'true';
    const rows = await this.db
      .select()
      .from(supportTickets)
      .where(
        and(
          staff ? undefined : eq(supportTickets.requesterId, auth.userId),
          q.status ? eq(supportTickets.status, q.status) : undefined,
        ),
      )
      .orderBy(asc(supportTickets.slaDueAt))
      .limit(200);
    const open = rows.filter(
      (t) => !['resolved', 'closed'].includes(t.status ?? ''),
    );
    const done = rows.filter((t) =>
      ['resolved', 'closed'].includes(t.status ?? ''),
    );
    return {
      items: await Promise.all(
        [...open, ...done].map((t) => this.ticketView(t, staff)),
      ),
    };
  }

  async ticket(auth: AuthContext, id: string) {
    const [t] = await this.db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.id, id));
    const staff = STAFF.has(auth.activeRole ?? '');
    if (!t || (!staff && t.requesterId !== auth.userId))
      throw new NotFoundException('Ticket not found');
    return this.ticketView(t, staff);
  }

  /** EP-127: staff assign / comment / escalate / wait / resolve / close; the requester can comment, close or reopen. */
  async act(
    auth: AuthContext,
    id: string,
    body: z.infer<typeof TicketActionSchema>,
    ip?: string,
  ) {
    const [t] = await this.db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.id, id));
    const staff = STAFF.has(auth.activeRole ?? '');
    const owner = t?.requesterId === auth.userId;
    if (!t || (!staff && !owner))
      throw new NotFoundException('Ticket not found');
    if (!staff && !['comment', 'close', 'reopen'].includes(body.action))
      throw new ForbiddenException('Only support staff can do this');
    const closed = ['resolved', 'closed'].includes(t.status ?? '');
    if (closed && !['reopen', 'close', 'comment'].includes(body.action))
      throw new UnprocessableEntityException('Reopen the ticket first');
    if (body.action === 'reopen' && !closed)
      throw new UnprocessableEntityException('This ticket is still open');
    if (t.status === 'closed' && body.action === 'comment')
      throw new UnprocessableEntityException('Reopen the ticket first');
    const set: Partial<Ticket> = {};
    if (body.action === 'assign') {
      Object.assign(set, {
        assigneeId: body.assigneeId ?? auth.userId,
        status: 'assigned',
      });
    } else if (body.action === 'escalate') {
      Object.assign(set, {
        severity: BUMP[t.severity ?? 'S3'],
        status: 'assigned',
        slaDueAt: new Date(
          Date.now() + TICKET_SLA_HOURS[BUMP[t.severity ?? 'S3']] * 3_600_000,
        ),
      });
    } else if (body.action === 'wait') set.status = 'waiting';
    else if (body.action === 'resolve')
      Object.assign(set, { status: 'resolved', resolvedAt: new Date() });
    else if (body.action === 'close') set.status = 'closed';
    else if (body.action === 'reopen')
      Object.assign(set, { status: 'new', resolvedAt: null });
    else if (body.action === 'comment' && owner && t.status === 'waiting')
      set.status = 'assigned';
    if (Object.keys(set).length)
      await this.db
        .update(supportTickets)
        .set(set)
        .where(eq(supportTickets.id, id));
    if (body.note)
      await this.db
        .insert(ticketComments)
        .values({
          orgId: t.orgId,
          ticketId: id,
          authorId: auth.userId,
          body: body.note,
          isInternal: staff && body.internal,
        });
    if (staff && !(body.internal && body.action === 'comment'))
      await this.notify.send([t.requesterId], `ticket.${body.action}`, {
        ticketId: id,
        subject: t.subject,
      });
    await this.log(
      auth,
      `ticket.${body.action}`,
      'support_ticket',
      id,
      { ...set, internal: body.internal },
      ip,
    );
    return this.ticket(auth, id);
  }
}

@ApiTags('communication')
@Controller()
@UseGuards(AuthGuard)
export class ComController {
  constructor(private readonly svc: ComService) {}

  @Get('me/notifications')
  @ApiOperation({
    summary: 'In-app notifications, rendered BN/EN (EP-120, FR-COM-001)',
  })
  notifications(@Req() req: AuthedRequest, @Query('locale') locale?: string) {
    return this.svc.myNotifications(req.auth, locale);
  }

  @Post('me/notifications/read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark some or all as read (EP-121)' })
  @ApiBody({ schema: openapi(NotificationsReadSchema) })
  read(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(NotificationsReadSchema))
    body: z.infer<typeof NotificationsReadSchema>,
  ) {
    return this.svc.markRead(req.auth, body);
  }

  @Get('admin/notification-templates')
  @RequireRoles('ADM', 'AUD')
  @ApiOperation({
    summary: 'Message templates BN/EN, latest versions (EP-122)',
  })
  templates() {
    return this.svc.templates();
  }

  @Put('admin/notification-templates/:code')
  @RequireRoles('ADM')
  @ApiOperation({
    summary:
      'Save a new template version; placeholders must stay (EP-123, FR-COM-004)',
  })
  @ApiBody({ schema: openapi(TemplateRequestSchema) })
  saveTemplate(
    @Req() req: AuthedRequest,
    @Param('code') code: string,
    @Body(new ZodPipe(TemplateRequestSchema))
    body: z.infer<typeof TemplateRequestSchema>,
  ) {
    return this.svc.saveTemplate(req.auth, code, body, req.ip);
  }

  @Get('admin/outbound-messages')
  @RequireRoles('ADM', 'SUP')
  @ApiOperation({
    summary:
      'SMS/email delivery log (EP-124); empty until a provider is chosen',
  })
  outbound(@Req() req: AuthedRequest) {
    return this.svc.outbound(req.auth);
  }

  @Post('support/tickets')
  @ApiOperation({ summary: 'Open a support ticket (EP-125, FR-COM-006)' })
  @ApiBody({ schema: openapi(TicketRequestSchema) })
  create(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(TicketRequestSchema))
    body: z.infer<typeof TicketRequestSchema>,
  ) {
    return this.svc.createTicket(req.auth, body, req.ip);
  }

  @Get('support/tickets')
  @ApiOperation({ summary: 'Staff queue (by SLA) or my tickets (EP-126)' })
  tickets(
    @Req() req: AuthedRequest,
    @Query() q: { status?: string; mine?: string },
  ) {
    return this.svc.tickets(req.auth, q);
  }

  @Get('support/tickets/:id')
  @ApiOperation({ summary: 'One ticket; internal notes only for staff' })
  ticket(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.svc.ticket(req.auth, id);
  }

  @Post('support/tickets/:id/actions')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Assign, comment, escalate, wait, resolve, close or reopen (EP-127)',
  })
  @ApiBody({ schema: openapi(TicketActionSchema) })
  act(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(TicketActionSchema))
    body: z.infer<typeof TicketActionSchema>,
  ) {
    return this.svc.act(req.auth, id, body, req.ip);
  }
}

@Module({
  imports: [IamModule],
  controllers: [ComController],
  providers: [ComService],
})
export class ComModule {}

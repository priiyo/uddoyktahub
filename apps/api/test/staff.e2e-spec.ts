import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import {
  approvalRequests,
  feeSchedules,
  notificationTemplates,
  platformParameters,
  plans,
  roleAssignments,
  roles,
  users,
} from '../src/db/schema/index.js';
import { seedDemo, seedReference } from '../src/db/seed/seed.js';
import { DevSmsSender, SMS_SENDER } from '../src/iam/sms.js';
import { configureApp } from '../src/setup.js';

const env = loadEnv();
type Session = {
  cookie: string[];
  userId: string;
  roles: { role: string; orgId: string | null }[];
};

// Needs PostgreSQL (CI starts one). Skipped when DATABASE_URL is not set.
describe.skipIf(!env.DATABASE_URL)(
  'Staff desks: admin, approvals, governance, support, notifications (e2e)',
  () => {
    let app: INestApplication;
    let db: Database;
    let sms: DevSmsSender;
    const http = () => request(app.getHttpServer());

    async function signIn(local: string, extra: object = {}): Promise<Session> {
      await http()
        .post('/api/v1/auth/otp/send')
        .send({ phoneNumber: local })
        .expect(200);
      const code = sms.lastTo(`+88${local}`)?.text.match(/\d{6}/)?.[0] ?? '';
      const res = await http()
        .post('/api/v1/auth/otp/verify')
        .send({ phoneNumber: local, code, ...extra })
        .expect(200);
      return {
        cookie: res.headers['set-cookie'] as unknown as string[],
        userId: res.body.me.user.id,
        roles: res.body.me.roles,
      };
    }
    async function use(s: Session, role: string) {
      const r = s.roles.find((x) => x.role === role);
      await http()
        .post('/api/v1/me/context')
        .set('Cookie', s.cookie)
        .send({ role, orgId: r?.orgId ?? null })
        .expect(200);
      return r?.orgId ?? null;
    }
    const as = (s: Session) => ({
      get: (p: string) => http().get(`/api/v1${p}`).set('Cookie', s.cookie),
      post: (p: string, body: object = {}) =>
        http().post(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
      put: (p: string, body: object = {}) =>
        http().put(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
      del: (p: string, body: object = {}) =>
        http().delete(`/api/v1${p}`).set('Cookie', s.cookie).send(body),
    });

    let rahima: Session;
    let karim: Session;
    let sadia: Session;
    let nusrat: Session; // INS Jamuna
    let arif: Session; // OPS
    let shirin: Session; // FIN
    let mahmud: Session; // SUP
    let ayesha: Session; // ADM
    let jamal: Session; // AUD

    beforeAll(async () => {
      const moduleRef = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = moduleRef.createNestApplication();
      configureApp(app, env);
      await app.init();
      db = app.get(DB);
      sms = app.get(SMS_SENDER);
      await runMigrations(db);
      await seedReference(db);
      await seedDemo(db);
      await db
        .update(users)
        .set({ status: 'active' })
        .where(eq(users.phoneNumber, '+8801610000404'));
      [rahima, karim, sadia, nusrat, arif, shirin, mahmud, ayesha, jamal] =
        await Promise.all(
          [
            '01710000101',
            '01610000404',
            '01310000606',
            '01910000303',
            '01710000707',
            '01810000808',
            '01910000909',
            '01710001010',
            '01810001111',
          ].map((p) => signIn(p)),
        );
      await use(rahima, 'ENT');
      await use(nusrat, 'INS');
      // The DB is shared between runs: drop roles and template versions an earlier run added.
      const extra = await db
        .select({ id: roleAssignments.id })
        .from(roleAssignments)
        .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
        .where(
          and(
            isNull(roleAssignments.revokedAt),
            or(
              and(
                eq(roleAssignments.userId, sadia.userId),
                eq(roles.code, 'SUP'),
              ),
              and(
                eq(roleAssignments.userId, karim.userId),
                eq(roles.code, 'TRN'),
              ),
            ),
          ),
        );
      for (const r of extra)
        await db
          .update(roleAssignments)
          .set({ revokedAt: new Date() })
          .where(eq(roleAssignments.id, r.id));
      await db
        .delete(notificationTemplates)
        .where(
          and(
            eq(notificationTemplates.code, 'ticket.resolve'),
            gt(notificationTemplates.version, 1),
          ),
        );
    });

    afterAll(async () => {
      await app.close();
    });

    it('user search: Support sees masked phones, others are refused (EP-015)', async () => {
      await as(rahima).get('/admin/users').expect(403);
      const sup = await as(mahmud).get('/admin/users?q=Rahima').expect(200);
      expect(sup.body.items[0].phone).toMatch(/•/);
      const adm = await as(ayesha).get('/admin/users?role=FIN').expect(200);
      expect(adm.body.items.map((u: { name: string }) => u.name)).toContain(
        'Shirin Sultana',
      );
      expect(adm.body.items[0].phone).toBe('+8801810000808');
      await as(jamal).get('/admin/users').expect(200);
    });

    it('suspension needs a reason, ends sessions and blocks the account; reactivation restores it (EP-016)', async () => {
      await as(ayesha)
        .post(`/admin/users/${karim.userId}/status`, { status: 'suspended' })
        .expect(400);
      await as(ayesha)
        .post(`/admin/users/${ayesha.userId}/status`, {
          status: 'suspended',
          reason: 'x',
        })
        .expect(422);
      await as(ayesha)
        .post(`/admin/users/${karim.userId}/status`, {
          status: 'suspended',
          reason: 'Fraud check',
        })
        .expect(200);
      await as(karim).get('/me').expect(401);
      await as(ayesha)
        .post(`/admin/users/${karim.userId}/status`, {
          status: 'active',
          reason: 'Cleared',
        })
        .expect(200);
    });

    it('privileged role grants wait for a different checker; institution admins grant only in their org (EP-018/019, BR-014)', async () => {
      const r = await as(ayesha)
        .post('/role-assignments', {
          userId: sadia.userId,
          role: 'SUP',
          reason: 'Cover for leave',
        })
        .expect(201);
      expect(r.body.status).toBe('pending_approval');
      await as(ayesha)
        .post(`/admin/approvals/${r.body.approvalRequestId}/decision`, {
          decision: 'approve',
          note: 'me',
        })
        .expect(403);
      await as(arif)
        .post(`/admin/approvals/${r.body.approvalRequestId}/decision`, {
          decision: 'approve',
          note: 'x',
        })
        .expect(403);
      await as(shirin)
        .post(`/admin/approvals/${r.body.approvalRequestId}/decision`, {
          decision: 'approve',
          note: 'Checked',
        })
        .expect(200);
      const me = await as(sadia).get('/me').expect(200);
      expect(me.body.roles.map((x: { role: string }) => x.role)).toContain(
        'SUP',
      );
      const [ra] = await db
        .select({ id: roleAssignments.id })
        .from(roleAssignments)
        .innerJoin(roles, eq(roles.id, roleAssignments.roleId))
        .where(
          and(
            eq(roleAssignments.userId, sadia.userId),
            eq(roles.code, 'SUP'),
            isNull(roleAssignments.revokedAt),
          ),
        );
      await as(ayesha)
        .del(`/role-assignments/${ra.id}`, { reason: 'Leave over' })
        .expect(200);

      const jamuna = nusrat.roles.find((x) => x.role === 'INS')!.orgId;
      await as(nusrat)
        .post('/role-assignments', {
          userId: karim.userId,
          role: 'OPS',
          reason: 'x',
        })
        .expect(403);
      const t = await as(nusrat)
        .post('/role-assignments', {
          userId: karim.userId,
          role: 'TRN',
          orgId: jamuna,
          reason: 'Guest trainer',
        })
        .expect(201);
      expect(t.body.status).toBe('granted');
      await as(nusrat)
        .post('/role-assignments', {
          userId: karim.userId,
          role: 'TRN',
          orgId: jamuna,
          reason: 'again',
        })
        .expect(409);
      await as(nusrat)
        .del(`/role-assignments/${t.body.assignmentId}`, { reason: 'Done' })
        .expect(200);
    });

    it('parameters: low-risk keys apply at once, others need a checker; plan prices too (EP-139/140, FR-SUB-002)', async () => {
      await as(ayesha)
        .put('/admin/parameters/ui.banner_text', {
          value: 'Hello',
          reason: 'Launch',
        })
        .expect(200);
      const p = await as(ayesha)
        .put('/admin/parameters/order.seller_response_hours', {
          value: 48,
          reason: 'Same as owner decision',
        })
        .expect(200);
      expect(p.body.status).toBe('pending_approval');
      await as(shirin)
        .post(`/admin/approvals/${p.body.approvalRequestId}/decision`, {
          decision: 'approve',
          note: 'ok',
        })
        .expect(200);
      const [row] = await db
        .select()
        .from(platformParameters)
        .where(eq(platformParameters.key, 'order.seller_response_hours'));
      expect(row).toMatchObject({
        value: 48,
        approvalRequestId: p.body.approvalRequestId,
      });

      const body = {
        audience: 'entrepreneur',
        nameEn: 'Professional',
        nameBn: 'প্রফেশনাল',
        priceBdtMonth: 2099,
        features: ['All courses'],
        limits: { aiPerDay: 200 },
      };
      const plan = await as(ayesha).put('/admin/plans/pro', body).expect(200);
      await as(shirin)
        .post(
          `/admin/approvals/${plan.body.priceChange.approvalRequestId}/decision`,
          { decision: 'approve', note: 'ok' },
        )
        .expect(200);
      const list = await http().get('/api/v1/plans').expect(200);
      expect(
        list.body.items.find((x: { code: string }) => x.code === 'pro')
          .priceBdtMonth,
      ).toBe(2099);
      await db
        .update(plans)
        .set({ priceBdtMonth: '1999' })
        .where(eq(plans.code, 'pro'));
    });

    it('fee schedules: future only, applied after approval (EP-105, BR-010); flags (EP-144)', async () => {
      await as(shirin)
        .post('/finance/fee-schedules', {
          basis: 'percent',
          rate: 8,
          effectiveFrom: new Date(Date.now() - 1000).toISOString(),
          reason: 'x',
        })
        .expect(422);
      const f = await as(shirin)
        .post('/finance/fee-schedules', {
          basis: 'percent',
          rate: 8,
          effectiveFrom: new Date(Date.now() + 30 * 86_400_000).toISOString(),
          reason: 'Promo',
        })
        .expect(201);
      const queue = await as(ayesha).get('/admin/approvals').expect(200);
      expect(queue.body.items.map((a: { id: string }) => a.id)).toContain(
        f.body.approvalRequestId,
      );
      await as(ayesha)
        .post(`/admin/approvals/${f.body.approvalRequestId}/decision`, {
          decision: 'approve',
          note: 'ok',
        })
        .expect(200);
      const [fee] = await db
        .select()
        .from(feeSchedules)
        .where(eq(feeSchedules.approvalRequestId, f.body.approvalRequestId));
      expect(Number(fee.rate)).toBe(8);
      const [a] = await db
        .select()
        .from(approvalRequests)
        .where(eq(approvalRequests.id, f.body.approvalRequestId));
      expect(a).toMatchObject({
        status: 'approved',
        checkerId: ayesha.userId,
        makerId: shirin.userId,
      });

      await as(ayesha)
        .put('/admin/feature-flags/ai.assistant', { enabled: false })
        .expect(200);
      const flags = await as(rahima).get('/feature-flags').expect(200);
      expect(
        flags.body.items.find((x: { key: string }) => x.key === 'ai.assistant'),
      ).toMatchObject({ enabled: false });
      await as(ayesha)
        .put('/admin/feature-flags/ai.assistant', { enabled: true })
        .expect(200);
    });

    it('audit log: auditor reads all, operations only their area, others refused (EP-143)', async () => {
      const all = await as(jamal).get('/audit/events?limit=50').expect(200);
      expect(all.body.scope).toBe('all');
      expect(all.body.items.length).toBeGreaterThan(0);
      const ops = await as(arif).get('/audit/events?limit=200').expect(200);
      expect(
        ops.body.items.every((e: { subjectType: string }) =>
          [
            'listing',
            'verification_case',
            'organization',
            'order',
            'dispute',
            'report',
            'rfq',
          ].includes(e.subjectType),
        ),
      ).toBe(true);
      await as(rahima).get('/audit/events').expect(403);
      const denied = await as(jamal)
        .get('/audit/events?action=access.denied&limit=5')
        .expect(200);
      expect(denied.body.items.length).toBeGreaterThan(0);
    });

    it('data requests: closure is blocked by a legal hold, then closes the account (EP-014/146/147/149)', async () => {
      const phone = `0171${String(Date.now()).slice(-7)}`;
      const temp = await signIn(phone, {
        acceptTerms: true,
        acceptPrivacy: true,
        displayName: 'Temp Closure',
      });
      const r = await as(temp)
        .post('/me/data-requests', { kind: 'closure' })
        .expect(201);
      await as(temp).post('/me/data-requests', { kind: 'closure' }).expect(409);
      const list = await as(ayesha)
        .get('/admin/data-requests?status=submitted')
        .expect(200);
      expect(list.body.items.map((x: { id: string }) => x.id)).toContain(
        r.body.id,
      );
      const hold = await as(ayesha)
        .post('/admin/legal-holds', {
          subjectType: 'user',
          subjectId: temp.userId,
          reason: 'Open dispute',
        })
        .expect(201);
      await as(ayesha)
        .post(`/admin/data-requests/${r.body.id}/complete`, { note: 'Closing' })
        .expect(409);
      await as(ayesha)
        .post(`/admin/legal-holds/${hold.body.id}/release`)
        .expect(200);
      await as(ayesha)
        .post(`/admin/data-requests/${r.body.id}/complete`, { note: 'Closing' })
        .expect(200);
      await as(temp).get('/me').expect(401);
      const [u] = await db
        .select()
        .from(users)
        .where(eq(users.id, temp.userId));
      expect(u.status).toBe('closed');
    });

    it('support tickets: SLA, queue, internal notes, wait/reply, resolve + notification (EP-125..127, EP-120/121)', async () => {
      const t = await as(rahima)
        .post('/support/tickets', {
          category: 'payment',
          severity: 'S2',
          subject: 'Paid but order pending',
          description: 'I paid by bKash',
          reference: 'ORD-1',
        })
        .expect(201);
      const due = new Date(t.body.slaDueAt).getTime() - Date.now();
      expect(due).toBeGreaterThan(7.9 * 3_600_000);
      expect(due).toBeLessThan(8.1 * 3_600_000);
      const q = await as(mahmud).get('/support/tickets').expect(200);
      expect(q.body.items.map((x: { id: string }) => x.id)).toContain(
        t.body.id,
      );
      await as(rahima)
        .post(`/support/tickets/${t.body.id}/actions`, {
          action: 'resolve',
          note: 'x',
        })
        .expect(403);
      await as(mahmud)
        .post(`/support/tickets/${t.body.id}/actions`, { action: 'assign' })
        .expect(200);
      await as(mahmud)
        .post(`/support/tickets/${t.body.id}/actions`, {
          action: 'comment',
          note: 'Check PSP log',
          internal: true,
        })
        .expect(200);
      await as(mahmud)
        .post(`/support/tickets/${t.body.id}/actions`, {
          action: 'wait',
          note: 'Please send the transaction id',
        })
        .expect(200);
      await as(rahima)
        .post(`/support/tickets/${t.body.id}/actions`, {
          action: 'comment',
          note: 'TX123',
        })
        .expect(200);
      const mine = await as(rahima)
        .get(`/support/tickets/${t.body.id}`)
        .expect(200);
      expect(mine.body.status).toBe('assigned');
      expect(mine.body.comments.map((c: { body: string }) => c.body)).toEqual([
        'Please send the transaction id',
        'TX123',
      ]);
      await as(mahmud)
        .post(`/support/tickets/${t.body.id}/actions`, {
          action: 'resolve',
          note: 'Callback replayed',
        })
        .expect(200);
      await as(sadia).get(`/support/tickets/${t.body.id}`).expect(404);

      const n = await as(rahima).get('/me/notifications?locale=en').expect(200);
      expect(n.body.items.map((x: { title: string }) => x.title)).toContain(
        'Your ticket is resolved: Paid but order pending',
      );
      expect(n.body.unread).toBeGreaterThan(0);
      await as(rahima).post('/me/notifications/read').expect(200);
      expect((await as(rahima).get('/me/notifications')).body.unread).toBe(0);
    });

    it('templates: new versions keep placeholders; sign-in code text is locked (EP-122/123)', async () => {
      const list = await as(ayesha)
        .get('/admin/notification-templates')
        .expect(200);
      const tpl = list.body.items.find(
        (x: { code: string; locale: string }) =>
          x.code === 'ticket.resolve' && x.locale === 'en',
      );
      expect(tpl.placeholders).toEqual(['subject']);
      await as(ayesha)
        .put('/admin/notification-templates/ticket.resolve', {
          channel: 'in_app',
          locale: 'en',
          subject: 'Resolved',
          body: 'Resolved',
        })
        .expect(422);
      const v = await as(ayesha)
        .put('/admin/notification-templates/ticket.resolve', {
          channel: 'in_app',
          locale: 'en',
          subject: 'Solved: {subject}',
          body: 'Solved: {subject}',
        })
        .expect(200);
      expect(v.body.version).toBeGreaterThan(1);
      await as(ayesha)
        .put('/admin/notification-templates/auth.otp', {
          channel: 'sms',
          locale: 'en',
          body: 'code {code} {minutes}',
        })
        .expect(403);
      await as(mahmud).get('/admin/outbound-messages').expect(200);
    });
  },
);

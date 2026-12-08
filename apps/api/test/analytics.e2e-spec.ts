import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DASHBOARD_IDS } from '@uddoyktahub/contracts';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AnlService } from '../src/anl/anl.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { reportExports } from '../src/db/schema/index.js';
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
  'Dashboards and reports from live records (e2e)',
  () => {
    let app: INestApplication;
    let db: Database;
    let sms: DevSmsSender;
    const http = () => request(app.getHttpServer());
    const people: Record<string, Session> = {};
    const PHONES: Record<string, string> = {
      ENT: '01710000101',
      TRN: '01810000202',
      INS: '01910000303',
      SME: '01610000404',
      SEL: '01510000505',
      BUY: '01310000606',
      OPS: '01710000707',
      FIN: '01810000808',
      SUP: '01910000909',
      ADM: '01710001010',
      AUD: '01810001111',
    };

    async function signIn(local: string): Promise<Session> {
      await http()
        .post('/api/v1/auth/otp/send')
        .send({ phoneNumber: local })
        .expect(200);
      const code = sms.lastTo(`+88${local}`)?.text.match(/\d{6}/)?.[0] ?? '';
      const res = await http()
        .post('/api/v1/auth/otp/verify')
        .send({ phoneNumber: local, code })
        .expect(200);
      return {
        cookie: res.headers['set-cookie'] as unknown as string[],
        userId: res.body.me.user.id,
        roles: res.body.me.roles,
      };
    }
    const get = (role: string, p: string) =>
      http().get(`/api/v1${p}`).set('Cookie', people[role].cookie);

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
      for (const [role, phone] of Object.entries(PHONES)) {
        const s = await signIn(phone);
        const r = s.roles.find((x) => x.role === role)!;
        await http()
          .post('/api/v1/me/context')
          .set('Cookie', s.cookie)
          .send({ role, orgId: r.orgId })
          .expect(200);
        people[role] = s;
      }
    });

    afterAll(async () => {
      await app.close();
    });

    it('every dashboard opens for each of its roles with numeric tiles, and only for them (EP-132)', async () => {
      const specs = app.get(AnlService).specs;
      for (const id of DASHBOARD_IDS) {
        for (const role of specs[id].roles) {
          const res = await get(role, `/dashboards/${id}`);
          expect(
            res.status,
            `${id} as ${role}: ${JSON.stringify(res.body)}`,
          ).toBe(200);
          for (const w of res.body.widgets)
            expect(
              typeof w.value === 'number' || typeof w.value === 'string',
              `${id}.${w.key}`,
            ).toBe(true);
        }
        const outsider = Object.keys(PHONES).find(
          (r) => !specs[id].roles.includes(r),
        )!;
        await get(outsider, `/dashboards/${id}`).expect(403);
      }
      expect((await get('ADM', '/dashboards/D99')).status).toBe(404);
      const mine = await get('SEL', '/dashboards').expect(200);
      expect(mine.body.items.map((d: { id: string }) => d.id)).toEqual([
        'D07',
        'D10',
      ]);
      const placeholder = await get('ADM', '/dashboards/D17').expect(200);
      expect(placeholder.body).toMatchObject({
        status: 'placeholder',
        note: expect.stringMatching(/Appendix F only/),
      });
    });

    it('funnel, cohorts and impact are scoped and suppress small groups (EP-133/134/137)', async () => {
      const f = await get('ADM', '/analytics/funnel').expect(200);
      expect(f.body.stages.map((s: { key: string }) => s.key)).toEqual([
        'registered',
        'onboarded',
        'enrolled',
        'offer',
        'listed',
        'firstSale',
      ]);
      expect(f.body.stages[0].users).toBeGreaterThan(5);
      const ins = await get('INS', '/analytics/funnel').expect(200);
      expect(ins.body.scope).toBe('organization');
      expect(ins.body.stages[0].users).toBeLessThan(f.body.stages[0].users);
      await get('ENT', '/analytics/funnel').expect(403);
      const c = await get('INS', '/analytics/cohorts').expect(200);
      expect(c.body.items.length).toBeGreaterThan(0);
      expect(
        new Set(c.body.items.map((x: { org: string }) => x.org)).size,
      ).toBe(1);
      const all = await get('ADM', '/analytics/cohorts').expect(200);
      expect(all.body.items.length).toBeGreaterThanOrEqual(c.body.items.length);
      const imp = await get('INS', '/analytics/impact').expect(200);
      const yep = imp.body.items.find((x: { programme: string }) =>
        x.programme.startsWith('Youth Entrepreneurship'),
      );
      expect(yep.learners).toBe('<5');
      expect(yep.verifiedSalesBdt).toBeNull();
      const m = await get('OPS', '/analytics/marketplace').expect(200);
      expect(m.body).toMatchObject({
        note: expect.stringMatching(/not platform revenue/),
      });
      expect(m.body.listings.published).toBeGreaterThan(0);
    });

    it('exports are authorised, logged and returned as CSV (EP-136)', async () => {
      await http()
        .post('/api/v1/analytics/exports')
        .set('Cookie', people.ENT.cookie)
        .send({ report: 'funnel' })
        .expect(403);
      const res = await http()
        .post('/api/v1/analytics/exports')
        .set('Cookie', people.ADM.cookie)
        .send({ report: 'funnel' })
        .expect(200);
      expect(res.body.content.split('\n')[0]).toBe(
        'key,label,users,ofPrevious',
      );
      const [rec] = await db
        .select()
        .from(reportExports)
        .where(eq(reportExports.id, res.body.id));
      expect(rec).toMatchObject({
        report: 'funnel',
        rowCount: 6,
        requestedBy: people.ADM.userId,
      });
    });
  },
);

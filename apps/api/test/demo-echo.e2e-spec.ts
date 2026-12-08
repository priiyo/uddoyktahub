import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { DB, type Database } from '../src/db/database.module.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedReference } from '../src/db/seed/seed.js';
import { configureApp } from '../src/setup.js';

// Hosted DEMO without an SMS gateway: OTP_DEMO_ECHO hands the code back (dev sender only).
describe.skipIf(!loadEnv().DATABASE_URL)('OTP_DEMO_ECHO (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.OTP_DEMO_ECHO = 'true';
    const env = loadEnv();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, env);
    await app.init();
    const db = app.get<Database>(DB);
    await runMigrations(db);
    await seedReference(db);
  });

  afterAll(async () => {
    delete process.env.OTP_DEMO_ECHO;
    await app.close();
  });

  it('returns the code, and that code signs in', async () => {
    const phone = `019${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
    const sent = await request(app.getHttpServer()).post('/api/v1/auth/otp/send').send({ phoneNumber: phone }).expect(200);
    expect(sent.body.demoCode).toMatch(/^\d{6}$/);
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ phoneNumber: phone, code: sent.body.demoCode, acceptTerms: true, acceptPrivacy: true })
      .expect(200);
  });
});

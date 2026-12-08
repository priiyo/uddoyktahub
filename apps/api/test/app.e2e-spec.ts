import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { HealthSchema, ProblemSchema } from '@uddoyktahub/contracts';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadEnv } from '../src/config/env.js';
import { configureApp } from '../src/setup.js';

// Uses DATABASE_URL when set (CI starts Postgres); otherwise the database is reported as not_configured.
describe('API (e2e)', () => {
  let app: INestApplication;
  const env = loadEnv();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, env);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health matches the shared contract', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    const body = HealthSchema.parse(res.body);
    expect(body.status).toBe('ok');
    expect(body.checks.database).toBe(env.DATABASE_URL ? 'up' : 'not_configured');
  });

  it('unknown routes return problem+json', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nope').expect(404);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(ProblemSchema.parse(res.body).status).toBe(404);
  });

  it('serves the OpenAPI document with the health endpoint', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs/openapi.json').expect(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.paths).toHaveProperty('/api/v1/health');
  });
});

import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_PREFIX } from '@uddoyktahub/contracts';
import { ProblemFilter } from './common/problem.filter.js';
import type { Env } from './config/env.js';
import { API_VERSION } from './health/health.service.js';

/** Shared by main.ts and the e2e tests so both run the exact same app. */
export function configureApp(app: INestApplication, env: Env) {
  const http = app.getHttpAdapter().getInstance() as { disable?: (k: string) => void; set?: (k: string, v: unknown) => void };
  http.disable?.('x-powered-by');
  if (env.TRUST_PROXY) http.set?.('trust proxy', true);
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new ProblemFilter());
  app.enableCors({ origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()), credentials: true });
  app.enableShutdownHooks();

  const doc = new DocumentBuilder()
    .setTitle('UddoyktaHub API')
    .setDescription('REST/JSON API for UddoyktaHub Bangladesh (SRS §5.2). Errors use application/problem+json.')
    .setVersion(API_VERSION)
    .build();
  const document = SwaggerModule.createDocument(app, doc);
  // Interactive docs at /api/docs, raw spec at /api/docs/openapi.json
  SwaggerModule.setup('api/docs', app, document, { jsonDocumentUrl: 'api/docs/openapi.json' });
}

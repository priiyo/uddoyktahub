import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';
import { configureApp } from './setup.js';

/**
 * Entry for serverless hosting (Vercel Functions, see api/index.js and vercel.json): the same app as main.ts,
 * but exported as an Express handler instead of listening on a port. Migrations and seeds run at build time
 * (`node dist/db/cli.js deploy`), never per request.
 */
const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
configureApp(app, loadEnv());
await app.init();

export default app.getHttpAdapter().getInstance();

import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';
import { DB, type Database } from './db/database.module.js';
import { runMigrations } from './db/migrate.js';
import { seedDemo, seedReference } from './db/seed/seed.js';
import { configureApp } from './setup.js';

const env = loadEnv();
const app = await NestFactory.create(AppModule);
const db = app.get<Database | null>(DB);
if (db && env.RUN_MIGRATIONS) {
  await runMigrations(db);
  await seedReference(db);
  Logger.log('Migrations applied, roles and permissions loaded', 'Bootstrap');
}
if (db && env.SEED_DEMO) {
  Logger.log(`DEMO data loaded: ${JSON.stringify(await seedDemo(db))}`, 'Bootstrap');
}
configureApp(app, env);
await app.listen(env.PORT, '0.0.0.0');
Logger.log(`API on http://localhost:${env.PORT}/api/v1/health · docs http://localhost:${env.PORT}/api/docs`, 'Bootstrap');

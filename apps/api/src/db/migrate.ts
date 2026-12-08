import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Database } from './database.module.js';

/** Applies the SQL migrations in apps/api/drizzle (works from src/ with tsx and from dist/). */
export async function runMigrations(db: Database) {
  await migrate(db, { migrationsFolder: path.resolve(import.meta.dirname, '..', '..', 'drizzle') });
}

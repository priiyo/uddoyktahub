/**
 * Database commands:  node dist/db/cli.js migrate | seed | seed:demo
 * (in development: pnpm db:migrate:app, pnpm db:seed, pnpm db:seed:demo)
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { loadEnv } from '../config/env.js';
import { runMigrations } from './migrate.js';
import * as schema from './schema/index.js';
import { seedDemo, seedReference } from './seed/seed.js';

const cmd = process.argv[2];
const { DATABASE_URL } = loadEnv();
if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');
const pool = new pg.Pool({ connectionString: DATABASE_URL });
const db = drizzle(pool, { schema });
try {
  if (cmd === 'migrate') await runMigrations(db);
  else if (cmd === 'seed') await seedReference(db);
  else if (cmd === 'seed:demo') {
    await seedReference(db);
    console.log(await seedDemo(db));
  } else throw new Error(`Unknown command "${cmd}". Use migrate, seed or seed:demo.`);
  console.log(`db ${cmd}: done`);
} finally {
  await pool.end();
}

/**
 * Database commands:  node dist/db/cli.js migrate | seed | seed:demo | deploy
 * (in development: pnpm db:migrate:app, pnpm db:seed, pnpm db:seed:demo)
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { loadEnv } from '../config/env.js';
import { runMigrations } from './migrate.js';
import * as schema from './schema/index.js';
import { seedDemo, seedReference } from './seed/seed.js';

const cmd = process.argv[2];
const { DATABASE_URL, SEED_DEMO } = loadEnv();
if (!DATABASE_URL) {
  // "deploy" runs inside hosted builds; without a database there is nothing to migrate.
  if (cmd === 'deploy') {
    console.log('db deploy: DATABASE_URL not set, skipped');
    process.exit(0);
  }
  throw new Error('DATABASE_URL is not set');
}
// Migrations want a direct connection; Neon/Vercel give one as DATABASE_URL_UNPOOLED.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED || DATABASE_URL });
const db = drizzle(pool, { schema });
try {
  if (cmd === 'migrate') await runMigrations(db);
  else if (cmd === 'seed') await seedReference(db);
  else if (cmd === 'seed:demo') {
    await seedReference(db);
    console.log(await seedDemo(db));
  } else if (cmd === 'deploy') {
    // Hosted builds (Vercel): migrate, load roles, and the DEMO data when SEED_DEMO=true.
    await runMigrations(db);
    await seedReference(db);
    if (SEED_DEMO) console.log(await seedDemo(db));
  } else throw new Error(`Unknown command "${cmd}". Use migrate, seed, seed:demo or deploy.`);
  console.log(`db ${cmd}: done`);
} finally {
  await pool.end();
}

import { defineConfig } from 'drizzle-kit';

// Migrations are generated from src/db/schema into ./drizzle and applied with `pnpm db:migrate`.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://uddoyktahub:uddoyktahub@localhost:5432/uddoyktahub',
  },
  strict: true,
  verbose: true,
});

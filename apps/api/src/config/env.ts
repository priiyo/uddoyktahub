import { z } from 'zod';

const DEV_SECRET = 'dev-only-secret-change-me-dev-only-secret-change-me';

/** Environment variables the API reads, validated once at start-up so a typo fails fast. */
const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.url().optional(),
    CORS_ORIGINS: z.string().default('http://localhost:3000'),
    /** Public URL of this API (used for auth cookies and links). */
    API_PUBLIC_URL: z.url().default('http://localhost:4000'),
    /** Signs session cookies. At least 32 random characters; required in production. */
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    /** SMS gateway. Only "dev" exists until the provider is chosen: it logs codes instead of sending them. */
    SMS_PROVIDER: z.enum(['dev']).default('dev'),
    /** Apply database migrations when the API starts (used by docker compose). */
    RUN_MIGRATIONS: z.stringbool().default(false),
    /** Load DEMO roles, organizations and personas when the API starts (never real data). */
    SEED_DEMO: z.stringbool().default(false),
  })
  .transform((e) => ({ ...e, BETTER_AUTH_SECRET: e.BETTER_AUTH_SECRET ?? (e.NODE_ENV === 'production' ? '' : DEV_SECRET) }))
  .refine((e) => e.BETTER_AUTH_SECRET.length >= 32, {
    message: 'BETTER_AUTH_SECRET (32+ characters) is required in production',
    path: ['BETTER_AUTH_SECRET'],
  });
export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

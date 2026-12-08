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
    /**
     * DEMO only: return the sign-in code in the /auth/otp/send response so a hosted demo works without an SMS
     * gateway. Allowed only with SMS_PROVIDER=dev; must be off once a real gateway is connected.
     */
    OTP_DEMO_ECHO: z.stringbool().default(false),
    /** Behind a reverse proxy (Vercel, the web app's /api rewrite): take the client IP from X-Forwarded-For. */
    TRUST_PROXY: z.stringbool().default(false),
    /**
     * Payment gateway (TBD-03: bKash / Nagad / SSLCommerz not chosen yet). Only "sim" exists: a DEMO gateway whose
     * signed callbacks go through the same verification path a real PSP's would. No real money moves.
     */
    PSP_PROVIDER: z.enum(['sim']).default('sim'),
  })
  .transform((e) => ({ ...e, BETTER_AUTH_SECRET: e.BETTER_AUTH_SECRET ?? (e.NODE_ENV === 'production' ? '' : DEV_SECRET) }))
  .refine((e) => !e.OTP_DEMO_ECHO || e.SMS_PROVIDER === 'dev', { message: 'OTP_DEMO_ECHO only works with SMS_PROVIDER=dev', path: ['OTP_DEMO_ECHO'] })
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

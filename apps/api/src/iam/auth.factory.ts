import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { phoneNumber } from 'better-auth/plugins';
import type { Database } from '../db/database.module.js';
import { credentials, otpChallenges, sessions, users } from '../db/schema/index.js';
import type { Env } from '../config/env.js';
import { normalizeBdMobile } from './phone.js';

export const OTP_TTL_SECONDS = 300;
export const OTP_ATTEMPTS = 3;
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type OtpDelivery = (phoneNumber: string, code: string) => Promise<void>;

/**
 * Better Auth (blueprint 05, ADR-003 proposal) on the blueprint's own tables:
 * user -> users, session -> sessions, account -> credentials, verification -> otp_challenges.
 * Phone OTP is the only sign-in method for now (FR-IAM-001 "approved passwordless method").
 */
export function createAuth(db: Database, env: Env, deliver: OtpDelivery) {
  return betterAuth({
    appName: 'UddoyktaHub',
    baseURL: env.API_PUBLIC_URL,
    basePath: '/api/v1/auth',
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    database: drizzleAdapter(db, { provider: 'pg', schema: { users, sessions, credentials, otpChallenges } }),
    user: { modelName: 'users', fields: { name: 'displayName' } },
    session: { modelName: 'sessions', fields: { ipAddress: 'ip' }, expiresIn: SESSION_TTL_SECONDS, updateAge: 60 * 60 * 24 },
    account: { modelName: 'credentials', fields: { password: 'passwordHash' } },
    verification: { modelName: 'otpChallenges' },
    emailAndPassword: { enabled: false },
    telemetry: { enabled: false },
    advanced: { database: { generateId: 'uuid' }, cookiePrefix: 'uh', useSecureCookies: env.NODE_ENV === 'production' },
    plugins: [
      phoneNumber({
        otpLength: 6,
        expiresIn: OTP_TTL_SECONDS,
        allowedAttempts: OTP_ATTEMPTS,
        phoneNumberValidator: (value) => normalizeBdMobile(value) === value,
        sendOTP: ({ phoneNumber: to, code }) => deliver(to, code),
        signUpOnVerification: {
          // Better Auth needs an email on every user; phone sign-ups get a reserved, non-routable placeholder.
          getTempEmail: (p) => `${p.replace(/\D/g, '')}@phone.invalid`,
          getTempName: (p) => p,
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

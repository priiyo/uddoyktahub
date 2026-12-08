import { loadEnv } from './env.js';

describe('loadEnv', () => {
  it('applies defaults', () => {
    const env = loadEnv({});
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it('rejects a malformed DATABASE_URL', () => {
    expect(() => loadEnv({ DATABASE_URL: 'not a url' })).toThrow(/Invalid environment/);
  });
});

describe('loadEnv auth secret', () => {
  it('requires BETTER_AUTH_SECRET in production', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(/BETTER_AUTH_SECRET/);
    expect(loadEnv({ NODE_ENV: 'production', BETTER_AUTH_SECRET: 'x'.repeat(32) }).BETTER_AUTH_SECRET).toHaveLength(32);
  });
});

describe('loadEnv demo switches', () => {
  it('keeps OTP_DEMO_ECHO and TRUST_PROXY off unless set', () => {
    const env = loadEnv({});
    expect(env.OTP_DEMO_ECHO).toBe(false);
    expect(env.TRUST_PROXY).toBe(false);
    expect(loadEnv({ OTP_DEMO_ECHO: 'true', SMS_PROVIDER: 'dev' }).OTP_DEMO_ECHO).toBe(true);
  });
});

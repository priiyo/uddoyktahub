import { OtpThrottle } from './otp-throttle.js';

describe('OtpThrottle', () => {
  it('enforces a 60 s cooldown per number', () => {
    const t = new OtpThrottle();
    expect(t.take('+8801710000101', 'ip', 0)).toBe(0);
    expect(t.take('+8801710000101', 'ip', 30_000)).toBe(30);
    expect(t.take('+8801710000101', 'ip', 60_000)).toBe(0);
  });
  it('allows at most 5 codes per number per hour', () => {
    const t = new OtpThrottle();
    for (let i = 0; i < 5; i++) expect(t.take('+8801710000101', 'ip', i * 61_000)).toBe(0);
    expect(t.take('+8801710000101', 'ip', 5 * 61_000)).toBeGreaterThan(0);
  });
  it('allows at most 20 codes per IP per hour', () => {
    const t = new OtpThrottle();
    for (let i = 0; i < 20; i++) expect(t.take(`+88017100001${String(i).padStart(2, '0')}`, 'ip', i)).toBe(0);
    expect(t.take('+8801999999999', 'ip', 100)).toBeGreaterThan(0);
  });
});

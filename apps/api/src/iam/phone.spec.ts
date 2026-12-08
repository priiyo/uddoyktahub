import { maskPhone, normalizeBdMobile } from './phone.js';

describe('normalizeBdMobile', () => {
  it.each(['01710000101', '+8801710000101', '8801710000101', ' 017 1000 0101 '])('normalizes %s', (v) => {
    expect(normalizeBdMobile(v)).toBe('+8801710000101');
  });
  it.each(['0212345678', '0171000010', '+14155552671', 'abc'])('rejects %s', (v) => {
    expect(normalizeBdMobile(v)).toBeNull();
  });
  it('masks for logs', () => {
    expect(maskPhone('+8801710000101')).toBe('+88017•••••101');
  });
});

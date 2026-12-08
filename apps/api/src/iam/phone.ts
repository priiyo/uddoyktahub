import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Normalizes a Bangladesh mobile number to E.164 (+8801XXXXXXXXX), or returns null if it is not a valid
 * BD mobile number. One normalized form is what makes duplicate detection work (FR-IAM-001).
 */
export function normalizeBdMobile(input: string): string | null {
  const parsed = parsePhoneNumberFromString(input.trim(), 'BD');
  if (!parsed || parsed.country !== 'BD' || !parsed.isValid()) return null;
  // Mobile operators use 013-019 prefixes: +880 1[3-9] followed by 8 digits.
  return /^\+8801[3-9]\d{8}$/.test(parsed.number) ? parsed.number : null;
}

/** +8801710000101 -> +88017•••••101, for logs and support views. */
export function maskPhone(e164: string): string {
  return e164.length > 8 ? `${e164.slice(0, 6)}•••••${e164.slice(-3)}` : '•••';
}

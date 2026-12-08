/**
 * Abuse control for OTP sending (SRS §5.4 "OTP delivery shall use a separate template and abuse-control
 * policy"). Limits are a working assumption: per number one code per 60 s and 5 per hour; per IP 20 per hour.
 * In-memory, so it holds per API instance; move to Redis when the API runs on more than one instance.
 */
export class OtpThrottle {
  static readonly COOLDOWN_MS = 60_000;
  static readonly PER_NUMBER_HOURLY = 5;
  static readonly PER_IP_HOURLY = 20;
  private readonly hits = new Map<string, number[]>();

  /** Returns seconds to wait, or 0 if sending is allowed (and records the send). */
  take(phone: string, ip: string, now = Date.now()): number {
    const hour = now - 3_600_000;
    const p = (this.hits.get(`p:${phone}`) ?? []).filter((t) => t > hour);
    const i = (this.hits.get(`i:${ip}`) ?? []).filter((t) => t > hour);
    const last = p.at(-1);
    let wait = 0;
    if (last !== undefined && now - last < OtpThrottle.COOLDOWN_MS) wait = OtpThrottle.COOLDOWN_MS - (now - last);
    if (p.length >= OtpThrottle.PER_NUMBER_HOURLY) wait = Math.max(wait, p[0] + 3_600_000 - now);
    if (i.length >= OtpThrottle.PER_IP_HOURLY) wait = Math.max(wait, i[0] + 3_600_000 - now);
    if (wait > 0) return Math.ceil(wait / 1000);
    this.hits.set(`p:${phone}`, [...p, now]);
    this.hits.set(`i:${ip}`, [...i, now]);
    return 0;
  }
}

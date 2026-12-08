import { Logger } from '@nestjs/common';
import { maskPhone } from './phone.js';

export const SMS_SENDER = Symbol('SMS_SENDER');

export interface SmsMessage {
  to: string; // E.164
  templateCode: string;
  text: string;
}

/** Adapter for the SMS gateway (SRS §5.4). The real provider is not chosen yet; only the dev sender exists. */
export interface SmsSender {
  readonly provider: string;
  send(message: SmsMessage): Promise<{ providerRef: string }>;
}

/**
 * Development sender: writes the message to the API log instead of sending it, and keeps the last
 * messages in memory so tests can read the code. Never use it for real users.
 */
export class DevSmsSender implements SmsSender {
  readonly provider = 'dev';
  readonly outbox: SmsMessage[] = [];
  private readonly logger = new Logger('DevSms');

  async send(message: SmsMessage) {
    this.outbox.push(message);
    if (this.outbox.length > 100) this.outbox.shift();
    this.logger.warn(`DEV SMS (not sent) to ${maskPhone(message.to)} [${message.templateCode}]: ${message.text}`);
    return { providerRef: `dev-${Date.now()}` };
  }

  lastTo(to: string): SmsMessage | undefined {
    return [...this.outbox].reverse().find((m) => m.to === to);
  }
}

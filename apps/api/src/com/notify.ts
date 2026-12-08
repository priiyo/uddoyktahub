import { Global, Inject, Injectable, Module } from '@nestjs/common';
import { DB, type Database } from '../db/database.module.js';
import { notifications } from '../db/schema/index.js';

/**
 * In-app notifications (FR-COM-001). Each one names a template code; the text comes from notification_templates
 * (BN/EN) when shown, so editing a template never rewrites history. SMS/email sending waits for the gateway decision.
 */
@Injectable()
export class NotifyService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async send(userIds: (string | null | undefined)[], templateCode: string, payload: Record<string, unknown> = {}) {
    const ids = [...new Set(userIds.filter((u): u is string => !!u))];
    if (!ids.length || !this.db) return;
    await this.db.insert(notifications).values(ids.map((userId) => ({ userId, templateCode, payload })));
  }
}

@Global()
@Module({ providers: [NotifyService], exports: [NotifyService] })
export class NotifyModule {}

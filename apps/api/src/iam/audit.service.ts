import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Database } from '../db/database.module.js';
import { auditEvents } from '../db/schema/index.js';

export interface AuditInput {
  actorId?: string | null;
  actorRole?: string | null;
  orgId?: string | null;
  action: string;
  subjectType?: string;
  subjectId?: string | null;
  outcome: 'success' | 'denied' | 'error';
  after?: unknown;
  ip?: string | null;
}

/** Append-only audit trail (FR-GOV-001, FR-ADM-005). Audit failures are logged, never shown to the user. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger('Audit');
  constructor(@Inject(DB) private readonly db: Database | null) {}

  async record(e: AuditInput) {
    if (!this.db) return;
    try {
      await this.db.insert(auditEvents).values({
        actorId: e.actorId ?? null,
        actorRole: e.actorRole ?? null,
        orgId: e.orgId ?? null,
        action: e.action,
        subjectType: e.subjectType ?? null,
        subjectId: e.subjectId ?? null,
        outcome: e.outcome,
        after: e.after ?? null,
        ip: isIp(e.ip) ? e.ip : null,
      });
    } catch (err) {
      this.logger.error(`audit write failed for ${e.action}: ${String(err)}`);
    }
  }
}

const isIp = (v: string | null | undefined): v is string => !!v && /^[0-9a-f.:]+$/i.test(v);

import { Inject, Injectable } from '@nestjs/common';
import type { Health } from '@uddoyktahub/contracts';
import { sql } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';

export const API_VERSION = '0.1.0';

@Injectable()
export class HealthService {
  constructor(@Inject(DB) private readonly db: Database | null) {}

  async check(): Promise<Health> {
    const database = await this.pingDatabase();
    return {
      status: database === 'down' ? 'degraded' : 'ok',
      service: 'uddoyktahub-api',
      version: API_VERSION,
      time: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      checks: { database },
    };
  }

  private async pingDatabase(): Promise<Health['checks']['database']> {
    if (!this.db) return 'not_configured';
    try {
      await this.db.execute(sql`select 1`);
      return 'up';
    } catch {
      return 'down';
    }
  }
}

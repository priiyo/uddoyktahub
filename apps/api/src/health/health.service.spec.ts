import { HealthService } from './health.service.js';
import type { Database } from '../db/database.module.js';

describe('HealthService', () => {
  it('reports not_configured without a database', async () => {
    const result = await new HealthService(null).check();
    expect(result.status).toBe('ok');
    expect(result.checks.database).toBe('not_configured');
  });

  it('reports degraded when the database query fails', async () => {
    const db = { execute: vi.fn().mockRejectedValue(new Error('down')) } as unknown as Database;
    const result = await new HealthService(db).check();
    expect(result.status).toBe('degraded');
    expect(result.checks.database).toBe('down');
  });
});

import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { loadEnv } from '../config/env.js';
import * as schema from './schema/index.js';

export type Database = NodePgDatabase<typeof schema>;
export const PG_POOL = Symbol('PG_POOL');
export const DB = Symbol('DB');

/** Closes the connection pool when the app stops. */
@Injectable()
class PoolCloser implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool | null) {}
  async onApplicationShutdown() {
    await this.pool?.end();
  }
}

/**
 * Provides the PostgreSQL pool and the Drizzle client to every module.
 * With no DATABASE_URL the API still starts (pool and DB are null) and /health reports
 * the database as not_configured, so the web team can run the API without Postgres.
 */
@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () => {
        const { DATABASE_URL } = loadEnv();
        return DATABASE_URL ? new pg.Pool({ connectionString: DATABASE_URL, max: 10 }) : null;
      },
    },
    {
      provide: DB,
      inject: [PG_POOL],
      useFactory: (pool: pg.Pool | null): Database | null => (pool ? drizzle(pool, { schema }) : null),
    },
    PoolCloser,
  ],
  exports: [PG_POOL, DB],
})
export class DatabaseModule {}

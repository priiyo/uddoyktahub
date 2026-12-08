import { z } from 'zod';

export const DependencyStatusSchema = z.enum(['up', 'down', 'not_configured']);

/** GET /api/v1/health: is the API running, and can it reach its database? */
export const HealthSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.literal('uddoyktahub-api'),
  version: z.string(),
  time: z.iso.datetime(),
  uptimeSeconds: z.number().int().nonnegative(),
  checks: z.object({
    database: DependencyStatusSchema,
  }),
});
export type Health = z.infer<typeof HealthSchema>;

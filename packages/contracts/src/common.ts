import { z } from 'zod';

/** Every endpoint lives under this prefix (blueprint 07: REST/JSON, versioned). */
export const API_PREFIX = 'api/v1';

/**
 * Error body for every failed request: RFC 9457 problem+json (SRS §5.2 asks for REST/JSON with
 * OpenAPI; problem+json is the blueprint's error format proposal).
 */
export const ProblemSchema = z.object({
  type: z.string().describe('URI that identifies the error type'),
  title: z.string().describe('Short summary of the error'),
  status: z.number().int().describe('HTTP status code'),
  detail: z.string().optional().describe('Explanation of this occurrence'),
  instance: z.string().optional().describe('Request path'),
});
export type Problem = z.infer<typeof ProblemSchema>;

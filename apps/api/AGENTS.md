# apps/api

NestJS 12 (ESM only: relative imports end in `.js`, tests run on Vitest). Feature modules map 1:1 to SRS modules and are registered in `src/app.module.ts`.

- `src/setup.ts` configures the app (prefix `api/v1`, problem+json errors, CORS, OpenAPI at `/api/docs`). main.ts and e2e tests both use it.
- `src/db/database.module.ts` provides the Drizzle client (`@Inject(DB)`); tables go in `src/db/schema/*.ts`, migrations in `drizzle/` via `pnpm db:generate` / `pnpm db:migrate`.
- Request/response shapes live in `packages/contracts` (Zod). Build OpenAPI schemas from them with `z.toJSONSchema(...)`, never redefine them here.
- Docs for this NestJS version: https://docs.nestjs.com/llms.txt

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // E2E files share one database and each runs migrations + seeds in beforeAll: run them one at a time.
    fileParallelism: false,
  },
});

import { defineConfig } from "@playwright/test";

/** E2E suite for the DEMO prototype. Runs against `pnpm dev` (or `pnpm start`) on port 3000. */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["json", { outputFile: "e2e-results.json" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "off",
    launchOptions: { executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome" },
    viewport: { width: 1280, height: 900 },
    // The site opens in Bangla; the suite was written in English, so start each test with English chosen.
    storageState: "e2e/english.storage.json",
  },
  webServer: process.env.BASE_URL ? undefined : { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
});

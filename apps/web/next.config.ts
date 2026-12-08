import path from "node:path";
import type { NextConfig } from "next";
// DOCKER_BUILD=1 (set in the Dockerfile) makes a self-contained server bundle in .next/standalone.
// The tracing root is the monorepo root so workspace packages are included. Vercel builds are unaffected.
const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  ...(process.env.DOCKER_BUILD
    ? { output: "standalone" as const, outputFileTracingRoot: path.resolve(process.cwd(), "../..") }
    : {}),
};
export default config;

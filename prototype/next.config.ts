import type { NextConfig } from "next";
// DOCKER_BUILD=1 (set in the Dockerfile) makes a self-contained server bundle in .next/standalone.
// Vercel builds are unaffected.
const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  ...(process.env.DOCKER_BUILD ? { output: "standalone" as const } : {}),
};
export default config;

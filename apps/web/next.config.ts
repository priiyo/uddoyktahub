import path from "node:path";
import type { NextConfig } from "next";
// DOCKER_BUILD=1 (set in the Dockerfile) makes a self-contained server bundle in .next/standalone.
// The tracing root is the monorepo root so workspace packages are included. Vercel builds are unaffected.
// API_ORIGIN (e.g. https://uddoyktahub-api.vercel.app) connects sign-in to the real API: /api/v1/* is proxied there,
// so the session cookie is first-party on this site. Unset = in-browser demo sign-in only.
const API_ORIGIN = process.env.API_ORIGIN?.replace(/\/$/, "");
const config: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_API_ENABLED: API_ORIGIN ? "1" : "" },
  ...(API_ORIGIN ? { rewrites: async () => [{ source: "/api/v1/:path*", destination: `${API_ORIGIN}/api/v1/:path*` }] } : {}),
  devIndicators: false,
  poweredByHeader: false,
  ...(process.env.DOCKER_BUILD
    ? { output: "standalone" as const, outputFileTracingRoot: path.resolve(process.cwd(), "../..") }
    : {}),
};
export default config;

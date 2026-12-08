# UddoyktaHub web app: production image (Next.js standalone server on port 3000)
# Build from the REPOSITORY ROOT:  docker build -f apps/web/Dockerfile -t uddoyktahub .
# Run:                             docker run --rm -p 3000:3000 uddoyktahub   ->  http://localhost:3000
# With the API (docker compose passes it): --build-arg API_ORIGIN=http://api:4000 proxies /api/v1 to the API and
# turns on Mobile OTP sign-in. Without it the image is the front-end-only DEMO, as before.

FROM node:24-alpine AS builder
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1 DOCKER_BUILD=1
ARG API_ORIGIN=""
ENV API_ORIGIN=$API_ORIGIN
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @uddoyktahub/web...
COPY apps/web apps/web
RUN pnpm --filter @uddoyktahub/web build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/public ./apps/web/public
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "apps/web/server.js"]

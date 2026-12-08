# UddoyktaHub API: production image (NestJS on port 4000)
# Build from the REPOSITORY ROOT:  docker build -f apps/api/Dockerfile -t uddoyktahub-api .
# Run:  docker run --rm -p 4000:4000 -e DATABASE_URL=postgres://... uddoyktahub-api

FROM node:24-alpine AS builder
WORKDIR /repo
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/
RUN pnpm install --frozen-lockfile --filter @uddoyktahub/api...
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @uddoyktahub/api... build \
 && pnpm --filter @uddoyktahub/api deploy --prod --legacy /out

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=builder --chown=node:node /out ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:4000/api/v1/health >/dev/null || exit 1
CMD ["node", "dist/main.js"]

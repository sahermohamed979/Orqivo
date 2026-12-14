# syntax=docker/dockerfile:1.7
# Multi-stage ARM64-compatible production Dockerfile for AI Agents Workspace API (V2.2 Phase 01)

FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.29.0 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN pnpm install --filter server... --frozen-lockfile --strict-peer-dependencies

COPY server ./server
RUN pnpm -C server exec prisma generate \
  && pnpm -C server run build \
  && pnpm --filter server --prod deploy /prod/server

FROM node:24-slim AS runtime
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000
WORKDIR /app

RUN chown node:node /app
USER node

COPY --from=build --chown=node:node /prod/server ./
COPY --from=build --chown=node:node /app/server/dist ./dist
COPY --from=build --chown=node:node /app/server/prisma ./prisma

EXPOSE 4000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]

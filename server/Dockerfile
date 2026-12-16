# syntax=docker/dockerfile:1.7
# Compile on the builder. Select target-native runtime packages separately.

FROM --platform=$BUILDPLATFORM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS node-base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

FROM node-base AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.29.0 --activate
WORKDIR /app

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN pnpm install --filter server... --frozen-lockfile --strict-peer-dependencies

FROM dependencies AS build
COPY server ./server
RUN pnpm -C server exec prisma generate \
  && pnpm -C server exec tsc -p tsconfig.build.json --declaration false --sourceMap false --incremental false

# Keep the original workspace lock and store. A deploy-generated lock needs
# extra registry metadata that isn't in a clean builder's offline cache.
FROM dependencies AS production
WORKDIR /prod
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/
COPY client/package.json ./client/
ARG TARGETARCH
RUN case "$TARGETARCH" in amd64) cpu=x64 ;; arm64) cpu=arm64 ;; *) exit 1 ;; esac \
  && pnpm install --filter server... --prod --frozen-lockfile --strict-peer-dependencies \
       --os=linux --libc=glibc --cpu="$cpu" \
  && du -sk node_modules \
  && find node_modules -type f \( -name '*.map' -o -name '*.d.ts' -o -name '*.d.mts' -o -name '*.d.cts' \) -delete \
  && du -sk node_modules

FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe AS runtime
ENV PATH="/nodejs/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000
WORKDIR /app/server
USER 65532:65532
COPY --from=production /prod/node_modules /app/node_modules
COPY --from=production /prod/server/package.json ./
COPY --from=production /prod/server/node_modules ./node_modules
COPY --from=build /app/server/dist ./dist

# Fail the target build if generated ESM, PostgreSQL compiler or runtime deps are missing.
RUN ["/nodejs/bin/node", "--input-type=module", "-e", "import {PrismaClient} from './dist/generated/prisma/client.js'; import {PrismaPg} from '@prisma/adapter-pg'; await import('@prisma/client/runtime/query_compiler_fast_bg.postgresql.mjs'); await import('@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.mjs'); const client = new PrismaClient({adapter: new PrismaPg({})}); await client.$disconnect(); console.log(process.arch, process.getuid(), 'Prisma OK')"]

EXPOSE 4000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:4000/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

ENTRYPOINT ["/nodejs/bin/node"]
CMD ["dist/main.js"]

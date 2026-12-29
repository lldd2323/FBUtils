# syntax=docker/dockerfile:1
FROM node:24-slim AS base
WORKDIR /app

# Manifests only, so the dependency layers are reused while they do not change.
FROM base AS manifests
COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

FROM manifests AS build
RUN npm ci
COPY tsconfig.base.json ./
COPY apps apps
COPY packages packages
RUN npm run build

# Server runtime dependencies only: the frontend is already compiled to static files.
FROM manifests AS prod-deps
RUN npm ci --omit=dev --workspace @fbutils/server

FROM base
ENV NODE_ENV=production \
    PORT=3000 \
    WEB_DIST=/app/apps/web/dist
COPY --from=prod-deps /app ./
COPY --from=build /app/apps/server/dist apps/server/dist
COPY --from=build /app/apps/web/dist apps/web/dist
# Public CA certificate of the database (DATABASE_CA_FILE in fly.toml).
COPY apps/server/certs apps/server/certs
USER node
EXPOSE 3000
# node directly (not through npm) so it receives the stop signal.
CMD ["node", "--enable-source-maps", "apps/server/dist/server.js"]

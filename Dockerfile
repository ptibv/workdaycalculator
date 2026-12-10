# syntax=docker/dockerfile:1
FROM 950474957737.dkr.ecr.eu-central-1.amazonaws.com/nodejs-base:26-pnpm AS builder

ARG PNPM_STORE=/pnpm-store
ENV PNPM_STORE=$PNPM_STORE

USER node
WORKDIR /opt/app

# Install from the lockfiles first, so the layer is reused while the dependencies stay the same.
COPY --chown=node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=secret,id=npmrc,uid=1000,dst=/home/node/.npmrc \
  --mount=type=cache,id=pnpm-store,target=$PNPM_STORE,mode=0755,uid=1000,gid=1000 \
  # Ignore scripts: `prepare` (husky) is only for development.
  CI=true pnpm install --frozen-lockfile --ignore-scripts --store-dir=$PNPM_STORE

COPY --chown=node . .

# The registry secret is mounted again because `pnpm run` checks the install against the lockfile.
RUN --mount=type=secret,id=npmrc,uid=1000,dst=/home/node/.npmrc \
  pnpm run build

FROM 950474957737.dkr.ecr.eu-central-1.amazonaws.com/nodejs-base:26-pnpm AS prod-deps

ARG PNPM_STORE=/pnpm-store
ENV PNPM_STORE=$PNPM_STORE

USER node
WORKDIR /opt/app

COPY --chown=node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=secret,id=npmrc,uid=1000,dst=/home/node/.npmrc \
  --mount=type=cache,id=pnpm-store,target=$PNPM_STORE,mode=0755,uid=1000,gid=1000 \
  CI=true pnpm install --prod --frozen-lockfile --ignore-scripts --store-dir=$PNPM_STORE

FROM 950474957737.dkr.ecr.eu-central-1.amazonaws.com/nodejs-base:26-pnpm

WORKDIR /opt/app
USER node

COPY --from=prod-deps --chown=node /opt/app/node_modules ./node_modules
# The logger reads the service name and version from package.json
COPY --chown=node package.json ./
# swagger-jsdoc reads the OpenAPI annotations for /api-docs from this source file at startup
COPY --chown=node src/middleware/registerRoutes.ts ./src/middleware/registerRoutes.ts
COPY --from=builder --chown=node /opt/app/dist ./dist

EXPOSE 8181

CMD ["node", "dist/app.js"]

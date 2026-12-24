# syntax=docker/dockerfile:1
# Builds @jagoqui/rdd from source; works with `podman build` and `docker build`.
ARG NODE_IMAGE=node:24-slim

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm CI=true HUSKY=0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Corepack reads the pnpm version pinned in `packageManager`.
RUN corepack enable

FROM base AS build
# `--ignore-scripts`: the `prepare` script installs git hooks, which a build image has no use for.
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY tsconfig.json tsdown.config.ts ./
COPY config ./config
COPY ui ./ui
COPY src ./src
RUN pnpm build

FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
# The node image ships a non-root `node` user; the workspace is mounted at /workspace.
USER node
WORKDIR /workspace
ENTRYPOINT ["node", "/app/dist/rdd-mcp.js"]
# Default: stdio, as any MCP client launches it. For HTTP, override the arguments and set RDD_HTTP_TOKEN.
CMD ["--workspace", "/workspace"]

# syntax=docker/dockerfile:1

FROM oven/bun:1.4.4 AS bun

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun

# Install build dependencies with the project's existing frozen lockfile.
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .

# Only public browser configuration may be supplied at build time.
# Never add private credentials as ARG or ENV in this stage.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL} \
    VITE_SUPABASE_PUBLISHABLE_KEY=${VITE_SUPABASE_PUBLISHABLE_KEY} \
    VITE_SUPABASE_PROJECT_ID=${VITE_SUPABASE_PROJECT_ID}

# Select Node only for this container build; leave Lovable's deployment intact.
RUN NITRO_PRESET=node-server NODE_ENV=production bun run build \
    && test -f .output/server/index.mjs

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000

# Nitro output includes the server dependencies and browser assets.
# Source files, environment files, and build tooling stay out of this stage.
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node --input-type=module -e "try { const r = await fetch('http://127.0.0.1:3000/', {signal: AbortSignal.timeout(4000)}); process.exit(r.status === 200 ? 0 : 1); } catch { process.exit(1); }"
CMD ["node", ".output/server/index.mjs"]
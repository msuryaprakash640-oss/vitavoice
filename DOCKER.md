# VitaVoice Docker deployment

## Scope and framework

This configuration packages the existing **TanStack Start v1 / React 19** application using its actual `vite build` script, locked Bun dependencies, and Nitro's **node-server** production target. The installed Vite version is 8; this is not a static SPA or an Nginx-only deployment. Both pages and AI server functions need the Node server.

The container build selects `NITRO_PRESET=node-server` without editing `vite.config.ts`, package scripts, application code, UI, authentication, or database logic. The existing Lovable deployment target is unchanged. No application rebuild or container launch was performed when adding these files.

The production image runs as a non-root user on **port 3000**, using:

```sh
node .output/server/index.mjs
```

Only the generated `.output` folder enters the final image. Build tools and host dependencies do not. Compose adds a read-only filesystem, temporary `/tmp`, bounded logs, graceful shutdown, and localhost-only port publishing. The health check verifies the home page, not external AI or backend credentials.

## Configure environment variables safely

Requirements: Docker Engine with BuildKit and Docker Compose v2, plus network access to the image/package registries during build and the existing backend and AI service at runtime.

From the project root:

```sh
cp .env.docker.example .env.docker.local
chmod 600 .env.docker.local
```

Fill `.env.docker.local` locally with the existing deployment values. Do not paste credentials into chat, commit this file, or put credentials in the Dockerfile. Its `*.local` name is already ignored by Git, and `.dockerignore` excludes all `.env` files from the Docker build context.

| Existing name | When used | Configuration |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Build | Existing public backend URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Build | Existing public/publishable key only; never a privileged key. |
| `VITE_SUPABASE_PROJECT_ID` | Build | Existing public project identifier. |
| `SUPABASE_URL` | Runtime | Existing server backend URL reachable from your Docker host. |
| `SUPABASE_PUBLISHABLE_KEY` | Runtime | Existing server publishable key for the same backend. |
| `SUPABASE_PROJECT_ID` | Runtime | Existing server project identifier. |
| `LOVABLE_API_KEY` | Runtime only | Credential used by the existing AI Gateway SDK. |
| `LOVABLE_AI_GATEWAY_URL` | Runtime, optional | Existing SDK endpoint override, if your deployment already uses one; otherwise omit it. |

All names are preserved. Only the three explicitly listed `VITE_` public values are build arguments and become browser-visible. Changes to those values require a new image build. Private AI credentials are supplied through Compose's runtime environment file, never copied into an image layer or used as build arguments. Runtime environment changes require container recreation, not rebuilding the image.

Lovable provisions AI credentials for its managed hosting; they are not automatically transferred to Docker. The existing AI calls require an authorized runtime credential in the self-hosted environment. If it is unavailable, tracking still works but AI recognition and recommendations cannot be verified or expected to succeed. This configuration does not change providers or create credentials. No service-role key or database password is needed by the account-free application's current flows.

Environment-file injection keeps secrets out of the image, but Docker administrators can inspect container environments. Restrict host access and protect the local file. Do not share the output of `docker compose config` without `--quiet`, or container inspection output containing environment values.

## Exact commands

Run these in the project root after filling the local environment file:

```sh
# Validate configuration without printing environment values.
docker compose --env-file .env.docker.local config --quiet

# Build the production image (this explicitly rebuilds inside Docker).
docker compose --env-file .env.docker.local build

# Start the already-built image and wait for a healthy home page.
docker compose --env-file .env.docker.local up -d --no-build --wait --wait-timeout 120

# Inspect status and recent application logs.
docker compose --env-file .env.docker.local ps
docker compose --env-file .env.docker.local logs --tail=100 vitavoice

# Test the home page and every existing dashboard URL.
for path in / /dashboard /food /exercise /history /analytics /recommendations /settings; do
  curl --fail --silent --show-error --output /dev/null \
    --write-out "$path: %{http_code}\n" "http://localhost:3000$path" || exit 1
done

# Stop containers but retain them.
docker compose --env-file .env.docker.local stop

# Start retained containers again without a build.
docker compose --env-file .env.docker.local start

# Stop and remove containers/network (keeps the image and local env file).
docker compose --env-file .env.docker.local down

# Apply runtime-only environment changes without rebuilding.
docker compose --env-file .env.docker.local up -d --no-build --force-recreate --wait --wait-timeout 120
```

Open **http://localhost:3000**. In a supported browser, verify Get Started, English and Tamil text, microphone permission and voice input, saving a meal and exercise, refreshing to confirm saved records, history and analytics, and generating/playing recommendations with working AI credentials. Hindi support remains unchanged too. HTTP checks alone do not validate these interactive flows.

## Production HTTPS and persistence

- For public deployment, put an HTTPS reverse proxy on the Docker host in front of `127.0.0.1:3000`. Forward the original host and protocol headers and preserve the app's same-origin server-function requests. Do not expose port 3000 directly to the internet.
- Microphone access requires a secure browser context: localhost is allowed for testing; a remote deployment needs HTTPS. Speech recognition and playback still depend on the user's browser/device support.
- Records remain private in the existing browser's localStorage, not in the container. No database container or server-side data volume is added. Moving from the preview to localhost or a new domain creates a different browser origin and does not automatically migrate old records. Stopping/removing Docker containers does not erase records on the same browser origin.
- Existing backend integration is retained as-is; this does not copy a backend database, alter policies, enable sign-in, or change storage behavior.

## Verification performed for this change

Docker is not installed in the editing environment. These files can be statically validated here, but the production image build, container startup, health check, and interactive features must be tested on a Docker host with the commands above. No build was run, as requested.
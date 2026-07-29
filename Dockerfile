# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage — produce the static export (`out/`).
# The app is fully client-rendered (the castle scene is a client-only dynamic
# import; no SSR, API routes or server actions), so `output: 'export'` emits a
# plain HTML/CSS/JS site with no Node runtime needed at serve time.
# ---------------------------------------------------------------------------
FROM node:24-alpine AS builder
WORKDIR /app

# Install against the lockfile first so this layer is cached until deps change.
COPY package.json package-lock.json ./
RUN npm ci

# Build the static export into /app/out.
COPY . .
ENV NEXT_OUTPUT=export
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------------------------------------------------------------------------
# Runtime stage — serve the static site with nginx-alpine.
#
# Hardened to run non-root on a read-only root filesystem:
#   - the full nginx config (non-root, listens on 8080, PID + temp paths in
#     /tmp) replaces the image default, see nginx.conf;
#   - the container runs as the image's unprivileged `nginx` user (UID 101).
#
# Build and run as a single, locked-down container:
#   docker build -t threejs-castle .
#   docker run --rm \
#     --read-only --tmpfs /tmp \
#     --cap-drop ALL \
#     --security-opt no-new-privileges \
#     -p 8080:8080 threejs-castle
# ---------------------------------------------------------------------------
FROM nginx:alpine AS runner

# Full server config (clean URLs + asset caching), replacing the image default.
COPY nginx.conf /etc/nginx/nginx.conf

# Ship only the built site — no Node, no node_modules.
COPY --from=builder /app/out /usr/share/nginx/html

# Serve as the unprivileged nginx user; run nginx directly (no entrypoint that
# would need write access or root).
USER nginx
EXPOSE 8080
ENTRYPOINT ["nginx", "-g", "daemon off;"]

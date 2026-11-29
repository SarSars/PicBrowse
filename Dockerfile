# PicBrowse container image.
# Build and run with:  docker compose up -d --build   (see DOCKER.md)

FROM node:24-slim

WORKDIR /app

# Install dependencies first so code changes don't redo this slow step.
# npm ci installs the Linux builds of sharp and ffmpeg recorded in package-lock.json.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
COPY public ./public
COPY scripts ./scripts

# Settings the app reads from the environment (no config.json needed):
#   PICBROWSE_MEDIA_ROOT  folder to browse (your photos are mounted here)
#   PORT                  port inside the container
#   PICBROWSE_RECENT_DAYS days a new folder stays under "Recently added" (0 = off)
#   XDG_CACHE_HOME        thumbnails go in $XDG_CACHE_HOME/picbrowse
ENV NODE_ENV=production \
    PICBROWSE_MEDIA_ROOT=/media \
    PORT=5000 \
    PICBROWSE_RECENT_DAYS=7 \
    XDG_CACHE_HOME=/cache

# Run as the unprivileged "node" user, with a writable cache folder.
RUN mkdir -p /cache /media && chown node:node /cache
USER node

EXPOSE 5000

# Lets Docker report the container as healthy once the server answers.
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/browse').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]

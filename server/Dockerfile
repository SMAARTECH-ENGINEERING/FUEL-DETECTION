# --- deps: install production dependencies only, in their own layer so
# source-code changes don't invalidate the (slow) npm install cache ---
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# --- runtime: copy installed deps + source, run as a non-root user ---
FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Non-root user — the node:alpine images already ship a `node` user/group.
RUN mkdir -p logs uploads && chown -R node:node /app
COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node . .
USER node

EXPOSE 5000

# Matches Module 1's /health endpoint — used for container orchestration
# readiness/liveness probes (Docker's own HEALTHCHECK, or a Kubernetes
# probe pointed at the same path).
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||5000)+(process.env.API_PREFIX||'/api/v1')+'/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "src/server.js"]

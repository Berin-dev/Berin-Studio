FROM node:22-alpine AS builder
WORKDIR /app
COPY docker/base-agentkit-mcp/package.json docker/base-agentkit-mcp/tsconfig.json ./
COPY docker/base-agentkit-mcp/src ./src
RUN npm install && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S berin && adduser -S berin -G berin
COPY --from=builder /app /app
USER berin
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "dist/index.js"]

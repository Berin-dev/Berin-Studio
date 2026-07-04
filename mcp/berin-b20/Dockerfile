FROM node:22-alpine AS builder
WORKDIR /app

COPY sdk/package.json sdk/tsconfig.json ./sdk/
COPY sdk/src ./sdk/src
RUN cd sdk && npm install && npm run build

COPY mcp/berin-b20/package.json mcp/berin-b20/tsconfig.json ./mcp/berin-b20/
COPY mcp/berin-b20/src ./mcp/berin-b20/src
RUN cd mcp/berin-b20 && npm install && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S berin && adduser -S berin -G berin

COPY --from=builder /app/sdk /app/sdk
COPY --from=builder /app/mcp/berin-b20 /app/mcp/berin-b20

USER berin
WORKDIR /app/mcp/berin-b20
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "dist/index.js"]

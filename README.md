# Berin Studio

Agent infrastructure for Berin: MCP tools, Hermes orchestration, and Railway/Docker deploy configs.

## Layout

| Path | Role |
|------|------|
| `mcp/berin-b20` | MCP server — launchpad tools, token lookup, trending |
| `agent/hermes` | Hermes agent — skills, bundles, Railway image |
| `docker/` | OpenClaw gateway bridge and Base AgentKit MCP |

## Requirements

- Node 20+
- [@Berin-dev/Berin-SDK](https://github.com/Berin-dev/Berin-SDK) (pulled via npm)
- PostgreSQL for MCP partner/agent routes (optional locally)

## MCP (local)

```bash
cp mcp/berin-b20/.env.example mcp/berin-b20/.env
npm install
npm run build:mcp
npm run start:mcp
```

## Deploy

See `agent/hermes/railway.toml`, `mcp/berin-b20/railway.toml`, and `docker/*/railway.toml`.  
Web app lives in [Berin-dev/berin](https://github.com/Berin-dev/berin) (private).

## Related repos

- [Berin-SDK](https://github.com/Berin-dev/Berin-SDK) — TypeScript SDK (public)
- [berincontrack](https://github.com/Berin-dev/berincontrack) — contracts (private)

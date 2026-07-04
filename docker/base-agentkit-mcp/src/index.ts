import express from 'express';
import { randomUUID } from 'node:crypto';
import { AgentKit } from '@coinbase/agentkit';
import { getMcpTools } from '@coinbase/agentkit-model-context-protocol';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

const PORT = Number(process.env.PORT ?? 8080);
const BEARER_TOKEN = process.env.BASE_MCP_TOKEN ?? '';
const CHAIN_ID = process.env.CHAIN_ID ?? '84532';

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!BEARER_TOKEN) {
    return res.status(503).json({ error: 'BASE_MCP_TOKEN not configured' });
  }
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ') || header.slice(7) !== BEARER_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

async function createAgentKitMcpServer() {
  const cdpApiKeyName = process.env.CDP_API_KEY_NAME;
  const cdpApiKeyPrivateKey = process.env.CDP_API_KEY_PRIVATE_KEY;
  if (!cdpApiKeyName || !cdpApiKeyPrivateKey) {
    throw new Error('CDP_API_KEY_NAME and CDP_API_KEY_PRIVATE_KEY are required');
  }

  const networkId = CHAIN_ID === '8453' ? 'base-mainnet' : 'base-sepolia';
  const agentKit = await AgentKit.from({
    cdpApiKeyName,
    cdpApiKeyPrivateKey,
    networkId,
  });

  const { tools, toolHandler } = await getMcpTools(agentKit);
  const server = new McpServer({ name: 'base-agentkit', version: '0.1.0' });

  for (const tool of tools) {
    const toolName = tool.name;
    const description = tool.description ?? toolName;
    // AgentKit tools expose JSON Schema; register with passthrough zod record
    server.tool(toolName, description, { input: z.record(z.unknown()).optional() }, async (args) => {
      const payload = (args as { input?: Record<string, unknown> }).input ?? args;
      try {
        const result = await toolHandler(toolName, payload);
        const text = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
        return { content: [{ type: 'text' as const, text }] };
      } catch (e) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ error: String(e) }) }],
          isError: true,
        };
      }
    });
  }

  return server;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'base-agentkit-mcp',
    chainId: CHAIN_ID,
    cdpConfigured: Boolean(process.env.CDP_API_KEY_NAME && process.env.CDP_API_KEY_PRIVATE_KEY),
  });
});

const transports = new Map<string, StreamableHTTPServerTransport>();

app.post('/mcp', requireAuth, async (req, res) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  try {
    let transport: StreamableHTTPServerTransport;

    if (sessionId && transports.has(sessionId)) {
      transport = transports.get(sessionId)!;
    } else if (!sessionId && isInitializeRequest(req.body)) {
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (id) => transports.set(id, transport),
      });
      transport.onclose = () => {
        const sid = transport.sessionId;
        if (sid) transports.delete(sid);
      };

      const server = await createAgentKitMcpServer();
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
      return;
    } else {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Bad Request: invalid MCP session' },
        id: null,
      });
      return;
    }

    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    console.error('[base-agentkit-mcp]', e);
    if (!res.headersSent) res.status(500).json({ error: String(e) });
  }
});

app.get('/mcp', requireAuth, async (req, res) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  if (!sessionId || !transports.has(sessionId)) {
    res.status(400).send('Invalid session');
    return;
  }
  await transports.get(sessionId)!.handleRequest(req, res);
});

app.delete('/mcp', requireAuth, async (req, res) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  if (!sessionId || !transports.has(sessionId)) {
    res.status(400).send('Invalid session');
    return;
  }
  await transports.get(sessionId)!.handleRequest(req, res);
});

app.listen(PORT, () => {
  console.log(`[base-agentkit-mcp] listening on :${PORT}`);
});

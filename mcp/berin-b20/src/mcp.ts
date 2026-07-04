import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Address } from 'viem';
import { getConfig } from './config.js';
import {
  buildDeployPayload,
  buildMarketingPack,
  compareLaunches,
  findTokensOnChain,
  getChainStatus,
  getMarketQuotes,
  getPartnerInfo,
  getTrendingTokens,
  getToken,
  listLaunches,
  recommendTokenomics,
  resolveConfig,
  validateLaunchConfig,
} from './tools.js';

const chainKeySchema = z
  .enum(['base', 'robinhood'])
  .optional()
  .describe('Target chain (default from CHAIN_KEY env)');

export function createMcpServer(walletAddress?: string) {
  const server = new McpServer({
    name: 'berin-b20',
    version: '0.2.0',
  });

  server.tool(
    'validate_launch_config',
    'Validate token launch parameters for Berin launchpad (Base B20 or Robinhood ERC-20)',
    {
      name: z.string().describe('Token name'),
      symbol: z.string().describe('Token symbol (2-8 uppercase alphanumeric)'),
      marketCap: z.number().optional().describe('Market cap target in ETH: 1, 5, 10, or 20'),
      preset: z.enum(['standard', 'legacy']).optional().describe('Pool style'),
      vaultPct: z.number().optional().describe('Team allocation % (0-30)'),
      lockupDays: z.number().optional(),
      vestingDays: z.number().optional(),
      devBuyEth: z.number().optional().describe('ETH to buy at launch'),
      image: z.string().optional(),
      metadata: z.string().optional(),
      chainKey: chainKeySchema,
    },
    async (args) => {
      const result = validateLaunchConfig(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    'build_deploy_payload',
    'Build unsigned Berin launch config for Privy wallet signing in web UI',
    {
      name: z.string(),
      symbol: z.string(),
      marketCap: z.number().optional(),
      preset: z.enum(['standard', 'legacy']).optional(),
      vaultPct: z.number().optional(),
      lockupDays: z.number().optional(),
      vestingDays: z.number().optional(),
      devBuyEth: z.number().optional(),
      image: z.string().optional(),
      metadata: z.string().optional(),
      description: z.string().optional(),
      chainKey: chainKeySchema,
      walletAddress: z.string().optional().describe('Creator wallet (defaults to X-Wallet-Address header)'),
    },
    async (args) => {
      const config = resolveConfig(args.chainKey);
      const wallet = (args.walletAddress ?? walletAddress) as Address | undefined;
      if (!wallet || !/^0x[0-9a-fA-F]{40}$/.test(wallet)) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: 'walletAddress required' }) }],
          isError: true,
        };
      }

      const validated = validateLaunchConfig(args);
      if (!validated.ok) {
        return {
          content: [{ type: 'text', text: JSON.stringify(validated) }],
          isError: true,
        };
      }

      const payload = buildDeployPayload(config, {
        walletAddress: wallet,
        ...validated.value,
        description: args.description,
      });

      return {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        isError: !payload.ok,
      };
    }
  );

  server.tool(
    'recommend_tokenomics',
    'Suggest market cap, vault, vesting, and dev buy based on narrative tier',
    {
      narrativeTier: z
        .enum(['meme', 'project', 'fair', 'high_conviction'])
        .optional()
        .describe('Launch style'),
      vaultIntent: z.enum(['none', 'small', 'team']).optional(),
      devBuyEth: z.number().optional(),
      chainKey: chainKeySchema,
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(recommendTokenomics(args), null, 2) }],
    })
  );

  server.tool(
    'build_marketing_pack',
    'Generate launch tweet, thread, Telegram copy, and Uniswap URL template',
    {
      name: z.string(),
      symbol: z.string(),
      chainKey: chainKeySchema,
      description: z.string().optional(),
      marketCap: z.number().optional(),
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(buildMarketingPack(args), null, 2) }],
    })
  );

  server.tool(
    'get_chain_status',
    'List supported chains and contract configuration status (active + all chains)',
    { chainKey: chainKeySchema },
    async (args) => {
      const config = args.chainKey ? resolveConfig(args.chainKey) : getConfig();
      return {
        content: [{ type: 'text', text: JSON.stringify(getChainStatus(config), null, 2) }],
      };
    }
  );

  server.tool(
    'compare_launches',
    'Search and rank on-platform launches by symbol or narrative',
    {
      symbol: z.string().optional(),
      narrative: z.string().optional(),
      limit: z.number().optional(),
      chainKey: chainKeySchema,
    },
    async (args) => {
      try {
        const config = resolveConfig(args.chainKey);
        const result = await compareLaunches(config, args);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'list_launches',
    'List recent Berin token launches from on-chain factory events',
    {
      launcher: z.string().optional().describe('Filter by launcher wallet'),
      tokenAddress: z.string().optional(),
      limit: z.number().optional().describe('Max results (default 50)'),
      chainKey: chainKeySchema,
    },
    async (args) => {
      try {
        const config = resolveConfig(args.chainKey);
        const launches = await listLaunches(config, {
          launcher: args.launcher as Address | undefined,
          tokenAddress: args.tokenAddress as Address | undefined,
          limit: args.limit,
        });
        return { content: [{ type: 'text', text: JSON.stringify({ ok: true, launches }, null, 2) }] };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'get_token',
    'Get details for a launched token by address',
    {
      tokenAddress: z.string().describe('Token contract address'),
      chainKey: chainKeySchema,
    },
    async (args) => {
      try {
        const config = resolveConfig(args.chainKey);
        const token = await getToken(config, args.tokenAddress as Address);
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: true, token }, null, 2) }],
          isError: !token,
        };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'get_network_status',
    'Alias for get_chain_status — network and contract configuration',
    { chainKey: chainKeySchema },
    async (args) => {
      const config = args.chainKey ? resolveConfig(args.chainKey) : getConfig();
      return {
        content: [{ type: 'text', text: JSON.stringify(getChainStatus(config), null, 2) }],
      };
    }
  );

  server.tool(
    'get_market_quotes',
    'Live spot prices for ETH, BTC, SOL via CoinGecko (global USD — same on all chains)',
    {
      symbols: z
        .array(z.string())
        .optional()
        .describe('Symbols e.g. ["eth","btc"]. Default ["eth"].'),
    },
    async (args) => {
      try {
        const symbols = args.symbols?.length ? args.symbols : ['eth'];
        const quotes = await getMarketQuotes(symbols);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: true,
                  quotes,
                  note: 'Spot price is global — identical on Base, Robinhood, and Ethereum mainnet.',
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'find_tokens_on_chain',
    'Find tokens on a specific chain (Base/Robinhood) by market cap and age — e.g. ~$500k MC in last 24h. Uses GeckoTerminal + Berin launches. NOT global CoinGecko trending.',
    {
      chainKey: chainKeySchema,
      maxAgeHours: z
        .number()
        .optional()
        .describe('Only tokens/pools from the last N hours (default 24)'),
      targetMarketCapUsd: z
        .number()
        .optional()
        .describe('Target market cap in USD, e.g. 500000 for ~500k (default 500000)'),
      tolerancePct: z
        .number()
        .optional()
        .describe('Market cap tolerance % around target (default 50 → 250k–750k for 500k target)'),
      limit: z.number().optional().describe('Max results (default 10)'),
      includeBerinLaunches: z.boolean().optional().describe('Include Berin factory launches (default true)'),
      includeGeckoPools: z.boolean().optional().describe('Include GeckoTerminal new/trending pools (default true)'),
    },
    async (args) => {
      try {
        const config = resolveConfig(args.chainKey);
        const result = await findTokensOnChain(config, args);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'get_trending_tokens',
    'Top trending crypto tokens on CoinGecko (hype / viral / popular right now)',
    {
      limit: z.number().optional().describe('How many tokens (default 10, max 15)'),
    },
    async (args) => {
      try {
        const limit = Math.min(args.limit ?? 10, 15);
        const tokens = await getTrendingTokens(limit);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ ok: true, tokens, source: 'coingecko_trending' }, null, 2),
            },
          ],
        };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    'get_partner_info',
    'List active Berin partner API integrations (read-only)',
    {},
    async () => {
      try {
        const info = await getPartnerInfo(getConfig());
        return { content: [{ type: 'text', text: JSON.stringify(info, null, 2) }] };
      } catch (e) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: String(e) }) }],
          isError: true,
        };
      }
    }
  );

  return server;
}

import { createPublicClient, http, type Address, type Chain } from 'viem';
import { base } from 'viem/chains';
import {
  LaunchConfigBuilder,
  TOKEN_CREATED_EVENT,
  validateLaunchParams,
  getChainProfile,
  getChainProfileById,
  listSupportedChains,
  parseChainKey,
  type ChainKey,
  type LaunchpadAddresses,
} from '@berin-b20/sdk';
import { keccak256, parseEther, toBytes, type Hex } from 'viem';
import type { AppConfig } from './config.js';
import { getConfig } from './config.js';

const robinhoodChain = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.mainnet.chain.robinhood.com'] } },
} as const satisfies Chain;

function viemChainForId(chainId: number): Chain {
  if (chainId === 8453) return base;
  if (chainId === 4663 || chainId === 46630) return robinhoodChain;
  const profile = getChainProfileById(chainId);
  if (profile) {
    return {
      id: profile.chainId,
      name: profile.name,
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: [profile.rpcUrl] } },
    } as Chain;
  }
  return base;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createPublicClientForConfig(config: AppConfig): any {
  return createPublicClient({
    chain: viemChainForId(config.chainId),
    transport: http(config.rpcUrl),
  });
}

export function resolveConfig(chainKey?: string): AppConfig {
  return chainKey ? getConfig(chainKey) : getConfig();
}

export function validateLaunchConfig(input: {
  name?: string;
  symbol?: string;
  marketCap?: number;
  preset?: 'standard' | 'legacy';
  vaultPct?: number;
  lockupDays?: number;
  vestingDays?: number;
  devBuyEth?: number;
  image?: string;
  metadata?: string;
  chainKey?: string;
}) {
  const name = input.name?.trim() ?? '';
  const symbol = input.symbol?.trim().toUpperCase() ?? '';
  if (name.length < 2 || name.length > 64) {
    return { ok: false as const, error: 'name must be 2-64 characters' };
  }
  if (!/^[A-Z0-9]{2,8}$/.test(symbol)) {
    return { ok: false as const, error: 'symbol must be 2-8 uppercase alphanumeric' };
  }

  const validation = validateLaunchParams({
    marketCap: input.marketCap,
    preset: input.preset,
    vaultPct: input.vaultPct,
    lockupDays: input.lockupDays,
    vestingDays: input.vestingDays,
    devBuyEth: input.devBuyEth,
    image: input.image,
    metadata: input.metadata,
  });
  if (!validation.ok) return validation;

  const chainKey = parseChainKey(input.chainKey);

  return {
    ok: true as const,
    value: { name, symbol, chainKey, ...validation.value },
  };
}

export function recommendTokenomics(input: {
  narrativeTier?: 'meme' | 'project' | 'fair' | 'high_conviction';
  vaultIntent?: 'none' | 'small' | 'team';
  devBuyEth?: number;
  chainKey?: string;
}) {
  const tier = input.narrativeTier ?? 'meme';
  const vaultIntent = input.vaultIntent ?? 'none';
  const chainKey = parseChainKey(input.chainKey);

  let marketCap = 10;
  let vaultPct = 0;
  let lockupDays = 30;
  let vestingDays = 90;
  let devBuyEth = input.devBuyEth ?? 0;
  let preset: 'standard' | 'legacy' = 'standard';
  let rationale = '';

  switch (tier) {
    case 'meme':
      marketCap = 10;
      vaultPct = vaultIntent === 'small' ? 5 : 0;
      devBuyEth = devBuyEth || 0.1;
      rationale = 'Memecoin: moderate cap, minimal team allocation, small optional dev buy.';
      break;
    case 'project':
      marketCap = 20;
      vaultPct = vaultIntent === 'team' ? 15 : 10;
      lockupDays = 30;
      vestingDays = 90;
      rationale = 'Project token: higher cap with team vesting for credibility.';
      break;
    case 'fair':
      marketCap = 5;
      vaultPct = 0;
      devBuyEth = 0;
      rationale = 'Fair launch: no team vault, no dev buy, accessible entry cap.';
      break;
    case 'high_conviction':
      marketCap = 10;
      devBuyEth = devBuyEth || 0.5;
      vaultPct = 5;
      rationale = 'High conviction: standard cap with signal dev buy and small team slice.';
      break;
  }

  if (marketCap > 20) marketCap = 20;
  if (marketCap < 1) marketCap = 1;
  if (![1, 5, 10, 20].includes(marketCap)) marketCap = 10;

  const validated = validateLaunchConfig({
    marketCap,
    preset,
    vaultPct,
    lockupDays,
    vestingDays,
    devBuyEth,
    chainKey,
    name: 'PLACEHOLDER',
    symbol: 'XX',
  });

  return {
    ok: validated.ok,
    chainKey,
    tokenStandard: getChainProfile(chainKey).tokenStandard,
    recommendation: {
      marketCap,
      preset,
      vaultPct,
      lockupDays,
      vestingDays,
      devBuyEth,
    },
    rationale,
    validation: validated.ok ? validated.value : { error: (validated as { error: string }).error },
  };
}

export function buildMarketingPack(input: {
  name: string;
  symbol: string;
  chainKey?: string;
  description?: string;
  marketCap?: number;
}) {
  const chainKey = parseChainKey(input.chainKey);
  const profile = getChainProfile(chainKey);
  const symbol = input.symbol.toUpperCase();
  const desc = input.description?.trim() || `${input.name} on ${profile.name}`;
  const mcap = input.marketCap ?? 10;

  const swapUrl = profile.uniswapSwapUrl('TOKEN_ADDRESS' as Address);

  const launchTweet = `🚀 $${symbol} is live on ${profile.name} via Berin\n\n${desc.slice(0, 120)}\n\n⚡ One-tx launch · Uniswap v4 · 75% creator fees`;

  const thread = [
    launchTweet,
    `What is $${symbol}? ${desc.slice(0, 200)}`,
    `Tokenomics: ${mcap} ETH market cap target · standard Uniswap v4 pool · creator earns 75% of trading fees.`,
    `Trade: ${swapUrl.replace('TOKEN_ADDRESS', '<token-address>')}`,
  ];

  const telegram = `**${input.name} ($${symbol}) is live**\n\n${desc}\n\n• Chain: ${profile.name}\n• Market cap target: ${mcap} ETH\n• Creator fee share: 75%\n• Launchpad: Berin`;

  return {
    ok: true,
    chainKey,
    chainId: profile.chainId,
    tokenStandard: profile.tokenStandard,
    launchTweet: launchTweet.slice(0, 280),
    thread,
    telegram,
    oneLiner: desc.slice(0, 200),
    uniswapSwapUrlTemplate: swapUrl,
    hashtags: ['#Berin', `#${symbol}`, profile.tokenStandard === 'b20' ? '#Base' : '#RobinhoodChain'],
  };
}

export function buildDeployPayload(
  config: AppConfig,
  params: {
    walletAddress: Address;
    name: string;
    symbol: string;
    marketCap: number;
    preset: 'standard' | 'legacy';
    vaultPct: number;
    lockupDays: number;
    vestingDays: number;
    devBuyEth: number;
    image: string;
    metadata: string;
    description?: string;
    chainKey?: ChainKey;
  }
) {
  if (!config.contractsConfigured) {
    return { ok: false as const, error: 'Launchpad contracts are not configured for this chain' };
  }
  if (config.treasuryAddress === '0x0000000000000000000000000000000000000000') {
    return { ok: false as const, error: 'Treasury address is not configured' };
  }

  const salt = keccak256(toBytes(`${params.name}-${params.symbol}-${Date.now()}`)) as Hex;
  const weth = config.profile.weth;

  let builder = new LaunchConfigBuilder(config.chainId, config.addresses)
    .token({
      name: params.name,
      symbol: params.symbol,
      salt,
      tokenAdmin: params.walletAddress,
      image: params.image,
      metadata: params.metadata || params.description || '',
      context: 'berin-b20',
    })
    .pool({ marketCapEth: params.marketCap, preset: params.preset, pairedToken: weth })
    .rewards({
      creator: params.walletAddress,
      treasury: config.treasuryAddress,
      creatorAdmin: params.walletAddress,
      treasuryAdmin: config.treasuryAddress,
      profile: 'standard',
    });

  if (params.vaultPct > 0) {
    builder = builder.vault({
      percentage: params.vaultPct,
      lockupDays: params.lockupDays,
      vestingDays: params.vestingDays,
      admin: params.walletAddress,
    });
  }

  if (params.devBuyEth > 0) {
    builder = builder.devBuy({
      ethAmount: parseEther(params.devBuyEth.toString()),
      minAmountOut: 0n,
      recipient: params.walletAddress,
    });
  }

  const launchConfig = builder.build();

  return {
    ok: true as const,
    value: {
      action: 'deploy',
      chainId: config.chainId,
      chainKey: config.chainKey,
      tokenStandard: config.profile.tokenStandard,
      walletAddress: params.walletAddress,
      name: params.name,
      symbol: params.symbol,
      marketCap: params.marketCap,
      preset: params.preset,
      vaultPct: params.vaultPct,
      lockupDays: params.lockupDays,
      vestingDays: params.vestingDays,
      devBuyEth: params.devBuyEth,
      description: params.description ?? '',
      launchConfig,
      note: 'User must sign deploy transaction via Privy wallet in Berin web UI. Agent does not hold private keys.',
    },
  };
}

export async function listLaunches(
  config: AppConfig,
  options?: { launcher?: Address; tokenAddress?: Address; limit?: number }
) {
  const client = createPublicClientForConfig(config);
  const factory = config.addresses.factory;
  if (factory === '0x0000000000000000000000000000000000000000') {
    return [];
  }

  const fromBlock = config.factoryDeployBlock ?? 'earliest';
  const args: Record<string, unknown> = {};
  if (options?.launcher) args.msgSender = options.launcher;
  if (options?.tokenAddress) args.tokenAddress = options.tokenAddress;

  const logs = await client.getLogs({
    address: factory,
    event: TOKEN_CREATED_EVENT,
    fromBlock,
    ...(Object.keys(args).length ? { args } : {}),
  });

  const limit = options?.limit ?? 50;
  const slice = logs.slice(-limit).reverse();

  return Promise.all(
    slice.map(async (log: { args: Record<string, unknown>; blockHash: `0x${string}`; blockNumber: bigint; transactionHash: string }) => {
      const eventArgs = log.args as {
        msgSender: Address;
        tokenAddress: Address;
        tokenAdmin: Address;
        tokenMetadata: string;
        tokenImage: string;
        tokenName: string;
        tokenSymbol: string;
        tokenContext: string;
        extensions: Address[];
      };

      let launchedAt = new Date().toISOString();
      try {
        const block = await client.getBlock({ blockHash: log.blockHash });
        launchedAt = new Date(Number(block.timestamp) * 1000).toISOString();
      } catch {
        // keep default
      }

      return {
        address: eventArgs.tokenAddress,
        name: eventArgs.tokenName || 'Unknown',
        symbol: eventArgs.tokenSymbol || '???',
        launcher: eventArgs.msgSender,
        tokenAdmin: eventArgs.tokenAdmin,
        image: eventArgs.tokenImage || '',
        metadata: eventArgs.tokenMetadata || '',
        context: eventArgs.tokenContext || '',
        chainKey: config.chainKey,
        chainId: config.chainId,
        launchedAt,
        blockNumber: log.blockNumber.toString(),
        txHash: log.transactionHash,
        extensions: eventArgs.extensions ?? [],
      };
    })
  );
}

export async function compareLaunches(
  config: AppConfig,
  input: { symbol?: string; narrative?: string; limit?: number }
) {
  const launches = await listLaunches(config, { limit: input.limit ?? 100 });
  const symbol = input.symbol?.trim().toUpperCase();
  const narrative = input.narrative?.trim().toLowerCase();

  let filtered = launches;
  if (symbol) {
    filtered = launches.filter(
      (l) =>
        l.symbol.toUpperCase().includes(symbol) ||
        l.name.toLowerCase().includes(symbol.toLowerCase())
    );
  }
  if (narrative) {
    filtered = filtered.filter(
      (l) =>
        l.metadata.toLowerCase().includes(narrative) ||
        l.name.toLowerCase().includes(narrative)
    );
  }

  const ranked = filtered
    .slice(0, 20)
    .map((l) => ({
      ...l,
      recencyScore: Date.parse(l.launchedAt) || 0,
    }))
    .sort((a, b) => b.recencyScore - a.recencyScore);

  return {
    ok: true,
    chainKey: config.chainKey,
    query: { symbol, narrative },
    totalOnChain: launches.length,
    matches: ranked.length,
    launches: ranked,
  };
}

export async function getToken(config: AppConfig, tokenAddress: Address) {
  const launches = await listLaunches(config, { tokenAddress, limit: 1 });
  return launches[0] ?? null;
}

export function getChainStatus(config?: AppConfig) {
  const cfg = config ?? getConfig();
  return {
    activeChain: {
      chainKey: cfg.chainKey,
      chainId: cfg.chainId,
      name: cfg.profile.name,
      tokenStandard: cfg.profile.tokenStandard,
      contractsConfigured: cfg.contractsConfigured,
      treasuryConfigured: cfg.treasuryAddress !== '0x0000000000000000000000000000000000000000',
      rpcUrl: cfg.rpcUrl.replace(/\/\/.*@/, '//***@'),
      addresses: cfg.addresses,
    },
    supportedChains: listSupportedChains().map((c) => ({
      ...c,
      contractsConfigured: areContractsConfiguredForKey(c.chainKey),
    })),
    features: {
      oneTxLaunch: true,
      uniswapV4: true,
      dynamicFees: '1.2% base, 3% max',
      creatorShare: '75%',
      platformFee: '20%',
      treasuryFee: '5%',
      partnerApi: 'invite-only via Berin team',
      staking: false,
    },
  };
}

function areContractsConfiguredForKey(chainKey: ChainKey): boolean {
  const cfg = getConfig(chainKey);
  return cfg.contractsConfigured;
}

/** @deprecated use getChainStatus */
export function getNetworkStatus(config: AppConfig) {
  return getChainStatus(config);
}

const MARKET_SYMBOL_IDS: Record<string, string> = {
  eth: 'ethereum',
  ethereum: 'ethereum',
  btc: 'bitcoin',
  bitcoin: 'bitcoin',
  sol: 'solana',
  solana: 'solana',
};

export type MarketQuote = {
  symbol: string;
  name: string;
  usd: number;
  change24hPct: number | null;
  fetchedAt: string;
};

export type TrendingToken = {
  rank: number;
  symbol: string;
  name: string;
  usd: number | null;
  change24hPct: number | null;
};

export async function getMarketQuotes(symbols: string[]): Promise<MarketQuote[]> {
  const ids = [...new Set(symbols.map((s) => MARKET_SYMBOL_IDS[s.toLowerCase()] ?? s.toLowerCase()))];
  if (ids.length === 0) ids.push('ethereum');

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(',')}&vs_currencies=usd&include_24hr_change=true`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);

  const data = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
  const now = new Date().toISOString();
  const idToSymbol: Record<string, string> = { ethereum: 'ETH', bitcoin: 'BTC', solana: 'SOL' };

  return Object.entries(data).map(([id, row]) => ({
    symbol: idToSymbol[id] ?? id.toUpperCase(),
    name: id,
    usd: row.usd ?? 0,
    change24hPct: row.usd_24h_change ?? null,
    fetchedAt: now,
  }));
}

function getGeckoNetworkSlug(chainKey: ChainKey): string | null {
  if (chainKey === 'base' || chainKey === 'robinhood') return 'base';
  return null;
}

export type OnChainTokenMatch = {
  source: 'gecko_new_pool' | 'gecko_trending_pool' | 'berin_launch';
  tokenAddress: string;
  symbol: string;
  name: string;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  poolCreatedAt: string;
  ageHours: number;
  geckoUrl: string | null;
  berinUrl: string | null;
  launcher?: Address;
};

type GeckoIncludedToken = {
  id: string;
  attributes?: { address?: string; symbol?: string; name?: string };
};

async function fetchGeckoPools(
  network: string,
  kind: 'new_pools' | 'trending_pools',
  pages = 2
): Promise<OnChainTokenMatch[]> {
  const out: OnChainTokenMatch[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= pages; page++) {
    const url = `https://api.geckoterminal.com/api/v2/networks/${network}/${kind}?page=${page}&include=base_token`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) break;

    const json = (await res.json()) as {
      data?: Array<{
        attributes?: Record<string, string | null>;
        relationships?: { base_token?: { data?: { id?: string } } };
      }>;
      included?: GeckoIncludedToken[];
    };

    const included = json.included ?? [];
    const tokenById = new Map(included.map((t) => [t.id, t]));

    for (const row of json.data ?? []) {
      const attrs = row.attributes ?? {};
      const tokenId = row.relationships?.base_token?.data?.id;
      const token = tokenId ? tokenById.get(tokenId) : undefined;
      const tokenAddress = token?.attributes?.address?.toLowerCase();
      if (!tokenAddress || seen.has(tokenAddress)) continue;
      seen.add(tokenAddress);

      const poolCreatedAt = String(attrs.pool_created_at ?? new Date().toISOString());
      const ageHours = (Date.now() - Date.parse(poolCreatedAt)) / 3_600_000;

      out.push({
        source: kind === 'new_pools' ? 'gecko_new_pool' : 'gecko_trending_pool',
        tokenAddress,
        symbol: (token?.attributes?.symbol ?? '???').toUpperCase(),
        name: token?.attributes?.name ?? token?.attributes?.symbol ?? 'Unknown',
        marketCapUsd: attrs.market_cap_usd ? Number(attrs.market_cap_usd) : null,
        fdvUsd: attrs.fdv_usd ? Number(attrs.fdv_usd) : null,
        volume24hUsd: attrs.volume_usd ? Number((attrs.volume_usd as unknown as { h24?: string })?.h24 ?? attrs.volume_usd) : null,
        priceChange24hPct: attrs.price_change_percentage
          ? Number((attrs.price_change_percentage as unknown as { h24?: string })?.h24 ?? attrs.price_change_percentage)
          : null,
        poolCreatedAt,
        ageHours: Math.round(ageHours * 10) / 10,
        geckoUrl: `https://www.geckoterminal.com/${network}/tokens/${tokenAddress}`,
        berinUrl: null,
      });
    }
  }

  return out;
}

export async function fetchTokenMarketFromGecko(
  tokenAddress: string,
  chainKey: ChainKey
): Promise<{
  marketCapUsd: number | null;
  fdvUsd: number | null;
  priceUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
} | null> {
  const network = getGeckoNetworkSlug(chainKey);
  if (!network) return null;

  const url = `https://api.geckoterminal.com/api/v2/networks/${network}/tokens/${tokenAddress.toLowerCase()}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    data?: { attributes?: Record<string, string | { h24?: string }> };
  };
  const attrs = json.data?.attributes;
  if (!attrs) return null;

  return {
    priceUsd: attrs.price_usd ? Number(attrs.price_usd) : null,
    marketCapUsd: attrs.market_cap_usd ? Number(attrs.market_cap_usd) : null,
    fdvUsd: attrs.fdv_usd ? Number(attrs.fdv_usd) : null,
    volume24hUsd: attrs.volume_usd
      ? Number(typeof attrs.volume_usd === 'object' ? attrs.volume_usd.h24 : attrs.volume_usd)
      : null,
    priceChange24hPct: attrs.price_change_percentage
      ? Number(
          typeof attrs.price_change_percentage === 'object'
            ? attrs.price_change_percentage.h24
            : attrs.price_change_percentage
        )
      : null,
  };
}

function effectiveMarketCap(row: OnChainTokenMatch): number | null {
  return row.marketCapUsd ?? row.fdvUsd;
}

export async function findTokensOnChain(
  config: AppConfig,
  input: {
    maxAgeHours?: number;
    targetMarketCapUsd?: number;
    tolerancePct?: number;
    limit?: number;
    includeBerinLaunches?: boolean;
    includeGeckoPools?: boolean;
  }
) {
  const maxAgeHours = input.maxAgeHours ?? 24;
  const targetMc = input.targetMarketCapUsd ?? 500_000;
  const tolerancePct = input.tolerancePct ?? 50;
  const minMc = targetMc * (1 - tolerancePct / 100);
  const maxMc = targetMc * (1 + tolerancePct / 100);
  const limit = Math.min(input.limit ?? 10, 20);
  const cutoffMs = Date.now() - maxAgeHours * 3_600_000;
  const network = getGeckoNetworkSlug(config.chainKey);

  const candidates: OnChainTokenMatch[] = [];

  if (input.includeGeckoPools !== false && network) {
    const [newPools, trendingPools] = await Promise.all([
      fetchGeckoPools(network, 'new_pools', 3),
      fetchGeckoPools(network, 'trending_pools', 2),
    ]);
    candidates.push(...newPools, ...trendingPools);
  }

  if (input.includeBerinLaunches !== false) {
    const launches = await listLaunches(config, { limit: 100 });
    const geckoNetwork = network ?? 'base_sepolia';
    for (const launch of launches) {
      const launchedMs = Date.parse(launch.launchedAt);
      if (Number.isNaN(launchedMs) || launchedMs < cutoffMs) continue;

      const market = await fetchTokenMarketFromGecko(launch.address, config.chainKey);
      const ageHours = (Date.now() - launchedMs) / 3_600_000;
      const addr = launch.address.toLowerCase();

      candidates.push({
        source: 'berin_launch',
        tokenAddress: addr,
        symbol: launch.symbol,
        name: launch.name,
        marketCapUsd: market?.marketCapUsd ?? null,
        fdvUsd: market?.fdvUsd ?? null,
        volume24hUsd: market?.volume24hUsd ?? null,
        priceChange24hPct: market?.priceChange24hPct ?? null,
        poolCreatedAt: launch.launchedAt,
        ageHours: Math.round(ageHours * 10) / 10,
        geckoUrl: `https://www.geckoterminal.com/${geckoNetwork}/tokens/${addr}`,
        berinUrl: `/tokens/${addr}`,
        launcher: launch.launcher,
      });
    }
  }

  const recent = candidates
    .filter((c) => Date.parse(c.poolCreatedAt) >= cutoffMs)
    .sort((a, b) => Date.parse(b.poolCreatedAt) - Date.parse(a.poolCreatedAt));

  const deduped = [...new Map(recent.map((r) => [r.tokenAddress, r])).values()];

  const inRange = deduped.filter((row) => {
    const mc = effectiveMarketCap(row);
    return mc != null && mc >= minMc && mc <= maxMc;
  });

  inRange.sort((a, b) => {
    const da = Math.abs((effectiveMarketCap(a) ?? 0) - targetMc);
    const db = Math.abs((effectiveMarketCap(b) ?? 0) - targetMc);
    return da - db;
  });

  const nearest = [...deduped]
    .filter((row) => effectiveMarketCap(row) != null)
    .sort((a, b) => {
      const da = Math.abs((effectiveMarketCap(a) ?? 0) - targetMc);
      const db = Math.abs((effectiveMarketCap(b) ?? 0) - targetMc);
      return da - db;
    })
    .slice(0, limit);

  const primaryTokens = (inRange.length > 0 ? inRange : nearest).slice(0, limit);
  const usedFallback = inRange.length === 0 && nearest.length > 0;

  return {
    ok: true,
    chainKey: config.chainKey,
    chainName: config.profile.name,
    geckoNetwork: network,
    supplementalChain: null,
    query: {
      maxAgeHours,
      targetMarketCapUsd: targetMc,
      minMarketCapUsd: minMc,
      maxMarketCapUsd: maxMc,
      tolerancePct,
    },
    matchCount: inRange.length > 0 ? inRange.length : nearest.length,
    tokens: primaryTokens,
    usedFallback,
    recentWithoutMarketData: deduped
      .filter((row) => effectiveMarketCap(row) == null)
      .slice(0, 5)
      .map(({ tokenAddress, symbol, name, poolCreatedAt, ageHours, berinUrl, geckoUrl, source }) => ({
        tokenAddress,
        symbol,
        name,
        poolCreatedAt,
        ageHours,
        berinUrl,
        geckoUrl,
        source,
      })),
    note:
      inRange.length > 0
        ? `Matched ${inRange.length} token(s) on ${config.profile.name} within ${maxAgeHours}h and ~$${(targetMc / 1000).toFixed(0)}k market cap (±${tolerancePct}%).`
        : nearest.length > 0
          ? `No exact matches in range — showing nearest market caps on ${config.profile.name} from the last ${maxAgeHours}h.`
          : `No indexed pools found on ${config.profile.name} in the last ${maxAgeHours}h.`,
    dataSource: 'geckoterminal + berin_on_chain_launches',
  };
}

export async function getTrendingTokens(limit = 10): Promise<TrendingToken[]> {
  const res = await fetch('https://api.coingecko.com/api/v3/search/trending');
  if (!res.ok) throw new Error(`CoinGecko trending ${res.status}`);

  const data = (await res.json()) as {
    coins: Array<{ item: { id: string; name: string; symbol: string } }>;
  };
  const items = data.coins.slice(0, limit);
  const ids = items.map((c) => c.item.id).join(',');
  const priceRes = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
  );
  const prices = priceRes.ok
    ? ((await priceRes.json()) as Record<string, { usd?: number; usd_24h_change?: number }>)
    : {};

  return items.map((c, i) => {
    const row = prices[c.item.id];
    return {
      rank: i + 1,
      symbol: c.item.symbol.toUpperCase(),
      name: c.item.name,
      usd: row?.usd ?? null,
      change24hPct: row?.usd_24h_change ?? null,
    };
  });
}

export async function getPartnerInfo(config: AppConfig) {
  if (!config.databaseUrl) {
    return { configured: false, partners: [] };
  }

  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: config.databaseUrl });
  try {
    const result = await pool.query(
      `SELECT id, slug, display_name, wallet_address, active, created_at
       FROM partners WHERE active = TRUE ORDER BY created_at DESC LIMIT 20`
    );
    return {
      configured: true,
      partners: result.rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        displayName: row.display_name,
        walletAddress: row.wallet_address,
        active: row.active,
        createdAt: row.created_at,
      })),
      note: 'Partner launch requires x-api-key; provisioned by Berin owner CLI only.',
    };
  } finally {
    await pool.end();
  }
}

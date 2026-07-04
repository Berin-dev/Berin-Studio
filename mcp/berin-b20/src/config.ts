import type { Address } from 'viem';
import {
  areLaunchpadAddressesConfigured,
  getChainProfile,
  parseChainKey,
  listSupportedChains,
  type ChainKey,
  type LaunchpadAddresses,
} from '@berin-b20/sdk';

const ZERO = '0x0000000000000000000000000000000000000000' as Address;

function envAddress(...keys: string[]): Address {
  for (const key of keys) {
    const val = process.env[key]?.trim();
    if (val && val !== ZERO) return val as Address;
  }
  return ZERO;
}

function addressesForChain(chainKey: ChainKey): LaunchpadAddresses {
  const prefix =
    chainKey === 'robinhood'
      ? 'ROBINHOOD'
      : chainKey === 'base'
        ? 'BASE_MAINNET'
        : 'BASE';

  const pub = (suffix: string) =>
    envAddress(
      `${prefix}_${suffix}`,
      `NEXT_PUBLIC_${prefix}_${suffix}`,
      ...(chainKey === 'base'
        ? [`NEXT_PUBLIC_${suffix}`, `${suffix}`]
        : [])
    );

  if (chainKey === 'base') {
    return {
      factory: pub('FACTORY_ADDRESS'),
      feeLocker: pub('FEE_LOCKER_ADDRESS'),
      hook: pub('HOOK_ADDRESS'),
      locker: pub('LOCKER_ADDRESS'),
      vault: pub('VAULT_ADDRESS'),
      airdrop: pub('AIRDROP_ADDRESS'),
      devBuy: pub('DEVBUY_ADDRESS'),
      mevModule: pub('MEV_ADDRESS'),
    };
  }

  return {
    factory: pub('FACTORY_ADDRESS'),
    feeLocker: pub('FEE_LOCKER_ADDRESS'),
    hook: pub('HOOK_ADDRESS'),
    locker: pub('LOCKER_ADDRESS'),
    vault: pub('VAULT_ADDRESS'),
    airdrop: pub('AIRDROP_ADDRESS'),
    devBuy: pub('DEVBUY_ADDRESS'),
    mevModule: pub('MEV_ADDRESS'),
  };
}

export function getConfig(chainKeyInput?: string) {
  const chainKey = parseChainKey(
    chainKeyInput ?? process.env.CHAIN_KEY ?? process.env.NEXT_PUBLIC_CHAIN_KEY
  );
  const profile = getChainProfile(chainKey);
  const chainId = profile.chainId;

  const addresses = addressesForChain(chainKey);

  const factoryDeployBlock =
    process.env.FACTORY_DEPLOY_BLOCK ?? process.env.NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK;
  let deployBlock: bigint | undefined;
  if (factoryDeployBlock) {
    try {
      deployBlock = BigInt(factoryDeployBlock);
    } catch {
      deployBlock = undefined;
    }
  }

  const rpcOverride =
    process.env.RPC_URL?.trim() ||
    (chainKey === 'robinhood' ? process.env.ROBINHOOD_RPC_URL : undefined);

  return {
    port: Number(process.env.PORT ?? 8080),
    bearerToken: process.env.BERIN_MCP_TOKEN ?? '',
    databaseUrl: process.env.DATABASE_URL ?? '',
    rpcUrl: rpcOverride?.trim() || profile.rpcUrl,
    chainId,
    chainKey,
    profile,
    addresses,
    contractsConfigured: areLaunchpadAddressesConfigured(addresses),
    treasuryAddress: envAddress('TREASURY_ADDRESS', 'NEXT_PUBLIC_TREASURY_ADDRESS'),
    factoryDeployBlock: deployBlock,
    supportedChains: listSupportedChains(),
  };
}

export type AppConfig = ReturnType<typeof getConfig>;

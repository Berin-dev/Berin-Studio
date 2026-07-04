---
name: berin-mainnet-prep
description: Pre-launch checklist for Base B20 mainnet and Robinhood ERC-20 mainnet.
version: "1.0"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, mainnet, deploy, checklist]
    related_skills: [berin-b20, berin-tokenomics]
---

# Berin mainnet prep

## When to use
User asks about mainnet launch readiness, contract deployment, or chain setup for Base or Robinhood.

## Always call first
`get_chain_status` for `base` and `robinhood` chainKeys.

## Base B20 mainnet checklist
- [ ] B20 precompile activated on Base mainnet (chain 8453)
- [ ] Factory + hook + locker deployed (`B20BerinFactory`)
- [ ] Treasury wallet configured
- [ ] Uniswap v4 addresses: PoolManager, PositionManager, WETH
- [ ] Deployer wallet funded with ETH on Base
- [ ] `npm run deploy:base-mainnet` completed; addresses in `.env`

## Robinhood ERC-20 mainnet checklist
- [ ] Factory deployed (`BerinFactory`) on chain 4663
- [ ] Uniswap v4 on Robinhood: PoolManager `0x8366a39CC670B4001A1121B8F6A443A643e40951`
- [ ] WETH `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73`
- [ ] Bridge ETH to Robinhood before launch
- [ ] `npm run deploy:robinhood-mainnet` completed; `NEXT_PUBLIC_ROBINHOOD_*` in env

## Agent deploy defaults
- Base mainnet: `chainKey: "base"`, token standard B20
- Robinhood mainnet: `chainKey: "robinhood"`, token standard ERC-20

Never invent contract addresses — only report from `get_chain_status`.

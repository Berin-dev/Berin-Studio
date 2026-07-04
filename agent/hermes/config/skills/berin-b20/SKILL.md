---
name: berin-b20
description: Launch tokens on Berin — Base (B20) or Robinhood Chain (ERC-20) via berin_b20 MCP tools.
version: "1.1"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, launch, b20, erc20, multi-chain]
    related_skills: [berin-tokenomics, berin-research, berin-launch-marketing]
---

# Berin launch skill — use berin_b20 MCP tools

## When to use
User wants to launch, deploy, or create a token on Berin launchpad.

## Chain selection (ask first)
| Chain | chainKey | Token standard |
|-------|----------|----------------|
| Base Mainnet | `base` | B20 precompile |
| Robinhood Chain | `robinhood` | ERC-20 |

Call `get_chain_status` to verify contracts are configured for the chosen chain.

## Tools (call in order when deploying)
1. `get_chain_status` — confirm chain + contracts ready
2. `recommend_tokenomics` — optional sizing advice
3. `validate_launch_config` — check parameters (include `chainKey`)
4. `build_deploy_payload` — prepare config for Privy wallet signing
5. `build_marketing_pack` — optional announcement copy
6. `list_launches` / `get_token` / `compare_launches` — explore platform data

## Do NOT use for
- Generic swaps, transfers, or DeFi on Base → use `base_agentkit` MCP
- Web research → use `openclaw` MCP or `/research`

## Launch parameters
| Field | Values |
|-------|--------|
| marketCap | 1, 5, 10, 20 ETH |
| preset | standard, legacy |
| vaultPct | 0-30 |
| lockupDays | >= 7 when vaultPct > 0 |
| devBuyEth | 0-100 ETH |
| chainKey | base, robinhood |

## Output format
When ready to deploy, include a fenced JSON block with `"action": "deploy"` and `chainKey` so the web UI can parse it.

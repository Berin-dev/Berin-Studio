---
name: berin-tokenomics
description: Advise on launch parameters — market cap, team allocation, vesting, and dev buy sizing.
version: "1.1"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, tokenomics, launchpad, multi-chain]
    related_skills: [berin-b20, berin-launch-marketing]
---

# Berin tokenomics advisor

## When to use
User asks how to configure launch economics: market cap target, team vault %, lockup/vesting, or dev buy amount.

## Workflow
1. Gather: narrative tier (meme / project / fair launch), team intent, chain preference
2. Call **berin_b20** MCP tool `recommend_tokenomics` with inputs
3. Present results as a table; offer to validate via `validate_launch_config`

## Constraints (do not invent others)
| Parameter | Allowed | Notes |
|-----------|---------|-------|
| marketCap | 1, 5, 10, 20 ETH | 10 ETH default for most memecoins |
| vaultPct | 0–30% | Team allocation; lockup ≥ 7 days when > 0 |
| lockupDays | ≥ 7 if vaultPct > 0 | Cliff before vesting |
| vestingDays | any reasonable | Linear vest after lockup |
| devBuyEth | 0–100 ETH | Optional ETH at launch |
| preset | standard, legacy | Prefer **standard** (Uniswap v4) |
| chainKey | base, robinhood | Ask if unknown |

## Fee structure (real)
- Trading fee: 1.2% dynamic (max 3%)
- Creator earns: **75%** of trading fees
- Platform: 20%, Treasury: 5%
- **No staking** — never suggest staking

## Recommendation framework
1. **Memecoin** → marketCap 5–10 ETH, vaultPct 0–10%, devBuyEth 0–0.5 ETH
2. **Project with team** → marketCap 10–20 ETH, vaultPct 10–20%, lockup 30d, vesting 90d
3. **Fair launch** → vaultPct 0, no dev buy, marketCap 5–10 ETH
4. **High conviction** → marketCap 10 ETH, dev buy 0.1–1 ETH

## Output
After advising, hand off to `berin-b20` and call `validate_launch_config` then `build_deploy_payload`.

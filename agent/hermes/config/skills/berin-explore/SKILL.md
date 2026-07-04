---
name: berin-explore
description: Explore Berin launches and find Base-chain tokens by market cap, age, or narrative.
version: "1.1"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, explore, launches, analytics, market-cap, base]
    related_skills: [berin-b20, berin-research, berin-market]
---

# Berin explore

## When to use
User wants to browse launches, **find tokens on Base by market cap or age** (e.g. "~500k MC in 24h"), compare projects, or see what's new on Berin/Base.

## Do NOT use for
- Global crypto hype with no chain/MC filter → `get_trending_tokens` (berin-market)
- Generic ETH/BTC spot price → `get_market_quotes`

## Tools (call proactively — never ask permission first)

| User intent | Tool | Key args |
|-------------|------|----------|
| MC ~500k, 24 jam, di Base | **`find_tokens_on_chain`** | `targetMarketCapUsd: 500000`, `maxAgeHours: 24`, `chainKey: base` |
| "boleh" / "iya" after MC search | **`find_tokens_on_chain`** | same as above — execute immediately |
| browse Berin launches | `list_launches` | `chainKey`, `limit` |
| search by name/symbol | `compare_launches` | `symbol` or `narrative` |
| token details | `get_token` | `tokenAddress` |
| which chain is live | `get_chain_status` | |
| external buzz / DEX context | web search or openclaw | |

## Parsing user numbers
- "500k" / "500 ribu" / "setengah juta" → `targetMarketCapUsd: 500000`
- "24 jam" / "hari ini" / "baru launch" → `maxAgeHours: 24`
- "di Base" / "jaringan base" → `chainKey: base`

## Output format
Show real matches in a table or numbered list:
```
## Token di Base (~$500k MC, 24 jam terakhir)
1. **SYMBOL** — MC $480k · 6j lalu · [Gecko](url) · [Berin](/tokens/0x...)
```
If `usedFallback: true`, say clearly: "Tidak ada yang pas persis — ini yang paling dekat."
If empty + `recentWithoutMarketData`, list recent launches without MC yet.
Never offer global CoinGecko trending as a substitute.

## Handoff
- Launch intent → berin-b20
- Marketing copy → berin-launch-marketing

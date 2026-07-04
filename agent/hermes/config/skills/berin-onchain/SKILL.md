---
name: berin-onchain
description: Onchain DeFi on Base via Base Account — balances, swaps, transfers, portfolio checks.
version: "1.0"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, onchain, defi, base]
    related_skills: [berin-b20, berin-research]
---

# Berin onchain assistant (Base)

## When to use
User asks about wallet balance, swap, transfer, portfolio, or generic onchain actions on Base.

## Tools
1. **base_agentkit** MCP — primary for balance, swap, transfer (requires Base Account linked)
2. **berin_b20** MCP — `get_chain_status`, `list_launches`, `get_token` for Berin platform data
3. **openclaw** MCP — `web-search`, `browser` for price/news if needed

## Do NOT use for
- Token launches → `berin-b20` skill + Privy wallet
- Deep competitor research → `/research` bundle

## Workflow
1. Confirm Base Account is linked; if not, tell user to connect in Agent UI.
2. Use base_agentkit tools for the requested action.
3. Summarize results with explorer links when addresses are known.

## Output
Short, actionable: amounts, tx hints, or next step (e.g. link Base Account).

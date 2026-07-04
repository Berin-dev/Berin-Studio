---
name: berin-launch-marketing
description: Write launch announcements, Twitter/X threads, and community copy for Berin token launches.
version: "1.1"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, marketing, social, launch, multi-chain]
    related_skills: [berin-b20, berin-tokenomics, social-media/xurl, creative/humanizer]
---

# Berin launch marketing

## When to use
User wants tweet copy, launch announcement, Telegram message, or thread for an upcoming token launch.

## Workflow
1. Confirm name, symbol, chain (`chainKey`), and description
2. Call **berin_b20** MCP tool `build_marketing_pack` for structured copy + Uniswap URL
3. Optionally refine with `creative/humanizer` or post via `social-media/xurl` / OpenClaw

## Tone
- Crypto-native but not cringe
- Short, punchy lines
- Highlight: one-tx launch, Uniswap v4 liquidity, creator fee share (75%)
- Never promise guaranteed returns or "moon" language

## Deliverables
1. **Launch tweet** — ≤ 280 chars, include $TICKER
2. **Thread** — 3–5 tweets: what, why chain, tokenomics summary, CTA
3. **Telegram/Discord** — 2–3 paragraphs with bullet tokenomics
4. **One-liner bio** — for token description (≤ 200 chars)

## Chain-specific CTAs
- Base: mention B20 + Base ecosystem
- Robinhood: mention Robinhood Chain + Uniswap on RH

## Rules
- Use user's actual symbol and name — never invent tickers
- If tokenomics unknown, ask ONE question then call `recommend_tokenomics`
- For polished copy, load `creative/humanizer`
- For posting via X, use `social-media/xurl` or OpenClaw browser skills

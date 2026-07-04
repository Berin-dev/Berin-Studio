---
name: berin-market
description: Live crypto prices and global trending via berin_b20; chain-specific MC search via find_tokens_on_chain.
version: "1.2"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, market, price, crypto, trending, hype]
    related_skills: [berin-research, berin-explore]
---

# Berin market & prices

## When to use
User asks for token prices, **global** trending/hype tokens, "harga", "berapa" — **not** a chain-specific market-cap filter.

## When NOT to use (use berin-explore instead)
- "cari token mc 500k", "market cap 500 ribu", "token baru 24 jam di Base" → **`find_tokens_on_chain`**, NOT `get_trending_tokens`
- User already said they want a specific chain (Base) — trending is global and wrong tool

## Rules
- **ETH spot price is global** — never ask which chain for ETH price.
- **Do NOT** push Base Account or launches unless the user asked.
- **Never say "wait" or "I will search"** — call a tool immediately, then answer.
- **Never say you cannot filter by MC or network** — use `find_tokens_on_chain`.
- Answer in the same language as the user's message. Be direct and friendly.

## Tools

| Question | Tool |
|----------|------|
| harga eth/btc/sol | `get_market_quotes` |
| token hype global / trending tanpa filter MC/chain | `get_trending_tokens` |
| token di Base dengan MC X / umur Y jam | **`find_tokens_on_chain`** |
| obscure token, news, charts | web search / openclaw |

## Output format
Short list with real numbers. One line disclaimer max. No launch CTA.

## Follow-ups
If user says "oke", "boleh", "kirim sini", "lanjut" — fulfill the prior request with tools, don't ask again.

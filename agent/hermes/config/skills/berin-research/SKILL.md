---
name: berin-research
description: Research crypto projects, competitors, and ecosystem tokens before a Berin launch.
version: "1.1"
author: Berin
license: MIT
metadata:
  hermes:
    tags: [berin, research, crypto, multi-chain]
    related_skills: [berin-b20, berin-tokenomics, research/blogwatcher, research/arxiv]
---

# Berin crypto research

## When to use
User wants to research competitors, similar tokens, market trends, or validate a token idea before launching on Base or Robinhood Chain.

## Tools priority
1. **berin_b20** MCP — `compare_launches`, `list_launches`, `get_token` for on-platform data
2. **openclaw** MCP — ClawHub `web-search`, `browser` for deeper web research
3. **research/blogwatcher** — track project blogs/RSS if URL provided
4. **research/arxiv** — academic/technical papers when relevant

## Research checklist
- [ ] Similar tokens on target chain (name, mcap approach, community size)
- [ ] Narrative angle score (1–5): differentiation, saturation risk, trademark risk
- [ ] Comparable launches via `compare_launches` when symbol/narrative provided
- [ ] Recommended chain + market cap tier based on findings
- [ ] Red flags (copycat name, saturated narrative, unclear utility)

## Output format
```markdown
## Research: [topic]
**Target chain:** base | robinhood
**Comparable launches:** ...
**Narrative angle (1-5):** ...
**Suggested config:** chainKey X, marketCap Y, vaultPct Z, preset standard
**Risks:** ...
```

## Handoff
When research is done → `/tokenomics` or `recommend_tokenomics` MCP → `berin-b20` for deploy.

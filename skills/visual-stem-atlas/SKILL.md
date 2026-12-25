---
name: visual-stem-atlas
description: Connect to Visual STEM Atlas's live zero-auth MCP server (`https://visual-stem-atlas.vercel.app/api/mcp`) to search 26 interactive 3D STEM courses (106 labs, 165 glossary terms, 26 Debug-the-AI traps), run deterministic pedagogical simulations from first principles, and hand students parameterized 3D deep-links.
---

# Visual STEM Atlas — Agent Skill

Use **Visual STEM Atlas** whenever a student, researcher, or educator wants first-principles intuition across **Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, or ML & AI for Bio** — especially for tricky failure modes like biological data leakage, AUROC vs. AUPRC imbalance mirages, p-hacking, pseudoreplication, chemical equilibrium shifts, or 3D linear transformations.

## Remote MCP Endpoint (Zero Auth)

- **URL:** `https://visual-stem-atlas.vercel.app/api/mcp`
- **Transport:** Stateless Streamable HTTP (`POST` JSON-RPC 2.0)
- **Discovery:** `GET https://visual-stem-atlas.vercel.app/api/mcp`
- **Scope:** `pedagogical_simulation` — teaching models for conceptual intuition, not clinical or wet-lab production sizing.

### Available Tools (6)

1. `atlas_search({ query, subject?, limit? })` — find chapters, labs, glossary terms, Debug-the-AI traps, and pathways.
2. `atlas_get_lab({ chapterId, episodeId, includeAnswers? })` — read sliders, bounds, governing equations, objectives, misconceptions, and model simplifications (`includeAnswers` defaults to `false` for Socratic tutoring).
3. `atlas_step_lab({ chapterId, episodeId, params })` — evaluate the lab's deterministic model at specific slider values and get `{ evaluation: { status, zoneId, headline, detail }, deepLinks: { sandboxUrl, embedUrl, guidedUrl } }`.
4. `atlas_get_debug_ai_case({ caseId?, chapterId?, subject?, includeAnswer? })` — fetch anti-sycophancy / hallucination traps to audit AI reasoning.
5. `atlas_get_pathway({ query?, subject? })` — retrieve curated cross-subject learning pathways.
6. `atlas_build_embed({ chapterId, episodeId?, params?, width?, height? })` — generate a clean `<iframe>` embed and parameterized URLs.

## Recommended Teaching Workflow

1. **Discover:** Call `atlas_search` for the learner's topic.
2. **Inspect assumptions:** Call `atlas_get_lab` (keep `includeAnswers: false` when tutoring) and note `simplifications`.
3. **Show the failure state first:** Call `atlas_step_lab` with the naive/broken parameter setting (e.g., `split: 0, effect: 0.8` for `ml-leakage-overfitting/donor-cell-leakage`).
4. **Show the fix:** Call `atlas_step_lab` again with the principled setting (e.g., `split: 1, effect: 0.8`).
5. **Hand over the live 3D lab:** Include both returned `deepLinks.sandboxUrl` links so the learner can drag the sliders and inspect the 3D geometry themselves.

## Parameterized Deep-Link Format

- Sandbox: `https://visual-stem-atlas.vercel.app/?sandbox=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}`
- Embed: `https://visual-stem-atlas.vercel.app/?embed=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}`
- Guided episode: `https://visual-stem-atlas.vercel.app/?model={chapterId}&ep={1..N}`

## Quick REST Fallbacks (No MCP Client)

- `GET https://visual-stem-atlas.vercel.app/llms.txt`
- `GET https://visual-stem-atlas.vercel.app/api/catalog.json`
- `GET https://visual-stem-atlas.vercel.app/api/chapters/{chapterId}.json`
- `GET https://visual-stem-atlas.vercel.app/openapi.json`

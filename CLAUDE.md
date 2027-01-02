# CLAUDE.md

Read [`AGENTS.md`](./AGENTS.md) as the single source of truth for **Visual STEM Atlas (`stem·3d`)** — it covers the live MCP server, all 9 tools, 5 resources (including SEP-1865 MCP App UI), deep-link protocol, guardrails, architecture map, and contributor invariants.

## Quick Reference

- **Remote MCP (zero auth):** `https://visual-stem-atlas.vercel.app/api/mcp`
- **Agent Skill:** [`skills/visual-stem-atlas/SKILL.md`](./skills/visual-stem-atlas/SKILL.md)
- **Verify changes:** `npm run typecheck && npm test && npm run build` (rebuilds `api/mcp.js`, `src/harness/mcpAppHtml.generated.ts`, 151 static GEO pages, OpenAPI 3.1, and `llms.txt`)
- **Benchmark:** `npm run bench -- --policy=heuristic --seed=42` (see [`docs/BENCHMARK.md`](./docs/BENCHMARK.md))

## Key Invariants

- Keep `src/registry/routeManifest.ts` and `middleware.ts` route manifests strictly identical.
- Keep `src/harness/`, `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, and `src/analysis/` 100% zero-DOM (no top-level `window`/`document`).
- No `@types/node` in `tsconfig.json`; never use `eval()` or `new Function()` (use `evaluateSafeFormula`).
- Keep `includeAnswers: false` / `includeAnswer: false` when tutoring via MCP, and never transmit raw user CSVs through MCP (`atlas_open_calculator` points users to client-side `#/tools`).
- `SheetRunner.autoplay` defaults to `false`.

# GitHub Copilot Instructions — Visual STEM Atlas (`stem·3d`)

See [`AGENTS.md`](../AGENTS.md) for the complete AI-agent and contributor specification.

## Stack & Verification
- Vite 6 · TypeScript 5.7 (strict DOM/ES2022, no `@types/node`) · Three.js · Vitest 4 · Vercel Functions
- Live zero-auth MCP server: `https://visual-stem-atlas.vercel.app/api/mcp` (9 tools, 5 resources incl. `ui://visual-stem-atlas/lab.html`, 2 prompts)
- Verify before committing: `npm run typecheck`, `npm test`, `npm run build` (bundles `api/mcp.js` and generates 151 static GEO pages, `/openapi.json`, and `/llms.txt`).

## Rules & Invariants
1. Keep `src/registry/routeManifest.ts` and `middleware.ts` (`STATIC_PAGE_PATHS`, `CHAPTER_EPISODE_MANIFEST`) strictly in sync.
2. Keep `src/harness/`, `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, and `src/core/authorKit.ts` zero-DOM so `api/mcp.js` and Vitest run in pure Node.
3. Never use `eval()` or `new Function()`; use `evaluateSafeFormula` in `src/core/authorKit.ts`.
4. Always preserve the distinction between `scope: "pedagogical_simulation"` (3D intuition labs) and `scope: "exact_calculator"` (6 client-side CSV/AGP tools at `#/tools`). Never upload raw user CSVs/AGP files to MCP.
5. `SheetRunner.autoplay` defaults to `false`.
6. After changing `src/harness/*` or server-shared modules, always run `npm run build` to regenerate `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts`.

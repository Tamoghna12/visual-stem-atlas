# Phase 1 Verification — CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage

**Verified:** 2026-12-26  
**Status:** PASS (5/5 requirements satisfied, 5/5 roadmap success criteria verified)

## Requirement Traceability

| Requirement | Plan(s) | Status | Verified Evidence |
| :--- | :--- | :---: | :--- |
| `REQ-ENG-01` | `01-04` | PASS | `.github/workflows/ci.yml` gates push/PR (Node 22, `contents: read`) on `npm ci`, `typecheck`, `test`, `build`, `bench --policy=oracle --seed=42 --min-score=100` (`100.0 / 100` across 262 tasks), and `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` (exit `0`). Failing threshold test (`random --limit=2 --min-score=100`) exited non-zero (`35.0 < 100`). |
| `REQ-ENG-02` | `01-01` | PASS | Browser `tsconfig.json` enforces `"types": []` and excludes `src/bench/cli.ts` and `src/__tests__/node`; `tsconfig.node.json` enforces `"types": ["node"]` covering `middleware.ts`, `vite.config.ts`, `scripts/geoPlugin.ts`, `src/bench/cli.ts`, and `src/__tests__/node`. `npm run typecheck` runs both and exits `0`. |
| `REQ-ENG-03` | `01-02` | PASS | `src/__tests__/node/middleware.test.ts` (7/7 PASS) verifies RFC 9457 `404`s, escaped HTML `404` (`All 27 Courses`), Markdown `404`, `Accept: text/markdown` rewrite, and API passthrough with zero mocks. `src/__tests__/node/geoPlugin.test.ts` (3/3 PASS) verifies 151 HTML pages, 29 JSON APIs, OpenAPI `3.1.0` (`version: '2.6.0'`), `api-catalog`, `llms*.txt`, `sitemap.xml` (151 URLs), parseable JSON-LD, and canonical `.vercel.app` origins in isolated `os.tmpdir()`. |
| `REQ-ENG-04` | `01-03` | PASS | Per-file `// @vitest-environment happy-dom` opt-in keeps pure-Node suites clean. `uiControllers.dom.test.ts` (4/4 PASS) verifies `HudController` Tier 1–4 switcher/XSS, `PassportModal` XSS, `EducatorStudioView` packs & `c1.*` XSS, and `applyRouteToHistory`/`parseRoute` transitions. `tokenFuzz.test.ts` (3/3 PASS) verifies adversarial/oversized/prototype-pollution/formula-injection + 200+ seeded fuzz mutations per codec across `v1.*`, `p1.*`, `d1.*`, `c1.*`. |
| `REQ-ENG-05` | `01-01`, `01-03` | PASS | `@modelcontextprotocol/ext-apps` removed; all direct deps exact-pinned (`@vercel/functions: 4.0.7`, `three: 0.175.0`, `@types/three: 0.175.0`, `@types/node: 22.20.8`, `happy-dom: 21.0.4`, `typescript: 5.9.3`, `vite: 6.4.6`, `vitest: 4.1.12`). Zero-Zod SEP-1865 `mcpAppClient.ts` bridge emits `MCP_LAB_APP_HTML` at **7,972 B** total (**4,275 B** raw JS / **2,391 B** gzipped, down from 242.3 KB) with zero `new Function` / `eval(`. `mcpAppClient.dom.test.ts` (6/6 PASS). |

## Live Verification Output Snapshot (2026-12-26)

- `npm run typecheck`: PASS (`tsc --noEmit && tsc -p tsconfig.node.json --noEmit`, 0 errors)
- `npm test`: PASS (**13/13** test files, **87/87** tests)
- `npm run build`: PASS (151 static GEO pages, 29 JSON APIs, `mcpAppHtml.generated.ts` 7.8 KB, `api/mcp.js`)
- `npm run bench -- --policy=oracle --seed=42 --min-score=100`: PASS (`100.0 / 100` — `98/98` labs, `27/27` sparks, `27/27` Debug-AI, `110/110` transfer, 197 ms)
- `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts`: PASS (exit code `0`)

# Phase 1: CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage — Context

**Gathered:** 2026-12-26  
**Status:** Ready for planning (`/gsd-plan-phase 1`)  
**Requirements:** `REQ-ENG-01`, `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04`, `REQ-ENG-05`

---

## Phase Boundary

Deliver automated CI gates, full Node-surface TypeScript checking, automated test coverage across `middleware.ts`, `scripts/geoPlugin.ts`, and interactive UI controllers/stateless tokens, plus pinned dependencies and a zero-Zod `<4 KB` SEP-1865 MCP App bridge—before modifying curriculum content or runtime architecture in Phases 2–5.

---

## Implementation Decisions (Locked)

### 1. MCP App Client & `VARIANT-06` (`REQ-ENG-05`)
- **Decision:** Replace `@modelcontextprotocol/ext-apps` in `src/harness/mcpAppClient.ts` with a lightweight, zero-dependency (`<4 KB` bundled JS, zero Zod v4, zero `new Function()`) `window.parent.postMessage` JSON-RPC 2.0 bridge implementing the SEP-1865 MCP App lifecycle:
  - Outbound requests: `ui/initialize` handshake (with `appInfo: { name: 'Visual STEM Atlas Lab', version: APP_VERSION }`, `protocolVersion: '2026-01-26'` / compatible SEP-1865 version), `ui/notifications/initialized`, `tools/call` (`atlas_step_lab`), and `ui/open-link` (with `window.open(..., '_blank', 'noopener,noreferrer')` fallback).
  - Inbound notifications: `ui/notifications/tool-input` (loading state), `ui/notifications/tool-result` (`structuredContent` or JSON text fallback), and `ui/notifications/host-context-changed` (applying `theme` attribute and `styles.variables` CSS custom properties to `document.documentElement`).
- **Package cleanup & pinning:** Remove `@modelcontextprotocol/ext-apps` from `package.json` once replaced, and pin `three`, `@types/three`, `vitest`, `typescript`, `vite`, `@vercel/functions`, and newly added devDependencies (`happy-dom`, `@types/node`) to exact versions in `package.json`.
- **Verification:** Assert `MCP_LAB_APP_HTML` contains zero `new Function` / `eval(` occurrences, stays compact (well under 15 KB total HTML+CSS+JS vs previous 231.2 KB), and passes `happy-dom` `postMessage` round-trip tests.

### 2. DOM Test Environment & UI Controller Coverage (`REQ-ENG-04`)
- **Decision:** Add `happy-dom` as a pinned `devDependency` and use Vitest per-file opt-in (`// @vitest-environment happy-dom`) only in DOM test files so existing pure-Node suites (`platform.test.ts`, `harness.test.ts`, `bench.test.ts`, `calculators.test.ts`, `diagnostic.test.ts`, `educatorStudio.test.ts`, `wave1.test.ts`, `securityAndParity.test.ts`) retain zero DOM startup overhead.
- **Required test coverage:**
  - `src/ui/hud.ts`: Tier 1–4 (`foundations`, `mechanisms`, `frontiers`, `systems`) switcher rendering, active tier highlighting on Tier-4 chapters, `shortLabel` rendering for `biostats` / `bio-ai` / `bioinformatics`, and escaped playlist labels.
  - `src/ui/passportModal.ts`: Safe rendering of XSS-bearing `name` values loaded from `localStorage` (no attribute breakout on `#ppNameInput`).
  - `src/ui/educatorStudio.ts`: Safe rendering of decoded `c1.*` tokens, course pack count (`EDUCATOR_COURSE_PACKS.length`), and Author tab DOM integrity.
  - `src/harness/mcpAppClient.ts`: SEP-1865 `postMessage` handshake, `tool-input` loading state, `tool-result` rendering with XSS-bearing fields, slider change debounced `tools/call` dispatch, and `host-context-changed` theme/variable application.
  - Adversarial/fuzz token tests for malformed, truncated, oversized, and XSS-bearing `v1.*`, `p1.*`, `d1.*`, and `c1.*` stateless URL tokens.

### 3. Node-Surface TypeScript Checking (`REQ-ENG-02`)
- **Decision:** Add `@types/node` as a pinned `devDependency`, explicitly add `"types": []` to browser `tsconfig.json` (guaranteeing browser `src/` can never accidentally reference Node globals or `node:*` modules), and create `tsconfig.node.json` with `"types": ["node"]` covering `middleware.ts`, `scripts/geoPlugin.ts`, `src/bench/cli.ts`, and `vite.config.ts`.
- **Script wiring:** Update `package.json` `"typecheck"` script to run both configs sequentially (`tsc --noEmit && tsc -p tsconfig.node.json --noEmit`). Note: verify `src/__tests__/securityAndParity.test.ts` continues passing browser `tsconfig.json` with `"types": []`.

### 4. CI Pipeline & Generated-Bundle Freshness Gate (`REQ-ENG-01`)
- **Decision:** Add `.github/workflows/ci.yml` triggered on `push` to `main` and all `pull_request` events, running on `ubuntu-latest` with Node `22` (`actions/setup-node` with npm cache).
- **Mandatory CI steps (strict gate):**
  1. `npm ci`
  2. `npm run typecheck` (both browser `tsconfig.json` and `tsconfig.node.json`)
  3. `npm test` (all pure-Node + `happy-dom` Vitest suites)
  4. `npm run build` (Vite SPA + 151 static GEO pages + `scripts/buildMcpFunction.mjs`)
  5. `npm run bench -- --policy=oracle --seed=42` (verifies 100% oracle solvability across all 262 tasks)
  6. Freshness check: `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` — fails CI immediately if committed generated bundles are out of sync with source.

### 5. Middleware & Static GEO Build Tests (`REQ-ENG-03`)
- **Middleware tests:** Invoke `middleware.ts` default export directly with synthetic `Request` objects verifying:
  - Unknown `/api/*` returns HTTP `404` with `Content-Type: application/problem+json` (RFC 9457 schema: `type`, `title`, `status`, `code`, `detail`, `path`, `resolution`).
  - Unknown HTML route returns HTTP `404` HTML containing `All 27 Courses` and escaped pathname; `Accept: text/markdown` returns `404` Markdown; `Accept: application/json` returns `404` `application/problem+json`.
  - Valid route with `Accept: text/markdown` triggers rewrite to `/llms.txt` with `Vary: Accept`.
  - Valid route with `Accept: text/html` passes through (`next()`).
- **GEO plugin tests:** Execute `geoStaticPlugin()`'s `closeBundle()` against a temporary `dist` directory (seeded with `index.html`) in a Vitest test and verify:
  - Exact generated HTML page count (`151`), JSON API count (`29`), `openapi.json` (valid OpenAPI `3.1.0`, version `APP_VERSION`), `.well-known/api-catalog`, `llms.txt`, `llms-full.txt`, `sitemap.xml` (`151` URLs), and `robots.txt`.
  - Every generated HTML page has parseable `<script type="application/ld+json">` blocks and zero stale `visual-stem-atlas.org` fallback URLs (all canonical links resolve to `https://visual-stem-atlas.vercel.app` when env vars are unset).

---

## Existing Codebase Assets to Reuse

- `src/core/html.ts` — shared zero-DOM `escapeHtml()` (use in `mcpAppClient.ts` too!)
- `src/registry/routeManifest.ts` — `APP_VERSION`, `STATIC_PAGE_PATHS`, `CHAPTER_EPISODE_MANIFEST`
- `src/__tests__/securityAndParity.test.ts` — existing security & route parity test suite
- `scripts/buildMcpFunction.mjs` — esbuild pipeline for `mcpAppClient.ts` → `mcpAppHtml.generated.ts` and `mcpEntry.ts` → `api/mcp.js`
- `scripts/geoPlugin.ts` — `geoStaticPlugin()` Vite plugin

---

## Deferred Ideas (Out of Scope for Phase 1)

- Minifying `api/mcp.js` and isolating `headlessRunner.ts` actor cache (scoped to Phase 3 `REQ-LAB-04`)
- Chapter 27 / `bioinfo` scientific differential audit & 262-task `docs/BENCHMARK.md` table refresh (scoped to Phase 2 `REQ-AUD-01`, `REQ-AUD-02`)
- Browser E2E Playwright/WebGL screenshot tests (post-v2.7.0 if needed)
- `src/main.ts` discriminated `activeMode` refactor and CSS splitting (scoped to Phase 3 `REQ-LAB-05`)

---

*Phase 1 context locked: 2026-12-26*

# Phase 1: CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage - Research

**Researched:** 2026-12-26 **Domain:** GitHub Actions CI, Dual-Target TypeScript (`tsconfig.json` / `tsconfig.node.json`), Vercel Routing Middleware + Vite GEO Static Plugin Testing, `happy-dom` UI Controller & Adversarial Token Testing, SEP-1865 MCP App Zero-Dependency `postMessage` Bridge **Confidence:** HIGH

<user_constraints> \## User Constraints (from CONTEXT.md)

### Locked Decisions

1. **MCP App Client & `VARIANT-06` (`REQ-ENG-05`):**
    - Replace `@modelcontextprotocol/ext-apps` in `src/harness/mcpAppClient.ts` with a lightweight, zero-dependency (`<4 KB` bundled JS, zero Zod v4, zero `new Function()`) `window.parent.postMessage` JSON-RPC 2.0 bridge implementing the SEP-1865 MCP App lifecycle:
      - Outbound requests: `ui/initialize` handshake (with `appInfo: { name: 'Visual STEM Atlas Lab', version: APP_VERSION }`, `protocolVersion: '2026-01-26'` / compatible SEP-1865 version), `ui/notifications/initialized`, `tools/call` (`atlas_step_lab`), and `ui/open-link` (with `window.open(..., '_blank', 'noopener,noreferrer')` fallback).
      - Inbound notifications: `ui/notifications/tool-input` (loading state), `ui/notifications/tool-result` (`structuredContent` or JSON text fallback), and `ui/notifications/host-context-changed` (applying `theme` attribute and `styles.variables` CSS custom properties to `document.documentElement`).
    - Remove `@modelcontextprotocol/ext-apps` from `package.json` once replaced, and pin `three`, `@types/three`, `vitest`, `typescript`, `vite`, `@vercel/functions`, and newly added devDependencies (`happy-dom`, `@types/node`) to exact versions in `package.json`.
    - Assert `MCP_LAB_APP_HTML` contains zero `new Function` / `eval(` occurrences, stays compact (well under 15 KB total HTML+CSS+JS vs previous 231.2 KB), and passes `happy-dom` `postMessage` round-trip tests.
2. **DOM Test Environment & UI Controller Coverage (`REQ-ENG-04`):**
    - Add `happy-dom` as a pinned `devDependency` and use Vitest per-file opt-in (`// @vitest-environment happy-dom`) only in DOM test files so existing pure-Node suites (`platform.test.ts`, `harness.test.ts`, `bench.test.ts`, `calculators.test.ts`, `diagnostic.test.ts`, `educatorStudio.test.ts`, `wave1.test.ts`, `securityAndParity.test.ts`) retain zero DOM startup overhead.
    - Required test coverage:
      - `src/ui/hud.ts`: Tier 1–4 (`foundations`, `mechanisms`, `frontiers`, `systems`) switcher rendering, active tier highlighting on Tier-4 chapters, `shortLabel` rendering for `biostats` / `bio-ai` / `bioinformatics`, and escaped playlist labels.
      - `src/ui/passportModal.ts`: Safe rendering of XSS-bearing `name` values loaded from `localStorage` (no attribute breakout on `#ppNameInput`).
      - `src/ui/educatorStudio.ts`: Safe rendering of decoded `c1.*` tokens, course pack count (`EDUCATOR_COURSE_PACKS.length`), and Author tab DOM integrity.
      - `src/harness/mcpAppClient.ts`: SEP-1865 `postMessage` handshake, `tool-input` loading state, `tool-result` rendering with XSS-bearing fields, slider change debounced `tools/call` dispatch, and `host-context-changed` theme/variable application.
      - Adversarial/fuzz token tests for malformed, truncated, oversized, and XSS-bearing `v1.*`, `p1.*`, `d1.*`, and `c1.*` stateless URL tokens.
3. **Node-Surface TypeScript Checking (`REQ-ENG-02`):**
    - Add `@types/node` as a pinned `devDependency`, explicitly add `"types": []` to browser `tsconfig.json` (guaranteeing browser `src/` can never accidentally reference Node globals or `node:*` modules), and create `tsconfig.node.json` with `"types": ["node"]` covering `middleware.ts`, `scripts/geoPlugin.ts`, `src/bench/cli.ts`, and `vite.config.ts`.
    - Update `package.json` `"typecheck"` script to run both configs sequentially (`tsc --noEmit && tsc -p tsconfig.node.json --noEmit`). Verify `src/__tests__/securityAndParity.test.ts` continues passing browser `tsconfig.json` with `"types": []`.
4. **CI Pipeline & Generated-Bundle Freshness Gate (`REQ-ENG-01`):**
    - Add `.github/workflows/ci.yml` triggered on `push` to `main` and all `pull_request` events, running on `ubuntu-latest` with Node `22` (`actions/setup-node` with npm cache).
    - Mandatory CI steps (strict gate):
      1. `npm ci`
      2. `npm run typecheck` (both browser `tsconfig.json` and `tsconfig.node.json`)
      3. `npm test` (all pure-Node + `happy-dom` Vitest suites)
      4. `npm run build` (Vite SPA + 151 static GEO pages + `scripts/buildMcpFunction.mjs`)
      5. `npm run bench -- --policy=oracle --seed=42` (verifies 100% oracle solvability across all 262 tasks)
      6. Freshness check: `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` — fails CI immediately if committed generated bundles are out of sync with source.
5. **Middleware & Static GEO Build Tests (`REQ-ENG-03`):**
    - **Middleware tests:** Invoke `middleware.ts` default export directly with synthetic `Request` objects verifying unknown `/api/*` HTTP 404 RFC 9457 `application/problem+json`, unknown HTML/Markdown/JSON 404s (with `All 27 Courses` and escaped pathname), valid route `Accept: text/markdown` rewrite to `/llms.txt` with `Vary: Accept`, and valid route `Accept: text/html` passthrough (`next()`).
    - **GEO plugin tests:** Execute `geoStaticPlugin()`'s `closeBundle()` against a temporary `dist` directory (seeded with `index.html`) in a Vitest test and verify exact HTML page count (`151`), JSON API count (`29`), `openapi.json` (OpenAPI `3.1.0`, version `APP_VERSION`), `.well-known/api-catalog`, `llms.txt`, `llms-full.txt`, `sitemap.xml` (`151` URLs), `robots.txt`, parseable JSON-LD on every HTML page, and zero stale `visual-stem-atlas.org` fallback URLs (all canonical links resolve to `https://visual-stem-atlas.vercel.app` when env vars are unset).

### the agent's Discretion

- Exact file placement and organization of new Vitest test suites (e.g., separating Node-surface tests from browser `src/` tsconfig scope).
- Adding `--min-score` / strict exit-code verification in `src/bench/cli.ts` so CI fails if oracle score drops below 100.
- Exporting a testable `mountMcpLabApp()` entrypoint from `src/harness/mcpAppClient.ts` alongside its self-mounting IIFE bootstrap.
- Adding host `ping` response and `https?://` scheme validation inside the lightweight SEP-1865 bridge.

### Deferred Ideas (OUT OF SCOPE)

- Minifying `api/mcp.js` and isolating `headlessRunner.ts` actor cache (scoped to Phase 3 `REQ-LAB-04`)
- Chapter 27 / `bioinfo` scientific differential audit & 262-task `docs/BENCHMARK.md` table refresh (scoped to Phase 2 `REQ-AUD-01`, `REQ-AUD-02`)
- Browser E2E Playwright/WebGL screenshot tests (post-v2.7.0 if needed)
- `src/main.ts` discriminated `activeMode` refactor and CSS splitting (scoped to Phase 3 `REQ-LAB-05`) </user_constraints>

<phase_requirements> \## Phase Requirements

| ID | Description | Research Support |
| --------------- | ------------------------ | --------------------------------- |
| `REQ-ENG-01` | Automated GitHub Actions CI pipeline (`.github/workflows/ci.yml`) running `typecheck`, `test`, `build`, `bench --policy=oracle`, and `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` | Verified `src/bench/cli.ts:154-160` currently exits `0` regardless of score — adding `--min-score=100` (or asserting `compositeScore === 100`) closes a silent-pass hole in CI. Verified `build` produces `api/mcp.js` + `src/harness/mcpAppHtml.generated.ts` deterministically. |
| `REQ-ENG-02` | Dedicated `tsconfig.node.json` covering `middleware.ts`, `scripts/geoPlugin.ts`, `src/bench/cli.ts`, `vite.config.ts` wired into `npm run typecheck` while keeping `@types/node` out of browser `tsconfig.json` | Verified browser `tsconfig.json` + `"types": []` is compatible with `src/__tests__/securityAndParity.test.ts:113-120` (dynamic `node:fs` string import + `globalThis.process`). Discovered two critical tsconfig constraints: (1) `tsconfig.node.json` MUST keep `"lib": ["ES2022", "DOM", "DOM.Iterable"]` because `src/bench/cli.ts` transitively imports chapter modules referencing DOM types; (2) Node-only Vitest files (`middleware.test.ts`, `geoPlugin.test.ts`) must live outside browser `tsconfig.json`'s `include` (e.g., `src/__tests__/node/` excluded from `tsconfig.json` and included in `tsconfig.node.json`). |
| `REQ-ENG-03` | Direct Vitest tests for `middleware.ts` (404 HTML/MD/RFC 9457, `Accept: text/markdown` rewrite) and `scripts/geoPlugin.ts` (`closeBundle()` output counts, JSON-LD, OpenAPI 3.1, canonical `.vercel.app` URLs) | Verified `@vercel/functions/middleware.js:35-52` returns standard Web `Response` objects with `x-middleware-next: 1` and `x-middleware-rewrite: <url>` in pure Node with zero mocks. Verified `geoStaticPlugin()` `configResolved` + `closeBundle()` run cleanly against `os.tmpdir()`. Flagged `contact@visual-stem-atlas.org` email in `scripts/geoPlugin.ts:213,218,938,987` so URL checks target `https?://visual-stem-atlas.org` rather than the contact email. |
| `REQ-ENG-04` | `happy-dom` UI controller tests (`hud.ts`, `passportModal.ts`, `educatorStudio.ts`, `mcpAppClient.ts`) plus adversarial/fuzz tests for `v1.*`, `p1.*`, `d1.*`, `c1.*` tokens | Extracted exact 38 DOM IDs + 2 SVGs inside `#pauseBtn` required by `HudController` (`src/ui/hud.ts:22-76`), zero-DOM setup for `PassportModal`, single-container setup for `EducatorStudioView`, and exact validation/truncation rules of all 4 token decoders. |
| `REQ-ENG-05` | Pin exact versions of `three`, `@types/three`, `vitest`, `typescript`, `vite`, `@vercel/functions`, `happy-dom`, `@types/node`; replace `@modelcontextprotocol/ext-apps` with `<4 KB` zero-Zod SEP-1865 `postMessage` bridge closing `VARIANT-06` | Extracted exact SEP-1865 wire protocol verbatim from `node_modules/@modelcontextprotocol/ext-apps/dist/src/app.js:1`: `protocolVersion: "2026-01-26"`, `ui/initialize`, `ui/notifications/initialized`, `ui/notifications/tool-input`, `ui/notifications/tool-result`, `ui/notifications/host-context-changed`, `tools/call`, `ui/open-link`, `ping`, `applyDocumentTheme` (`data-theme` + `colorScheme`), `applyHostStyleVariables`, and `event.source !== window.parent` guard. Verified installed `typescript` is `5.9.3` and `vite` is `6.4.6` (not `5.7.3` / `6.2.0`). |

</phase_requirements>

## Summary

Phase 1 hardens Visual STEM Atlas (`v2.6.0`) with five interlocking engineering foundations before any curriculum or runtime changes in Phases 2–5: an automated GitHub Actions CI gate (`REQ-ENG-01`), dual browser/Node TypeScript checking (`REQ-ENG-02`), direct automated tests for Vercel Routing Middleware and the Vite static GEO generator (`REQ-ENG-03`), per-file `happy-dom` UI controller and adversarial URL-token tests (`REQ-ENG-04`), and a zero-dependency `<4 KB` SEP-1865 MCP App `postMessage` bridge with exact dependency pinning (`REQ-ENG-05`).

Direct inspection of the repository source and installed `node_modules` revealed five high-impact technical realities that shape the implementation plan: 1. **`src/bench/cli.ts` does not fail on imperfect oracle runs:** `main()` prints the report and exits `0` unconditionally (`src/bench/cli.ts:144-156`). Adding a `--min-score=<N>` CLI flag (invoked in CI as `--policy=oracle --seed=42 --min-score=100`) ensures CI genuinely gates 100% oracle solvability across all 262 tasks. 2. **Dual `tsconfig` boundaries require careful file separation:** Because browser `tsconfig.json` includes `src` with `"types": []`, placing `middleware.test.ts` or `geoPlugin.test.ts` directly in `src/__tests__/` would break browser `tsc --noEmit` (they import `node:fs`/`node:os` and `scripts/geoPlugin.ts`). Placing Node-surface tests in `src/__tests__/node/` (excluded in `tsconfig.json`, included in `tsconfig.node.json`) preserves strict browser isolation while letting `vitest run` discover them automatically. Additionally, `tsconfig.node.json` must keep `"lib": ["ES2022", "DOM", "DOM.Iterable"]` because `src/bench/cli.ts` transitively imports chapter modules referencing DOM types. 3. **Installed `node_modules` versions differ from caret ranges in `package.json`:** `typescript` is locked at `5.9.3` (not `5.7.3`) and `vite` is locked at `6.4.6` (not `6.2.0`), while `three` (`0.175.0`), `@types/three` (`0.175.0`), `vitest` (`4.1.12`), and `@vercel/functions` (`4.0.7`) match their caret base versions. Pinning to the exact installed versions avoids accidental downgrades. 4. **SEP-1865 wire protocol is tiny and self-contained:** Reading `@modelcontextprotocol/ext-apps/dist/src/app.js` confirmed that `mcpAppClient.ts` only uses 7 JSON-RPC 2.0 methods/notifications (`ui/initialize`, `ui/notifications/initialized`, `ui/notifications/tool-input`, `ui/notifications/tool-result`, `ui/notifications/host-context-changed`, `tools/call`, `ui/open-link`, plus host `ping`), protocol version `"2026-01-26"`, `window.parent.postMessage(msg, '*')`, `data-theme` + `colorScheme`, and CSS custom property `setProperty`. Removing `@modelcontextprotocol/ext-apps` shrinks `src/harness/mcpAppHtml.generated.ts` from **242.3 KB** (containing Zod v4 `Br.compile()` `new Function()`) to **\~6.5–8 KB** total HTML+CSS+JS (still `> 2000` bytes required by `src/__tests__/wave1.test.ts:68`) with **zero** `new Function` / `eval(`. 5. **`@vercel/functions` middleware runs natively in Node, and `geoPlugin.ts` still contains an intentional `.org` email:** `next()` and `rewrite()` return standard `Response` objects with `x-middleware-next: 1` and `x-middleware-rewrite: <url>` headers (`node_modules/@vercel/functions/middleware.js:35-52`), needing zero mocks. Meanwhile `scripts/geoPlugin.ts:213,218,938,987` retains the contact email `contact@visual-stem-atlas.org`, so GEO URL assertions must verify zero `https?://visual-stem-atlas.org` URLs and confirm every `<link rel="canonical">` and sitemap `<loc>` starts with `https://visual-stem-atlas.vercel.app/`.

**Primary recommendation:** Execute Phase 1 in 3 tight waves: (1) Replace `mcpAppClient.ts` + pin/install deps (`happy-dom`, `@types/node`) + rebuild generated bundles; (2) Add `tsconfig.node.json` + Node-surface tests (`middleware`, `geoPlugin`) + `happy-dom` UI/MCP/token tests; (3) Add `--min-score` to `src/bench/cli.ts` and wire `.github/workflows/ci.yml` as the final gate.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
| ----------------- | ----------------- | --------------------- | ----------------- |
| SEP-1865 MCP App Inline UI (`src/harness/mcpAppClient.ts`) | Browser / Client (sandboxed iframe) | API / Backend (`api/mcp.js` serves `ui://visual-stem-atlas/lab.html`) | Sandboxed iframe communicates exclusively via `window.parent.postMessage` JSON-RPC 2.0; zero network calls or `eval()`. |
| Edge Routing, 404s & Markdown Negotiation (`middleware.ts`) | Frontend Server (Vercel Routing Middleware) | CDN / Static (`/llms.txt`, `/api/*.json`) | Runs before static cache; enforces real HTTP 404 HTML/Markdown/RFC 9457 JSON and `Accept: text/markdown` rewrites. |
| Static GEO / OpenAPI / Sitemap Generation (`scripts/geoPlugin.ts`) | Build Pipeline (Node / Vite `closeBundle`) | CDN / Static (`dist/`) | Pre-renders 151 HTML pages, 29 JSON APIs, OpenAPI 3.1, `llms.txt`, `sitemap.xml` at build time with zero runtime cost. |
| Interactive HUD, Passport & Educator UI (`src/ui/*.ts`) | Browser / Client | Browser `localStorage` | Local-first UI controllers; all user-controlled strings and decoded URL tokens must escape via `src/core/html.ts`. |
| Dual-Surface Typecheck & CI Gate (`tsconfig*.json`, `.github/workflows/ci.yml`) | Build / CI Infrastructure (Node 22) | — | Separates zero-Node browser compilation from Node/Edge build/CLI compilation and verifies committed bundle freshness. |

## Standard Stack

### Core (Existing — Pin Exact Installed Versions)

| Library | Exact Installed Version | Purpose | Provenance |
| --------------- | ---------------------------- | --------------- | --------------- |
| `three` | `0.175.0` | 3D WebGL scenes & headless `THREE.Scene` runner | `[VERIFIED: node_modules/three/package.json:3]` (`"version": "0.175.0"`) |
| `@vercel/functions` | `4.0.7` | `next()` / `rewrite()` for `middleware.ts` | `[VERIFIED: node_modules/@vercel/functions/package.json:33]` (`"version": "4.0.7"`) |
| `@types/three` | `0.175.0` | TypeScript declarations for `three` | `[VERIFIED: node_modules/@types/three/package.json:3]` (`"version": "0.175.0"`) |
| `typescript` | `5.9.3` | Strict typechecking (browser + Node configs) | `[VERIFIED: node_modules/typescript/package.json:5]` (`"version": "5.9.3"`) |
| `vite` | `6.4.6` | SPA build + `geoStaticPlugin()` host | `[VERIFIED: node_modules/vite/package.json:3]` (`"version": "6.4.6"`) |
| `vitest` | `4.1.12` | Unit, Node, and per-file `happy-dom` test runner | `[VERIFIED: node_modules/vitest/package.json:4]` (`"version": "4.1.12"`) |

### New DevDependencies to Install (Exact Pinned)

| Library | Recommended Version Spec | Purpose | Rationale & Provenance |
| -------------- | ----------------------- | -------------- | --------------------- |
| `happy-dom` | `20.x` (install via `npm i -D -E happy-dom`) | Lightweight DOM environment for per-file `// @vitest-environment happy-dom` UI tests | `[VERIFIED: node_modules/vitest/package.json:143,216]` — Vitest `4.1.12` lists `"happy-dom": "*"` in optional `peerDependencies` and `"happy-dom": "^20.8.3"` in its own `devDependencies`. |
| `@types/node` | `22.x` (install via `npm i -D -E @types/node@22`) | Node 22 built-in module & global types for `tsconfig.node.json` only | `[VERIFIED: node_modules/@vercel/functions/package.json:45,76]` — `@vercel/functions` targets `"node": ">= 22"` and uses `@types/node: 22.19.19`; matches CI Node `22` and `scripts/buildMcpFunction.mjs:140` (`target: 'node22'`). |

### Removed Dependencies

| Package | Prior Version | Disposition | Rationale |
|-----------------|---------------------|------------------|-----------------|
| `@modelcontextprotocol/ext-apps` | `^2.2.0` (`2.2.0`) | **REMOVE** from `package.json` | Pulls in Zod v4 (`4.6.7`) + `@modelcontextprotocol/client` (\~235 KB minified into `mcpAppHtml.generated.ts`, including `Br.compile()` `new Function()`). Replaced by zero-dependency `<4 KB` SEP-1865 `postMessage` bridge (`REQ-ENG-05`). `[VERIFIED: src/harness/mcpAppHtml.generated.ts:1-2]` (242,270 bytes; contains `compile(){let t=Function...return new t(...)`). |

**Installation / Package Update Commands (executor requires network / `BypassSandbox: true`):**

``` bash
npm uninstall @modelcontextprotocol/ext-apps
npm install --save-dev --save-exact happy-dom @types/node@22
```

Then pin exact versions in `package.json`:

``` json
"dependencies": {
  "@vercel/functions": "4.0.7",
  "three": "0.175.0"
},
"devDependencies": {
  "@types/node": "<exact-installed-22.x>",
  "@types/three": "0.175.0",
  "happy-dom": "<exact-installed-20.x>",
  "typescript": "5.9.3",
  "vite": "6.4.6",
  "vitest": "4.1.12"
}
```

And run `npm install --package-lock-only` (or verify `npm ci` stays clean) so `package-lock.json` matches exact pinned versions.

## Architecture Patterns

### System Architecture Diagram (Phase 1 Test & Build Surfaces)

```
Developer / PR Push
       │
       ▼
[.github/workflows/ci.yml] (Node 22, npm ci)
  ├── 1. npm run typecheck
  │      ├── tsc --noEmit                      (tsconfig.json: src/, types: [], excludes cli.ts & node tests)
  │      └── tsc -p tsconfig.node.json --noEmit (middleware.ts, geoPlugin.ts, cli.ts, vite.config.ts, node tests)
  ├── 2. npm test (Vitest 4.1.12)
  │      ├── Pure Node suites (existing 8 files + src/__tests__/node/{middleware,geoPlugin}.test.ts)
  │      └── Per-file happy-dom suites (src/__tests__/{uiControllers,mcpAppClient}.test.ts)
  ├── 3. npm run build
  │      ├── vite build ──► dist/ (151 HTML, 29 JSON APIs, openapi.json, llms*.txt, sitemap.xml)
  │      └── scripts/buildMcpFunction.mjs (esbuild)
  │             ├── src/harness/mcpAppClient.ts ──► src/harness/mcpAppHtml.generated.ts (<10 KB, 0 new Function)
  │             └── src/harness/mcpEntry.ts     ──► api/mcp.js
  ├── 4. npm run bench -- --policy=oracle --seed=42 --min-score=100 (262/262 tasks)
  └── 5. git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts
```

### Pattern 1: Zero-Dependency SEP-1865 MCP App `postMessage` Bridge (`src/harness/mcpAppClient.ts`)

**What:** Replace `App`, `applyDocumentTheme`, and `applyHostStyleVariables` from `@modelcontextprotocol/ext-apps` with an internal \~100-line JSON-RPC 2.0 `postMessage` client verified byte-for-byte against `node_modules/@modelcontextprotocol/ext-apps/dist/src/app.js:1`.

**Verified Wire Protocol Specification (`[VERIFIED: node_modules/@modelcontextprotocol/ext-apps/dist/src/app.js:1]`):** - **Protocol version constant:** `LATEST_PROTOCOL_VERSION = '2026-01-26'` (`var P="2026-01-26"`) - **Transport:** - Outbound: `targetWindow.postMessage(message, '*')` where `targetWindow = window.parent` (`this.eventTarget.postMessage(X,"*")`) - Inbound: `window.addEventListener('message', onMessage)` with source guard `if (event.source && event.source !== targetWindow) return;` or exact `if (event.source !== targetWindow) return;` (Note: `PostMessageTransport(window.parent, window.parent)` uses `if (Y && Z.source !== this.eventSource) return;`). Ignore any payload where `!data || typeof data !== 'object' || data.jsonrpc !== '2.0'`. - **Handshake sequence:** 1. Register notification handlers (`tool-input`, `tool-result`, `host-context-changed`) and listener **before** sending `ui/initialize` so early host notifications are never dropped. 2. Send request: `json      {        "jsonrpc": "2.0",        "id": 1,        "method": "ui/initialize",        "params": {          "appInfo": { "name": "Visual STEM Atlas Lab", "version": "2.6.0" },          "appCapabilities": {},          "protocolVersion": "2026-01-26"        }      }` 3. On `ui/initialize` response `{ jsonrpc: "2.0", id: 1, result: { protocolVersion, hostInfo, hostCapabilities, hostContext } }`: - Store `hostContext` and apply `hostContext.theme` and `hostContext.styles.variables` immediately. - Send notification (NO `id`): `json        { "jsonrpc": "2.0", "method": "ui/notifications/initialized", "params": {} }` - **Inbound host notifications & requests:** - `method === 'ui/notifications/tool-input'` → `params?.arguments` → `renderLoading(args)` - `method === 'ui/notifications/tool-result'` → `params?.structuredContent` (object) or fallback parse first `content` item with `type === 'text'` as JSON → `render(payload)` - `method === 'ui/notifications/host-context-changed'` → merge into `hostContext`; apply `params.theme` and `params.styles?.variables` - `method === 'ping'` (with `id !== undefined`) → reply `{ jsonrpc: '2.0', id: msg.id, result: {} }` (matches `App` constructor `this.replaceRequestHandler("ping", ...)` in `app.js:1`) - **Outbound interactive requests:** - Slider debounced step (140 ms): `json     {       "jsonrpc": "2.0",       "id": 2,       "method": "tools/call",       "params": {         "name": "atlas_step_lab",         "arguments": { "chapterId": "...", "episodeId": "...", "params": { ... }, "goal": "..." }       }     }` Parse `res.structuredContent` (or JSON text fallback from `res.content`) and call `updateDiagOnly(...)`. - External links: `json     {       "jsonrpc": "2.0",       "id": 3,       "method": "ui/open-link",       "params": { "url": "https://..." }     }` Validate `/^https?:\/\//i.test(url)` first (blocks `javascript:` injection). If not connected, or request rejects / returns `{ isError: true }`, fall back to `window.open(url, '_blank', 'noopener,noreferrer')`. - **Theme & CSS variable helpers (`[VERIFIED: node_modules/@modelcontextprotocol/ext-apps/dist/src/app.js:1]`):** - `applyDocumentTheme(theme)`: `ts     if (theme !== 'light' && theme !== 'dark') return;     document.documentElement.setAttribute('data-theme', theme);     document.documentElement.style.colorScheme = theme;` - `applyHostStyleVariables(vars)`: `ts     for (const [k, v] of Object.entries(vars)) {       if (typeof v === 'string' && k.startsWith('--')) {         document.documentElement.style.setProperty(k, v);       }     }` - **Testability export:** Export `mountMcpLabApp(root: HTMLElement, options?: { targetWindow?: Window; requestTimeoutMs?: number })` returning `{ destroy(): void; initialized: Promise<void> }`. Keep automatic IIFE bootstrap at bottom of `mcpAppClient.ts`: `ts   const autoRoot = typeof document !== 'undefined' ? document.getElementById('app') : null;   if (autoRoot) {     mountMcpLabApp(autoRoot);   }` Import `escapeHtml` from `'../core/html'` (eliminates local duplicate `esc()`).

### Pattern 2: Dual-Surface TypeScript Config (`tsconfig.json` + `tsconfig.node.json`)

**Browser `tsconfig.json`:**

``` json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": [],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true
  },
  "include": ["src"],
  "exclude": ["src/bench/cli.ts", "src/__tests__/node"]
}
```

**Node/Edge `tsconfig.node.json`:**

``` json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["node"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true
  },
  "include": [
    "middleware.ts",
    "vite.config.ts",
    "scripts/geoPlugin.ts",
    "src/bench/cli.ts",
    "src/__tests__/node"
  ]
}
```

**Why `"lib": ["ES2022", "DOM", "DOM.Iterable"]` is required in `tsconfig.node.json`:** `src/bench/cli.ts` imports `./evaluator` → `./gymEnv` → `../harness/headlessRunner` → `../registry/subjects` → chapter modules (`src/chapters/*`) that reference `HTMLCanvasElement` and DOM types (`[VERIFIED: src/bench/cli.ts:1-13]`). Keeping `DOM` in `lib` while adding `"types": ["node"]` lets `tsc -p tsconfig.node.json --noEmit` check all Node/Edge files cleanly with zero spurious errors on transitive chapter imports.

### Pattern 3: Direct Middleware & Isolated Temp-Dir GEO Plugin Tests (`src/__tests__/node/`)

- **`src/__tests__/node/middleware.test.ts`:** Import `middleware` directly from `'../../../middleware'`. Because `@vercel/functions` `next()` and `rewrite()` are pure Web-API helpers (`[VERIFIED: node_modules/@vercel/functions/middleware.js:35-52]`), no mocks are needed:
  - `next()` produces `status: 200`, header `x-middleware-next: 1`, `vary: Accept`.
  - `rewrite(dest, init)` produces `status: 200`, header `x-middleware-rewrite: <dest.toString()>`, `content-type: text/markdown; charset=utf-8`, `vary: Accept`.
- **`src/__tests__/node/geoPlugin.test.ts`:** Import `geoStaticPlugin` from `'../../../scripts/geoPlugin'`. In `beforeAll`:
  1. Create `tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stem-geo-'))`.
  2. Copy repo `index.html` into `path.join(tmpDir, 'index.html')`.
  3. Snapshot and clear `VITE_SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL` from `process.env` (restore in `finally`).
  4. Call `plugin.configResolved({ root: tmpDir, build: { outDir: '.' } })` and `plugin.closeBundle()`.
  5. Recursively scan `tmpDir` in tests; remove `tmpDir` in `afterAll` with `fs.rmSync(tmpDir, { recursive: true, force: true })`.

### Pattern 4: Minimal `happy-dom` DOM Fixtures (`src/__tests__/uiControllers.test.ts` & `src/__tests__/mcpAppClient.test.ts`)

Add `// @vitest-environment happy-dom` on **line 1** of DOM test files only. - **`HudController` minimal fixture (`[VERIFIED: src/ui/hud.ts:22-76]`):** All 38 IDs queried with `!` in field initializers, plus `<svg class="ic-pause"></svg><svg class="ic-play"></svg>` inside `#pauseBtn`. Use a helper `seedHudDom()` in `beforeEach` and reset `document.body.innerHTML = ''` and `localStorage.clear()` in `afterEach`. - Note: `HudController` attaches a `document.addEventListener('click', ...)` in its constructor (`src/ui/hud.ts:138`). No cleanup method exists, so keep fixture assertions scoped to one `HudController` per test and avoid leaking listeners across unrelated tests. - **`PassportModal` (`[VERIFIED: src/ui/passportModal.ts:74-228]`):** Requires no pre-seeded DOM — `open()` appends `.pp-overlay` to `document.body`. Always call `modal.close()` in `afterEach` so its `document` `keydown` listener is removed. - **`EducatorStudioView` (`[VERIFIED: src/ui/educatorStudio.ts:59-64]`):** Pass a fresh `<div id="educatorStudioRoot"></div>`. Reset `window.location.hash = ''` before and after tests because constructor calls `this.syncFromHash()`. - **`mcpAppClient.ts`:** Create `<div id="app"></div>`, mock `window.parent.postMessage` (or spy on `targetWindow.postMessage` passed via `mountMcpLabApp(root, { targetWindow: mockParent })`), dispatch synthetic `new MessageEvent('message', { data, source: mockParent })` on `window`, and call `handle.destroy()` in `afterEach` to clean up listeners and debounce timers! Use `vi.useFakeTimers()` to test the 140 ms slider debounce deterministically without real waits.

### Anti-Patterns to Avoid

- **Putting Node tests in `src/__tests__/` root:** Breaks browser `tsconfig.json` (`"types": []`). Always isolate Node-only tests under `src/__tests__/node/` (excluded in `tsconfig.json`, included in `tsconfig.node.json`).
- **Running `geoStaticPlugin()` against the real `dist/` directory during `npm test`:** Mutates build output and causes race conditions or dirty working trees. Always use `os.tmpdir()`.
- **Asserting `not.toContain('visual-stem-atlas.org')` blindly on GEO HTML:** Fails on the intentional contact email `contact@visual-stem-atlas.org` (`scripts/geoPlugin.ts:213,218,938,987`). Assert `not.toMatch(/https?:\/\/visual-stem-atlas\.org/i)` AND check all `<link rel="canonical">`, `og:url`, `sitemap.xml` `<loc>`, and `openapi.json` `servers[0].url` start with `https://visual-stem-atlas.vercel.app`.
- **Running `npm run bench -- --policy=oracle --seed=42` in CI without an exit-code threshold:** `src/bench/cli.ts` exits `0` even if `compositeScore < 100`. Add `--min-score=100` enforcement in `src/bench/cli.ts`.
- **Pinning `typescript` to `5.7.3` or `vite` to `6.2.0`:** Downgrades from currently locked `5.9.3` / `6.4.6` in `node_modules` and risks subtle type/build regressions. Pin to the exact installed versions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
| ---------------- | --------------------- | --------------------- | ---------------- |
| Browser DOM emulation in Vitest | Custom `document`/`Element` mocks | `happy-dom` with `// @vitest-environment happy-dom` | Real HTML parsing is essential to detect attribute breakout / XSS injection in `innerHTML` templates (`#ppNameInput`, `#authTitle`, `#playlistBody`, `mcpAppClient`). |
| HTML/attribute escaping in `mcpAppClient.ts` | Duplicate inline `esc()` helper | `escapeHtml` from `src/core/html.ts` | Single source of truth for 5-char HTML+attribute escaping (`& < > " '`), already regression-tested in `securityAndParity.test.ts`. |
| Middleware Response simulation | Custom mocks for `@vercel/functions` | Direct import of `middleware.ts` | `@vercel/functions/middleware.js` uses pure standard Web `Response`/`Headers` APIs (`x-middleware-next`, `x-middleware-rewrite`), giving higher fidelity with zero mock drift. |
| Bundle freshness detection in CI | Custom hash-manifest script | `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` | Zero extra tooling, exact byte-for-byte drift check right after `npm run build`. |

## Common Pitfalls

### Pitfall 1: `src/bench/cli.ts` Silently Exits `0` Even on Oracle Failures

**What goes wrong:** In `src/bench/cli.ts:144-156`, `main()` prints the benchmark report and returns normally regardless of `report.summary.compositeScore` or `labsSolved < labsTotal`. A broken lab could drop oracle score to 90% while CI still passes. **Why it happens:** `cli.ts` was written for interactive reporting, not CI gating. **How to avoid:** Add optional `--min-score=<number>` parsing in `src/bench/cli.ts`: if `args['min-score'] !== undefined`, check `if (report.summary.compositeScore < minScore) { console.error(...); process.exit(1); }`. Invoke CI with `npm run bench -- --policy=oracle --seed=42 --min-score=100`. **Warning signs:** CI step succeeds even when printed `Composite Score` is `< 100.0 / 100`.

### Pitfall 2: `src/__tests__/wave1.test.ts:68` Minimum HTML Length Check (`> 2000`)

**What goes wrong:** `src/__tests__/wave1.test.ts:68` asserts `expect(html.length).toBeGreaterThan(2000)` on `ui://visual-stem-atlas/lab.html`. **Why it happens:** Sanity check that the inline MCP App HTML wasn't replaced with a stub. **How to avoid:** The CSS+HTML shell in `scripts/buildMcpFunction.mjs:18-123` is already \~3,550 bytes before JS; combined with \~2.5–3.5 KB minified zero-Zod bridge JS, total `MCP_LAB_APP_HTML` will be \~6–7.5 KB (`> 2000` and `< 15,000`). Add new assertions in `securityAndParity.test.ts` (or `mcpAppClient.test.ts`) verifying `MCP_LAB_APP_HTML.length < 15_000`, `!MCP_LAB_APP_HTML.includes('new Function')`, and `!/\beval\s*\(/.test(MCP_LAB_APP_HTML)`.

### Pitfall 3: `MessageEvent.source` Filtering in `happy-dom` vs Real Browsers

**What goes wrong:** If `mcpAppClient.ts` strictly checks `if (e.source !== targetWindow) return`, a test dispatching `window.dispatchEvent(new MessageEvent('message', { data }))` without `source` will silently drop the message because `e.source` defaults to `null`. **Why it happens:** `MessageEvent` constructor only populates `source` when explicitly passed in the init dict (`new MessageEvent('message', { data, source: targetWindow })`). **How to avoid:** Keep the strict security check `if (event.source !== targetWindow) return;` in production code (matching `@modelcontextprotocol/ext-apps` `PostMessageTransport(window.parent, window.parent)`), AND pass `source: mockParent` in `happy-dom` tests (`new MessageEvent('message', { data, source: mockParent })`), plus write a negative test confirming messages from a foreign `source` are ignored!

### Pitfall 4: `scripts/geoPlugin.ts` Intentional Contact Email vs. Canonical URLs

**What goes wrong:** A naive `expect(html).not.toContain('visual-stem-atlas.org')` fails on `/` (index), `/contact/`, and `openapi.json` because `contact@visual-stem-atlas.org` is used as the support email (`scripts/geoPlugin.ts:213,218,938,987`). **Why it happens:** Only canonical/site URLs were migrated to `https://visual-stem-atlas.vercel.app`; the placeholder contact email remains `contact@visual-stem-atlas.org`. **How to avoid:** Assert `expect(content).not.toMatch(/https?:\/\/visual-stem-atlas\.org/i)` on all generated files, and explicitly verify every `<link rel="canonical">`, `og:url`, `sitemap.xml` `<loc>`, and `openapi.json` `servers[0].url` starts with `https://visual-stem-atlas.vercel.app`.

### Pitfall 5: `buildMcpFunction.mjs` Determinism in CI Freshness Check

**What goes wrong:** `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` fails in CI if generated outputs differ across OS line endings (CRLF vs LF) or timestamps. **Why it happens:** Windows Git checkout vs Linux CI (`ubuntu-latest`) can introduce `\r\n` diffs if committed files have CRLF while esbuild writes LF. **How to avoid:** `scripts/buildMcpFunction.mjs:126,143` writes pure LF (`\n`) with zero timestamps; ensure committed `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` use LF line endings (rebuilt via `npm run build` before committing).

### Pitfall 6: `HudController` Constructor Non-Null Assertions & `svg` Children

**What goes wrong:** `new HudController(progress)` immediately throws `TypeError: Cannot read properties of null` if any of the 38 DOM IDs or `#pauseBtn .ic-pause` / `#pauseBtn .ic-play` are missing (`src/ui/hud.ts:22-76`). **Why it happens:** TypeScript class field initializers run `document.getElementById(...)!` and `this.pauseBtn.querySelector('.ic-pause')` eagerly during construction. **How to avoid:** Use a complete `seedHudDom()` helper containing all 38 IDs and the two `<svg>` elements inside `#pauseBtn`.

## Code Examples

### Lightweight SEP-1865 Bridge Core (`src/harness/mcpAppClient.ts`)

``` ts
// Wire protocol verified against node_modules/@modelcontextprotocol/ext-apps/dist/src/app.js:1
import { escapeHtml } from '../core/html';
import { APP_VERSION } from '../registry/routeManifest';

const SEP_1865_PROTOCOL_VERSION = '2026-01-26';

export function applyDocumentTheme(theme: unknown): void {
  if (theme !== 'light' && theme !== 'dark') return;
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme = theme;
}

export function applyHostStyleVariables(vars: Record<string, string | undefined> | undefined): void {
  if (!vars || typeof vars !== 'object') return;
  for (const [k, v] of Object.entries(vars)) {
    if (typeof v === 'string' && k.startsWith('--')) {
      document.documentElement.style.setProperty(k, v);
    }
  }
}

export function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
```

### Direct `middleware.ts` Verification Pattern (`src/__tests__/node/middleware.test.ts`)

``` ts
// Verified against middleware.ts:103-210 and node_modules/@vercel/functions/middleware.js:35-52
import { describe, expect, it } from 'vitest';
import middleware from '../../../middleware';

it('returns RFC 9457 problem+json 404 for unknown /api/* paths', async () => {
  const res = middleware(new Request('https://visual-stem-atlas.vercel.app/api/does-not-exist'));
  expect(res.status).toBe(404);
  expect(res.headers.get('content-type')).toContain('application/problem+json');
  const body = (await res.json()) as Record<string, unknown>;
  expect(body).toMatchObject({
    status: 404,
    code: 'endpoint_not_found',
    path: '/api/does-not-exist',
  });
  expect(body).toHaveProperty('type');
  expect(body).toHaveProperty('title');
  expect(body).toHaveProperty('detail');
  expect(body).toHaveProperty('resolution');
});

it('rewrites valid routes to /llms.txt when Accept prefers text/markdown', () => {
  const res = middleware(
    new Request('https://visual-stem-atlas.vercel.app/chapters/ml-leakage-overfitting', {
      headers: { Accept: 'text/markdown' },
    }),
  );
  expect(res.headers.get('x-middleware-rewrite')).toBe('https://visual-stem-atlas.vercel.app/llms.txt');
  expect(res.headers.get('vary')).toBe('Accept');
});
```

### Isolated `geoStaticPlugin()` Test Harness (`src/__tests__/node/geoPlugin.test.ts`)

``` ts
// Verified against scripts/geoPlugin.ts:108-132
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ResolvedConfig } from 'vite';
import { geoStaticPlugin } from '../../../scripts/geoPlugin';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stem-geo-test-'));
fs.copyFileSync(path.resolve(process.cwd(), 'index.html'), path.join(tmpDir, 'index.html'));

const prevEnv = {
  VITE_SITE_URL: process.env.VITE_SITE_URL,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  VERCEL_URL: process.env.VERCEL_URL,
};
delete process.env.VITE_SITE_URL;
delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
delete process.env.VERCEL_URL;
try {
  const plugin = geoStaticPlugin();
  const cfgHook = typeof plugin.configResolved === 'function' ? plugin.configResolved : plugin.configResolved?.handler;
  cfgHook?.call({} as never, { root: tmpDir, build: { outDir: '.' } } as ResolvedConfig);
  const closeHook = typeof plugin.closeBundle === 'function' ? plugin.closeBundle : plugin.closeBundle?.handler;
  await closeHook?.call({} as never);
} finally {
  // restore env vars
}
```

### Minimal `HudController` Fixture (`src/__tests__/uiControllers.test.ts`)

``` ts
// All 38 IDs + 2 pause SVGs verified from src/ui/hud.ts:22-76
function seedHudDom(): void {
  const divIds = [
    'landing', 'hud', 'journeyCrumb', 'crumbPlaylist', 'crumbSheet',
    'toolsPopover', 'experimentDock', 'proofCardModal', 'playlistDrawer',
    'playlistBody', 'legend', 'captionDock', 'captionCard', 'captionText',
    'progressFill', 'hintBadge', 'choices', 'offerRow', 'transcriptDrawer',
    'transcriptBody', 'transcriptStatus', 'drawerChapterTitle', 'hudModelPills',
    'hudEquationBox', 'hudComponentsBox', 'labels3d', 'beatPill', 'paramDock',
    'graphOverlay',
  ];
  const btnIds = [
    'homeBtn', 'playlistBtn', 'toolsBtn', 'closeDrawer', 'autoplayBtn',
    'soundBtn', 'againBtn', 'nextBtn', 'resetViewBtn', 'embedBtn',
    'shareLinkBtn', 'eqToggleBtn', 'lblToggleBtn', 'transcriptBtn',
    'narrateBtn', 'narrateRateBtn', 'closeTranscriptBtn', 'copyTranscriptBtn',
    'stepBackBtn', 'stepNextBtn',
  ];
  document.body.innerHTML = [
    ...divIds.map((id) => `<div id="${id}"></div>`),
    ...btnIds.map((id) => `<button id="${id}" type="button"></button>`),
    `<button id="pauseBtn" type="button"><svg class="ic-pause"></svg><svg class="ic-play"></svg></button>`,
  ].join('');
}
```

### GitHub Actions CI Workflow (`.github/workflows/ci.yml`)

``` yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: npm run bench -- --policy=oracle --seed=42 --min-score=100
      - name: Verify generated MCP bundles are fresh
        run: git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts
```

## Validation Architecture

### Test Framework

| Property | Value |
| ------------------------------------------ | ------------------------------ |
| Framework | Vitest `4.1.12` (`[VERIFIED: node_modules/vitest/package.json:4]`) + `happy-dom` (per-file opt-in) |
| Config file | Default Vite/Vitest discovery via `vite.config.ts` (zero separate config needed; per-file `// @vitest-environment happy-dom`) |
| Quick run command | `npx vitest run <test-file>` |
| Full suite command | `npm test` (`vitest run`) |
| Dual typecheck command | `npm run typecheck` (`tsc --noEmit && tsc -p tsconfig.node.json --noEmit`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
| -------------- | -------------- | -------------- | ------------------ | -------------- |
| `REQ-ENG-01` | `.github/workflows/ci.yml` gates typecheck, tests, build, 100% oracle bench, and bundle freshness | smoke / CLI | `npm run typecheck && npm test && npm run build && npm run bench -- --policy=oracle --seed=42 --min-score=100 && git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` | ❌ Wave 2 |
| `REQ-ENG-02` | Browser `tsconfig.json` (`types: []`) + `tsconfig.node.json` (`types: ["node"]`) both pass with 0 errors | static typecheck | `npm run typecheck` | ❌ Wave 1 |
| `REQ-ENG-03` | `middleware.ts` 404 HTML/MD/RFC 9457 + `Accept: text/markdown` rewrite; `geoPlugin.ts` 151 HTML, 29 JSON, JSON-LD, OpenAPI 3.1, `.vercel.app` URLs | unit / integration (Node) | `npx vitest run src/__tests__/node/middleware.test.ts src/__tests__/node/geoPlugin.test.ts` | ❌ Wave 1 |
| `REQ-ENG-04` | `HudController` Tier 1–4 & shortLabels & escaping; `PassportModal` XSS; `EducatorStudioView` `c1.*` XSS & packs; `mcpAppClient` SEP-1865 round-trip; adversarial `v1`/`p1`/`d1`/`c1` tokens | unit / DOM (`happy-dom`) | `npx vitest run src/__tests__/uiControllers.test.ts src/__tests__/mcpAppClient.test.ts src/__tests__/tokenFuzz.test.ts` | ❌ Wave 2 |
| `REQ-ENG-05` | Pinned deps, `@modelcontextprotocol/ext-apps` removed, `MCP_LAB_APP_HTML` `< 15 KB` with zero `new Function` / `eval(` | unit + build | `npm run build && npx vitest run src/__tests__/wave1.test.ts src/__tests__/mcpAppClient.test.ts src/__tests__/securityAndParity.test.ts` | Partial (`wave1.test.ts` ✅, new assertions ❌ Wave 1) |

### Sampling Rate

- **Per task commit:** Targeted `npx vitest run <changed-suite>` + `npm run typecheck`
- **Per wave merge:** `npm run typecheck && npm test && npm run build`
- **Phase gate:** Full CI sequence green (including `--policy=oracle --seed=42 --min-score=100` and `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts`)

### Wave 0 Gaps

- [ ] Install `happy-dom` and `@types/node@22` (`--save-dev --save-exact`) and uninstall `@modelcontextprotocol/ext-apps` (requires network / `BypassSandbox: true`).
- [ ] `src/__tests__/node/middleware.test.ts` — covers `REQ-ENG-03` (middleware)
- [ ] `src/__tests__/node/geoPlugin.test.ts` — covers `REQ-ENG-03` (GEO plugin)
- [ ] `src/__tests__/mcpAppClient.test.ts` — covers `REQ-ENG-04` & `REQ-ENG-05` (SEP-1865 `postMessage` round-trip + zero-`new Function` + size budget)
- [ ] `src/__tests__/uiControllers.test.ts` — covers `REQ-ENG-04` (`HudController`, `PassportModal`, `EducatorStudioView`)
- [ ] `src/__tests__/tokenFuzz.test.ts` — covers `REQ-ENG-04` (adversarial/fuzz `v1.*`, `p1.*`, `d1.*`, `c1.*` tokens)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
| -------------------------- | ------------------ | ----------------------------- |
| V2 Authentication | no | Platform is 100% zero-login / zero-auth by design (`AGENTS.md`) |
| V3 Session Management | no | Stateless URL tokens (`v1.*`, `p1.*`, `d1.*`, `c1.*`) and local-only `localStorage` |
| V4 Access Control | no | Public read-only educational content and client-side calculators |
| V5 Input Validation & Output Encoding | **yes** | Shared 5-char `escapeHtml()` (`src/core/html.ts`), strict schema validation (`validateCustomLabSpec`, `decodeAssignment`, `decodePassportToken`, `decodeDiagnosticReportToken`), `https?://` scheme validation on `ui/open-link`, strict `event.source === targetWindow` check on `postMessage`, zero `eval()` / `new Function()` across both first-party code and bundled MCP App HTML |
| V6 Cryptography | no | Formative checksums only (`VARIANT-03`, not cryptographic auth) |

### Known Threat Patterns for This Stack

| Pattern | STRIDE | Standard Mitigation |
| ----------------- | ----------------- | -------------------------------------- |
| DOM XSS via `innerHTML` with untrusted URL token or `localStorage` fields | Tampering / Info Disclosure | Escape every interpolated value via `escapeHtml()` (`src/core/html.ts`); verified by `happy-dom` XSS tests on `HudController`, `PassportModal`, `EducatorStudioView`, `mcpAppClient`. |
| `postMessage` spoofing or `javascript:` URL execution inside MCP App iframe | Spoofing / Tampering | Check `event.source === targetWindow` and `data?.jsonrpc === '2.0'`; allow only `https?://` in `openExternal()`; allow only `'light' \| 'dark'` in `applyDocumentTheme()` and `--*` keys in `applyHostStyleVariables()`. |
| CSP `unsafe-eval` violation from bundled dependencies (`VARIANT-06`) | Tampering | Eliminate `@modelcontextprotocol/ext-apps` (Zod v4 `new Function()`); assert zero `new Function` / `eval(` in `MCP_LAB_APP_HTML` in Vitest. |
| Supply-chain drift from floating caret versions | Tampering | Exact-pin all direct dependencies and devDependencies in `package.json`; use `npm ci` in CI. |
| Stale committed serverless bundle (`api/mcp.js`, `mcpAppHtml.generated.ts`) | Repudiation / Integrity | Gate CI with `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` after `npm run build`. |

## Assumptions Log

| \# | Claim | Section | Risk if Wrong |
| --------------- | --------------- | ---------------- | ---------------------------- |
| A1 | `happy-dom` latest `20.x` and `@types/node` latest `22.x` install cleanly from npm registry and satisfy Vitest `4.1.12` peer compatibility | Standard Stack | Low — Vitest `4.1.12` explicitly lists `"happy-dom": "*"` in optional peers and uses `^20.8.3` in its own devDeps (`[VERIFIED: node_modules/vitest/package.json:143,216]`); executor verifies during `npm install` + `npm test`. |
| A2 | Adding `"types": []` to `tsconfig.json` compiles cleanly with `@types/three@0.175.0` and all existing `src/` + `src/__tests__/` files | Architecture Patterns | Low — verified `securityAndParity.test.ts` avoids `@types/node` and `three` is imported explicitly; executor verifies immediately via `npm run typecheck`. |
| A3 | `npm run bench -- --policy=oracle --seed=42` currently achieves `compositeScore === 100.0` across all 262 tasks (98 labs, 27 sparks, 27 Debug-AI, 110 transfer) | Validation Architecture | Medium — `docs/BENCHMARK.md:50` shows `100.0` on 252 tasks and `src/__tests__/bench.test.ts:66` asserts `labPassRate >= 0.95`. Executor must run `npm run bench -- --policy=oracle --seed=42` during Phase 1 execution to confirm `100.0` on all 262 tasks before locking `--min-score=100` in CI. |

## Open Questions

1. **Oracle exact pass rate on the 4 newly added `bioinformatics-fundamentals` labs (262-task suite):**
    - What we know: `docs/BENCHMARK.md:50` reported `100.0` on the 252-task suite, and `src/__tests__/harness.test.ts:119-143` verifies fail+pass states exist for `bioinformatics-fundamentals` episodes.
    - What's unclear: Because `run_command` was unavailable during research, we did not execute `npm run bench -- --policy=oracle --seed=42` live to observe `98/98` (`100.0`).
    - Recommendation: When executing the plan, run `npm run bench -- --policy=oracle --seed=42 --min-score=100` right after adding `--min-score` to `src/bench/cli.ts`; if all 262/262 pass (expected), lock `--min-score=100` in `.github/workflows/ci.yml`.

## Sources

### Primary (HIGH confidence — Direct Repository & `node_modules` Reads)

- `d:\science_visulization\.planning\phases\01-ci-typecheck-tests\01-CONTEXT.md` (locked decisions)
- `d:\science_visulization\node_modules\@modelcontextprotocol\ext-apps\dist\src\app.js:1` & `dist/src/app.d.ts:1-450` (exact SEP-1865 wire protocol, `LATEST_PROTOCOL_VERSION = "2026-01-26"`, `PostMessageTransport`, `applyDocumentTheme`, `applyHostStyleVariables`, `ping`)
- `d:\science_visulization\node_modules\@vercel\functions\middleware.js:1-60` & `package.json:1-92` (pure Web `Response` behavior of `next()` and `rewrite()`, Node \>= 22 engine)
- `d:\science_visulization\node_modules\{three,@types/three,vitest,typescript,vite}\package.json` (exact installed versions)
- `d:\science_visulization\package.json`, `tsconfig.json`, `vite.config.ts`, `middleware.ts`, `vercel.json`, `index.html`
- `d:\science_visulization\scripts\geoPlugin.ts:1-1318`, `scripts\buildMcpFunction.mjs:1-148`, `scripts\runBench.mjs:1-22`
- `d:\science_visulization\src\harness\mcpAppClient.ts:1-272`, `mcpAppHtml.generated.ts:1-2`, `mcpServer.ts:1-100`, `mcpEntry.ts:1-114`
- `d:\science_visulization\src\ui\hud.ts:1-725`, `passportModal.ts:1-229`, `educatorStudio.ts:1-820`
- `d:\science_visulization\src\core\{html.ts,assignment.ts,passport.ts,authorKit.ts,progress.ts,narrator.ts}`
- `d:\science_visulization\src\diagnostic\diagnosticEngine.ts:1-250,815-1140`
- `d:\science_visulization\src\bench\{cli.ts,evaluator.ts}` & `src\__tests__\{securityAndParity,harness,wave1,bench,platform}.test.ts`

## Metadata

**Confidence breakdown:** - Standard stack & exact versions: **HIGH** — read directly from `node_modules/*/package.json` - SEP-1865 wire protocol: **HIGH** — read verbatim from installed `@modelcontextprotocol/ext-apps/dist/src/app.js` - Architecture & tsconfig boundaries: **HIGH** — traced exact import graphs and file boundaries - UI DOM fixtures & token codecs: **HIGH** — read exact element IDs and validation rules from source - Oracle 100.0 score on 262 tasks: **MEDIUM** (A3) — pending live execution in Phase 1 plan

**Research date:** 2026-12-26 **Valid until:** 2027-01-25 (30 days; all dependencies are exact-pinned)

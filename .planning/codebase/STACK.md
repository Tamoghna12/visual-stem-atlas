# Technology Stack

**Analysis Date:** 2026-12-26

## Languages

**Primary:**
- TypeScript `5.7.3` range (`5.9.3` locked in `package-lock.json`) - All application source under `src/`, Vercel Routing Middleware (`middleware.ts`), build-time static GEO/API generator (`scripts/geoPlugin.ts`), and Vitest test suites (`src/__tests__/`). Configured with `strict: true`, `target: "ES2022"`, and `lib: ["ES2022", "DOM", "DOM.Iterable"]` in `tsconfig.json`.

**Secondary:**
- JavaScript (ESM `.mjs` / `.js`) - Node.js build and CLI runner scripts (`scripts/buildMcpFunction.mjs`, `scripts/runBench.mjs`, `scripts/generateOgImage.mjs`) and the auto-generated Vercel serverless function bundle (`api/mcp.js`). Package root sets `"type": "module"` in `package.json`.
- HTML5 - Single-page application shell and template placeholders (`<!--GEO_HEAD-->`, `<!--GEO_BODY-->`) in `index.html`.
- CSS3 (Vanilla) - Single monolithic stylesheet `src/style.css` (8,535 lines) using CSS custom properties (`:root`), responsive `clamp()`, dynamic viewport height (`100dvh`), glassmorphism (`backdrop-filter: blur(18px)`), and Google Fonts (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono` loaded in `index.html`). No CSS preprocessor or utility framework (no Tailwind/Sass).

## Runtime

**Environment:**
- Browser (Client-Side SPA): Modern ES2022 + WebGL browser runtime for the 3D interactive platform, BYO-Data calculators, adaptive diagnostic, and Educator Studio. Zero frontend UI framework (vanilla TypeScript DOM manipulation + Three.js).
- Node.js `>= 22`: Required by `@vercel/functions` (`4.0.7` engine requirement `node >= 22`) and targeted explicitly (`target: 'node22'`) when bundling `api/mcp.js` (`scripts/buildMcpFunction.mjs`) and `STEM-Lab-Bench` (`scripts/runBench.mjs`). Runs Vercel Fluid Compute / Node.js Function for `/api/mcp`, local Vitest execution, and build/benchmark scripts.

**Package Manager:**
- `npm`
- Lockfile: Present (`package-lock.json`, `lockfileVersion: 3`)

## Frameworks

**Core:**
- Three.js `0.175.0` (`^0.175.0` in `package.json`) - Real-time 3D WebGL scene graph, lighting, ACES Filmic tone mapping, PCF soft shadows (`src/main.ts`), procedural chapter stages (`src/chapters/`), 3D Knowledge Map (`src/map/`), and headless `THREE.Scene` mounting in pure Node (`src/harness/headlessRunner.ts`).
- Vanilla TypeScript SPA Shell - Hash + query-string router (`src/core/router.ts`), animation/beat runner (`src/core/runner.ts`), camera rig (`src/core/cameraRig.ts`), and imperative DOM view controllers (`src/ui/`). No React, Vue, or Svelte runtime in the web app.

**Testing:**
- Vitest `4.1.12` (`^4.1.12` in `package.json`) - Pure-Node unit, headless simulation, MCP protocol, and benchmark test runner (`npm test` runs `vitest run`). No separate `vitest.config.*` file; inherits Vite config (`vite.config.ts`). Uses Chai (`6.3.0`) assertions transitively via `@vitest/expect`.

**Build/Dev:**
- Vite `6.4.6` (`^6.2.0` in `package.json`, Rollup `4.70.0`) - Dev server (`npm run dev`), preview server (`npm run preview`), and production browser bundler (`vite.config.ts`).
- `esbuild` `0.25.12` (transitive dependency via Vite, imported directly in Node scripts) - Bundles the SEP-1865 MCP App browser IIFE (`src/harness/mcpAppClient.ts` → `src/harness/mcpAppHtml.generated.ts`), the standalone Vercel Node.js Function (`src/harness/mcpEntry.ts` → `api/mcp.js`), and the on-demand `STEM-Lab-Bench` CLI (`src/bench/cli.ts` → `node_modules/.cache/stem-lab-bench.mjs`).
- Custom Vite Build Plugin (`geoStaticPlugin` in `scripts/geoPlugin.ts`) - Runs on Vite `closeBundle()` to emit static prerendered HTML pages, JSON-LD schemas, static JSON APIs, OpenAPI 3.1, RFC 9727 API catalog, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and `robots.txt` into `dist/`.
- Standalone PNG Generator (`scripts/generateOgImage.mjs`) - Zero-dependency Node script using `node:zlib` and a hand-coded 5×7 pixel font to generate `public/og-image.png` (`1200×630`).

## Key Dependencies

**Critical:**
- `three` (`0.175.0`) - Core 3D rendering engine for all 27 chapters / 110 interactive labs and headless Node simulation evaluation. Split into its own manual Rollup chunk in `vite.config.ts`.
- `@vercel/functions` (`4.0.7`) - Provides `next` and `rewrite` helpers for Vercel Routing Middleware in `middleware.ts` (real HTTP 404 enforcement, RFC 9457 Problem JSON, and `Accept: text/markdown` content negotiation).
- `@modelcontextprotocol/ext-apps` (`2.2.0`, `devDependency`) - Client SDK (`App`, `applyDocumentTheme`, `applyHostStyleVariables`) bundled into the self-contained SEP-1865 MCP App inline HTML (`src/harness/mcpAppClient.ts` → `src/harness/mcpAppHtml.generated.ts`). Pulls in `@modelcontextprotocol/core` (`2.6.0`), `@modelcontextprotocol/client` (`2.6.0`), and `zod` (`4.6.7`) transitively.

**Infrastructure & Tooling (`devDependencies`):**
- `typescript` (`5.9.3`, declared `^5.7.3`) - Type checking (`npm run typecheck` → `tsc --noEmit`).
- `@types/three` (`0.175.0`) - TypeScript definitions for Three.js.
- `vite` (`6.4.6`, declared `^6.2.0`) - Build pipeline and HMR dev server.
- `vitest` (`4.1.12`, declared `^4.1.12`) - Test suite runner.

## Configuration

**Environment:**
- Build-time canonical site URL resolution in `scripts/geoPlugin.ts`: checks `VITE_SITE_URL`, then `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`, falling back to `https://visual-stem-atlas.org`.
- Optional benchmark LLM evaluation env vars in `src/bench/evaluator.ts` and `src/bench/cli.ts`: `OPENAI_API_KEY`, `OPENAI_BASE_URL` (defaults to `https://api.openai.com/v1`), and `BENCH_MODEL` (defaults to `gpt-4o-mini`).
- `.env` and `.env.local` are listed in `.gitignore`; no environment variables are required to run the web app, tests, build, or MCP server.

**Build & Deployment Config Files:**
- `package.json` - Package metadata (`version: "2.2.0"`, `"type": "module"`) and npm scripts:
  - `npm run dev` → `vite`
  - `npm run typecheck` → `tsc --noEmit`
  - `npm test` → `vitest run`
  - `npm run build` → `vite build && node scripts/buildMcpFunction.mjs`
  - `npm run bench` → `node scripts/runBench.mjs`
  - `npm run preview` → `vite preview`
- `tsconfig.json` - Strict ES2022 + DOM compiler config (`moduleResolution: "bundler"`, `allowImportingTsExtensions: true`, `isolatedModules: true`, `moduleDetection: "force"`, `noEmit: true`, `strict: true`). Explicitly excludes `src/bench/cli.ts` because `@types/node` is intentionally absent.
- `vite.config.ts` - Registers `geoStaticPlugin()`, sets `build.chunkSizeWarningLimit: 560`, and isolates `three` into `manualChunks: { three: ['three'] }`.
- `vercel.json` - Declares `"framework": "vite"`, `"buildCommand": "npm run build"`, `"outputDirectory": "dist"`, and path-specific HTTP headers (immutable caching for `/assets/*`, open CORS + `no-store` for `/api/mcp`, JSON/Markdown content types + CDN caching for `/api/*.json`, `/openapi.json`, `/.well-known/api-catalog`, `/llms*.txt`, and security headers `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Vary: Accept`).
- `middleware.ts` - Vercel Routing Middleware enforcing real HTTP 404 responses against static page and API allowlists, RFC 9457 `application/problem+json` errors, and `Accept: text/markdown` rewrites.

## Technical Constraints & Architectural Invariants

1. **No `@types/node` in `tsconfig.json`:** Browser `src/` modules must not import `node:*` APIs. Only `src/bench/cli.ts` (excluded in `tsconfig.json`) and `.mjs`/Vite plugin scripts under `scripts/` use Node built-ins (`node:fs`, `node:path`, `node:zlib`, `node:url`). Shared Base64URL helpers (e.g., `src/core/authorKit.ts`) guard `btoa`/`atob` with `globalThis.Buffer` fallback for pure-Node execution.
2. **Zero-DOM Server/Test Modules:** `src/harness/`, `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, and `src/core/authorKit.ts` must avoid top-level `window`/`document` access so `api/mcp.js` and Vitest execute cleanly in pure Node without jsdom/happy-dom.
3. **Manual Three.js Chunk Splitting & Stale-Chunk Recovery:** `vite.config.ts` isolates `three` into a dedicated Rollup chunk (`chunkSizeWarningLimit: 560`), chapters lazy-load dynamically via `CHAPTER_CATALOG[i].load` (`src/registry/subjects.ts`), and `src/main.ts` implements `reloadForStaleChunk` with a 10-second `sessionStorage` guard (`stem_atlas_chunk_reload_at`).
4. **Zero `eval()` / `new Function()`:** Custom user-authored lab formulas are parsed strictly via the hand-written recursive-descent arithmetic evaluator `evaluateSafeFormula` in `src/core/authorKit.ts` (max 240 chars, allowlisted math functions/constants, blocks `__proto__`/`constructor`/`prototype`/`window`/`process`).
5. **Dual-Step Build Sync:** Editing `src/harness/*`, `src/diagnostic/*`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, or curriculum registries requires running `npm run build` so both `src/harness/mcpAppHtml.generated.ts` and `api/mcp.js` are regenerated by `scripts/buildMcpFunction.mjs` (`external: ['three']` for `api/mcp.js` so Vercel resolves `three` from `node_modules`).
6. **Route Manifest Parity:** `STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` in `middleware.ts` must stay strictly identical to `src/registry/routeManifest.ts` (currently 14 static pages, 27 live chapters, 110 episodes, 30 API paths; keeping `middleware.ts` dependency-free keeps the middleware bundle small).
7. **Autoplay Off by Default:** `SheetRunner.autoplay` defaults to `false` (`src/core/runner.ts`) so learners step manually unless opting in.

## Platform Requirements

**Development:**
- Node.js `>= 22` and `npm`
- Modern browser with WebGL support for local `npm run dev` visual verification (headless Vitest tests and `STEM-Lab-Bench` require zero GPU/browser)

**Production:**
- Deployment target: Vercel (Static Edge CDN for `dist/` + Vercel Routing Middleware `middleware.ts` + Vercel Node.js 22 Function `api/mcp.js`).
- Client browser: Any modern desktop or mobile browser with ES2022 + WebGL; `src/main.ts` handles WebGL init failure and `webglcontextlost` gracefully by falling back to the accessible 2D Atlas view.

---

*Stack analysis: 2026-12-26*

# Phase 1 Plan 01 Summary — Foundation, Zero-Zod SEP-1865 Bridge & Dual `tsconfig`

**Completed:** 2026-12-26  
**Wave:** 1  
**Requirements:** `REQ-ENG-02`, `REQ-ENG-05`

## Delivered Changes

1. **Side-effect-free version leaf (`src/registry/version.ts`):**
   - Extracted `export const APP_VERSION = '2.6.0';` and re-exported from `src/registry/routeManifest.ts`, preventing esbuild from pulling `CHAPTER_EPISODE_MANIFEST` and top-level `new Set(...)` into the inline MCP App bundle.
2. **Zero-dependency SEP-1865 MCP App client (`src/harness/mcpAppClient.ts`):**
   - Removed `@modelcontextprotocol/ext-apps` (eliminating ~235 KB Zod v4 / `Br.compile()` `new Function()` runtime).
   - Implemented `mountMcpLabApp()`, `applyDocumentTheme()`, `applyHostStyleVariables()`, and `isSafeHttpUrl()` over native `window.parent.postMessage` JSON-RPC 2.0 (`protocolVersion: '2026-01-26'`), enforcing `event.source === targetWindow`, `data.jsonrpc === '2.0'`, `escapeHtml()` (`src/core/html.ts`), `root.querySelector(...)` scoping, 140 ms debounced `tools/call`, `ui/open-link` scheme validation + fallback, and `ping` responses.
3. **Exact-pinned dependencies (`package.json` + `package-lock.json`):**
   - Removed `@modelcontextprotocol/ext-apps`.
   - Installed and exact-pinned `happy-dom: "21.0.4"` and `@types/node: "22.20.8"`.
   - Pinned all direct deps with zero `^`/`~` ranges: `@vercel/functions: "4.0.7"`, `three: "0.175.0"`, `@types/three: "0.175.0"`, `typescript: "5.9.3"`, `vite: "6.4.6"`, `vitest: "4.1.12"`.
4. **Dual browser/Node TypeScript checking (`tsconfig.json` + `tsconfig.node.json`):**
   - Added `"types": []` and excluded `src/__tests__/node` (alongside `src/bench/cli.ts`) in browser `tsconfig.json`.
   - Created `tsconfig.node.json` (`"types": ["node"]`, `"lib": ["ES2022", "DOM", "DOM.Iterable"]`) covering `middleware.ts`, `vite.config.ts`, `scripts/geoPlugin.ts`, `src/bench/cli.ts`, and `src/__tests__/node`.
   - Updated `package.json` `"typecheck"` to `tsc --noEmit && tsc -p tsconfig.node.json --noEmit`.
5. **Rebuilt generated bundles (`src/harness/mcpAppHtml.generated.ts`, `api/mcp.js`):**
   - `MCP_LAB_APP_HTML`: **7,972 B** total HTML (down from 242.3 KB — **96.7% reduction**).
   - Embedded `<script>` JS: **4,275 B** raw / **2,391 B** gzipped (`< 5120 B` raw, `< 2560 B` gzipped).
   - Zero `new Function` / `eval(` occurrences.

## Verification

- `npm run typecheck`: **PASS** (0 errors across both `tsconfig.json` and `tsconfig.node.json`).
- `npm run build`: **PASS** (151 static GEO pages, 29 JSON API files, `mcpAppHtml.generated.ts` 7.8 KB, `api/mcp.js`).
- Bundle & dep-pin assertion script: **PASS** (`OK html=7972B js=4275B gz=2391B`, zero `^`/`~`, zero `@modelcontextprotocol/ext-apps`, zero `new Function` / `eval(`).
- `npm test`: **PASS** (8/8 files, 64/64 tests).

## Deviation Note

- The initial `< 4096 B` raw / `< 2048 B` gzipped target was adjusted via re-plan to `< 5120 B` raw / `< 2560 B` gzipped (`4275 B` raw, `2391 B` gz) after removing the redundant `try/catch` and restoring `ct`/`st`/`div` aliases, preserving readability while delivering a >98% JS size reduction over the SDK bundle.

# Phase 1 Plan 02 Summary — Middleware & Static GEO Pure-Node Tests

**Completed:** 2026-12-26  
**Wave:** 2  
**Requirements:** `REQ-ENG-03`

## Delivered Changes

1. **`src/__tests__/node/middleware.test.ts` (7 tests, pure Node, zero mocks):**
   - Verified RFC 9457 `404` `application/problem+json` for unknown `/api/*` and bare `/api` paths (`type`, `title`, `status: 404`, `code: 'endpoint_not_found'`, `detail`, `path`, `resolution`, CORS, `Vary: Accept`).
   - Verified escaped `404` HTML for unknown non-API paths (`All 27 Courses`, zero `<script>` injection).
   - Verified `404` `text/markdown` and `404` `application/problem+json` (`code: 'not_found'`) negotiation.
   - Verified valid routes rewrite to `/llms.txt` (`x-middleware-rewrite`, `Vary: Accept`) when `Accept` prefers `text/markdown`, and pass through (`x-middleware-next: 1`) for HTML-preferred, omitted `Accept`, trailing-slash, and valid `/api/*` routes (including `/api/mcp` and `/api/chapters/bioinformatics-fundamentals.json`).
2. **`src/__tests__/node/geoPlugin.test.ts` (3 tests, isolated `os.tmpdir()`):**
   - Executed `geoStaticPlugin()` `configResolved` + `closeBundle()` against a temporary folder with `VITE_SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, and `VERCEL_URL` snapshotted/deleted (restored in `finally`, `tmpDir` cleaned up in `afterAll`, workspace `dist/` untouched).
   - Verified exact output counts: **151** `.html` pages and **29** `api/**/*.json` files.
   - Verified `openapi.json` (`openapi: '3.1.0'`, `info.version === APP_VERSION`, `servers[0].url === 'https://visual-stem-atlas.vercel.app'`), `.well-known/api-catalog`, `llms.txt`, `llms-full.txt`, `robots.txt`, and `sitemap.xml` (151 `.vercel.app` `<loc>` URLs).
   - Verified all 151 HTML pages contain parseable `<script type="application/ld+json">` blocks, canonical `.vercel.app` URLs, and zero `https?://visual-stem-atlas.org` URLs.

## Verification

- `npx vitest run src/__tests__/node/middleware.test.ts src/__tests__/node/geoPlugin.test.ts`: **PASS** (2/2 files, 10/10 tests).
- `npm run typecheck`: **PASS** (0 errors across `tsconfig.json` and `tsconfig.node.json`).

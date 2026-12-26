# External Integrations

**Analysis Date:** 2026-12-26

## APIs & External Services

**Remote MCP Server (Inbound AI Agent Protocol):**
- Visual STEM Atlas exposes a stateless, zero-auth Streamable HTTP Model Context Protocol (MCP) server at `/api/mcp` (`https://visual-stem-atlas.vercel.app/api/mcp`).
  - Implementation: `src/harness/mcpServer.ts` (transport-agnostic JSON-RPC 2.0 dispatcher) + `src/harness/mcpEntry.ts` (HTTP handler for `GET`, `POST`, `DELETE`, `OPTIONS`) → bundled to `api/mcp.js` via `scripts/buildMcpFunction.mjs`.
  - Protocol versions negotiated: `2025-03-26` (default) and `2024-11-05`.
  - Transport rules: `POST /api/mcp` accepts single or batch JSON-RPC 2.0 requests (returns HTTP `202` for notifications); `GET /api/mcp` returns discovery JSON (explicitly rejects pure `Accept: text/event-stream` with HTTP `405` since server-initiated SSE streams are not used); `DELETE /api/mcp` returns `{ ok: true, stateless: true }`; open CORS (`Access-Control-Allow-Origin: *`, exposes `Mcp-Session-Id` and `MCP-Protocol-Version`).
  - Server version & scope: `MCP_SERVER_INFO.version` is `2.5.0` (initialize instructions reflect `v2.6.0` live scope: 8 disciplines, 27 chapters, 110 labs, 177 glossary terms, 27 Debug-the-AI traps, 6 calculators, 32-item diagnostic). Enforces strict separation between `scope: "pedagogical_simulation"` and `scope: "exact_calculator"`.
  - Exposed Tools (9 read-only, idempotent, closed-world tools):
    1. `atlas_search` — full-text + subject search across chapters, labs, glossary, Debug-the-AI cases, and pathways.
    2. `atlas_get_lab` — inspects sliders, bounds, equations, objectives, misconceptions, and simplifications (`includeAnswers` defaults to `false`).
    3. `atlas_step_lab` — executes deterministic headless Three.js lab evaluation (`src/harness/headlessRunner.ts`), clamps out-of-range params, returns pass/fail diagnostics, `deepLinks`, and SEP-1865 `structuredContent`.
    4. `atlas_get_debug_ai_case` — retrieves anti-sycophancy cases (`includeAnswer` defaults to `false`).
    5. `atlas_get_pathway` — returns curated cross-subject learning pathways (7 pathways in `src/registry/subjects.ts`).
    6. `atlas_build_embed` — generates parameterized sandbox/embed/guided URLs and ready-to-paste `<iframe>` HTML + SEP-1865 UI metadata.
    7. `atlas_open_calculator` — returns client-side `#/tools?tool=<id>` URL, required columns, and exact statistical methods for all 6 calculators (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) without ever accepting raw user CSV/AGP files.
    8. `atlas_diagnose_gaps` — runs starter or scored 1PL adaptive diagnostic (`src/diagnostic/diagnosticEngine.ts`) across `full-stem`, `phd-bio-ai`, and 8 subject tracks.
    9. `atlas_create_assignment` — encodes stateless `?assign=v1.*` focus-mode assignment links and LMS Markdown rubrics (`src/core/assignment.ts`, `src/core/educatorKit.ts`).
  - Exposed Resources (5) & Resource Template (1): `atlas://catalog`, `atlas://glossary`, `atlas://pathways`, `atlas://debug-ai`, `ui://visual-stem-atlas/lab.html` (`text/html;profile=mcp-app`), and template `atlas://chapter/{chapterId}`.
  - Exposed Prompts (2): `teach_first_principles` (`topic`), `audit_misconception_trap` (`subject`).

**SEP-1865 MCP App Inline UI:**
- Self-contained interactive HTML lab widget served via MCP resource `ui://visual-stem-atlas/lab.html` and linked via `_meta.ui.resourceUri` (and `'ui/resourceUri'`) on `atlas_step_lab` and `atlas_build_embed`.
  - Source: `src/harness/mcpAppClient.ts` using `@modelcontextprotocol/ext-apps` (`2.2.0`).
  - Build artifact: `scripts/buildMcpFunction.mjs` bundles `src/harness/mcpAppClient.ts` as a minified browser IIFE and embeds it into `src/harness/mcpAppHtml.generated.ts` (~239 KB).
  - Host bridge behavior: connects via `app.connect()`, listens to `ontoolinput`, `ontoolresult`, and `onhostcontextchanged` (applies host theme and CSS variables via `applyDocumentTheme` / `applyHostStyleVariables`), debounces slider edits (140 ms) to invoke `app.callServerTool({ name: 'atlas_step_lab', ... })`, and launches the full 3D browser app via `app.openLink()`. Declares CSP `frameDomains: ['https://visual-stem-atlas.vercel.app']`.

**Public Static REST / Discovery APIs & Content Negotiation:**
- Generated at build time into `dist/` by `scripts/geoPlugin.ts` and enforced at runtime by `middleware.ts` and `vercel.json`:
  - `GET /openapi.json` — OpenAPI `3.1.0` specification covering `/api/mcp`, `/api/catalog.json`, `/api/glossary.json`, and `/api/chapters/{chapterId}.json`.
  - `GET /.well-known/api-catalog` — RFC 9727 `application/linkset+json` linking `service-desc` (`/openapi.json`), `service-doc` (`/docs/`), `describedby` (`/llms.txt`), and `mcp` (`/api/mcp`).
  - `GET /api/catalog.json`, `GET /api/glossary.json`, `GET /api/chapters/{chapterId}.json` (27 chapter files) — static JSON curriculum APIs with open CORS.
  - `GET /llms.txt` & `GET /llms-full.txt` — Markdown LLM discovery index and complete curriculum compendium (`text/markdown; charset=utf-8`).
  - `Accept: text/markdown` Content Negotiation (`middleware.ts`) — Rewrites valid static page requests preferring `text/markdown` over `text/html` to `/llms.txt`; returns Markdown `404` for nonexistent paths.
  - RFC 9457 Error Responses (`middleware.ts`) — Unknown `/api/*` endpoints (and JSON-only requests to unknown pages) return HTTP `404` with `Content-Type: application/problem+json` and a `resolution` pointer to `/openapi.json`.
  - SEO / GEO & Search Crawlers (`scripts/geoPlugin.ts`, `public/googled783e506dbf7caaf.html`) — Emits 151 static HTML pages (14 static + 27 chapters + 110 episodes) with Schema.org JSON-LD (`SoftwareApplication`, `Organization`, `WebSite`, `ItemList`, `Course`, `LearningResource`, `FAQPage`, `DefinedTermSet`, `BreadcrumbList`), `sitemap.xml`, `robots.txt` (explicitly allowing `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`), and Google Search Console verification file `public/googled783e506dbf7caaf.html`.

**External LLM Benchmark Adapter (Outbound, CLI-Only):**
- `STEM-Lab-Bench` OpenAI-compatible Chat Completions client (`createOpenAiCompatibleAgent` in `src/bench/evaluator.ts`, invoked via `npm run bench -- --policy=llm` in `src/bench/cli.ts` / `scripts/runBench.mjs`).
  - SDK/Client: Native Node `fetch` (zero HTTP client libraries) targeting `${OPENAI_BASE_URL}/chat/completions` (compatible with OpenAI, Gemini OpenAI-compat, OpenRouter, Together, Ollama, vLLM).
  - Auth: Optional `Bearer` token read from `OPENAI_API_KEY` env var (or passed via `opts.apiKey`).
  - Also supports offline JSONL dataset export (`--export-jsonl`) and deterministic zero-API baselines (`random`, `heuristic`, `oracle`).

**External Static Asset CDNs:**
- Google Fonts (`https://fonts.googleapis.com` and `https://fonts.gstatic.com` preconnected in `index.html`) serving `Instrument Serif`, `JetBrains Mono`, and `Plus Jakarta Sans`.

## Stateless URL & Token Protocols

All cross-device sharing, classroom assignments, diagnostics, and custom labs operate statelessly via Base64URL-encoded URL tokens (zero backend database):

| Protocol / Surface | URL Format | Codec / Implementation | Verification / Integrity |
| :--- | :--- | :--- | :--- |
| Parameterized 3D Sandbox | `/?sandbox=1&model={ch}&ep={ep}&params={k:v,k2:v2}&goal={text}` | `src/harness/deepLinks.ts`, `src/core/router.ts` | Clamps out-of-range numeric params; strips `<>` and caps `goal` at 180 chars |
| Parameterized Iframe Embed | `/?embed=1&model={ch}&ep={ep}&params={k:v}&goal={text}` | `src/harness/deepLinks.ts`, `src/core/router.ts` | Same param/goal sanitization; clean embed HUD (`src/ui/embedView.ts`) |
| Classroom Focus Assignment | `/?assign=v1.{base64url}` | `src/core/assignment.ts` (`encodeAssignment` / `decodeAssignment`) | Validates against live `CHAPTER_CATALOG`; Proof Cards signed with 30-bit dual FNV-1a Base32 checksum (`STEM-XXXXXX`, salt `STEM3D_V1_FORMATIVE_SALT_2026`); batch-graded offline in `src/core/educatorKit.ts` |
| Portable Learning Passport | `/?passport=p1.{base64url}` | `src/core/passport.ts` (`encodePassportToken` / `decodePassportToken`) | Non-destructive union merge into `ProgressTracker`; Mastery Certificates signed with `CERT-XXXXXX` checksum and exported as standalone SVG |
| Custom Lab Authoring Link | `/#/teach?tab=author&lab=c1.{base64url}` | `src/core/authorKit.ts` (`encodeCustomLabToken` / `decodeCustomLabToken`) | Validated via `validateCustomLabSpec` + zero-`eval()` `evaluateSafeFormula` |
| Adaptive Diagnostic Report | `/#/diagnostic?report=d1.{base64url}` | `src/diagnostic/diagnosticEngine.ts` (`encodeDiagnosticReportToken` / `decodeDiagnosticReportToken`) | Replays answers through deterministic 1PL IRT scorer and renders SVG profile |

## Data Storage

**Databases:**
- None. The platform is intentionally 100% stateless on the server with zero user accounts and zero backend database.

**Browser Local Storage & Session Storage:**
- `localStorage` (`src/core/progress.ts`): Key `stem_visual_progress_v2` stores completed episodes, spaced-review records (`src/core/spacedReview.ts`), quiz scores, Daily Spark streaks, Debug-the-AI completions, diagnostic history (capped at 10 entries), and `lastVisited`. Includes non-destructive migration from legacy `stem_visual_progress_v1`.
- `sessionStorage`:
  - `stem3d_assign_session_v1_{assignmentId}_{chapterId}` (`src/core/assignment.ts`) — Single-session classroom assignment telemetry without requiring `localStorage`.
  - `stem_atlas_chunk_reload_at` (`src/main.ts`) — Stale-chunk reload loop prevention (10 s cooldown).

**File Storage & Local I/O:**
- Local filesystem only during build (`dist/`, `public/og-image.png`) and benchmark CLI runs (`--export-jsonl`, `--out`).
- In-browser file I/O: BYO-Data calculators (`src/ui/calculatorsView.ts`), Passport export/import (`src/core/passport.ts`), and Educator Studio CSV grader (`src/core/educatorKit.ts`) parse user CSV/AGP/JSON files strictly in-memory and trigger downloads via `Blob` + `URL.createObjectURL` (SVG charts, Mastery Certificate SVG, gradebook CSV, JSON passport).

**Caching:**
- Vercel Edge CDN HTTP caching configured in `vercel.json`:
  - `/assets/(.*)`: `public, max-age=31536000, immutable`
  - `/api/(.*)\.json`, `/openapi.json`, `/(llms|llms-full).txt`: `public, max-age=3600, s-maxage=86400`
  - `/api/mcp(.*)`: `no-store`

## Browser Web APIs

- **WebGL (`THREE.WebGLRenderer`):** Initialized in `src/main.ts` with `antialias: true`, `powerPreference: 'high-performance'`, clamped pixel ratio (`<= 2`), and `webglcontextlost` listener triggering automatic fallback to the 2D Atlas view.
- **Web Audio API (`AudioContext` / `webkitAudioContext`):** `ProceduralAudio` in `src/core/audio.ts` synthesizes all lab sound effects procedurally (bandpass noise burst + triangle oscillator key strikes, sine ticks, sawtooth RNA splicing snips, ascending C-major chime, low wrong-answer thud) — zero external audio assets.
- **Web Speech API (`window.speechSynthesis` / `SpeechSynthesisUtterance`):** `NarrationController` in `src/core/narrator.ts` provides opt-in synced narration (`0.9×`, `1.0×`, `1.25×`, prefers natural `en-US`/`en-GB` voices) and degrades gracefully to live transcript-only mode when unsupported.
- **History API (`window.history.pushState` / `replaceState`):** Managed in `src/core/router.ts` (`applyRouteToHistory`) for synchronizing hash/query routes.
- **Encoding & Export APIs:** `TextEncoder`, `TextDecoder`, `btoa`/`atob`, `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL`.

## Authentication & Identity

**Auth Provider:**
- None (Zero-login architecture across the web app, JSON APIs, and `/api/mcp`).
- Tamper-evidence for classroom Proof Cards (`STEM-XXXXXX`) and Mastery Certificates (`CERT-XXXXXX`) is implemented locally via deterministic salted dual FNV-1a Base32 checksums (`src/core/assignment.ts`, `src/core/passport.ts`).

## Monitoring & Observability

**Error Tracking:**
- None (no third-party analytics, cookies, or error tracking SDKs by privacy design; documented in `/privacy/` generated by `scripts/geoPlugin.ts`).

**Logs:**
- Standard transient Vercel HTTP/Function logs in production.
- Console output (`console.log`, `console.error`) in build scripts (`scripts/buildMcpFunction.mjs`, `scripts/geoPlugin.ts`, `scripts/generateOgImage.mjs`) and benchmark CLI (`src/bench/cli.ts`).

## CI/CD & Deployment

**Hosting:**
- Vercel (`vercel.json`) — Static Edge CDN (`dist/`) + Vercel Routing Middleware (`middleware.ts` via `@vercel/functions`) + Vercel Node.js 22 Function (`api/mcp.js`).
- Production domain: `https://visual-stem-atlas.vercel.app` (fallback origin in `src/harness/headlessRunner.ts`, `src/harness/deepLinks.ts`, `src/harness/mcpEntry.ts`).

**CI Pipeline:**
- Not detected in repository (no `.github/workflows` configured); verification relies on local commands (`npm run typecheck`, `npm test`, `npm run build`, `npm run bench`).

## Agent Skill & AI Coding Instructions

- **Installable Agent Skill:** `skills/visual-stem-atlas/SKILL.md` — Documents remote MCP connection, 9 tools, 5 tutoring/analysis workflows, deep-link table, and REST fallbacks (`npx skills add Tamoghna12/visual-stem-atlas`).
- **Canonical AI Agent Guide:** `AGENTS.md` — Full MCP quick-connect snippets (Claude Desktop, Cursor, Antigravity, Windsurf, VS Code/Copilot), `curl` JSON-RPC examples, intent-to-tool matrix, guardrails, and contributor invariants.
- **Tool-Specific Agent Guides:** `CLAUDE.md` (Claude Code quick reference) and `.github/copilot-instructions.md` (GitHub Copilot stack/invariant guide).

## Environment Configuration

**Optional Environment Variables:**
- `VITE_SITE_URL` — Overrides canonical site URL during `vite build` (`scripts/geoPlugin.ts`).
- `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` — Automatically injected by Vercel builds (`scripts/geoPlugin.ts`).
- `OPENAI_API_KEY` — Bearer token for `npm run bench -- --policy=llm` (`src/bench/evaluator.ts`).
- `OPENAI_BASE_URL` — Custom OpenAI-compatible base URL for `STEM-Lab-Bench` (`src/bench/evaluator.ts`).
- `BENCH_MODEL` — Default model ID for `npm run bench -- --policy=llm` (`src/bench/cli.ts`).

**Secrets Location:**
- Local developer overrides in gitignored `.env` / `.env.local` (`.gitignore`). No runtime secrets are required for the deployed web app or `/api/mcp`.

## Webhooks & Callbacks

**Incoming:**
- None (stateless JSON-RPC 2.0 requests only at `POST /api/mcp`).

**Outgoing:**
- None from the web app or `/api/mcp`. Outbound HTTP calls occur only when manually executing `npm run bench -- --policy=llm` against a configured OpenAI-compatible endpoint (`src/bench/evaluator.ts`).

---

*Integration audit: 2026-12-26*

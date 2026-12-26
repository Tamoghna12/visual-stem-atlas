<!-- refreshed: 2026-12-26 -->
# Architecture

**Analysis Date:** 2026-12-26

## System Overview

Visual STEM Atlas (`stem·3d`) is a **zero-backend, client-first 3D STEM platform** compiled from a single TypeScript codebase into five coordinated execution surfaces that all consume one shared, zero-DOM curriculum registry and domain engine:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                         FIVE EXECUTION SURFACES                              │
├──────────────┬───────────────┬──────────────┬──────────────┬─────────────────┤
│ Browser SPA  │ Vercel Edge   │ Serverless   │ Static GEO   │ Headless Eval & │
│ (Three.js)   │ Middleware    │ MCP Server   │ Build Plugin │ RL Gym CLI      │
│ `src/main.ts`│`middleware.ts`│ `api/mcp.js` │ `scripts/    │ `src/bench/     │
│              │               │ ← `src/      │  geoPlugin   │  cli.ts` via    │
│              │               │ harness/     │  .ts`        │ `scripts/       │
│              │               │ mcpEntry.ts` │              │  runBench.mjs`  │
└──────┬───────┴───────┬───────┴──────┬───────┴──────┬───────┴────────┬────────┘
       │               │              │              │                │
       ▼               │              ▼              │                ▼
┌──────────────────────┴───┐   ┌─────────────────────┴─────────────────────────┐
│ Presentation & 3D Kit    │   │ Zero-DOM Harness & Headless Simulation Layer  │
│ `src/ui/`, `src/kit/`,   │   │ `src/harness/headlessRunner.ts`,              │
│ `src/map/`, `src/spark/`,│   │ `src/harness/mcpServer.ts`,                   │
│ `src/debugAi/`           │   │ `src/harness/deepLinks.ts`,                   │
│                          │   │ `src/bench/gymEnv.ts`, `src/bench/evaluator.ts`│
└──────────────┬───────────┘   └──────────────────────┬────────────────────────┘
               │                                      │
               └──────────────────┬───────────────────┘
                                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│            ZERO-DOM DOMAIN ENGINES & RUNTIME ORCHESTRATION                   │
│  Runtime: `src/core/runner.ts`, `director.ts`, `cameraRig.ts`, `router.ts`,  │
│           `sandboxProbe.ts`, `progress.ts`, `passport.ts`, `spacedReview.ts` │
│  Zero-DOM Engines: `src/calculators/statsEngine.ts`, `src/core/assignment.ts`│
│                    `src/core/educatorKit.ts`, `src/core/authorKit.ts`,       │
│                    `src/diagnostic/diagnosticEngine.ts`                      │
└─────────────────────────────────┬────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│             SINGLE-SOURCE-OF-TRUTH REGISTRY & CHAPTER PLUGINS                │
│  Registry: `src/registry/subjects.ts` (8 subjects, 27 live chapters,         │
│            7 pathways), `curriculumIndex.ts` (110 episodes, 177 terms),      │
│            `courseTiers.ts`, `equations.ts`, `hooks.ts`, `routeManifest.ts`  │
│  Chapters: `src/chapters/<subject>/<chapterId>/` (27 lazy-loaded plugins)    │
└─────────────────────────────────┬────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   CLIENT-SIDE & STATELESS PERSISTENCE                        │
│  `localStorage` (`stem_visual_progress_v2`) · `sessionStorage` (assignments) │
│  Stateless URL Tokens: `v1.*` · `p1.*` · `d1.*` · `c1.*`                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Browser Application Shell | Instantiates WebGL renderer, Three.js scene/camera, `CameraRig`, `SheetRunner`, `ProgressTracker`, all HUD/portal controllers, pointer/keyboard handlers, and `requestAnimationFrame` loop | `src/main.ts` |
| Canonical URL Router | Parses and serializes query, hash, and static GEO paths into a discriminated `AppRoute` union with strict precedence | `src/core/router.ts` |
| Vercel Routing Middleware | Enforces real HTTP `404`s (HTML/Markdown/RFC 9457 Problem JSON) and `Accept: text/markdown` content negotiation to `/llms.txt` | `middleware.ts` |
| Serverless MCP Endpoint | Stateless Streamable HTTP JSON-RPC 2.0 server (9 read-only tools, 5 resources incl. SEP-1865 MCP App UI, 1 template, 2 prompts) | `src/harness/mcpEntry.ts`, `src/harness/mcpServer.ts`, `api/mcp.js` |
| Headless Lab Runner | Executes all 110 chapter episode scripts in pure Node.js via a recursive `Proxy` actor shim to extract sliders, `evaluate()` functions, and deep-links | `src/harness/headlessRunner.ts` |
| Episode Director & Runner | Cooperative async step engine (`SheetRunner`) and `DirectorHelpers` translating declarative episode scripts into camera shots, captions, experiments, and quizzes | `src/core/runner.ts`, `src/core/director.ts` |
| Responsive 3D Camera Rig | 28-iteration binary-search bounding-box framer with dynamic HUD inset compensation, user orbit/zoom, and quintic smootherstep transitions | `src/core/cameraRig.ts` |
| Curriculum Registry | Single source of truth for 8 disciplines, 27 live chapters, 110 episodes, 177 glossary terms, equations, real-world hooks, tiers, pathways, and route parity | `src/registry/subjects.ts`, `src/registry/curriculumIndex.ts`, `src/registry/routeManifest.ts` |
| Chapter Plugins | 27 dynamically imported Three.js chapters implementing `ChapterModule<TActors>` (`mount`, `episodes`, `guide`, `legend`) | `src/chapters/types.ts`, `src/chapters/<subject>/<id>/index.ts` |
| Exact Statistical Calculators | 6 zero-DOM client-side exact statistical engines (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) + SVG chart renderers | `src/calculators/statsEngine.ts`, `src/calculators/svgCharts.ts` |
| Adaptive 1PL Diagnostic | 32-item, 10-track adaptive placement engine with confidence calibration, blindspot detection, SVG profile, and `d1.*` shareable reports | `src/diagnostic/diagnosticEngine.ts` |
| Classroom & Authoring Kits | Stateless `?assign=v1.*` codec + `STEM-XXXXXX` Proof Card verifier, batch CSV grader, and zero-`eval()` custom lab authoring (`c1.*`) | `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts` |
| Static GEO Build Plugin | Vite `closeBundle` plugin emitting static HTML pages with JSON-LD, `/api/*.json`, `/openapi.json`, `/.well-known/api-catalog`, `/llms.txt`, `/llms-full.txt`, `sitemap.xml`, `robots.txt` | `scripts/geoPlugin.ts` |
| STEM-Lab-Bench RL & Eval Gym | Deterministic Gymnasium-style environments (`StemLabEnv`, `SparkControlEnv`), seeded MCQ anti-contamination shuffler, and reference agents (`random`, `heuristic`, `oracle`, `llm`) | `src/bench/gymEnv.ts`, `src/bench/evaluator.ts`, `src/bench/prng.ts` |

## Pattern Overview

**Overall:** Client-First Plugin Architecture backed by a Shared Zero-DOM Domain Core and Multi-Target Bundling.

**Key Characteristics:**
- **Single-Source-of-Truth Registries:** Adding a chapter in `src/registry/subjects.ts`, `src/registry/curriculumIndex.ts`, `src/registry/courseTiers.ts`, `src/registry/equations.ts`, `src/registry/hooks.ts`, and `src/registry/routeManifest.ts` automatically propagates to the Browser SPA, 3D Knowledge Map, Global Search, Static GEO pages, JSON API endpoints, MCP server, and `STEM-Lab-Bench`.
- **Dual-Mode Episode Execution:** Every chapter's `episodes.ts` writes declarative `async run(ctx)` scripts once. The browser executes them interactively via `createDirectorHelpers()` (`src/core/director.ts`), Sandbox/Embed mode probes them via `probeEpisodeLab()` (`src/core/sandboxProbe.ts`), and the MCP server + RL Gym execute the exact same scripts headlessly in Node.js via `inspectEpisodeHeadless()` (`src/harness/headlessRunner.ts`).
- **Strict Pedagogical vs. Exact Scope Separation:** The 110 3D labs declare `scope: 'pedagogical_simulation'` with explicit `simplifications[]`; real user CSV analysis is isolated to the 6 client-side `scope: 'exact_calculator'` engines in `src/calculators/statsEngine.ts` so raw data never leaves the browser.
- **Zero-Login Stateless Portability:** Assignments (`v1.*`), Learning Passports (`p1.*`), Diagnostic Reports (`d1.*`), and Custom Authored Labs (`c1.*`) serialize compact JSON into base64url URL parameters with FNV-1a Base32 verification checksums (`STEM-XXXXXX`, `CERT-XXXXXX`).

## Layers

**Presentation & Interactive UI Layer:**
- Purpose: Renders the editorial study portal, left navigation rail, minimal 4-control 3D episode HUD, 3D/2D Knowledge Map, Daily Spark, Debug-the-AI, Multi-Mode Sandbox, Iframe Embed, Calculators, Diagnostic, Educator Studio, Passport Modal, and Guided Tour.
- Location: `src/ui/`, `src/map/`, `src/debugAi/`, `src/spark/`, `src/kit/`, `index.html`, `src/style.css`
- Contains: Vanilla TypeScript DOM controllers (no React/Vue framework overhead), SVG generators, 3D-to-2D projected HTML labels (`src/kit/labels3d.ts`), and reusable Three.js studio lighting/disposal helpers (`src/kit/stageStudio.ts`).
- Depends on: `src/core/`, `src/registry/`, `src/calculators/`, `src/diagnostic/`, `three`.
- Used by: `src/main.ts`.

**Runtime Orchestration & Lifecycle Layer:**
- Purpose: Coordinates URL routing, cooperative async cancellation, camera framing, audio synthesis, Web Speech narration, local persistence, spaced review scheduling, and sandbox fast-forward probing.
- Location: `src/core/`
- Contains: `router.ts`, `runner.ts`, `director.ts`, `cameraRig.ts`, `sandboxProbe.ts`, `progress.ts`, `passport.ts`, `spacedReview.ts`, `audio.ts`, `narrator.ts`.
- Depends on: `src/chapters/types.ts`, `src/registry/`, `src/harness/deepLinks.ts`, `three`.
- Used by: `src/main.ts`, `src/ui/`, `src/map/`.

**Zero-DOM Domain Engines:**
- Purpose: Pure TypeScript business logic and numerical math shared safely across Browser, Vercel Node Functions (`api/mcp.js`), Vite build scripts, and Vitest.
- Location: `src/calculators/statsEngine.ts`, `src/diagnostic/diagnosticEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, `src/harness/deepLinks.ts`.
- Contains: Exact statistical distributions/tests (Acklam normal quantile, Lanczos `logGamma`, BH-FDR, Kaplan-Meier log-rank, AUROC/AUPRC/ECE, ICC leakage audit, SAM/BED/N50/AGP), 1PL adaptive theta updates, recursive-descent `evaluateSafeFormula()`, and base64url token codecs.
- Depends on: `src/chapters/types.ts`, `src/registry/` (type/data imports only).
- Used by: `src/ui/`, `src/harness/mcpServer.ts`, `src/__tests__/`.

**Registry Layer (Single Source of Truth):**
- Purpose: Central declarative metadata graph uniting curriculum structure, equations, hooks, tiers, and valid HTTP routes.
- Location: `src/registry/`
- Contains: `subjects.ts`, `curriculumIndex.ts`, `courseTiers.ts`, `equations.ts`, `hooks.ts`, `routeManifest.ts`.
- Depends on: `src/chapters/types.ts` and static `curriculum.ts` metadata from each chapter; lazy `import()` loaders for heavy 3D chapter bundles.
- Used by: Every execution surface (`src/main.ts`, `src/ui/`, `src/map/`, `src/harness/`, `src/bench/`, `scripts/geoPlugin.ts`).

**Chapter Plugin Layer:**
- Purpose: Self-contained 3D interactive teaching modules split into code-split Vite chunks per chapter.
- Location: `src/chapters/<subject>/<chapterId>/`
- Contains: `index.ts` (`ChapterModule`), `stage.ts` (Three.js scene graph & actor state), `episodes.ts` (async `run(ctx)` lesson scripts + `ExperimentSpec` evaluators), `curriculum.ts` (`ChapterGuide` metadata).
- Depends on: `src/chapters/types.ts`, `src/kit/`, `three`.
- Used by: Lazy-loaded by `src/main.ts` (browser) and `src/harness/headlessRunner.ts` (Node/MCP/Bench).

**External & Build Adapter Layer:**
- Purpose: Exposes the domain core over HTTP, MCP, static HTML/SEO/GEO, and CLI benchmarks.
- Location: `middleware.ts`, `src/harness/mcpEntry.ts`, `src/harness/mcpServer.ts`, `src/harness/mcpAppClient.ts`, `api/mcp.js`, `scripts/geoPlugin.ts`, `scripts/buildMcpFunction.mjs`, `src/bench/`.
- Depends on: Zero-DOM domain engines, `src/registry/`, `src/harness/headlessRunner.ts`, `@vercel/functions`, `@modelcontextprotocol/ext-apps`.

## Data Flow

### Primary Request Path (Browser 3D Episode)

1. Incoming HTTP request hits Vercel Routing Middleware (`middleware.ts:96`), which checks `cleanPath` against `VALID_STATIC_PATHS` / `VALID_API_PATHS`. Unknown routes return real HTTP `404`s; `Accept: text/markdown` rewrites to `/llms.txt`; valid HTML paths pass through to static prerendered pages in `dist/`.
2. The static HTML page loads `/src/main.ts` (compiled ESM bundle + separate `three` chunk per `vite.config.ts:10`). `src/main.ts:1176` removes `#seo-prerender` and constructs `new PlatformApp()`.
3. `PlatformApp` initializes `THREE.WebGLRenderer` (gracefully setting `webglFailed = true` on context creation/loss), consumes any `?passport=p1.*` token (`src/main.ts:289`), exposes `window.__STEM_ATLAS_AGENT__` (`src/main.ts:327`), starts the `requestAnimationFrame` loop (`src/main.ts:1141`), and calls `bootFromRoute(parseRoute(location.href))` (`src/main.ts:348`).
4. `parseRoute()` (`src/core/router.ts:53`) resolves URL precedence: `?embed=1` > `?sandbox=1` > `?assign=v1.*` > `?model=` / `#/chapter/` / `/chapters/` > `#/spark` / `#/debug-ai` > reference views (`/tools`, `/diagnostic`, `/teach`, `/glossary`, `/learn`, `/subjects`, `/about`) > `#/map` > `home`.
5. For an episode route, `loadChapter()` (`src/main.ts:751`) cancels any active `SheetRunner` token, disposes the previous `MountedChapter` via `disposeObject3D()`, dynamically `import()`s the chapter chunk via `CHAPTER_CATALOG[i].load()`, and calls `mod.mount(this.scene, this.renderer)` to construct its Three.js scene graph and actors.
6. `startEpisode()` (`src/main.ts:1068`) mints a new cancellation token `tok = this.runner.nextToken()`, builds `DirectorHelpers` (`src/core/director.ts:79`), and awaits `ep.run({ ...helpers, ...this.mountedChapter.actors })`.
7. Inside `ep.run()`, `caption()`, `shot()`, `wait()`, `predict()`, `experiment()`, `transferChallenge()`, and `runQuiz()` drive `HudController` and `CameraRig`. In `experiment()`, slider changes call `spec.evaluate(values)` in real time, logging explored failure zones to `ProgressTracker` (or `AssignmentSession`) before allowing lock-in.
8. Each animation frame (`src/main.ts:1141`) ticks `SheetRunner`, smooths `CameraRig` (parallax + orbit + HUD inset offset), updates `mountedChapter.update(dt)` (or `mapStage.update(dt)`), projects 3D HTML labels via `Label3DOverlay.update()`, and renders `scene` with `camera`.

### Secondary Flow 1: Stateless MCP Server & SEP-1865 Inline App

1. An AI client sends `POST /api/mcp` with JSON-RPC 2.0 payload (`initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, `prompts/list`, `prompts/get`).
2. Vercel invokes the bundled ESM function `api/mcp.js` (compiled from `src/harness/mcpEntry.ts`), which handles CORS, rejects pure SSE `GET` with `405`, serves discovery JSON on `GET`, and forwards single or batched JSON-RPC payloads to `handleMcpMessage()` (`src/harness/mcpServer.ts`).
3. For `atlas_get_lab` or `atlas_step_lab`, `mcpServer.ts` calls `inspectEpisodeHeadless()` / `stepEpisodeHeadless()` (`src/harness/headlessRunner.ts:224,361`).
4. `headlessRunner.ts` dynamically imports the chapter module, attempts `mod.mount(new THREE.Scene(), dummyRendererProxy)` (falling back to `createHeadlessActorProxy()` on any WebGL/DOM error), runs `ep.run(ctx)` with no-op `DirectorHelpers` to capture `sliders[]`, `evaluate()`, `predicts[]`, `transferChallenges[]`, and `quizzes[]`, and caches the resulting `HeadlessLabSpec` in memory.
5. `stepEpisodeHeadless()` clamps incoming slider params to `[min, max]`, invokes each slider's `onChange()` inside a safe `try/catch`, evaluates `spec.evaluate(resolvedParams)`, and returns `{ evaluation, deepLinks }` plus SEP-1865 `structuredContent` linked to `ui://visual-stem-atlas/lab.html` (`src/harness/mcpAppHtml.generated.ts`, bundled from `src/harness/mcpAppClient.ts`).
6. Inside an MCP App-capable host, `mcpAppClient.ts` renders interactive sliders in the inline iframe and calls `app.callServerTool({ name: 'atlas_step_lab', ... })` on slider changes, with a one-click handoff to the full 3D WebGL sandbox via `&goal=`.

### Secondary Flow 2: Multi-Mode Sandbox & Embed Probing

1. Visiting `/?sandbox=1&model={chapterId}&ep={episodeId}&params={k:v}&goal={text}` routes to `enterSandbox()` (`src/main.ts:563`), which mounts the chapter and invokes `SandboxHudController.show()` (`src/ui/sandboxView.ts:36`).
2. `SandboxHudController` calls `probeEpisodeLab(ep, actors, rig)` (`src/core/sandboxProbe.ts:31`), which fast-forwards `ep.run()` with silent helpers until `c.experiment()` is reached, then throws `CancelledError` to stop cleanly while capturing the episode's exact 3D stage setup, camera `shot`, `sliders[]`, and `evaluate()` function.
3. Parameter overrides from `?params=` are clamped and applied immediately to the live 3D actors; `?goal=` renders an AI-handoff banner.

### Secondary Flow 3: Build Pipeline (GEO Static Pages + MCP Bundle)

1. `npm run build` executes `vite build && node scripts/buildMcpFunction.mjs` (`package.json:10`).
2. Vite bundles the SPA (splitting `three` into a dedicated chunk and each of the 27 chapters into lazy chunks) and runs `geoStaticPlugin().closeBundle()` (`scripts/geoPlugin.ts:107`), which reads `dist/index.html` as a template and injects per-route canonical `<link>`, OpenGraph/Twitter meta tags, Schema.org JSON-LD, and `#seo-prerender` HTML into all static routes, plus `/api/catalog.json`, `/api/glossary.json`, `/api/chapters/{id}.json`, `/openapi.json`, `/.well-known/api-catalog`, `/llms.txt`, `/llms-full.txt`, `sitemap.xml`, and `robots.txt`.
3. `scripts/buildMcpFunction.mjs` runs two `esbuild` passes: (a) bundles `src/harness/mcpAppClient.ts` as a minified browser IIFE embedded in `src/harness/mcpAppHtml.generated.ts`; (b) bundles `src/harness/mcpEntry.ts` as a Node 22 ESM serverless function at `api/mcp.js` (with `external: ['three']`).

### Secondary Flow 4: Headless Benchmark & RL Gym (`STEM-Lab-Bench`)

1. `npm run bench -- --policy=heuristic --seed=42` runs `scripts/runBench.mjs`, which bundles `src/bench/cli.ts` via `esbuild` into `node_modules/.cache/stem-lab-bench.mjs` and executes it in Node.js.
2. `src/bench/evaluator.ts` runs up to 4 tracks (`labs`, `sparks`, `debug-ai`, `transfer`) using `StemLabEnv` and `SparkControlEnv` (`src/bench/gymEnv.ts`) seeded with `mulberry32` (`src/bench/prng.ts`).
3. `StemLabEnv` wraps `inspectEpisodeHeadless()` with Gymnasium semantics (`reset(seed)` → `step(params)` → `{ observation, reward, terminated, truncated, info }`), rewarding failure-first exploration (`+0.25` when `requireFailureExploration` is true) and efficiency, while penalizing out-of-bounds clamping (`-0.05`).

### State Management

- **Persistent Learner Progress (`localStorage`):** `ProgressTracker` (`src/core/progress.ts`) persists `ProgressStateV2` under `stem_visual_progress_v2` (with automatic non-destructive migration from `stem_visual_progress_v1`). Stores `completedEpisodes`, `episodeRecords` (spaced-review stages `0..4` on a `1d -> 3d -> 7d -> 21d -> mastered` schedule via `src/core/spacedReview.ts`), `quizScores`, `dailySparks`, `debugAiSolved`, `diagnosticHistory` (capped at 10), and `lastVisited`. Supports non-destructive union merging via `mergeState()`.
- **UI Preferences (`localStorage` & `sessionStorage`):**
  - `stem_atlas_learner_name_v1` (`src/ui/passportModal.ts:10`, `src/main.ts:302`) — optional learner name for certificates.
  - `stem_atlas_tour_v1_done` (`src/ui/tour.ts:10`) — one-time onboarding tour completion flag.
  - `stem3d_assign_session_v1_<id>_<chapterId>` (`src/core/assignment.ts:43`) — `sessionStorage` mirror for Classroom Focus Mode active time, completed episodes, failure zones, and transfer scores.
  - `stem_atlas_chunk_reload_at` (`src/main.ts:28`) — 10-second guard preventing infinite reloads on stale Vite chunk errors.
- **Stateless URL Tokens (Zero Backend):**
  - `v1.<base64url>` (`src/core/assignment.ts`): Encodes `AssignmentSpec` (`id`, `title`, `chapterId`, `episodes[]`, optional `variantSeed`). Completion generates a tamper-evident text Proof Card signed with a 30-bit dual FNV-1a Base32 checksum (`STEM-XXXXXX`).
  - `p1.<base64url>` (`src/core/passport.ts`): Encodes `PortablePassportV1` for cross-device union-merge sync via `/?passport=p1.*`, plus downloadable SVG certificates signed with `CERT-XXXXXX`.
  - `d1.<base64url>` (`src/diagnostic/diagnosticEngine.ts`): Encodes answered diagnostic items + confidence levels for shareable `/#/diagnostic?report=d1.*` mastery profiles.
  - `c1.<base64url>` (`src/core/authorKit.ts`): Encodes `CustomLabSpecV1` authored in Educator Studio for zero-login sharing via `/#/teach?tab=author&lab=c1.*`.

## Key Abstractions

**`ChapterModule<TActors>` & `MountedChapter<TActors>`:**
- Purpose: Uniform plugin contract decoupling the platform engine from discipline-specific 3D geometry and physics.
- Examples: `src/chapters/types.ts`, `src/chapters/biology/central-dogma/index.ts`, `src/chapters/bioinformatics/bioinformatics-fundamentals/index.ts`.
- Pattern: Factory plugin (`mount(scene, renderer) => { actors, landingControl, showLandingPreview, update, dispose }`) paired with static declarative `guide`, `playlists`, `legend`, and `episodes[]`.

**`SheetRunner` + `DirectorHelpers` + `DirectorHudBridge`:**
- Purpose: Cooperative async choreography with instant cancellation, step fast-forward (`targetStep`), manual-first pacing (`autoplay = false`), and deterministic seeded option shuffling (`variantSeed`).
- Examples: `src/core/runner.ts`, `src/core/director.ts`, `src/ui/hud.ts`.
- Pattern: Generation-token cancellation (`tok !== this.token` throws `CancelledError`) plus an inverted UI bridge (`DirectorHudBridge`) so `director.ts` never touches raw DOM nodes directly.

**`CameraRig`:**
- Purpose: Guarantees 3D subjects fit cleanly inside dynamic viewport margins on desktop, portrait mobile, open walkthrough drawer, and expanding caption docks.
- Examples: `src/core/cameraRig.ts`.
- Pattern: 28-iteration binary search over camera distance projecting `ShotDefinition.pts` into NDC space, combined with `camera.setViewOffset()` for smooth bottom-dock clearance and quintic `smootherstep` interpolation.

**`createHeadlessActorProxy()` & `HeadlessRunner`:**
- Purpose: Runs Three.js chapter episode scripts in pure Node.js (MCP, Vitest, RL Gym) without headless browsers or WebGL contexts.
- Examples: `src/harness/headlessRunner.ts`.
- Pattern: Recursive callable `Proxy` returning safe `THREE.Vector3` defaults for `getBounds`/`position`/`rotation`/`scale` and never masquerading as a Promise (`prop === 'then' => undefined`).

**`evaluateSafeFormula()`:**
- Purpose: Safe arithmetic evaluator for user-authored custom labs without ever calling `eval()` or `new Function()`.
- Examples: `src/core/authorKit.ts:144`.
- Pattern: Hand-written tokenizer + recursive-descent parser (`Expr -> Term -> Unary -> Power -> Primary`) with an explicit allowlist of math functions (`SAFE_FUNCTIONS`), constants (`pi`, `e`), max length cap (`240`), and forbidden prototype-pollution identifiers.

**`StemLabEnv` & `SparkControlEnv`:**
- Purpose: Deterministic RL and LLM-agent evaluation environments wrapping interactive labs and Daily Sparks.
- Examples: `src/bench/gymEnv.ts`.
- Pattern: Gymnasium `reset(seed) / step(action) / getObservation() / getMetrics()` API driven by `mulberry32` PRNG (`src/bench/prng.ts`).

## Entry Points

**Browser SPA Entry:**
- Location: `index.html` → `src/main.ts`
- Triggers: Any browser navigation to `/` or any static prerendered GEO HTML page.
- Responsibilities: Removes `#seo-prerender`, mounts WebGL stage, parses route, manages mode transitions (`home`, `atlas`, `episode`, `sandbox`, `embed`, `assign`, `spark`, `debug-ai`, `reference`), and runs the `requestAnimationFrame` render loop.

**Vercel Routing Middleware:**
- Location: `middleware.ts`
- Triggers: Every Vercel HTTP request matching `config.matcher` (all paths except static assets, `/api/mcp`, `robots.txt`, `sitemap.xml`, `openapi.json`, `llms*.txt`, `/.well-known/`).
- Responsibilities: Enforces real HTTP `404`s (eliminating SPA soft-404s), returns RFC 9457 `application/problem+json` for unknown `/api/*` paths, and rewrites `Accept: text/markdown` requests to `/llms.txt`.

**Serverless MCP Endpoint:**
- Location: `api/mcp.js` (compiled from `src/harness/mcpEntry.ts` via `scripts/buildMcpFunction.mjs`)
- Triggers: `GET`, `POST`, `DELETE`, `OPTIONS` requests to `/api/mcp`.
- Responsibilities: Serves MCP discovery JSON (`GET`) and handles stateless JSON-RPC 2.0 single/batch MCP requests (`POST`).

**Static GEO & API Generator:**
- Location: `vite.config.ts` → `scripts/geoPlugin.ts`
- Triggers: `npm run build` (`vite build` `closeBundle` hook).
- Responsibilities: Emits static SEO/GEO HTML pages for every route in the registry, JSON API endpoints (`/api/catalog.json`, `/api/glossary.json`, `/api/chapters/*.json`), OpenAPI 3.1 spec, RFC 9727 API catalog, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and `robots.txt`.

**Benchmark CLI Entry:**
- Location: `scripts/runBench.mjs` → `src/bench/cli.ts`
- Triggers: `npm run bench -- [flags]`.
- Responsibilities: Bundles and executes `STEM-Lab-Bench` against `random`, `heuristic`, `oracle`, or OpenAI-compatible `llm` policies, or exports JSONL datasets via `--export-jsonl`.

## Architectural Constraints

- **Threading & WebGL:** Single-threaded browser main loop (`requestAnimationFrame`) with a `THREE.WebGLRenderer` singleton inside `PlatformApp`. When WebGL creation fails or fires `webglcontextlost`, `src/main.ts` falls back automatically to the accessible 2D Atlas (`MapHudController` also runs a 2-second foreground FPS probe in `src/map/mapView.ts:44` and switches to 2D if FPS drops below 15).
- **Route Parity Invariant:** `STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` in `middleware.ts` and `src/registry/routeManifest.ts` MUST remain strictly identical (enforced by `src/__tests__/platform.test.ts` and kept free of Three.js/DOM imports so Edge/Node middleware stays tiny).
- **Zero-DOM Separation:** `src/harness/`, `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, and `src/bench/` MUST NOT reference top-level `window` or `document` so `api/mcp.js`, `scripts/runBench.mjs`, and Vitest run cleanly in pure Node.js.
- **No `@types/node` in Browser TypeScript Config:** `tsconfig.json` includes `src` with `lib: ["ES2022", "DOM", "DOM.Iterable"]` and excludes `src/bench/cli.ts`. Do not import `node:*` modules inside `src/` (except `src/bench/cli.ts`).
- **Zero `eval()` / `new Function()`:** All dynamic formula evaluation in custom authored labs must go through `evaluateSafeFormula()` in `src/core/authorKit.ts`.
- **Generated Bundle Sync:** `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` are build artifacts generated by `scripts/buildMcpFunction.mjs`. Any edit to `src/harness/*`, `src/diagnostic/*`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, or `src/registry/*` requires running `npm run build` to keep the deployed serverless function and inline MCP App synchronized.
- **Global Mutable State:**
  - `labCache` and `mountedActorsCache` (`Map` singletons in `src/harness/headlessRunner.ts:141-142`) cache inspected `HeadlessLabSpec` and mounted headless actors per Node process.
  - `envCache` (`WeakMap<THREE.WebGLRenderer, THREE.Texture>` in `src/kit/stageStudio.ts:4`) caches the PMREM `RoomEnvironment` texture per renderer.
  - `window.__STEM_ATLAS_AGENT__` (`src/main.ts:327`) exposes a browser agent bridge.
- **Manual-First Pacing Default:** `SheetRunner.autoplay` (`src/core/runner.ts:11`) defaults to `false` so students advance manually unless they opt into autoplay.
- **Stale Chunk Recovery:** `src/main.ts:30,1169` handles `vite:preloadError` and dynamic `import()` failures after redeploys by reloading once per 10-second window guarded by `sessionStorage`.

## Anti-Patterns

### Duplicating Route Lists or Skipping Middleware Parity

**What happens:** Adding a new chapter or static page to `src/registry/subjects.ts` or `scripts/geoPlugin.ts` without updating both `src/registry/routeManifest.ts` and `middleware.ts`.
**Why it's wrong:** `middleware.ts` will return HTTP `404` in production for the new route even though `vite build` generated its static HTML page, and `src/__tests__/platform.test.ts` parity assertions will fail.
**Do this instead:** Update `src/registry/routeManifest.ts` and mirror the exact `STATIC_PAGE_PATHS` / `CHAPTER_EPISODE_MANIFEST` entries in `middleware.ts`, then run `npm test`.

### Hardcoding Platform Counts Instead of Reading the Registry

**What happens:** Writing static numbers like `"7 disciplines"`, `"26 chapters"`, `"106 labs"`, `"5 calculators"`, or `"28 diagnostic items"` in HTML/strings/tool descriptions (currently observable as stale copy in `middleware.ts:183`, `index.html:16,24,187,204`, `src/harness/mcpServer.ts:71,148,205`, `AGENTS.md`, and `scripts/generateOgImage.mjs:193` despite the live codebase having 8 disciplines, 27 chapters, 110 labs, 6 calculators, and 32 diagnostic items).
**Why it's wrong:** Adding a chapter or calculator immediately makes UI copy, SEO metadata, and MCP tool descriptions contradict the actual runtime catalog.
**Do this instead:** Derive counts dynamically from `SUBJECTS.length`, `CHAPTER_CATALOG.length`, `TOTAL_EPISODES_COUNT`, `ALL_GLOSSARY_TERMS.length`, `DEBUG_AI_CASES.length`, and `DIAGNOSTIC_ITEMS.length` (as `src/ui/tour.ts:13-30` and `scripts/geoPlugin.ts` already do).

### Touching DOM/WebGL APIs Inside Zero-DOM Modules

**What happens:** Accessing `window`, `document`, `localStorage`, or unguarded `WebGLRenderer` calls at module top level inside `src/harness/`, `src/calculators/statsEngine.ts`, `src/diagnostic/diagnosticEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, or `src/core/authorKit.ts`.
**Why it's wrong:** Breaks the Node.js serverless bundle (`api/mcp.js`), Vitest suites, and `STEM-Lab-Bench` CLI.
**Do this instead:** Keep domain engines pure TypeScript (use `typeof btoa === 'function'` with `Buffer` fallback as in `src/core/authorKit.ts:386-409`, and guard `sessionStorage` with `typeof sessionStorage === 'undefined'` as in `src/core/assignment.ts:288`).

### Editing Generated MCP Artifacts Directly

**What happens:** Hand-editing `api/mcp.js` or `src/harness/mcpAppHtml.generated.ts`.
**Why it's wrong:** Both files are overwritten on every `npm run build` by `scripts/buildMcpFunction.mjs`.
**Do this instead:** Edit `src/harness/mcpEntry.ts`, `src/harness/mcpServer.ts`, or `src/harness/mcpAppClient.ts`, then run `npm run build`.

### Transmitting Raw User CSV Data Through MCP

**What happens:** Passing raw experimental CSV rows or PHI into MCP tool arguments.
**Why it's wrong:** Violates the platform's privacy-by-architecture guarantee that experimental datasets never leave the user's browser.
**Do this instead:** Call `atlas_open_calculator({ tool, goal })` (`src/harness/mcpServer.ts:201`) to hand the user the client-side `/#/tools?tool=<id>` calculator URL.

## Error Handling

**Strategy:** Graceful degradation on the client (WebGL → 2D Atlas, speech synthesis → transcript-only, `localStorage` quota/private mode → in-memory fallback, stale Vite chunk → single guarded reload) and structured JSON-RPC / RFC 9457 error responses on server/edge surfaces.

**Patterns:**
- **Cooperative Cancellation (`CancelledError`):** Switching episodes, chapters, or views calls `SheetRunner.nextToken()`, firing registered `abortHooks` and rejecting pending `wait()`/`choose()`/`experiment()` promises with `CancelledError` (`src/core/runner.ts:1`). `src/main.ts:1136` and `src/core/sandboxProbe.ts:111` catch and swallow `CancelledError` while re-throwing real errors.
- **Headless Isolation:** `inspectEpisodeHeadless()` wraps `mod.mount()` in `try/catch` and falls back to `createHeadlessActorProxy()`; `stepEpisodeHeadless()` and `StemLabEnv.step()` wrap slider `onChange()` calls in `try/catch` so WebGL-only visual mutations never abort deterministic math evaluation.
- **HTTP / API Errors:** `middleware.ts:68` emits `application/problem+json` (RFC 9457) for missing `/api/*` paths; `src/harness/mcpEntry.ts:62` returns JSON-RPC `-32700` (Parse error) and `-32600` (Invalid Request) with HTTP `400`, and `405` for unsupported pure-SSE `GET` requests.
- **Token & Formula Validation:** All base64url decoders (`decodeAssignment`, `decodePassportToken`, `decodeDiagnosticReportToken`, `decodeCustomLabToken`) return `null` on malformed input; `tryEvaluateSafeFormula()` (`src/core/authorKit.ts:253`) returns a discriminated `{ ok: true, value } | { ok: false, error }` result.

## Cross-Cutting Concerns

**Logging:** Minimal console logging — `console.warn` for non-cancellation sandbox probe errors (`src/core/sandboxProbe.ts:114`), `console.log` for build/CLI summaries (`scripts/geoPlugin.ts`, `scripts/buildMcpFunction.mjs`, `src/bench/cli.ts`). No third-party telemetry or analytics SDKs.

**Validation:**
- Strict TypeScript (`strict: true`, `noEmit: true` in `tsconfig.json`).
- Runtime clamping of all numeric slider parameters in `src/core/router.ts`, `src/ui/sandboxView.ts`, `src/harness/headlessRunner.ts`, `src/bench/gymEnv.ts`, and `src/core/authorKit.ts`.
- HTML/XML escaping (`esc` / `escHtml` / `escXml`) before interpolating user/curriculum strings into template literals or SVGs, plus `sanitizeGoalText()` stripping `<`/`>` and capping `&goal=` at 180 chars (`src/harness/deepLinks.ts:52`).
- Comprehensive registry/route/headless/MCP/calculator/diagnostic/bench invariants verified in Vitest (`src/__tests__/`).

**Authentication & Privacy:** Zero-login, zero-database, zero-tracking architecture. No user accounts, cookies, or server-side sessions. Verifiable integrity for Proof Cards (`STEM-XXXXXX`) and Mastery Certificates (`CERT-XXXXXX`) is achieved via deterministic salted dual FNV-1a Base32 checksums (`src/core/assignment.ts:59`, `src/core/passport.ts:48`).

---

*Architecture analysis: 2026-12-26*

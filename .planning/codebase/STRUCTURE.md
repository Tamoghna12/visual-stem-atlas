# Codebase Structure

**Analysis Date:** 2026-12-26

## Directory Layout

```text
visual-stem-atlas/
├── api/                                # Compiled Vercel serverless functions (generated)
│   └── mcp.js                          # Bundled ESM MCP server (from src/harness/mcpEntry.ts)
├── docs/                               # Architecture, benchmark, audit, and design specs
│   ├── BENCHMARK.md                    # STEM-Lab-Bench specification & scoring guide
│   ├── MASTERCLASS_BLUEPRINT.md        # 4-tier masterclass curriculum blueprint
│   ├── SCIENTIFIC_AUDIT.md             # First-principles scientific accuracy audit
│   ├── SPEC.md                         # Platform technical specification
│   └── designs/
│       └── student-first-learning-engine.md
├── public/                             # Static assets copied verbatim to dist/
│   ├── favicon.svg                     # Brand vector favicon
│   └── og-image.png                    # Generated 1200×630 OpenGraph preview card
├── scripts/                            # Build, GEO static generation, and CLI scripts
│   ├── buildMcpFunction.mjs            # esbuild pipeline: MCP App HTML + api/mcp.js
│   ├── generateOgImage.mjs             # Dependency-free PNG generator for public/og-image.png
│   ├── geoPlugin.ts                    # Vite plugin generating static GEO HTML, API JSON, OpenAPI, llms*.txt
│   └── runBench.mjs                    # esbuild wrapper executing src/bench/cli.ts in Node
├── skills/                             # Installable AI agent skills
│   └── visual-stem-atlas/
│       └── SKILL.md                    # Canonical MCP/tutoring skill (`npx skills add`)
├── src/                                # All TypeScript application & domain source
│   ├── main.ts                         # Browser SPA entry point (`PlatformApp`)
│   ├── style.css                       # Global design tokens, portal, HUD, and responsive styles
│   ├── __tests__/                      # Vitest test suites (7 files)
│   │   ├── bench.test.ts               # STEM-Lab-Bench gym, PRNG, and policy ordering tests
│   │   ├── calculators.test.ts         # Exact statistical engine & SVG chart tests
│   │   ├── diagnostic.test.ts          # 32-item 1PL diagnostic, d1.* token, and MCP tests
│   │   ├── educatorStudio.test.ts      # Batch Proof Card grader, custom lab zero-eval parser, c1.* tests
│   │   ├── harness.test.ts             # Headless runner across all 110 labs + MCP JSON-RPC tests
│   │   ├── platform.test.ts            # Registry, ProgressTracker, Router, Proof Card, routeManifest parity
│   │   └── wave1.test.ts               # Learning Passport (p1.*), certificates, and tour tests
│   ├── bench/                          # STEM-Lab-Bench eval & RL Gymnasium suite
│   │   ├── cli.ts                      # Node CLI runner (excluded from browser tsconfig.json)
│   │   ├── evaluator.ts                # Benchmark runner & random/heuristic/oracle/LLM agents
│   │   ├── gymEnv.ts                   # StemLabEnv, SparkControlEnv, seeded MCQ & JSONL export
│   │   └── prng.ts                     # Deterministic mulberry32 PRNG, FNV-1a hash, shuffle, step snap
│   ├── calculators/                    # Zero-DOM BYO-Data exact statistical calculators (6 tools)
│   │   ├── statsEngine.ts              # Power, Volcano BH-FDR, KM, AUROC/ECE, Leakage, SAM/BED/N50/AGP
│   │   └── svgCharts.ts                # Standalone publication-ready SVG chart renderers
│   ├── chapters/                       # 27 modular 3D chapters across 8 discipline folders
│   │   ├── types.ts                    # Shared ChapterModule, MountedChapter, DirectorHelpers, ExperimentSpec
│   │   ├── bio-ai/                     # ML & AI for Bio (2 live chapters)
│   │   │   ├── ml-leakage-overfitting/ # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   └── ml-metrics-calibration/ # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── bioinformatics/             # Bioinformatics (1 live chapter)
│   │   │   └── bioinformatics-fundamentals/ # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── biology/                    # Biology (4 live chapters)
│   │   │   ├── action-potentials/      # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── atp-synthase/           # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── central-dogma/          # + biology.ts, molecules.ts (6 episodes)
│   │   │   └── epigenetics/            # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── biostats/                   # Biostatistics (4 live chapters)
│   │   │   ├── high-dim-fdr-pca/       # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── linear-models-design/   # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── sampling-pvalues/       # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   └── survival-causal-bio/    # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── biotech/                    # Biotechnology (4 live chapters)
│   │   │   ├── crispr-cas9/            # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── dna-sequencing/         # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── mrna-vaccines/          # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   └── pcr-amplification/      # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── chemistry/                  # Chemistry (4 live chapters)
│   │   │   ├── bonding-orbitals/       # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── chemical-equilibrium/   # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── enzyme-catalysis/       # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   └── orbitals-chirality/     # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   ├── maths/                      # Mathematics (4 live chapters)
│   │   │   ├── calculus-gradient/      # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── eigenvalues/            # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   ├── fourier-transforms/     # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   │   └── vectors-transforms/     # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │   └── physics/                    # Physics (4 live chapters)
│   │       ├── em-induction/           # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │       ├── quantum-duality/        # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │       ├── thermodynamics-entropy/ # curriculum.ts, episodes.ts, index.ts, stage.ts
│   │       └── waves-optics/           # curriculum.ts, episodes.ts, index.ts, stage.ts
│   ├── core/                           # Runtime orchestration, persistence, & zero-DOM kits
│   │   ├── assignment.ts               # Stateless ?assign=v1.* codec, AssignmentSession, Proof Cards
│   │   ├── audio.ts                    # Web Audio procedural sound effects (no audio assets)
│   │   ├── authorKit.ts                # Zero-eval() formula parser, custom lab templates, c1.* codec
│   │   ├── cameraRig.ts                # Binary-search responsive 3D camera framer + orbit/zoom
│   │   ├── director.ts                 # Episode DirectorHelpers & deterministic seeded shuffler
│   │   ├── educatorKit.ts              # Batch Proof Card parser, CSV gradebook, 7 course packs
│   │   ├── narrator.ts                 # Web Speech API synced narration & live transcript buffer
│   │   ├── passport.ts                 # Portable Learning Passport (p1.*) & CERT-XXXXXX SVG cert
│   │   ├── progress.ts                 # localStorage ProgressTracker (v2 + v1 migration, union merge)
│   │   ├── router.ts                   # Canonical AppRoute parser & serializer
│   │   ├── runner.ts                   # Cooperative async SheetRunner + CancelledError
│   │   ├── sandboxProbe.ts             # Fast-forward episode prober for Sandbox & Embed modes
│   │   └── spacedReview.ts             # 1d -> 3d -> 7d -> 21d spaced transfer review scheduler
│   ├── debugAi/                        # Anti-sycophancy "Debug the AI" feature (27 cases)
│   │   ├── debugAiData.ts              # 27 misconception traps (1 per live chapter across 8 disciplines)
│   │   └── debugAiView.ts              # Debug-the-AI overlay controller
│   ├── diagnostic/                     # Adaptive 5-minute diagnostic engine (zero-DOM)
│   │   └── diagnosticEngine.ts         # 32 items (4/subject), 10 tracks, 1PL theta, d1.* codec, SVG
│   ├── harness/                        # Headless runner, deep-links, & MCP server/App
│   │   ├── deepLinks.ts                # Compact k:v param codec, &goal= sanitizer, URL builders
│   │   ├── headlessRunner.ts           # Node.js Proxy actor shim, inspect/step labs, token search
│   │   ├── mcpAppClient.ts             # SEP-1865 MCP App browser client (@modelcontextprotocol/ext-apps)
│   │   ├── mcpAppHtml.generated.ts     # Generated single-file HTML string (by buildMcpFunction.mjs)
│   │   ├── mcpEntry.ts                 # Vercel HTTP handler (GET/POST/DELETE/OPTIONS)
│   │   └── mcpServer.ts                # JSON-RPC 2.0 router: 9 tools, 5 resources, 1 template, 2 prompts
│   ├── kit/                            # Shared 3D & HUD UI primitives
│   │   ├── controls.ts                 # ParameterControls range slider dock
│   │   ├── graphOverlay.ts             # Synchronized 2D SVG plot overlay
│   │   ├── labels3d.ts                 # 3D-to-2D projected HTML label overlay
│   │   ├── stageStudio.ts              # Cached PMREM RoomEnvironment, studio lights, disposeObject3D
│   │   └── vectors.ts                  # Reusable 3D physical vector arrow mesh (`VectorArrow3D`)
│   ├── map/                            # 3D Knowledge Map & accessible 2D Atlas fallback
│   │   ├── constellationData.ts        # 8 discipline pillars, chapter clusters, orbital stars, causal bridges
│   │   ├── constellationStage.ts       # Two-level semantic-zoom Three.js constellation scene & raycaster
│   │   └── mapView.ts                  # Map HUD, 2D Atlas view, FPS auto-fallback, spaced-review banner
│   ├── registry/                       # Single source of truth for all platform metadata
│   │   ├── courseTiers.ts              # 4 tiers & 32 MasterclassCourseSpec entries (27 live, 5 planned)
│   │   ├── curriculumIndex.ts          # Aggregated CHAPTER_GUIDES, 177 glossary terms, 110 objectives
│   │   ├── equations.ts                # Governing equations, variables & components for all 110 episodes
│   │   ├── hooks.ts                    # Curiosity hooks for all 27 chapters & 110 episodes
│   │   ├── routeManifest.ts            # Dependency-free route parity manifest (mirrors middleware.ts)
│   │   └── subjects.ts                 # 8 SUBJECTS, 27 CHAPTER_CATALOG loaders, 7 CROSS_SUBJECT_PATHWAYS
│   ├── spark/                          # Daily 60-second 3D science puzzle (27 rotating sparks)
│   │   ├── dailySparkData.ts           # 27 DailySparkSpec items, UTC day rotation, embed snippet helper
│   │   └── sparkView.ts                # Daily Spark overlay controller
│   └── ui/                             # Portal pages, HUD, overlays, and modals
│       ├── calculatorsView.ts          # 6-tab BYO-Data calculator workbench (`#/tools`)
│       ├── diagnosticView.ts           # Adaptive diagnostic UI & report renderer (`#/diagnostic`)
│       ├── educatorStudio.ts           # 4-tab Educator Studio (`assign`, `grader`, `author`, `guides`)
│       ├── embedView.ts                # Minimal iframe embed HUD (`?embed=1`)
│       ├── hud.ts                      # 3D episode HUD, walkthrough drawer, transcript, Proof Card modal
│       ├── landing.ts                  # Study portal homepage, global search, catalog, glossary, study guide
│       ├── passportModal.ts            # Zero-login Learning Passport sync & SVG certificate modal
│       ├── sandboxView.ts              # Multi-mode 3D formula sandbox (`?sandbox=1`)
│       └── tour.ts                     # First-visit 5-step spotlight GuidedTour
├── AGENTS.md                           # Canonical AI tutoring & contributor agent guide
├── CLAUDE.md                           # Short pointer to AGENTS.md & critical invariants
├── PRODUCT.md                          # Product positioning & roadmap documentation
├── README.md                           # Public repository overview & quickstart
├── index.html                          # SPA shell, nav rail, page containers, & GEO placeholders
├── middleware.ts                       # Vercel Routing Middleware (404s, RFC 9457, Markdown negotiation)
├── package.json                        # Dependencies & npm scripts (Vite, Three.js, Vitest, esbuild)
├── tsconfig.json                       # Strict ES2022 + DOM TypeScript config (excludes src/bench/cli.ts)
├── vercel.json                         # Vercel build output, CORS, caching, and security headers
├── vite.config.ts                      # Vite config registering geoStaticPlugin & manual `three` chunk
└── [untracked / workspace dirs]        # Promo/video workspaces & agent tooling (not part of app runtime)
    ├── promo-*/ , bang-promo/          # Promotional video / marketing scratch workspaces
    ├── .impeccable/                    # Design/tooling workspace metadata
    ├── .gemini/                        # Local agent runtime configuration
    └── .planning/                      # GSD planning & codebase mapping documents
```

## Directory Purposes

**`src/chapters/`:**
- Purpose: Modular 3D learning chapters organized strictly by `SubjectId` (`biology`, `biotech`, `bioinformatics`, `chemistry`, `physics`, `maths`, `biostats`, `bio-ai`).
- Contains: 27 chapter subdirectories plus shared contract `src/chapters/types.ts`. Every chapter directory contains `curriculum.ts`, `episodes.ts`, `index.ts`, and `stage.ts`; `src/chapters/biology/central-dogma/` additionally splits domain helpers into `biology.ts` and `molecules.ts`.
- Key files: `src/chapters/types.ts`, `src/chapters/biology/central-dogma/index.ts`, `src/chapters/bioinformatics/bioinformatics-fundamentals/index.ts`.

**`src/registry/`:**
- Purpose: Single source of truth for curriculum metadata, lazy chapter loaders, equations, hooks, course tiers, and valid URLs.
- Contains: Pure TypeScript data modules imported across Browser SPA, GEO static builder, MCP server, and tests.
- Key files: `src/registry/subjects.ts`, `src/registry/curriculumIndex.ts`, `src/registry/courseTiers.ts`, `src/registry/equations.ts`, `src/registry/hooks.ts`, `src/registry/routeManifest.ts`.

**`src/core/`:**
- Purpose: Platform runtime engine (routing, cooperative async execution, camera framing, audio, narration, progress, spaced review) plus zero-DOM classroom/authoring kits.
- Contains: 13 cohesive TypeScript modules separating browser orchestration (`router.ts`, `runner.ts`, `director.ts`, `cameraRig.ts`, `sandboxProbe.ts`, `audio.ts`, `narrator.ts`, `progress.ts`, `passport.ts`, `spacedReview.ts`) from zero-DOM portable kits (`assignment.ts`, `educatorKit.ts`, `authorKit.ts`).
- Key files: `src/core/router.ts`, `src/core/runner.ts`, `src/core/director.ts`, `src/core/cameraRig.ts`, `src/core/progress.ts`, `src/core/assignment.ts`, `src/core/authorKit.ts`.

**`src/harness/`:**
- Purpose: Pure-Node headless execution engine and Model Context Protocol (MCP v2.5.0) server + SEP-1865 inline UI.
- Contains: Headless actor proxy and runner, deep-link parameter codec, JSON-RPC server, Vercel handler, and MCP App client source + generated HTML.
- Key files: `src/harness/headlessRunner.ts`, `src/harness/mcpServer.ts`, `src/harness/mcpEntry.ts`, `src/harness/deepLinks.ts`, `src/harness/mcpAppClient.ts`, `src/harness/mcpAppHtml.generated.ts`.

**`src/bench/`:**
- Purpose: `STEM-Lab-Bench` deterministic evaluation harness and Gymnasium-style RL environments across all 4 tracks (`labs`, `sparks`, `debug-ai`, `transfer`).
- Contains: Environment classes, benchmark evaluator with reference agents (`random`, `heuristic`, `oracle`, OpenAI-compatible `llm`), seeded PRNG utilities, and Node CLI.
- Key files: `src/bench/gymEnv.ts`, `src/bench/evaluator.ts`, `src/bench/prng.ts`, `src/bench/cli.ts`.

**`src/calculators/`:**
- Purpose: Privacy-safe, 100% client-side exact statistical and bioinformatics calculation workbench (`scope: "exact_calculator"`).
- Contains: Zero-DOM numerical math and CSV/AGP/SAM parsers (`statsEngine.ts`) and standalone publication-grade SVG chart renderers (`svgCharts.ts`).
- Key files: `src/calculators/statsEngine.ts`, `src/calculators/svgCharts.ts`.

**`src/diagnostic/`:**
- Purpose: Adaptive 5-minute 1PL placement and overconfidence-blindspot diagnostic engine.
- Contains: 32 curated diagnostic items (4 per discipline across Tiers 1–4), 10 tracks, theta updates, Brier calibration scoring, `d1.*` URL codec, Markdown study plan generator, and SVG profile renderer.
- Key files: `src/diagnostic/diagnosticEngine.ts`.

**`src/kit/`:**
- Purpose: Reusable Three.js scene primitives and lightweight DOM overlays shared by all 27 chapters and the 3D Knowledge Map.
- Contains: Studio lighting/environment cache & disposal helper, 3D vector arrows, slider dock, 2D SVG plot overlay, and 3D-to-2D projected HTML labels.
- Key files: `src/kit/stageStudio.ts`, `src/kit/controls.ts`, `src/kit/graphOverlay.ts`, `src/kit/labels3d.ts`, `src/kit/vectors.ts`.

**`src/ui/`:**
- Purpose: All browser portal pages, lesson HUD, sandbox/embed overlays, calculators/diagnostic/educator views, modals, and onboarding tour.
- Contains: 9 vanilla TypeScript DOM controller classes wired directly into `index.html` containers.
- Key files: `src/ui/landing.ts`, `src/ui/hud.ts`, `src/ui/sandboxView.ts`, `src/ui/embedView.ts`, `src/ui/calculatorsView.ts`, `src/ui/diagnosticView.ts`, `src/ui/educatorStudio.ts`, `src/ui/passportModal.ts`, `src/ui/tour.ts`.

**`src/map/`:**
- Purpose: Interactive two-level semantic-zoom 3D Knowledge Map and accessible 2D Atlas fallback.
- Contains: Spatial layout & causal bridge dataset (`constellationData.ts`), Three.js constellation renderer/raycaster (`constellationStage.ts`), and HUD controller with automatic low-FPS 2D fallback (`mapView.ts`).
- Key files: `src/map/constellationData.ts`, `src/map/constellationStage.ts`, `src/map/mapView.ts`.

**`src/debugAi/` & `src/spark/`:**
- Purpose: Standalone active-learning practice modes backed by live 3D chapter stages.
- Contains: 27 anti-sycophancy Debug-the-AI cases (`debugAiData.ts` + `debugAiView.ts`) and 27 rotating 60-second Daily Spark challenges (`dailySparkData.ts` + `sparkView.ts`).
- Key files: `src/debugAi/debugAiData.ts`, `src/debugAi/debugAiView.ts`, `src/spark/dailySparkData.ts`, `src/spark/sparkView.ts`.

**`src/__tests__/`:**
- Purpose: Automated Vitest verification covering registry integrity, route parity, headless lab execution, MCP protocol compliance, exact statistics, diagnostic adaptation, Educator Studio, Learning Passport, and `STEM-Lab-Bench`.
- Contains: 7 `*.test.ts` files running in pure Node.js (with an in-memory `localStorage` shim where needed).
- Key files: `src/__tests__/platform.test.ts`, `src/__tests__/harness.test.ts`, `src/__tests__/calculators.test.ts`, `src/__tests__/diagnostic.test.ts`, `src/__tests__/educatorStudio.test.ts`, `src/__tests__/bench.test.ts`, `src/__tests__/wave1.test.ts`.

**`scripts/`:**
- Purpose: Build-time code generation, GEO/SEO static site generation, asset generation, and benchmark execution wrappers.
- Contains: `geoPlugin.ts`, `buildMcpFunction.mjs`, `runBench.mjs`, `generateOgImage.mjs`.

**`api/`, `public/`, `docs/`, `skills/`:**
- `api/`: Compiled Vercel serverless function output (`api/mcp.js`).
- `public/`: Static web assets (`favicon.svg`, `og-image.png`).
- `docs/`: Deep technical, scientific, benchmark, and curriculum documentation (`BENCHMARK.md`, `MASTERCLASS_BLUEPRINT.md`, `SCIENTIFIC_AUDIT.md`, `SPEC.md`, `designs/student-first-learning-engine.md`).
- `skills/`: Installable agent skill definition (`skills/visual-stem-atlas/SKILL.md`).

## Key File Locations

**Entry Points:**
- `src/main.ts`: Browser SPA bootstrap (`PlatformApp`)
- `index.html`: HTML document shell, nav rail, HUD/overlay mount nodes, GEO injection anchors
- `middleware.ts`: Vercel Routing Middleware (real 404s, RFC 9457, `Accept: text/markdown`)
- `src/harness/mcpEntry.ts` → `api/mcp.js`: Stateless Streamable HTTP MCP serverless function
- `scripts/geoPlugin.ts`: Build-time static GEO HTML, OpenAPI 3.1, `/api/*.json`, and `llms*.txt` generator
- `scripts/runBench.mjs` → `src/bench/cli.ts`: `STEM-Lab-Bench` CLI entry point

**Configuration:**
- `package.json`: npm scripts (`dev`, `typecheck`, `test`, `build`, `bench`, `preview`) and minimal dependency set (`three`, `@vercel/functions`, Vite, Vitest, TypeScript, `@modelcontextprotocol/ext-apps`)
- `vite.config.ts`: Vite build configuration, `geoStaticPlugin()`, and `three` manual chunk split
- `tsconfig.json`: Strict ES2022 + DOM compiler config (`src/bench/cli.ts` excluded)
- `vercel.json`: Output directory (`dist`), CORS headers for `/api/mcp` & `/api/*.json`, immutable asset caching, security headers

**Core Logic:**
- `src/chapters/types.ts`: Canonical interfaces for chapters, episodes, experiments, and director helpers
- `src/registry/subjects.ts` & `src/registry/curriculumIndex.ts`: Master catalog of 8 disciplines, 27 live chapters, 110 episodes, 177 glossary terms, 7 pathways
- `src/registry/routeManifest.ts`: Dependency-free static & API route manifest synced with `middleware.ts`
- `src/core/router.ts`, `src/core/runner.ts`, `src/core/director.ts`, `src/core/cameraRig.ts`: Core SPA navigation and 3D episode engine
- `src/harness/headlessRunner.ts` & `src/harness/mcpServer.ts`: Headless Node lab evaluation and MCP tool/resource/prompt handlers
- `src/calculators/statsEngine.ts`, `src/diagnostic/diagnosticEngine.ts`, `src/core/authorKit.ts`: Pure zero-DOM math, adaptive testing, and safe formula parsing

**Testing:**
- `src/__tests__/platform.test.ts`: Registry integrity, `ProgressTracker`, `parseRoute`/`serializeRoute`, Proof Cards, and `routeManifest` parity
- `src/__tests__/harness.test.ts`: Headless execution of all 110 labs and MCP JSON-RPC protocol suite
- `src/__tests__/calculators.test.ts`, `diagnostic.test.ts`, `educatorStudio.test.ts`, `bench.test.ts`, `wave1.test.ts`: Subsystem unit & integration tests

## Naming Conventions

**Files:**
- TypeScript source modules: `camelCase.ts` (`cameraRig.ts`, `headlessRunner.ts`, `statsEngine.ts`, `debugAiData.ts`).
- Chapter internal files: fixed 4-file contract (`index.ts`, `stage.ts`, `episodes.ts`, `curriculum.ts`) inside every chapter directory.
- Generated files: `<name>.generated.ts` (`src/harness/mcpAppHtml.generated.ts`) or bundled output (`api/mcp.js`).
- Build/CLI scripts: `camelCase.mjs` (`buildMcpFunction.mjs`, `runBench.mjs`, `generateOgImage.mjs`) or Vite plugin `camelCase.ts` (`geoPlugin.ts`).
- Tests: `<domain>.test.ts` inside `src/__tests__/`.

**Directories:**
- Subject folders: exact `SubjectId` kebab-case slugs (`bio-ai`, `bioinformatics`, `biology`, `biostats`, `biotech`, `chemistry`, `maths`, `physics`).
- Chapter folders: exact `chapterId` kebab-case slugs (`central-dogma`, `ml-leakage-overfitting`, `bioinformatics-fundamentals`).
- Feature directories under `src/`: concise `camelCase` (`core`, `registry`, `harness`, `bench`, `calculators`, `diagnostic`, `kit`, `map`, `debugAi`, `spark`, `ui`).

**Stateless Token & Verification Prefixes:**
- `v1.*` — Classroom assignment spec (`src/core/assignment.ts`) · Proof Card checksum `STEM-XXXXXX`
- `p1.*` — Portable Learning Passport (`src/core/passport.ts`) · Certificate checksum `CERT-XXXXXX`
- `d1.*` — Diagnostic report state (`src/diagnostic/diagnosticEngine.ts`)
- `c1.*` — Custom authored lab spec (`src/core/authorKit.ts`)

## Where to Add New Code

**New 3D Chapter (or Episode):**
1. Create `src/chapters/<subjectId>/<chapter-slug>/` with `stage.ts`, `episodes.ts`, `curriculum.ts`, and `index.ts` exporting a `ChapterModule<TActors>` (follow `src/chapters/bioinformatics/bioinformatics-fundamentals/index.ts`).
2. Register the chapter in ALL single-source-of-truth files:
   - `src/registry/subjects.ts` (`CHAPTER_CATALOG` with lazy `load: () => import(...)`, plus optional pathway step in `CROSS_SUBJECT_PATHWAYS`)
   - `src/registry/curriculumIndex.ts` (`CHAPTER_GUIDES`)
   - `src/registry/courseTiers.ts` (`MASTERCLASS_COURSES`, switching `status` to `'live'` and setting `liveChapterId`)
   - `src/registry/equations.ts` (`EPISODE_EQUATIONS` for every `<chapterId>/<episodeId>`)
   - `src/registry/hooks.ts` (`CHAPTER_HOOKS` and `EPISODE_HOOKS` for every episode)
   - `src/registry/routeManifest.ts` AND `middleware.ts` (`CHAPTER_EPISODE_MANIFEST` — keep strictly identical)
3. Add 1 matching entry to `src/debugAi/debugAiData.ts` and `src/spark/dailySparkData.ts` (and 4 tiered items to `src/diagnostic/diagnosticEngine.ts` if introducing a new discipline).
4. Update count assertions in `src/__tests__/platform.test.ts` and run `npm run typecheck`, `npm test`, and `npm run build`.

**New BYO-Data Exact Calculator:**
- Pure computation: Add types, parser, sample dataset, and exact math to `src/calculators/statsEngine.ts` (expand `CalculatorId` union).
- Chart rendering: Add standalone SVG renderer to `src/calculators/svgCharts.ts`.
- UI tab: Wire into `TABS` and renderer in `src/ui/calculatorsView.ts`.
- MCP discovery: Add the tool ID to `atlas_open_calculator` enum and metadata map in `src/harness/mcpServer.ts`, then run `npm run build`.
- Tests: Add numerical accuracy and SVG assertions to `src/__tests__/calculators.test.ts`.

**New MCP Tool, Resource, or Prompt:**
- Implementation: Add schema and handler in `src/harness/mcpServer.ts` (consuming zero-DOM logic from `src/harness/headlessRunner.ts` or `src/core/`).
- Inline MCP App updates (if UI-backed): Edit `src/harness/mcpAppClient.ts`.
- Rebuild artifacts: Run `npm run build` to regenerate `src/harness/mcpAppHtml.generated.ts` and `api/mcp.js`.
- Tests: Add JSON-RPC round-trip tests in `src/__tests__/harness.test.ts`.

**New Portal Reference Page / Route:**
- Route union & parser: Add view name to `ReferenceViewName` and `REFERENCE_VIEWS` in `src/core/router.ts`.
- Route parity: Add `/<path>` to `STATIC_PAGE_PATHS` in both `src/registry/routeManifest.ts` and `middleware.ts`.
- Static GEO page: Add HTML/JSON-LD generation block in `scripts/geoPlugin.ts`.
- DOM container & controller: Add `<section class="page" data-page="...">` in `index.html`, create controller in `src/ui/<feature>View.ts`, and instantiate inside `src/ui/landing.ts`.

**Shared 3D Primitives & Visual Utilities:**
- Place reusable Three.js geometries, materials, lighting, or overlay widgets in `src/kit/` (never duplicate environment setup or disposal logic inside chapters; use `ensureStudioEnvironment` and `disposeObject3D` from `src/kit/stageStudio.ts`).

## Special Directories

**`api/`:**
- Purpose: Houses the compiled Vercel Node.js serverless function (`api/mcp.js`) serving `/api/mcp`.
- Generated: Yes (by `scripts/buildMcpFunction.mjs` during `npm run build`).
- Committed: Yes (required in repo for Vercel deployment and verification).

**`src/harness/mcpAppHtml.generated.ts`:**
- Purpose: Exports `MCP_LAB_APP_HTML` containing the minified SEP-1865 MCP App HTML/CSS/JS bundle.
- Generated: Yes (by `scripts/buildMcpFunction.mjs` from `src/harness/mcpAppClient.ts`).
- Committed: Yes (imported directly by `src/harness/mcpServer.ts`).

**`dist/`:**
- Purpose: Vite production bundle plus static GEO HTML pages, JSON API files, OpenAPI 3.1 spec, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and `robots.txt`.
- Generated: Yes (`npm run build`).
- Committed: No (ignored in `.gitignore`).

**`public/`:**
- Purpose: Static assets copied directly into `dist/` root (`favicon.svg`, `og-image.png`).
- Generated: Partially (`og-image.png` can be regenerated via `node scripts/generateOgImage.mjs`).
- Committed: Yes.

**`skills/`:**
- Purpose: Houses the installable AI agent skill (`skills/visual-stem-atlas/SKILL.md`) for external coding/tutoring agents.
- Generated: No.
- Committed: Yes.

**Untracked / Local Workspace Directories (`promo-*`, `bang-promo/`, `.impeccable/`, `.gemini/`, `.planning/`):**
- Purpose: Promotional video/marketing scratch workspaces (`promo-*`, `bang-promo/`), design workspace metadata (`.impeccable/`), local agent configuration (`.gemini/`), and GSD planning/codebase maps (`.planning/`).
- Generated: Workspace-local artifacts outside the Vite/Vercel build graph.
- Committed: Do not import from or couple application runtime code in `src/` to these directories.

---

*Structure analysis: 2026-12-26*

# Visual STEM Atlas (`stem·3d`) — Synthesized Documentation Intel

**Synthesized:** 2026-12-26  
**Codebase Ground Truth:** v2.6.0 (post-`CONCERNS.md` hardening: unified `APP_VERSION = 2.6.0`, `tsc --noEmit` 0 errors, 64/64 Vitest tests passing incl. `securityAndParity.test.ts`, 151 static GEO pages, rebuilt `api/mcp.js`, shared `escapeHtml`, CSP header, Tier-4 HUD switcher, GPU disposal & zero-alloc map loop)  
**Conflict Report:** [`../INGEST-CONFLICTS.md`](../INGEST-CONFLICTS.md) — **4 BLOCKERS** (must resolve before routing to `PROJECT.md`/`REQUIREMENTS.md`/`ROADMAP.md`/`STATE.md`), **6 WARNINGS** (competing variants), **7 INFO** (auto-resolved)

---

## 1. Ingest Inventory & Classification Summary

| Source Document | Type | Precedence | Status / Date | Role in Synthesis |
| :--- | :---: | :---: | :--- | :--- |
| `AGENTS.md` | `SPEC` | 2 | Active (v2.6.0) | Canonical MCP v2.6.0 contract, deep-link/token protocol, AI guardrails, repo invariants |
| `docs/SPEC.md` | `SPEC` | 2 | Historical (v0) | Central Dogma camera solver (`SPEC-02`), zero-asset procedural audio (`SPEC-03`), historical desk art direction |
| `docs/SCIENTIFIC_AUDIT.md` | `SPEC` | 2 | Snapshot (2026-12-25) | Differential numerical accuracy tolerances (`scipy 1.18.1` / `sklearn 1.9.0`) & primary-DB domain invariants |
| `docs/BENCHMARK.md` | `SPEC` | 2 | Active (table stale) | `STEM-Lab-Bench` 4-track eval, RL reward shaping, anti-contamination seeding, pure-Node gym API |
| `docs/designs/student-first-learning-engine.md` | `SPEC` | 2 | Proposed (2026-12-22) | Active-learning primitives (`c.experiment()`, `c.transferChallenge()`), Option C 2D fallback, spaced review, Proof Cards |
| `PRODUCT.md` | `PRD` | 3 | Stale (untracked) | Brand identity, free-core & anti-surveillance commitments, monetization boundaries, binding dark-theme conflict |
| `docs/MASTERCLASS_BLUEPRINT.md` | `PRD` | 3 | Lagging ("Phase A Active") | Pedagogy philosophy (mystery hooks, Generation Effect, 3-second tactile hook, organic reach loops) |

**Doc Counts by Type:** `5 SPEC`, `2 PRD`, `0 ADR`, `0 DOC`, `0 UNKNOWN` (Total: **7 docs**).

---

## 2. Unified Product Vision & Target Audiences

### Core Product Vision
**Visual STEM Atlas (`stem·3d`)** (`https://visual-stem-atlas.vercel.app`) is a zero-login, zero-database interactive 3D WebGL learning, scientific experimentation, and AI-agent evaluation platform (`PRODUCT.md`, `AGENTS.md`, `docs/MASTERCLASS_BLUEPRINT.md`). Rather than passive textbooks or text-only AI tutors that hallucinate spatial mechanisms or flatter misconceptions, the platform pairs deterministic 3D simulations with **failure-first productive inquiry** (*Real-World Mystery Hook → Predict → Break & Diagnose via `c.experiment()` → Transfer Challenge*), **anti-sycophancy Debug-the-AI traps**, **privacy-preserving client-side exact calculators**, and **stateless zero-backend portability** (`v1.*`, `p1.*`, `d1.*`, `c1.*`).

### Target Audiences
*(Note: Persona prioritization between Cohort 1 and Cohort 2 is tracked in `VARIANT-01`.)*
1. **Secondary & Introductory College STEM Learners & Educators** (`PRODUCT.md`, `docs/designs/student-first-learning-engine.md`): High school, AP, IB, and undergraduate students and teachers—including shared/wiped school Chromebooks—needing zero-friction 3D mechanism intuition, `?assign=v1.*` focus links, and locally verifiable `STEM-XXXXXX` Proof Cards.
2. **Graduate / PhD Life-Sciences, Bio-AI & Bioinformatics Practitioners** (`AGENTS.md`, `docs/SCIENTIFIC_AUDIT.md`): Researchers building intuition for biostatistics, ML leakage/calibration, and genomic pipeline traps (`bioinformatics-fundamentals`), plus running real-data wet-lab/genomics calculations locally without uploading CSV/AGP/PHI.
3. **AI Tutoring Agents, MCP Clients & Eval/RL Researchers** (`AGENTS.md`, `docs/BENCHMARK.md`): LLM tutors connecting to zero-auth `/api/mcp` (SEP-1865 inline UI + `&goal=` sandbox handoffs) and evaluation teams running `STEM-Lab-Bench` headlessly in pure Node.js.

---

## 3. Verified Live Scope & Architecture Summary (v2.6.0)

### Verified Live Catalog & Capabilities
- **Version:** `2.6.0` (unified across `package.json`, `routeManifest.ts`, `mcpServer.ts`, `mcpAppClient.ts`, `main.ts`, `geoPlugin.ts`)
- **Curriculum Scope:** **8 disciplines** (*Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, ML & AI for Bio, Bioinformatics*) × **4 mastery tiers** (*Foundations, Mechanisms, Frontiers, Systems*)
- **Chapters & Labs:** **27 live chapters** (+5 planned in `courseTiers.ts`) · **110 guided episodes** (**98** instrumented with deterministic `c.experiment()` failure-zone evaluators; **12** legacy guided episodes)
- **Supporting Learning Surfaces:** **177 glossary terms** · **27 anti-sycophancy Debug-the-AI cases** (1 per chapter) · **27 Daily 60s Sparks** · **7 cross-subject pathways** · **7 Educator Course Packs** · **32-item 1PL adaptive diagnostic** (10 tracks)
- **Exact Calculators (`scope: 'exact_calculator'`):** **6 client-side engines** (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) in `src/calculators/statsEngine.ts` + SVG charts in `src/calculators/svgCharts.ts`
- **Educator Studio (`#/teach`):** Assignment Link Builder (`?assign=v1.*`), Proof Card Verifier & Batch CSV Gradebook (`#/teach?tab=grader`), Zero-`eval()` Custom Lab Authoring Studio (`c1.*` share links + TS boilerplate), and Course Guides
- **AI & Web Distribution:** **151 pre-rendered static GEO HTML pages** + OpenAPI 3.1 (`/openapi.json`) + RFC 9727 (`/.well-known/api-catalog`) + `/api/*.json` + `/llms.txt` / `/llms-full.txt` + `Accept: text/markdown` negotiation + **Streamable HTTP MCP server** (`/api/mcp`, protocol `2025-03-26`, 9 read-only tools, 5 resources incl. SEP-1865 `ui://visual-stem-atlas/lab.html`, 1 resource template, 2 prompts)
- **Headless Evaluation & RL Gym (`STEM-Lab-Bench`):** **262 tasks** across 4 weighted tracks (`98` 3D Labs 35%, `27` Daily Sparks 15%, `27` Debug-AI 25%, `110` Transfer Challenges 25%) executing in ~270 ms in pure Node.js
- **Verification Baseline:** `npm run typecheck` (0 errors) · `npm test` (64/64 Vitest tests passing, including automated `middleware.ts` ↔ `routeManifest.ts` parity & security checks) · `npm run build` (151 GEO pages + bundled `api/mcp.js`)

### Five Execution Surfaces (Single Shared Zero-DOM Domain Core)
1. **Browser SPA (`src/main.ts`, `src/ui/`, `src/map/`, `src/chapters/`):** Vanilla TypeScript + Three.js (`0.175.0`), lazy per-chapter Vite chunks, `SheetRunner` cooperative async engine, `CameraRig` 28-iteration framing solver, procedural Web Audio API, `localStorage` (`stem_visual_progress_v2` with non-destructive `v1` migration) + `sessionStorage` assignments.
2. **Vercel Routing Middleware (`middleware.ts`):** Real HTTP `404`s (HTML/Markdown/RFC 9457 `application/problem+json`) and `Accept: text/markdown` rewrite to `/llms.txt`.
3. **Serverless MCP Endpoint (`api/mcp.js` ← `src/harness/mcpEntry.ts`):** Stateless Vercel Node.js 22 Function backed by `src/harness/headlessRunner.ts` (`THREE.Scene` + recursive callable `Proxy` actor shim).
4. **Static GEO Build Plugin (`scripts/geoPlugin.ts`):** Vite `closeBundle` generator for 151 HTML pages, Schema.org JSON-LD, JSON APIs, OpenAPI, and LLM indexes.
5. **Headless Benchmark CLI (`scripts/runBench.mjs` → `src/bench/cli.ts`):** Pure-Node `StemLabEnv` / `SparkControlEnv` RL gym and `random`/`heuristic`/`oracle`/`llm` evaluator.

---

## 4. Consolidated Locked Invariants (Non-Conflicting)

The following decisions are consistent across ingested docs and verified in the live v2.6.0 codebase (conflicting locked decisions are quarantined in [`../INGEST-CONFLICTS.md`](../INGEST-CONFLICTS.md) `BLOCKER-01` through `BLOCKER-04`):

1. **Brand Identity (`PROD-06`):** Product name is **Visual STEM Atlas (`stem·3d`)**.
2. **Zero Accounts, Zero Database, Zero Tracking Privacy (`PROD-03`, `SFLE-01`, `AGENTS-LD-03`):** Zero user accounts, zero tracking cookies, zero backend database, and zero transmission of raw user CSVs, AGP files, or PHI over MCP (`atlas_open_calculator` returns only `#/tools?tool=<id>` with *"Your CSV never leaves your browser"*).
3. **Strict Simulation vs. Exact Computation Boundary (`AGENTS-LD-02`, `BENCH-02`, `AUDIT-01`..`AUDIT-04`):** All 110 3D labs are `scope: 'pedagogical_simulation'` with explicit `simplifications[]`; real datasets route exclusively to the 6 `scope: 'exact_calculator'` engines verified to tight numerical tolerances against `scipy 1.18.1` / `scikit-learn 1.9.0` (exact `gammaQ`, AS 243 non-central *t*, non-central *F*, Kish unequal-cluster `m_eff`).
4. **MCP Read-Only, Zero-Auth & Socratic Defaults (`AGENTS-LD-01`, `AGENTS-LD-04`, `AGENTS-LD-05`):** All 9 MCP tools are read-only, idempotent, and closed-world (`readOnlyHint: true`, `idempotentHint: true`, `openWorldHint: false`); `includeAnswers`/`includeAnswer` default to `false`; failure-first stepping shows a failing state before the passing fix.
5. **Route Manifest Parity (`AGENTS-LD-06`):** `STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` in `src/registry/routeManifest.ts` and `middleware.ts` MUST stay strictly identical (enforced by automated parity test in `securityAndParity.test.ts`).
6. **Zero-DOM Module Boundary & Browser `tsconfig` Purity (`AGENTS-LD-07`, `AGENTS-LD-08`):** `src/harness/` (except `mcpAppClient.ts`), `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, and `src/bench/` stay free of top-level `window`/`document`; `tsconfig.json` excludes `@types/node` and `src/bench/cli.ts`.
7. **Zero `eval()` / `new Function()` in Custom Lab Authoring (`AGENTS-LD-09`):** All custom authored lab formulas execute strictly via the allowlisted recursive-descent parser `evaluateSafeFormula()` in `src/core/authorKit.ts` (see `VARIANT-06` for third-party MCP App bundle scope).
8. **Generated MCP Bundle Synchronization (`AGENTS-LD-10`):** Always run `npm run build` after modifying `src/harness/*`, `src/diagnostic/*`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, or registries so `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` stay synced.
9. **Manual-First Episode Pacing (`AGENTS-LD-11`):** `SheetRunner.autoplay` defaults to `false`.
10. **Framing-Aware Camera Solver & Zero-Asset Procedural Audio (`SPEC-02`, `SPEC-03`):** Camera framing uses the 28-iteration binary-search bounding solver with quintic smootherstep in `src/core/cameraRig.ts`; all audio is synthesized via Web Audio API in `src/core/audio.ts` with zero `.mp3`/`.wav` assets.
11. **Accessibility & Low-GPU Chromebook Resilience (`SFLE-04`, `SFLE-08`, `SFLE-14`, `PROD-08`):** Automatic Option C 2D Atlas fallback on WebGL failure/context loss or sustained foreground `<15 FPS` over 2.0s (skipping 3 warmup frames) with `Try 3D Atlas` override; lazy per-chapter Vite chunking and two-level lazy orbital star mounting; full keyboard navigation (`Tab`/`Enter`/`Escape`/arrows) and `:focus-visible` outlines.
12. **Non-Destructive Progress Migration & Spaced Review (`SFLE-07`, `SFLE-11`):** `stem_visual_progress_v2` migrates `v1` non-destructively (leaving `v1` intact); fixed 4-step spaced review (`1d -> 3d -> 7d -> 21d`, resetting to `1d` on miss) surfaces in Explore mode only and is suppressed in `?assign=` and `?embed=1` modes.
13. **Scientific Accuracy Standards (`AUDIT-05`, `AUDIT-06`):** Primary-database biological/chemical accuracy (Ensembl `ENST00000335295` `GAG -> GUG`, RCSB PDB `2XND` mammalian `c8` vs yeast `c10`, stable `15N`, antiparallel `3'->5'` anticodons, `E_Na ≈ +55..+65 mV`, semi-log gel `d = a - b·log10(bp)`) and mathematical/ML invariants (exact `alpha >= 2.0` GD divergence, calibrated Bayes cutoff `tau* = 1/(1+c_FN)`, PCA `9 + 82 cos^2 = 100%`, unadjusted collider blocked, Second Law non-decrease of entropy).
14. **Deterministic Anti-Contamination Benchmark Seeding (`BENCH-01`, `BENCH-03`..`BENCH-05`):** Pure-Node `StemLabEnv` / `SparkControlEnv` with `mulberry32` + FNV-1a task hashing, seeded non-passing starts, seeded MCQ shuffling, and failure-first RL reward shaping (`+0.25` first failure zone, `+0.55..+0.75` pass-after-failure, `+0.35` pass-without-failure, `-0.05` out-of-bounds).

---

## 5. Consolidated Open Roadmap Candidates

*(Pending user resolution of `BLOCKER-01`..`BLOCKER-04` and prioritization of `VARIANT-01`..`VARIANT-06`.)*

### Curriculum & Pedagogy Expansion
1. **5 Planned Tier 3–4 Courses (`src/registry/courseTiers.ts`):**
   - `bioinfo-mechanisms` — *Variant Calling, VCFs & Filtering*
   - `bioinfo-frontiers` — *RNA-Seq Alignment, Splicing & Counts*
   - `bioinfo-systems` — *Genome Assembly QC (BUSCO, Merqury & GenomeScope)*
   - `bio-ai-frontiers` — *Embeddings, Manifolds & Interpretability* (Wave 3)
   - `bio-ai-systems` — *Distribution Shift, Structure AI & Active Design* (Wave 4)
2. **12 Legacy Episode Rewrites (`docs/designs/student-first-learning-engine.md` Phase 2, `VARIANT-04`):** Migrate the remaining 12/110 episodes (e.g., `central-dogma`) onto `c.experiment()` and `c.transferChallenge()` for 110/110 `StemLabEnv` and `atlas_step_lab` evaluator parity.
3. **Direct 3D Raycast Manipulation Probes (`student-first-learning-engine.md` L249):** Add direct canvas click/drag manipulation on 3D actors alongside slider controls.

### Scientific Verification & Benchmark Hygiene
4. **Scientific & Numerical Audit for Chapter 27 & `bioinfo` Calculator (`docs/SCIENTIFIC_AUDIT.md` gap, `CONCERNS.md`):** Differentially verify `bioinformatics-fundamentals` and `src/calculators/statsEngine.ts` (`decodeSamFlag`, `computeMapqErrorProb`, `convertSamToBed`, `analyzeBioinfoAssembly`) against `samtools flags`, `agp-validator`, and `assembly-stats`.
5. **Refresh `docs/BENCHMARK.md` Reference Baselines Table:** Re-run `random`, `heuristic`, and `oracle` baselines at `seed=42` on the live **262-task** suite and replace the stale 252-task table (`L44-L50`).

### CI, Testing & Engineering Hardening (Remaining `CONCERNS.md` Items)
6. **GitHub Actions CI Pipeline:** Add `.github/workflows/` running `npm run typecheck`, `npm test`, `npm run build`, `npm run bench -- --policy=oracle --seed=42`, and generated `api/mcp.js` freshness verification on every PR/push.
7. **Automated DOM / UI / GEO Build / Adversarial Tests:** Add browser-level or jsdom/Playwright tests covering `src/ui/*`, `src/map/*`, `src/main.ts`, `src/harness/mcpAppClient.ts`, and `scripts/geoPlugin.ts` (JSON-LD, OpenAPI, `llms.txt`, `sitemap.xml`).
8. **Node-Surface Typechecking (`tsconfig.node.json`):** Typecheck `middleware.ts`, `scripts/geoPlugin.ts`, and `src/bench/cli.ts` without polluting browser `tsconfig.json`.
9. **Scaling & Performance Improvements:**
   - Compact bitmask encoding for `?passport=p1.*` URLs (preventing 4–8 KB query truncation past 110–130+ episodes while keeping `v: 1` backward compatibility).
   - Volcano calculator file-size guard (>10 MB), debounced textarea input, and `ns` point downsampling (>3,000 points) in `src/calculators/svgCharts.ts` / `src/ui/calculatorsView.ts`.
   - Split route-specific CSS out of monolithic 8,535-line `src/style.css`; replace parallel boolean mode flags in `src/main.ts` with a discriminated `activeMode` state machine; decompose `educatorStudio.ts` by tab.
   - Harden `src/harness/headlessRunner.ts` cache concurrency (in-flight promise map + pure `evaluate()` isolation + dummy `THREE.Scene` disposal) and evaluate minifying/splitting `api/mcp.js` (30k lines).
   - Check `scripts/geoPlugin.ts:116` canonical origin fallback (`visual-stem-atlas.org` → `visual-stem-atlas.vercel.app`) and expand `.gitignore` to ignore `.gemini/`, `.impeccable/`, `promo-*/`, `bang-promo/`, `datasets/`, `reports/`.
   - Pin `three`, `@types/three`, and `@modelcontextprotocol/ext-apps` minor/exact versions (or evaluate replacing `@modelcontextprotocol/ext-apps` per `VARIANT-06`).
10. **Doc Cleanup & Synchronization:** After user resolves `BLOCKER-01`..`BLOCKER-04` and `VARIANT-01`..`VARIANT-06`, update or retire stale `PRODUCT.md`, `docs/SPEC.md` (archive note), `docs/MASTERCLASS_BLUEPRINT.md`, `docs/designs/student-first-learning-engine.md`, and stale source comments (`courseTiers.ts:53`, `constellationData.ts`, `constellationStage.ts`, `debugAiData.ts`, `dailySparkData.ts`).

---

## 6. Cross-Reference Graph & Cycle Check Result

### Directed Doc-to-Doc Graph (`G = (V, E)`)
- **Nodes (`|V| = 7`):**
  1. `AGENTS.md`
  2. `PRODUCT.md`
  3. `docs/SPEC.md`
  4. `docs/MASTERCLASS_BLUEPRINT.md`
  5. `docs/SCIENTIFIC_AUDIT.md`
  6. `docs/BENCHMARK.md`
  7. `docs/designs/student-first-learning-engine.md`
- **Doc-to-Doc Edges (`|E| = 2`):**
  - `AGENTS.md` → `docs/BENCHMARK.md` (`AGENTS.md:177`)
  - `docs/designs/student-first-learning-engine.md` → `docs/MASTERCLASS_BLUEPRINT.md` (`student-first-learning-engine.md:244`)
- **Isolated Doc Nodes (code/runtime refs only):** `PRODUCT.md`, `docs/SPEC.md`, `docs/SCIENTIFIC_AUDIT.md`
- **DFS Three-Color Cycle Detection Result:** **PASS — 0 cycles (acyclic DAG)**, maximum traversal depth = **1** (safety cap = 50). All 7 documents were safely synthesized without cyclic exclusions.

---

## 7. Next Step Gate for Orchestrator

**STATUS: BLOCKED** — 4 `BLOCKER` entries in [`../INGEST-CONFLICTS.md`](../INGEST-CONFLICTS.md) (`BLOCKER-01` through `BLOCKER-04`) must be decided by the user before `gsd-roadmapper` writes `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, or `.planning/STATE.md`.

# Visual STEM Atlas (`stem·3d`)

**Canonical Project Definition (Brownfield Onboarded & Ingested: 2026-12-26)**  
**Current Shipped Version:** `v2.6.0` · **Live App:** https://visual-stem-atlas.vercel.app · **Remote MCP:** `https://visual-stem-atlas.vercel.app/api/mcp`

---

## What This Is

**Visual STEM Atlas (`stem·3d`)** is a zero-login, zero-database interactive 3D WebGL learning, scientific experimentation, exact client-side calculation, and AI-agent evaluation platform. Rather than passive textbooks or text-only AI tutors that hallucinate spatial mechanisms or flatter misconceptions, the platform pairs deterministic 3D simulations with **failure-first productive inquiry** (*Real-World Mystery Hook → Predict → Break & Diagnose via `c.experiment()` → Transfer Challenge*), **anti-sycophancy Debug-the-AI traps**, **privacy-preserving browser-only statistical/bioinformatics calculators**, and **stateless URL portability** (`v1.*`, `p1.*`, `d1.*`, `c1.*`).

A single TypeScript codebase compiles into five coordinated execution surfaces backed by one shared zero-DOM curriculum registry and domain engine:
1. **Browser SPA (`src/main.ts`)** — Vanilla TypeScript + Three.js (`0.175.0`), lazy per-chapter Vite chunks, accessible 2D Atlas fallback.
2. **Vercel Routing Middleware (`middleware.ts`)** — Real HTTP `404`s (HTML, Markdown, RFC 9457 `application/problem+json`) and `Accept: text/markdown` negotiation.
3. **Stateless Serverless MCP Endpoint (`api/mcp.js`)** — Streamable HTTP JSON-RPC 2.0 (`2025-03-26`), 9 read-only tools, 5 resources (including SEP-1865 inline MCP App UI), 1 resource template, 2 prompts.
4. **Static GEO & API Build Plugin (`scripts/geoPlugin.ts`)** — 151 pre-rendered SEO/GEO HTML pages, JSON-LD, `/api/*.json`, `/openapi.json`, `/.well-known/api-catalog`, `/llms.txt`, `/llms-full.txt`, `sitemap.xml`, `robots.txt`.
5. **Headless Evaluation & RL Gym (`STEM-Lab-Bench`)** — Pure-Node 262-task deterministic evaluation suite (`StemLabEnv` / `SparkControlEnv`).

---

## Core Value

**Make complex scientific mechanisms spatially tangible through failure-first 3D experimentation while keeping real-data computation exact, local, and zero-friction.** Every learner—from a high-school student on a wiped school Chromebook to a PhD computational biologist or an MCP-connected AI tutor—gets immediate, verifiable scientific intuition without accounts, tracking, or uploading private datasets.

---

## Target Personas (Dual-Track Positioning — `VARIANT-01`)

Visual STEM Atlas serves two co-equal human learner cohorts plus a third programmatic AI/evaluation cohort through tailored entry tracks:

1. **Foundational STEM Learners & Educators (High School, AP, IB, Intro College):** Students and teachers—including shared/wiped Chromebooks—using 5 core disciplines (*Mathematics, Physics, Chemistry, Biology, Biotechnology*), `?assign=v1.*` Classroom Focus links, batch CSV Proof Card verification, and the zero-`eval()` Custom Lab Authoring Studio.
2. **Graduate / PhD Life-Sciences, Bio-AI & Bioinformatics Practitioners:** Researchers building mechanistic intuition across *Biostatistics*, *ML & AI for Biology*, and *Bioinformatics* (via the `phd-bio-ai` adaptive diagnostic and failure-first 3D labs) while analyzing real wet-lab/genomics CSV and AGP files locally via the 6 exact calculators without PHI or data leaving the browser.
3. **AI Tutoring Agents, MCP Clients & Eval/RL Researchers:** LLM tutors connecting to zero-auth `/api/mcp` for failure-first lab stepping (`&goal=` sandbox handoffs and SEP-1865 inline UI) and benchmark teams evaluating scientific control policies on `STEM-Lab-Bench`.

---

## Resolved Architectural & Design Decisions (Binding — 2026-12-26)

All four documentation-vs-code conflicts identified during `/gsd-ingest-docs` (`INGEST-CONFLICTS.md`) were explicitly resolved by the user on **2026-12-26**:

| Decision ID | Resolution (Binding) | Superseded Artifacts |
| :--- | :--- | :--- |
| **BLOCKER-01 (Option A)** | Lock the live **Frosted Clinical Daylight / Lab-Paper** design system (`#ebf2f5` canvas / `#fffdf8` card / `#0f202e` ink / `#0e7490` accent; **Plus Jakarta Sans**, **Instrument Serif**, **JetBrains Mono**) as canonical across SPA, SVG charts, and MCP App UI. | Supersedes `PRODUCT.md` (`PROD-01`) dark observatory mandate and archives `docs/SPEC.md` (`SPEC-04`/`SPEC-05`) marble-desk art direction as historical v0 reference. |
| **BLOCKER-02 (Option A)** | Lock the live **Editorial Study Portal** (`mode: 'home'`) with the left `#rail` navigation sidebar on `/` and `#/home`, keeping the 3D/2D Knowledge Map on `#/map`, `/map`, and `?view=2d`. | Supersedes `docs/designs/student-first-learning-engine.md` (`SFLE-03`) root-to-3D-Atlas mandate. |
| **BLOCKER-03 (Option A)** | Formalize as **Zero-Database / Stateless Architecture**: 100% client-side learning, exact calculators, progress, and Proof Cards (zero user accounts, zero database, zero tracking cookies, zero user CSV/PHI upload), with stateless read-only serverless/edge adapters (`/api/mcp` and `middleware.ts`) locked as first-class AI/GEO infrastructure. | Supersedes literal "zero servers" phrasing in `SFLE-01` and `PROD-03`. |
| **BLOCKER-04 (Option A)** | Lock the live `src/core/assignment.ts` Proof Card schema (`APP_SALT = 'STEM3D_V1_FORMATIVE_SALT_2026'` with conditional `seed:<variantSeed>` and `exp:<explainBack>` fields) as the canonical `v1` checksum specification. | Supersedes the older 9-field `STEM3D_V1_SALT` spec in `SFLE-05`. |

---

## Locked Architectural & Pedagogical Invariants

1. **Brand Identity:** Official name is **Visual STEM Atlas (`stem·3d`)**, canonical origin `https://visual-stem-atlas.vercel.app`.
2. **Zero Accounts, Zero Database, Zero Tracking, Zero PHI Upload:** No authentication, cookies, analytics, or backend persistence. `atlas_open_calculator` passes only the tool ID and optional conceptual `goal` (*"Your CSV never leaves your browser"*).
3. **Strict Pedagogical vs. Exact Computation Boundary:** All 110 3D labs declare `scope: 'pedagogical_simulation'` with explicit `simplifications[]`; real datasets route exclusively to the 6 `scope: 'exact_calculator'` engines differentially verified against `scipy 1.18.1` / `scikit-learn 1.9.0`.
4. **MCP Read-Only, Zero-Auth & Socratic Defaults:** All 9 MCP tools declare `readOnlyHint: true`, `idempotentHint: true`, `openWorldHint: false`; `includeAnswers` / `includeAnswer` default to `false`; tutoring workflows demonstrate a failure state before the passing fix.
5. **Route Manifest Parity:** `STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` in `src/registry/routeManifest.ts` and `middleware.ts` MUST stay strictly identical (enforced by automated test in `src/__tests__/securityAndParity.test.ts`).
6. **Zero-DOM Module Boundary & Browser `tsconfig` Purity:** `src/harness/` (except `mcpAppClient.ts`), `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, and `src/bench/` stay free of top-level `window`/`document`; browser `tsconfig.json` excludes `@types/node` and `src/bench/cli.ts`.
7. **Zero `eval()` / `new Function()` in First-Party Code:** Custom authored lab formulas execute strictly via the allowlisted recursive-descent parser `evaluateSafeFormula()` in `src/core/authorKit.ts`. (Transitive Zod v4 inside `@modelcontextprotocol/ext-apps` is tracked under `REQ-ENG-05` / `VARIANT-06`.)
8. **Generated MCP Bundle Synchronization:** Every edit to `src/harness/*`, `src/diagnostic/*`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, or registries MUST be followed by `npm run build` so `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` stay synced.
9. **Manual-First Episode Pacing:** `SheetRunner.autoplay` defaults to `false`.
10. **Framing-Aware Camera & Zero-Asset Procedural Audio:** `CameraRig` uses the 28-iteration binary-search NDC framing solver with quintic smootherstep; `src/core/audio.ts` synthesizes all audio via Web Audio API with zero `.mp3`/`.wav` assets.
11. **Chromebook & Accessibility Resilience:** Automatic 2D Atlas fallback on WebGL failure/context loss or sustained foreground `<15 FPS` over 2.0s; lazy per-chapter Vite chunks; two-level lazy orbital star mounting; full keyboard navigation and `:focus-visible` outlines.
12. **Non-Destructive Persistence & Spaced Review:** `stem_visual_progress_v2` migrates `v1` non-destructively; fixed 4-step spaced review (`1d -> 3d -> 7d -> 21d`) surfaces in Explore mode only and is suppressed in `?assign=` and `?embed=1`.
13. **Primary-Database Scientific Rigor:** Curricula adhere to verified primary databases (Ensembl `ENST00000335295`, RCSB PDB `2XND`, exact statistical distributions, causal DAG/Bayes/PCA/thermodynamics invariants).
14. **Deterministic Anti-Contamination Benchmark Seeding:** `StemLabEnv` / `SparkControlEnv` use `mulberry32` + FNV-1a task hashing, seeded non-passing starts, seeded MCQ shuffling, and failure-first RL reward shaping.

---

## Validated / Shipped Capabilities (through `v2.6.0`)

- **Curriculum & Interactive Labs:** 8 disciplines × 4 mastery tiers (*Foundations, Mechanisms, Frontiers, Systems*); **27 live chapters** (+5 planned stubs in `courseTiers.ts`); **110 guided episodes** (98 instrumented with `c.experiment()` deterministic failure-zone evaluators, 12 legacy guided episodes); **177 glossary terms**; **27 Debug-the-AI cases**; **27 Daily 60s Sparks**; **7 cross-subject pathways**; **7 Educator Course Packs**.
- **Exact Calculators & Diagnostic:** 6 zero-DOM client-side exact calculators (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) with SVG plots; 32-item 1PL adaptive diagnostic across 10 tracks with `d1.*` shareable reports.
- **Educator Studio & Portability:** Zero-login `?assign=v1.*` focus links, `STEM-XXXXXX` formative Proof Cards, batch CSV gradebook (`#/teach?tab=grader`), zero-`eval()` Custom Lab Authoring (`c1.*`), cross-device `p1.*` Learning Passport union merge, and `CERT-XXXXXX` SVG certificates.
- **AI, GEO & Evaluation:** 151 pre-rendered GEO pages, OpenAPI 3.1, RFC 9727 API catalog, `/api/*.json`, `/llms.txt` & `/llms-full.txt`, `Accept: text/markdown`, Streamable HTTP `/api/mcp` (`v2.6.0`) with SEP-1865 inline MCP App, and 262-task headless `STEM-Lab-Bench`.
- **v2.6.0 Security, Stability & Parity Hardening (Verified 2026-12-26):**
  - Centralized 5-character `escapeHtml()` in `src/core/html.ts` across UI/MCP templates; strict `validateCustomLabSpec()` hardening; `atlas_build_embed` attribute sanitization; CSV formula-injection neutralization in `exportBatchGradebookCsv()`; strict CSP in `vercel.json`.
  - Fixed Tier 4 (`systems`) drop in `src/ui/hud.ts` switcher and unescaped `<` XML bug in `renderCustomLabCurveSvg()`.
  - Fixed Three.js material texture & shadow-map GPU disposal in `src/kit/stageStudio.ts` and eliminated per-frame `THREE.Vector3` allocations in `ConstellationStage.update()`.
  - Unified `APP_VERSION = '2.6.0'`, corrected `.org` → `.vercel.app` origin fallbacks and dynamic counts, tightened `.gitignore`, synced `AGENTS.md`/`README.md`/`CLAUDE.md`/`SKILL.md`/`docs/BENCHMARK.md`, and added `src/__tests__/securityAndParity.test.ts` (**64/64 Vitest tests passing**, `tsc --noEmit` 0 errors, 151-page + `api/mcp.js` build green).

---

## Active Next Milestone Goals

### Milestone `v2.7.0` — Engineering Hardening, Scientific Audit Parity & Legacy Lab Completion (Phases 1–3)
- **Phase 1:** Establish automated GitHub Actions CI, Node-surface `tsconfig.node.json`, `middleware.ts`/GEO/DOM/adversarial test coverage, and dependency pinning / MCP App bundle policy (`VARIANT-06`).
- **Phase 2:** Complete external-tool differential scientific audit for Chapter 27 (`bioinformatics-fundamentals`) and the `bioinfo` calculator, refresh 262-task `STEM-Lab-Bench` baselines, and align copy/superseded docs (`VARIANT-01`–`VARIANT-03`).
- **Phase 3:** Migrate the remaining 12 legacy episodes onto `c.experiment()` / `c.transferChallenge()` for 110/110 headless parity (`VARIANT-04`), and resolve runtime/scaling bottlenecks (`p1.*` bitmask compactness, large-CSV volcano downsampling, headless MCP concurrency isolation, `main.ts` mode state machine, route CSS splitting).

### Milestone `v3.0.0` — Completing the 4-Tier Bio-AI & Bioinformatics Matrix (Phases 4–5)
- **Phase 4:** Ship the 2 planned Bio-AI chapters (`bio-ai-frontiers`, `bio-ai-systems`) to complete 4/4 Bio-AI tiers.
- **Phase 5:** Ship the 3 planned Bioinformatics chapters (`bioinfo-mechanisms`, `bioinfo-frontiers`, `bioinfo-systems`) to achieve **32/32 live chapters across all 8 disciplines × 4 tiers** with 0 planned stubs remaining.

---

## Out of Scope & Explicit Constraints

- **No user accounts, databases, or server-side learner storage** — all learning state remains browser-local or encoded in stateless URL tokens.
- **No cryptographic anti-cheat / proctoring claims** — `STEM-XXXXXX` and `CERT-XXXXXX` are strictly formative integrity checksums deterring casual text edits (`VARIANT-03`).
- **No frontend framework migration** — retain lightweight vanilla TypeScript + Three.js without React/Vue/Next.js overhead.
- **No binary audio files** — all sound effects remain procedural Web Audio API.
- **Free-Forever Core (`VARIANT-02`):** All v2.6.0–v3.0.0 chapters, labs, calculators, diagnostic, Educator Studio tools, standard `?embed=1`, and `/api/mcp` remain 100% free and zero-login. Any future commercialization is strictly restricted to optional white-label branding removal, printable institutional lab packets, or companion Pro tooling (deferred post-v3.0.0).

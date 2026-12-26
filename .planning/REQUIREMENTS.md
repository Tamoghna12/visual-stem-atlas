# Requirements: Visual STEM Atlas (`stem·3d`)

**Baseline:** `v2.6.0` (verified 2026-12-26: 64/64 Vitest tests, `tsc --noEmit` 0 errors, 151 GEO pages + `api/mcp.js` build passing)  
**Active Scope:** Milestone `v2.7.0` (Phases 1–3) + Milestone `v3.0.0` (Phases 4–5)  
**Total Active Requirements:** 19 (`REQ-ENG-01`..`05`, `REQ-AUD-01`..`04`, `REQ-LAB-01`..`05`, `REQ-BIOAI-01`..`02`, `REQ-BIOINFO-01`..`03`)

---

## 1. Validated / Shipped Baseline (`v2.6.0` Reference)

The following capabilities are live in `v2.6.0` and preserved as non-regression invariants across all upcoming phases:

- **Core Curriculum & 3D Platform:** 8 disciplines, 4 mastery tiers, 27 live lazy-loaded Three.js chapters, 110 guided episodes (98 with `c.experiment()` failure-zone evaluators), 177 glossary terms, 27 Debug-the-AI cases, 27 Daily Sparks, 7 pathways, 7 educator packs, Frosted Clinical Daylight design system (`BLOCKER-01` Option A), Editorial Study Portal on `/` & `#/home` with `#rail` and 3D/2D Knowledge Map on `#/map` (`BLOCKER-02` Option A).
- **Zero-Database Client Engines & Stateless Infrastructure:** 6 zero-DOM exact calculators (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`), 32-item 1PL adaptive diagnostic (`d1.*`), Educator Studio (`?assign=v1.*`, `STEM-XXXXXX` Proof Cards per `BLOCKER-04` Option A, batch CSV grader, zero-`eval()` Custom Lab Authoring `c1.*`), `p1.*` Learning Passports + `CERT-XXXXXX` SVGs, plus stateless `/api/mcp` (`v2.6.0`, 9 read-only tools, SEP-1865 inline UI) and `middleware.ts` (`BLOCKER-03` Option A).
- **2026-12-26 Security, GPU & Parity Hardening:** Shared 5-char `escapeHtml()` (`src/core/html.ts`), hardened `validateCustomLabSpec()`, sanitized `atlas_build_embed`, CSV formula neutralization, CSP in `vercel.json`, HUD Tier-4 switcher fix, SVG XML `<` fix, Three.js texture/shadow-map disposal & zero-alloc `ConstellationStage`, unified `APP_VERSION = '2.6.0'`, `.vercel.app` fallback origin, dynamic catalog counts, tightened `.gitignore`, and `src/__tests__/securityAndParity.test.ts`.

---

## 2. Active Milestone `v2.7.0` — Engineering Hardening, Scientific Audit Parity & Legacy Lab Completion

### Engineering Quality, CI & Automated Coverage (`REQ-ENG`)

- [x] **REQ-ENG-01: Automated GitHub Actions CI Pipeline**  
  Add `.github/workflows/ci.yml` running on every push and pull request: `npm run typecheck`, `npm test`, `npm run build`, `npm run bench -- --policy=oracle --seed=42`, and a generated-artifact freshness check verifying committed `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` match freshly built outputs.

- [x] **REQ-ENG-02: Node-Surface TypeScript Checking (`tsconfig.node.json`)**  
  Create a dedicated `tsconfig.node.json` covering `middleware.ts`, `scripts/geoPlugin.ts`, and `src/bench/cli.ts`, and wire it into `npm run typecheck` without introducing `@types/node` into browser `tsconfig.json`.

- [x] **REQ-ENG-03: Middleware & Static GEO Build Automated Tests**  
  Add Vitest test suites that (a) invoke `middleware.ts` directly to verify real HTTP `404` HTML/Markdown/RFC 9457 `application/problem+json` responses and `Accept: text/markdown` rewrites to `/llms.txt`, and (b) validate `scripts/geoPlugin.ts` build outputs (151+ static HTML pages, parseable JSON-LD, OpenAPI 3.1 schema, `llms.txt`, `sitemap.xml`, and canonical `.vercel.app` URLs).

- [x] **REQ-ENG-04: DOM / UI Controller & Adversarial Token Test Suite**  
  Add jsdom-based automated regression tests for critical interactive UI controllers (`src/ui/hud.ts` Tier 1–4 switcher, `src/ui/educatorStudio.ts`, `src/ui/passportModal.ts`, `src/harness/mcpAppClient.ts`, `src/main.ts` mode transitions) plus adversarial/fuzz tests for malformed and XSS-bearing `v1.*`, `p1.*`, `d1.*`, and `c1.*` stateless URL tokens.

- [x] **REQ-ENG-05: Dependency Pinning & MCP App Zero-`new Function()` Resolution (`VARIANT-06`)**  
  Pin `three`, `@types/three`, `vitest`, and `@modelcontextprotocol/ext-apps` exact/minor versions in `package.json`. Resolve `VARIANT-06` by replacing the heavy `@modelcontextprotocol/ext-apps` Zod v4 runtime (~230 KB including `Br.compile()` `new Function()`) in `src/harness/mcpAppClient.ts` with a lightweight `<4 KB` zero-Zod `postMessage` JSON-RPC bridge (or, if protocol compatibility requires retaining the SDK, formally scoping zero-`new Function()` to first-party code with a documented CSP verification test).

### Scientific Audit Parity, Benchmark & Documentation Alignment (`REQ-AUD`)

- [x] **REQ-AUD-01: Chapter 27 & `bioinfo` Calculator External-Tool Differential Audit**  
  Differentially verify all 4 episodes of `bioinformatics-fundamentals` and the `bioinfo` calculator functions in `src/calculators/statsEngine.ts` (`decodeSamFlag`, `computeMapqErrorProb`, `convertSamToBed`, `analyzeBioinfoAssembly`) against external reference tools (`samtools flags`, `agp-validator`, `assembly-stats`), codifying reference test assertions in Vitest and updating `docs/SCIENTIFIC_AUDIT.md` to 27/27 live chapters and 6/6 calculators.

- [x] **REQ-AUD-02: Refresh 262-Task `STEM-Lab-Bench` Reference Baselines**  
  Re-run `random`, `heuristic`, and `oracle` policies at `seed=42` on the live 262-task suite (98 labs, 27 sparks, 27 Debug-AI, 110 transfer) and replace the stale 252-task Reference Baselines table in `docs/BENCHMARK.md` (`L44-L50`), adding an automated count-consistency check.

- [x] **REQ-AUD-03: Canonical Positioning, Free-Core & Formative Checksum Copy Alignment (`VARIANT-01`, `VARIANT-02`, `VARIANT-03`)**  
  Standardize Proof Card and Certificate terminology across `src/ui/passportModal.ts`, `src/ui/educatorStudio.ts`, `AGENTS.md`, and `PRODUCT.md` to *"formative integrity checksum (deters casual edits; not cryptographic proctoring)"* (`VARIANT-03`), reflect co-equal dual-persona positioning (`VARIANT-01`), and state the exact free-forever v2.6.0–v3.0.0 core boundary (`VARIANT-02`).

- [x] **REQ-AUD-04: Superseded Doc Archival & Stale Source Comment Cleanup**  
  Add explicit supersession/archive headers to `PRODUCT.md`, `docs/SPEC.md` (v0 desk art direction), `docs/MASTERCLASS_BLUEPRINT.md`, and `docs/designs/student-first-learning-engine.md` citing the 2026-12-26 `BLOCKER-01`..`BLOCKER-04` resolutions, and update stale count/tier comments in `src/core/router.ts`, `src/registry/courseTiers.ts`, `src/map/constellationData.ts`, `src/map/constellationStage.ts`, `src/debugAi/debugAiData.ts`, `src/spark/dailySparkData.ts`, `src/harness/headlessRunner.ts`, and `src/bench/gymEnv.ts`.

### Legacy Lab Parity & Runtime Scalability Hardening (`REQ-LAB`)

- [x] **REQ-LAB-01: Migrate 12 Legacy Episodes to `c.experiment()` & `c.transferChallenge()` (`VARIANT-04`)**  
  Identify all 12 live episodes missing from `listAllInteractiveLabIds()` (including `central-dogma`) and migrate every one onto deterministic `c.experiment()` failure-zone evaluators and `c.transferChallenge()` checks so 110/110 episodes return non-null `evaluation` in `atlas_step_lab` and execute in `StemLabEnv` (expanding `STEM-Lab-Bench` from 262 to 274 tasks).

- [x] **REQ-LAB-02: Compact Bitmask Encoding for `?passport=p1.*` Sync URLs**  
  Implement compact canonical-manifest bitmask encoding for Learning Passport URLs (`v: 2` payload while preserving full backward-compatible decoding of existing `v: 1` `p1.*` tokens), shrinking a 100%-complete passport URL from ~4.7 KB to `<250 bytes` so LMS/QR sharing scales cleanly past 130+ episodes.

- [x] **REQ-LAB-03: Large-CSV Volcano File Guard, Input Debounce & SVG Downsampling**  
  Add a `>10 MB` file-size guard and `200 ms` debounced textarea handler in `src/ui/calculatorsView.ts`, plus background `ns` point downsampling in `renderVolcanoSvg()` (`src/calculators/svgCharts.ts`) when `points.length > 3,000` while retaining exact BH-FDR computation across all rows and plotting all significant/nominal hits without UI freezes.

- [x] **REQ-LAB-04: Headless MCP Runner Concurrency Isolation & Bundle Minification**  
  Guard `inspectEpisodeHeadless()` in `src/harness/headlessRunner.ts` with an in-flight promise map, isolate `stepEpisodeHeadless()` evaluation from shared mutable actor state for pure evaluators, dispose dummy `THREE.Scene` allocations, add a concurrent multi-chapter Vitest isolation test, and minify `api/mcp.js` in `scripts/buildMcpFunction.mjs`.

- [x] **REQ-LAB-05: App Mode State Machine, Tab Decomposition & Route CSS Splitting**  
  Replace parallel boolean mode flags in `src/main.ts` with a single discriminated `activeMode` state machine (`'home' | 'map' | 'episode' | 'spark' | 'debug-ai' | 'sandbox' | 'embed'`), decompose `src/ui/educatorStudio.ts` into per-tab modules, and extract route-specific CSS (`calculators`, `diagnostic`, `educatorStudio`, `map`) from the monolithic 8,535-line `src/style.css` into lazy-loaded stylesheets.

---

## 3. Active Milestone `v3.0.0` — Completing the 4-Tier Bio-AI & Bioinformatics Matrix

### Bio-AI Wave 3–4 Planned Chapters (`REQ-BIOAI`)

- [ ] **REQ-BIOAI-01: Tier 3 Bio-AI Chapter (`bio-ai-frontiers`: Embeddings, Manifolds & Interpretability)**  
  Implement and flip from `planned` to `live` in `src/registry/courseTiers.ts`: 3D Three.js stage + episodes covering UMAP/t-SNE distance distortion, foundation model latent spaces (ESM/scGPT linear probes vs. fine-tuning), and over-integration/SHAP passenger attribution traps—complete with `c.experiment()`, `c.transferChallenge()`, Debug-the-AI case, Daily Spark, glossary terms, `routeManifest.ts` + `middleware.ts` parity, static GEO pages, rebuilt `api/mcp.js`, and `STEM-Lab-Bench` tasks.

- [ ] **REQ-BIOAI-02: Tier 4 Bio-AI Chapter (`bio-ai-systems`: Distribution Shift, Structure AI & Active Design)**  
  Implement and flip from `planned` to `live`: 3D Three.js stage + episodes covering out-of-distribution collapse vs. ensemble uncertainty, reading AlphaFold local `pLDDT` vs. inter-domain `PAE`, and 96-well UCB active-learning design & eval hygiene—completing 4/4 live Bio-AI tiers with full registry, middleware, MCP, GEO, diagnostic/pathway, scientific audit, and benchmark parity.

### Bioinformatics Tier 2–4 Planned Chapters (`REQ-BIOINFO`)

- [ ] **REQ-BIOINFO-01: Tier 2 Bioinformatics Chapter (`bioinfo-mechanisms`: Variant Calling, VCFs & Filtering)**  
  Implement and flip from `planned` to `live`: 3D Three.js stage + episodes covering Phred pileups & base quality, tandem-repeat indel left-alignment normalization, and hard filtering vs. VQSR (`FS`, `SOR`, `ReadPosRankSum`)—complete with `c.experiment()`, `c.transferChallenge()`, Debug-the-AI case, Daily Spark, glossary terms, and full route/middleware/MCP/GEO/bench parity.

- [ ] **REQ-BIOINFO-02: Tier 3 Bioinformatics Chapter (`bioinfo-frontiers`: RNA-Seq Alignment, Splicing & Counts)**  
  Implement and flip from `planned` to `live`: 3D Three.js stage + episodes covering CIGAR `N` splice-aware alignment across introns, k-mer pseudoalignment equivalence classes, and raw counts (DESeq2) vs. TPM/FPKM library/length normalization—with full registry/middleware/MCP/GEO/bench parity.

- [ ] **REQ-BIOINFO-03: Tier 4 Bioinformatics Chapter (`bioinfo-systems`: Genome Assembly QC — BUSCO, Merqury & GenomeScope)**  
  Implement and flip from `planned` to `live`: 3D Three.js stage + episodes covering GenomeScope k-mer spectra (size/heterozygosity/ploidy), BUSCO single-copy vs. false duplication diagnostics, and Merqury consensus `QV = -10 log10(E_base)` & haplotype phasing—completing the full **8 disciplines × 4 tiers = 32 live chapters** curriculum matrix (0 planned stubs remaining), differentially verified in `docs/SCIENTIFIC_AUDIT.md` with refreshed `STEM-Lab-Bench` baselines.

---

## 4. Competing Variants (`VARIANT-01`–`VARIANT-06`) & Deferred Items Traceability

| Variant / Deferred ID | Disposition | Mapped Requirement / Target |
| :--- | :--- | :--- |
| **VARIANT-01** (K-12/Undergrad vs. PhD Bio-AI persona) | Formalized as co-equal dual-persona positioning with tailored entry tracks (`PROJECT.md`) | `REQ-AUD-03` (Phase 2) |
| **VARIANT-02** (Free core vs. monetization boundary) | All v2.6.0–v3.0.0 capabilities locked free forever; white-label/print packets deferred post-v3.0.0 | `REQ-AUD-03` (Phase 2) & `DEFERRED-02` |
| **VARIANT-03** ("Tamper-evident" vs. formative checksum) | Standardized as *"formative integrity checksum (deters casual edits; not cryptographic proctoring)"* | `REQ-AUD-03` (Phase 2) |
| **VARIANT-04** (12 legacy episodes lacking `c.experiment()`) | Scheduled for full migration to achieve 110/110 headless & `StemLabEnv` parity | `REQ-LAB-01` (Phase 3) |
| **VARIANT-05** (Milestone sequencing across competing streams) | Sequenced as Hardening + Audit + Legacy 12 (`v2.7.0` Phases 1–3) → 5 Planned Chapters (`v3.0.0` Phases 4–5) | `ROADMAP.md` Phases 1–5 |
| **VARIANT-06** (Zero-`new Function()` scope vs. Zod v4 in MCP App) | Scoped to Phase 1 evaluation & zero-Zod `postMessage` replacement (or formal CSP-tested scope) | `REQ-ENG-05` (Phase 1) |
| **DEFERRED-01** (Direct 3D raycast actor manipulation probes) | Out of scope for `v2.7.0`/`v3.0.0`; queued for post-v3.0.0 interaction polish | Post-v3.0.0 Backlog |
| **DEFERRED-02** (Institutional white-label embed branding / print packets) | Out of scope for `v2.7.0`/`v3.0.0`; core platform remains 100% free & zero-login | Post-v3.0.0 Backlog |

---

## 5. Traceability Matrix

| Requirement | Milestone | Phase | Status |
| :--- | :--- | :--- | :--- |
| `REQ-ENG-01` | v2.7.0 | Phase 1 | Complete |
| `REQ-ENG-02` | v2.7.0 | Phase 1 | Complete |
| `REQ-ENG-03` | v2.7.0 | Phase 1 | Complete |
| `REQ-ENG-04` | v2.7.0 | Phase 1 | Complete |
| `REQ-ENG-05` | v2.7.0 | Phase 1 | Complete |
| `REQ-AUD-01` | v2.7.0 | Phase 2 | Complete |
| `REQ-AUD-02` | v2.7.0 | Phase 2 | Complete |
| `REQ-AUD-03` | v2.7.0 | Phase 2 | Complete |
| `REQ-AUD-04` | v2.7.0 | Phase 2 | Complete |
| `REQ-LAB-01` | v2.7.0 | Phase 3 | Complete |
| `REQ-LAB-02` | v2.7.0 | Phase 3 | Complete |
| `REQ-LAB-03` | v2.7.0 | Phase 3 | Complete |
| `REQ-LAB-04` | v2.7.0 | Phase 3 | Complete |
| `REQ-LAB-05` | v2.7.0 | Phase 3 | Complete |
| `REQ-BIOAI-01` | v3.0.0 | Phase 4 | Pending |
| `REQ-BIOAI-02` | v3.0.0 | Phase 4 | Pending |
| `REQ-BIOINFO-01` | v3.0.0 | Phase 5 | Pending |
| `REQ-BIOINFO-02` | v3.0.0 | Phase 5 | Pending |
| `REQ-BIOINFO-03` | v3.0.0 | Phase 5 | Pending |

**Coverage Summary:** 19 / 19 active requirements mapped (100% coverage · 0 orphans · 0 duplicates).

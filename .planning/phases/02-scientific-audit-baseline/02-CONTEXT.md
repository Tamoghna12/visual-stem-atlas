# Phase 2: Chapter 27 + `bioinfo` Scientific Audit & 262-Task Benchmark Re-Baseline — Context

**Gathered:** 2026-12-26  
**Status:** Ready for planning (`/gsd-plan-phase 2`)  
**Requirements:** `REQ-AUD-01`, `REQ-AUD-02`, `REQ-AUD-03`, `REQ-AUD-04`

---

## Phase Boundary

Complete scientific & numerical differential verification for Chapter 27 (`bioinformatics-fundamentals`) and the 6th calculator (`bioinfo` in `src/calculators/statsEngine.ts`), refresh `docs/BENCHMARK.md` measured baselines across all 262 live tasks, standardize formative-checksum / dual-persona / free-core terminology (`VARIANT-01`–`VARIANT-03`), archive superseded docs with explicit supersession headers (`BLOCKER-01`–`BLOCKER-04` Option A), and clean up stale count/tier comments across source files—without altering runtime scaling architecture (Phase 3) or adding Wave 3–4 / Bioinformatics Tier 2–4 chapters (Phases 4–5).

---

## Implementation Decisions (Locked)

### 1. Chapter 27 & `bioinfo` Differential Audit (`REQ-AUD-01`)
- **Decision:** Perform specification- and formula-level differential verification across all 4 episodes of `src/chapters/bioinformatics/bioinformatics-fundamentals/` (`episodes.ts`, `stage.ts`, `curriculum.ts`), cross-cutting `bioinformatics` entries (`equations.ts`, `debugAiData.ts`, `diagnosticEngine.ts`, `dailySparkData.ts`), and all `bioinfo` functions in `src/calculators/statsEngine.ts` (`decodeSamFlag`, `computeMapqErrorProb`, `convertSamToBed`, `analyzeBioinfoAssembly`) against:
  - SAM/BAM v1.6 bitwise flag specification (`samtools flags` bitmask semantics `0x1..0x800`, Phred-scaled `MAPQ = -10 * log10 P(wrong)`, CIGAR `M/I/D/N/S/H` semantics)
  - NCBI AGP v2.1 specification (1-based closed `[obj_beg, obj_end]` & `[comp_beg, comp_end]`, `W`/`N`/`U` component & gap rules, contiguous coordinate validation)
  - BED 0-based half-open `[start, end)` vs. SAM/VCF/GFF/AGP 1-based closed `[start, end]` conversion
  - `assembly-stats` / standard contiguity definitions (`N50`, `L50`, `N90`, `L90`, `NG50`) and Lander–Waterman coverage (`1 - e^(-d)`)
- **Fix & Codify:** Fix any edge-case discrepancies discovered during the audit (e.g., AGP gap/component validation edge cases, BED/SAM bounds, `bioinformatics-fundamentals` formulas/labels), codify exact reference assertions in `src/__tests__/calculators.test.ts` (zero external CLI binary dependencies in Vitest/CI), and update `docs/SCIENTIFIC_AUDIT.md` with an **Area 4 — Bioinformatics (`bioinformatics-fundamentals` & `bioinfo` Calculator)** section plus updated reproducible verification counts (`27/27` live chapters, `6/6` calculators, `13/13` test files / `87+` tests, `151` GEO pages, `262` bench tasks).

### 2. 262-Task `STEM-Lab-Bench` Re-Baseline (`REQ-AUD-02`)
- **Decision:** Re-run `npm run bench -- --policy=<random|heuristic|oracle> --seed=42` on the live **262-task** suite (`98` interactive 3D labs, `27` Daily Sparks, `27` Debug-the-AI cases, `110` transfer challenges across `8` disciplines) and replace the stale 252-task Measured Reference Baselines table and CLI examples in `docs/BENCHMARK.md`.
- **Automated Parity Test:** Add a Vitest check (e.g., in `src/__tests__/bench.test.ts` or `src/__tests__/securityAndParity.test.ts`) asserting that `docs/BENCHMARK.md` task denominators (`262`, `98`, `27`, `27`, `110`, `8` disciplines) match `buildBenchmarkDataset(42)` counts—without hardcoding brittle heuristic/random floating-point scores inside tests.

### 3. Canonical Integrity, Positioning & Free-Core Copy (`REQ-AUD-03`, `VARIANT-01`–`VARIANT-03`)
- **Decision (`VARIANT-03`):** Replace `"tamper-evident"` across both UI surfaces (`src/ui/educatorStudio.ts`, `src/ui/passportModal.ts`, `src/core/educatorKit.ts` if applicable) and docs (`AGENTS.md`, `README.md`, `PRODUCT.md`, `scripts/geoPlugin.ts` static `/teach/` HTML if referenced) with **"formative integrity checksum"** paired with an explicit non-cryptographic note (*"deters casual edits; not cryptographic proctoring"*). Verify any UI text change passes existing `educatorStudio.test.ts` / `uiControllers.dom.test.ts` assertions.
- **Decision (`VARIANT-01` & `VARIANT-02`):** Explicitly state co-equal dual-persona positioning (Foundational STEM K-12/AP/IB/Undergrad + Graduate/Research Bio-AI & Bioinformatics, plus AI-agent/eval consumers) and the exact free-forever boundary (all `v2.6.0`–`v3.0.0` chapters, labs, calculators, diagnostic, Educator Studio tools, standard `?embed=1`, and `/api/mcp` remain 100% free and zero-login) in `AGENTS.md`, `README.md`, and `PRODUCT.md`.

### 4. Untracked `PRODUCT.md`, Superseded Docs & Source Comment Cleanup (`REQ-AUD-04`)
- **Decision on `PRODUCT.md` & historical `docs/*`:** Stage and commit `PRODUCT.md` alongside adding clear, non-destructive **Supersession / Historical Context** banners at the top of `PRODUCT.md`, `docs/SPEC.md`, `docs/MASTERCLASS_BLUEPRINT.md`, and `docs/designs/student-first-learning-engine.md`. Each banner cites the locked **2026-12-26** `BLOCKER-01`–`BLOCKER-04` Option A resolutions (plus `VARIANT-01`–`VARIANT-03`) while preserving the original historical prose beneath.
- **Source comment cleanup:** Clean up stale count/tier/mode comments in:
  - `src/core/router.ts` (`L50-51` doc-comment still claiming `/ or #/home -> AtlasRoute`)
  - `src/registry/courseTiers.ts` (`L53` JSDoc claiming 3-tier / 5 disciplines)
  - `src/map/constellationData.ts` & `src/map/constellationStage.ts` (comments claiming 5 disciplines, 15 clusters, 62 stars — preserve exported symbol `CONSTELLATION_CLUSTERS` for compatibility)
  - `src/debugAi/debugAiData.ts` (`20 realistic cases` → `27` / 8 disciplines)
  - `src/spark/dailySparkData.ts` (`15 interactive challenges` → `27` / 8 disciplines)
  - `src/harness/headlessRunner.ts` (`26 courses, 106 labs` → `27` / `110`)
  - `src/bench/gymEnv.ts` (`26 Daily Sparks` → `27`)
  - `scripts/generateOgImage.mjs` (note or update stale `20 CHAPTERS · 82 3D LABS` string if appropriate)
- **Bundle sync rule:** Since `src/harness/headlessRunner.ts`, `src/ui/educatorStudio.ts`, `src/ui/passportModal.ts`, or `scripts/geoPlugin.ts` may be touched, always run `npm run build` and confirm `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts` exits `0`.

---

## Existing Codebase Assets to Reuse

- `src/chapters/bioinformatics/bioinformatics-fundamentals/{episodes.ts,stage.ts,curriculum.ts}`
- `src/calculators/statsEngine.ts` (`SAM_FLAG_TABLE`, `decodeSamFlag`, `computeMapqErrorProb`, `convertSamToBed`, `analyzeBioinfoAssembly`)
- `src/__tests__/calculators.test.ts` and `src/__tests__/bench.test.ts`
- `docs/SCIENTIFIC_AUDIT.md` and `docs/BENCHMARK.md`
- `src/ui/educatorStudio.ts` and `src/ui/passportModal.ts`
- `.github/workflows/ci.yml` gates (`npm run typecheck`, `npm test`, `npm run build`, `npm run bench -- --policy=oracle --seed=42 --min-score=100`, `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts`)

---

## Deferred Ideas (Out of Scope for Phase 2)

- Migrating the 12 legacy episodes (`central-dogma`, etc.) onto `c.experiment()` (Phase 3 `REQ-LAB-01`)
- Passport `v: 2` bitmask URL encoding, volcano `>3,000` CSV SVG downsampling, `headlessRunner.ts` concurrency isolation, `api/mcp.js` minification, and `src/main.ts` `activeMode` state machine (Phase 3 `REQ-LAB-02`–`REQ-LAB-05`)
- Implementing the 5 planned Bio-AI & Bioinformatics chapters (Phases 4–5)

---

*Phase 2 context locked: 2026-12-26*

# Phase 3 Research: Legacy 12-Episode `c.experiment()` Migration & Runtime Scalability Hardening

**Phase:** 3 of 5 (`v2.7.0`)  
**Requirements:** `REQ-LAB-01`, `REQ-LAB-02`, `REQ-LAB-03`, `REQ-LAB-04`, `REQ-LAB-05`  
**Researched:** 2026-12-26  
**Baseline Verified:** 27 live chapters · 110 episodes (98 `c.experiment()`, 12 legacy) · 262 `STEM-Lab-Bench` tasks · 13/13 Vitest suites (88/88 tests) · `tsc --noEmit` 0 errors

---

## 1. Exact Inventory of the 12 Legacy Episodes (`REQ-LAB-01`)

All 12 episodes missing `c.experiment()` **already contain `c.transferChallenge()`**. Only deterministic failure-first `c.experiment()` evaluators need to be added to bring live parity from 98/110 → **110/110** (`STEM-Lab-Bench` 262 → **274 tasks**: 110 labs, 27 sparks, 27 Debug-AI, 110 transfer).

| # | Chapter (`subject`) | Episode ID (Ep #) | File | Existing `stage`/actor hooks |
| - | ------------------- | ----------------- | ---- | ---------------------------- |
| 1 | `action-potentials` (biology) | `resting-battery` (1) | `src/chapters/biology/action-potentials/episodes.ts` | `c.stage.setMode('membrane')`, `c.stage.setPhase()`, `drawVmPlot()` |
| 2 | `central-dogma` (biology) | `transcription` (2) | `src/chapters/biology/central-dogma/episodes.ts` | `c.helix.setUnzip()`, `c.helix.showPolymerase()`, `c.mrna` |
| 3 | `central-dogma` (biology) | `splicing` (3) | `src/chapters/biology/central-dogma/episodes.ts` | `c.mrna.setSequence(preMrna, [3,4,5])`, `c.mrna.spliceIntrons()` |
| 4 | `central-dogma` (biology) | `codons` (4) | `src/chapters/biology/central-dogma/episodes.ts` | `c.mrna.highlightCodon(idx)` |
| 5 | `central-dogma` (biology) | `translation` (5) | `src/chapters/biology/central-dogma/episodes.ts` | `c.ribo.setRibosomeX()`, `c.mrna.highlightCodon()` |
| 6 | `bonding-orbitals` (chemistry) | `valence` (1) | `src/chapters/chemistry/bonding-orbitals/episodes.ts` | `c.stage.setMode('shells')` |
| 7 | `orbitals-chirality` (chemistry) | `pi-overlap` (2) | `src/chapters/chemistry/orbitals-chirality/episodes.ts` | `c.stage.setMode('pi')` |
| 8 | `fourier-transforms` (maths) | `spectrum` (3) | `src/chapters/maths/fourier-transforms/episodes.ts` | `c.stage.setMode('filter')`, `c.stage.setCutoff()` |
| 9 | `vectors-transforms` (maths) | `basis` (2) | `src/chapters/maths/vectors-transforms/episodes.ts` | `c.stage.setMatrix()`, `c.stage.setVectorCoords()` |
| 10 | `em-induction` (physics) | `lenz-law` (3) | `src/chapters/physics/em-induction/episodes.ts` | `c.stage.setMode('coil')` |
| 11 | `em-induction` (physics) | `em-wave` (4) | `src/chapters/physics/em-induction/episodes.ts` | `c.stage.setMode('wave')`, `c.stage.setWaveSpeed()` |
| 12 | `waves-optics` (physics) | `wave-types` (1) | `src/chapters/physics/waves-optics/episodes.ts` | `c.stage.setMode('transverse' \| 'longitudinal')`, `c.stage.amplitude/frequency` |

**Impact note:** `src/__tests__/bench.test.ts` asserts exact task denominators in `docs/BENCHMARK.md` against `buildBenchmarkDataset(42)`. Therefore `03-01` must also re-run `random`, `heuristic`, and `oracle` at `seed=42` on the new **274-task** suite and refresh `docs/BENCHMARK.md`.

---

## 2. Compact `?passport=p1.*` Bitmask Encoding (`REQ-LAB-02`)

- **Current (`src/core/passport.ts`):** `PortablePassportV1` (`v: 1`) encodes sorted string arrays `completed` (`110` strings like `"bioinformatics-fundamentals/hic-pair-filtering"`) and `debugAi` (`27` strings). At 100% completion the token URL is ~4.7 KB.
- **Target (`v: 2` under same `p1.` prefix):**
  - Append-only canonical manifests derived in deterministic order from `CHAPTER_CATALOG` + `CHAPTER_GUIDES` (`110` episodes → `Math.ceil(110 / 8) = 14 bytes`) and `DEBUG_AI_CASES` (`27` cases → `4 bytes`).
  - Wire payload: `{ v: 2, c: b64url(epMask), d: b64url(daMask), s: sparks, t: "YYYY-MM-DD", n?: name, x?: unknownExtras }`.
  - Estimated URL size at 100% completion: `https://visual-stem-atlas.vercel.app/?passport=p1.` (52 B) + ~100 B token = **~152 bytes** (even with a 20-char name: **~185 bytes**, well under the `<250 bytes` requirement).
  - Backward compatibility: `decodePassportToken()` accepts both `v: 1` (legacy arrays) and `v: 2` (bitmask + optional unknown `x` array), returning the normalized `PortablePassportV1` shape consumed by `applyPassportToTracker()` and `PassportModal`.

---

## 3. Large-CSV Volcano Scalability (`REQ-LAB-03`)

- **`src/ui/calculatorsView.ts`:**
  - `wireCsvUpload()` currently executes `await f.text()` unconditionally with zero size guard → add a `MAX_CSV_BYTES = 10 * 1024 * 1024` (10 MB) guard displaying a clear error diagnostic without reading oversized files into memory.
  - `mountVolcano()` calls `refresh()` synchronously on every `input` event → wrap textarea `input` handling in a `200 ms` debounce timer (clearing prior timer on rapid typing and on re-render/unmount).
- **`src/calculators/svgCharts.ts`:**
  - `renderVolcanoSvg()` emits one `<circle>` per row in `r.points` with zero cap.
  - When `r.points.length > 3000`, retain **100% of `up`, `down`, and `nominal` points** and deterministically downsample only `status === 'ns'` points (e.g., stride/bucketed to keep `<= 2500` background dots across the `x`/`y` grid or uniform stride capped at `2500` total `ns` points) while annotating the SVG subtitle (`showing X/Y bg ns points`). Exact BH-FDR computation in `statsEngine.ts` remains 100% untouched over all rows.

---

## 4. Headless MCP Concurrency & Minification (`REQ-LAB-04`)

- **`src/harness/headlessRunner.ts`:**
  - Module-level `labCache` and `mountedActorsCache` have no in-flight promise deduplication → add `inFlightLabs = new Map<string, Promise<HeadlessLabSpec>>()` and `inFlightActors = new Map<string, Promise<Record<string, unknown>>>()` (cleaned up in `finally`) so concurrent calls for the same chapter/episode share one load/mount.
  - `stepEpisodeHeadless()` invokes `s.onChange(resolvedParams[s.id])` on shared actors before `spec.evaluate({ ...resolvedParams })`. All `c.experiment().evaluate(values)` signatures receive a plain parameter object; guard actor mutation so `stepEpisodeHeadless()` avoids mutating shared cached actors when running pure evaluators (and safely restores/skips errors where needed).
  - After mounting a chapter into `dummyScene` to extract actor handles, call `mounted.dispose()` or dispose geometries/materials cleanly via `disposeObject3D(dummyScene)` if no persistent scene state is required (ensuring zero leaked Three.js buffers in long-lived Node runtimes).
- **`scripts/buildMcpFunction.mjs`:**
  - Change `minify: false` → `minify: true` for the `api/mcp.js` esbuild step.

---

## 5. App Mode State Machine, Tab Decomposition & Route CSS Splitting (`REQ-LAB-05`)

- **`src/main.ts` (1,179 lines):**
  - Currently uses 5 parallel boolean flags (`mapActive`, `sparkActive`, `debugAiActive`, `sandboxActive`, `embedActive`) alongside implicit `#hud.off` / `#landing.done` checks.
  - Replace with a single discriminated `activeMode: 'home' | 'map' | 'episode' | 'spark' | 'debug-ai' | 'sandbox' | 'embed'` (with a small private `transitionMode(next)` helper that tears down previous overlays cleanly — zero overlapping overlays!). Reference subpages (`subjects`, `tools`, `diagnostic`, `teach`, etc.) stay inside `activeMode === 'home'` with `#panel` visible.
- **`src/ui/educatorStudio.ts` (979 lines):**
  - Method boundaries already cleanly align to 4 tabs:
    - `renderAssignTab` (L167–394) → `src/ui/educator/assignTab.ts`
    - `renderGraderTab` (L395–588) → `src/ui/educator/graderTab.ts`
    - `updateAuthorPreview` + `renderAuthorTab` (L589–936) → `src/ui/educator/authorTab.ts`
    - `renderGuidesTab` (L937–979) → `src/ui/educator/guidesTab.ts`
  - Keep `EducatorStudioView` in `src/ui/educatorStudio.ts` as the public orchestrator (preserving `src/__tests__/uiControllers.dom.test.ts` imports unchanged).
- **`src/style.css` (8,535 lines):**
  - Extract route-specific blocks cleanly into lazy-loaded stylesheets under `src/styles/`:
    - `calculators.css`: `.calc-*` block (L7885–8056)
    - `diagnostic.css`: `.diag-*` block (L8057–8381)
    - `educatorStudio.css`: `.edu-*` & `.auth-*` block (L8382–8535)
    - `map.css`: `#mapHud`, `.map-inspector`, `.atlas-2d`, `.map-focus-pills`, `.map-pill-btn` (keep `.map-banner*` home-card styles in `src/style.css` so `/` never flashes unstyled!)
  - Trigger lazy CSS loading via dynamic `import()` when the user visits `#/tools`, `#/diagnostic`, `#/teach`, or `#/map` (via Vite's native code-splitting CSS chunks).

---

## 6. Invariants & Verification Gates

- Keep `src/registry/routeManifest.ts` ↔ `middleware.ts` parity untouched (no route changes in Phase 3).
- Keep browser `tsconfig.json` at `"types": []` and Node `tsconfig.node.json` at `"types": ["node"]`.
- Zero `eval()` / `new Function()` in first-party code.
- Always run `npm run build` after modifying `src/harness/*`, `src/core/passport.ts`, `src/chapters/*`, or `scripts/buildMcpFunction.mjs`.
- Full CI mirror: `npm run typecheck`, `npm test`, `npm run build`, `npm run bench -- --policy=oracle --seed=42 --min-score=100`, `git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts`.

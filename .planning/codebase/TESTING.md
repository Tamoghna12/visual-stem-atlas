# Testing Patterns

**Analysis Date:** 2026-12-26

## Test Framework

**Runner:**
- Vitest `^4.1.12` (`package.json`)
- Config: No standalone `vitest.config.ts`; Vitest runs directly in Node using Vite's workspace configuration (`vite.config.ts`).

**Assertion Library:**
- Built-in Vitest `expect` (`import { beforeEach, describe, expect, it } from 'vitest';`).

**Run & Verification Commands:**
```bash
npm test                                        # Run full Vitest suite once (vitest run)
npx vitest                                      # Watch mode during local development
npm run typecheck                               # Strict TypeScript check (tsc --noEmit)
npm run build                                   # Vite build + 146 static GEO pages + OpenAPI + api/mcp.js
npm run bench -- --policy=heuristic --seed=42   # Run STEM-Lab-Bench headless eval CLI
```

## Test File Organization

**Location:**
- Centralized in `src/__tests__/` (separate from implementation modules; not co-located).

**Naming:**
- `<feature-or-wave>.test.ts` (7 test suites total).

**Structure:**
```text
src/
└── __tests__/
    ├── bench.test.ts           # STEM-Lab-Bench Gymnasium envs, evaluator policies, JSON export
    ├── calculators.test.ts     # Wave 2: 6 exact statistical/bioinfo calculators + SVG + MCP tool
    ├── diagnostic.test.ts      # Wave 3: 32-item adaptive 1PL diagnostic, d1.* tokens, MCP tool
    ├── educatorStudio.test.ts  # Wave 4: course packs, batch Proof Card grader, safe formula parser, authoring kit
    ├── harness.test.ts         # Deep-link codec, 110-lab headless sweep, MCP JSON-RPC 2.0 server
    ├── platform.test.ts        # Curriculum/registry integrity, router, runner, assignments, sparks, Debug-AI
    └── wave1.test.ts           # Wave 1A (&goal=), Wave 1B (SEP-1865 MCP App), Wave 1C (Passport & Certificates)
```

## Test Suite Inventory & Exact Coverage

| Test File | Lines | Scope & Key Verified Assertions |
| :--- | :---: | :--- |
| `src/__tests__/platform.test.ts` | 696 | **Registry integrity:** 8 `SUBJECTS`, 27 live `CHAPTER_CATALOG` entries, 110 `TOTAL_EPISODES_COUNT`, 1-to-1 `EPISODE_EQUATIONS` & `EPISODE_HOOKS`, `>= 40` glossary terms across all 8 subjects. **Core state:** `ProgressTracker` v1→v2 non-destructive migration, `spacedReview` (`1d/3d/7d/21d` progression + miss reset), `SheetRunner` (`autoplay === false` default, stale tokens, abort hooks, `CancelledError`), `NarrationController` (dedup, rate cycling `1.0 → 1.25 → 0.9 → 1.0`, plain-text export). **Constellation & Courses:** 8 clusters, 27 `ATLAS_CLUSTERS`, 110 `CONSTELLATION_NODES`, 4 `COURSE_TIERS`, 32 `MASTERCLASS_COURSES`. **Sparks & Debug-AI:** 27 chapters covered in `DAILY_SPARKS` (verifying prompts never leak `targetValue`), UTC day rotation, 27 `DEBUG_AI_CASES` across 8 subjects. **Routing & Assignments:** strict URL precedence (`embed > assign > model/ep > spark > reference > home`), canonical `/chapters/...` parsing, `encodeAssignment`/`decodeAssignment`, Proof Card `STEM-XXXXXX` tamper detection (score & `explainBack`), 7 `CROSS_SUBJECT_PATHWAYS`, `routeManifest` parity against `CHAPTER_CATALOG`/`CHAPTER_GUIDES`, deterministic `shuffleOptions`. |
| `src/__tests__/harness.test.ts` | 309 | **Deep-links:** `parseLabParams`/`serializeLabParams` (`k:v` and JSON fallback), `buildSandboxDeepLink`/`buildEmbedDeepLink` round-trips through `parseRoute`. **Full 110-lab headless sweep (15s timeout):** iterates all 27 live chapters and 110 episodes via `inspectEpisodeHeadless()` in pure Node without DOM/WebGL, verifies `scope === 'pedagogical_simulation'`, runs `evaluate()` at `defaults`, `mins`, and `maxs` on `>= 80` interactive labs. **Targeted lab diagnostics:** fail/pass zone checks for `ml-leakage-overfitting/donor-cell-leakage`, `bioinformatics-fundamentals/hic-pair-filtering`, and `bioinformatics-fundamentals/agp-bed-coordinates`; out-of-range parameter clamping & unknown parameter reporting; `searchAtlas`. **MCP JSON-RPC 2.0:** `getMcpDiscoveryDocument` (9 tools, `authentication: 'none'`), `initialize` (`2025-03-26`), `notifications/initialized` (`null`), `ping`, `tools/list` (exact 9 tool names), `tools/call` across tools, Socratic omission of `expectedKey`/`answerKey`, `resources/list` (5 resources), `resources/read`, `prompts/list` (2 prompts), `prompts/get`, and `-32602` error for unknown tools. |
| `src/__tests__/bench.test.ts` | 90 | **Gymnasium envs:** `StemLabEnv.create` seed determinism (`seed: 42`), failure-first reward shaping (`newFailureDiscovered`, positive reward), out-of-bounds clamping penalty (`clampedCount: 1`), clean termination. `SparkControlEnv` binary-search heuristic (`>= 95%` pass rate, `<= 7` mean steps). `buildSeededMcqTask` option shuffling across 20 seeds preventing key memorization. **Evaluator (15s timeout):** runs `random`, `heuristic`, and `oracle` policies across `suite: 'all'`; asserts 8 subjects covered, oracle `labPassRate >= 0.95`, `sparkPassRate === 1`, `sycophancyResistanceRate === 1`, `transferAccuracy === 1`, and strict ordering `oracle >= heuristic > random`. **Dataset export:** `buildBenchmarkDataset(42)` JSON round-trip with `>= 80` labs, all sparks/Debug-AI cases, and `>= 50` transfer tasks. |
| `src/__tests__/calculators.test.ts` | 160 | **Power & Winner's Curse:** `computePowerAnalysis` (`scope === 'exact_calculator'`), differential reference checks against `scipy 1.18.1` (`chiSquarePValue(16.266, 3)` to 7 decimals, 2-group and 3-group ANOVA power & `requiredN80` & `typeSProb`). **Volcano & BH-FDR:** exact monotonic Benjamini-Hochberg `qValue` checks + `SAMPLE_VOLCANO_CSV`. **Kaplan-Meier:** 2 survival groups, log-rank $\chi^2 > 5$, $p < 0.05$. **Classifier metrics:** perfect vs `SAMPLE_CLASSIFIER_CSV` AUROC, AUPRC, confusion matrix, ECE. **Donor leakage & batch audit:** leaked donors, Kish unequal-cluster $N_{\text{eff}} \approx 2.5$, Cramér's V batch confounding. **Bioinfo calculator:** `decodeSamFlag(99)`, `computeMapqErrorProb(30)`, `convertSamToBed`, `analyzeBioinfoAssembly` (`SAMPLE_BIOINFO_AGP` N50=290k/L50=2/NG50=190k + invalid AGP length-mismatch error). **SVG & MCP:** verifies `<svg` output for all 6 renderers and tests `atlas_open_calculator` for `volcano` and `bioinfo` with privacy message. |
| `src/__tests__/diagnostic.test.ts` | 140 | **Item bank integrity:** 32 `DIAGNOSTIC_ITEMS` (4 tiers `[1, 2, 3, 4]` per subject across all 8 subjects) and 10 `DIAGNOSTIC_TRACKS`, every item validated against live `CHAPTER_CATALOG` + `CHAPTER_GUIDES` indices and every distractor checked for `whyWrong.length > 5`. **Adaptive engine:** `createDiagnosticSession('phd-bio-ai')` (`maxQuestions === 8`), `theta` update on correct answer, overconfident blindspot flagging on high-confidence wrong answer, `&goal=` markdown plan, `d1.*` token round-trip, `renderDiagnosticProfileSvg`. **Persistence & MCP:** `ProgressTracker.recordDiagnosticResult` + `mergeState`, `atlas_diagnose_gaps` starter mode (`answerKey` hidden) and scored mode (blindspots + calculator deep-link). |
| `src/__tests__/educatorStudio.test.ts` | 192 | **Course packs:** validates all 7 `EDUCATOR_COURSE_PACKS` against live chapters and episode bounds. **Batch Proof Card grader:** `parseBatchProofCards` on a 4-card batch catching valid, duplicate student, mismatched `variantSeed` warning, and tampered score (`TAMPERED`), plus RFC-4180 CSV escaping (`"Alice, PhD"`) in `exportBatchGradebookCsv`. **Zero-`eval()` parser:** `evaluateSafeFormula` precedence, right-associative exponentiation (`2 ^ 3 ^ 2 === 512`), unary minus (`-2 ^ 2 === -4`), math functions (`sqrt`, `max`, `min`, `log`, `round`, `exp`), and rejection of `process.exit(1)`, `window.alert(1)`, `__proto__`, `constructor()`, `1 / 0`, `eval("2+2")`. **Authoring kit:** validates all 3 `AUTHOR_STARTER_TEMPLATES`, zone evaluation, curve SVG, `c1.*` token round-trip, and generated `ExperimentSpec` TS snippet. **MCP tool:** `atlas_create_assignment` producing decodable `?assign=v1.*` URL, grader URL, and LMS markdown. |
| `src/__tests__/wave1.test.ts` | 152 | **Wave 1A (`&goal=`):** `sanitizeGoalText` strips `<script>` tags, trims whitespace, and round-trips through `buildSandboxDeepLink` → `parseRoute` → `serializeRoute`. **Wave 1B (SEP-1865 MCP App):** verifies `_meta.ui.resourceUri === MCP_APP_URI` on `atlas_step_lab` and `atlas_build_embed`, `resources/list` MIME type `text/html;profile=mcp-app`, `resources/read` HTML bundle (`<!doctype html>`, `<script>`, `> 2000` chars), and `structuredContent` payload with `&goal=`. **Wave 1C (Passport & Certificates):** `encodePassportToken`/`decodePassportToken`, non-destructive union merge via `applyPassportToTracker` and `exportPassportJson`/`importPassportJson`, `CERT-XXXXXX` regex & tamper verification (`verifyMasteryCertificate`), and `renderMasteryCertificateSvg`. |

## Test Structure

**Suite Organization:**
```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { ProgressTracker } from '../core/progress';

const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => { memStore.set(k, v); },
    removeItem: (k: string) => { memStore.delete(k); },
    clear: () => { memStore.clear(); },
  },
  configurable: true,
});

describe('ProgressTracker', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('persists completed episodes, lastVisited, and quiz accuracy scores', () => {
    const tracker = new ProgressTracker();
    tracker.markCompleted('waves-optics', 'superposition');
    expect(new ProgressTracker().isCompleted('waves-optics', 'superposition')).toBe(true);
  });
});
```

**Patterns:**
- **Setup/Teardown:** Reset in-memory `localStorage` mocks in `beforeEach(() => { memStore.clear(); })` (`src/__tests__/platform.test.ts`, `src/__tests__/wave1.test.ts`). Pure engines (`calculators.test.ts`, `harness.test.ts`, `bench.test.ts`, `educatorStudio.test.ts`) require zero setup/teardown.
- **Descriptive Failure Messages:** Pass a custom second argument to `expect(val, \`Missing equation for ${key}\`)` inside catalog-wide loops (`src/__tests__/platform.test.ts`, `src/__tests__/diagnostic.test.ts`, `src/__tests__/educatorStudio.test.ts`) so regressions pinpoint the exact offending chapter or episode ID.
- **Numerical Accuracy Checks:** Use `expect(val).toBeCloseTo(expected, digits)` for floating-point scientific math (`src/__tests__/calculators.test.ts` checks `chiSquarePValue` to 7 decimal places against `scipy 1.18.1` reference values).

## Mocking

**Framework:** No `vi.mock()` or spy framework is used. Tests rely on explicit lightweight interfaces and proxies.

**Patterns:**
- **In-memory `localStorage` stub:** Defined via `Object.defineProperty(globalThis, 'localStorage', { ..., configurable: true })` in `src/__tests__/platform.test.ts` and `src/__tests__/wave1.test.ts`.
- **Typed Bridge Stubs:** `src/__tests__/platform.test.ts` constructs a plain `stubHud: DirectorHudBridge` object with no-op callbacks to exercise `createDirectorHelpers` without a DOM.
- **Headless 3D Actor Proxy:** `createHeadlessActorProxy()` in `src/harness/headlessRunner.ts` wraps a callable `Proxy` around episode `actors` so all 27 real chapter modules run in pure Node without WebGL.

**What to Mock:**
- Browser globals (`localStorage`), HUD DOM bridges (`DirectorHudBridge`), audio/camera rigs in `DirectorContext`, and 3D stage actors during headless evaluation.

**What NOT to Mock:**
- Real chapter episode definitions, `compute*Metrics` math helpers, `statsEngine.ts`, `diagnosticEngine.ts`, `authorKit.ts`, `assignment.ts`, `router.ts`, and `handleMcpMessage` JSON-RPC dispatch. Always test these end-to-end against real registry data.

## Fixtures and Factories

**Test Data:**
- Built-in sample datasets exported directly from `src/calculators/statsEngine.ts`: `SAMPLE_VOLCANO_CSV`, `SAMPLE_KM_CSV`, `SAMPLE_CLASSIFIER_CSV`, `SAMPLE_LEAKAGE_CSV`, `SAMPLE_BIOINFO_AGP`, plus minimal inline CSV strings for edge cases (e.g., unequal-cluster Kish $N_{\text{eff}}$ and malformed AGP rows in `src/__tests__/calculators.test.ts`).
- Built-in starter specs exported from `src/core/authorKit.ts`: `AUTHOR_STARTER_TEMPLATES`.
- Inline typed `AssignmentSpec` and `ProgressTracker` builders inside `src/__tests__/platform.test.ts`, `src/__tests__/educatorStudio.test.ts`, and `src/__tests__/wave1.test.ts`.

**Location:**
- No separate `fixtures/` directory; reusable demo datasets live alongside their engines (`src/calculators/statsEngine.ts`, `src/core/authorKit.ts`).

## Headless Benchmark Verification (`STEM-Lab-Bench`)

In addition to Vitest, `src/bench/` + `scripts/runBench.mjs` provides a pure-Node RL gym and evaluation harness built directly on `src/harness/headlessRunner.ts`:

- **Entry Wrapper (`scripts/runBench.mjs`):** Bundles `src/bench/cli.ts` on demand with `esbuild` into `node_modules/.cache/stem-lab-bench.mjs` (`--external:three`) and imports it in Node 22 ESM.
- **Core Modules:** `src/bench/gymEnv.ts` (`StemLabEnv`, `SparkControlEnv`, `buildSeededMcqTask`, `buildBenchmarkDataset`), `src/bench/evaluator.ts` (`runBenchmark`, `createRandomAgent`, `createHeuristicAgent`, `createOracleAgent`, `createOpenAiCompatibleAgent`), `src/bench/prng.ts` (`mulberry32`, `hashSeed`, `seededShuffle`, `snapToStep`), `src/bench/cli.ts`.
- **Verification Role:** `src/__tests__/bench.test.ts` runs all 3 built-in policies (`random`, `heuristic`, `oracle`) over the full benchmark suite on every `npm test` run, asserting `oracle >= heuristic > random`, `oracle` solving `>= 95%` of 3D labs and `100%` of Sparks, Debug-AI traps, and Transfer MCQs.
- **CLI Usage:**
```bash
npm run bench -- --policy=oracle --seed=42
npm run bench -- --policy=heuristic --suite=labs --subject=biostats
npm run bench -- --export-jsonl=datasets/stem-lab-bench.jsonl --seed=42
```

## Coverage

**Requirements:** None enforced (no `@vitest/coverage-*` dependency or coverage script in `package.json`).

**What IS Well Covered:**
- 100% of curriculum/registry cross-references across all 8 subjects, 27 chapters, and 110 episodes (`platform.test.ts`).
- Pure-Node headless inspection and slider `evaluate()` bounds (`defaults`, `mins`, `maxs`) for all 110 episodes (`harness.test.ts`).
- Full MCP JSON-RPC 2.0 tool/resource/prompt surface and SEP-1865 MCP App inline HTML contract (`harness.test.ts`, `wave1.test.ts`, `calculators.test.ts`, `diagnostic.test.ts`, `educatorStudio.test.ts`).
- Exact statistical formulas (differential-checked against `scipy 1.18.1`), bioinformatics parsers, adaptive 1PL diagnostic engine, zero-`eval()` formula parser, Proof Card / Certificate tamper checks, and `STEM-Lab-Bench` policies (`calculators.test.ts`, `diagnostic.test.ts`, `educatorStudio.test.ts`, `bench.test.ts`, `wave1.test.ts`).

**What is NOT Covered (Known Testing Gaps):**
- **WebGL / Three.js 3D Rendering & Visual Regression:** Chapter `mount()`, `stage.ts` Three.js geometry/material creation, `update(dt)`, `dispose()`, `CameraRig`, and `src/kit/` overlays are never rendered in a real WebGL context.
- **Browser UI & E2E Tests:** Zero Playwright/Cypress/jsdom tests for `src/ui/*` (`landing.ts`, `hud.ts`, `sandboxView.ts`, `embedView.ts`, `calculatorsView.ts`, `diagnosticView.ts`, `educatorStudio.ts`, `passportModal.ts`, `tour.ts`) or `src/main.ts`.
- **Middleware Execution & Sync Verification:** `middleware.ts` is not executed or imported by any test; `src/__tests__/platform.test.ts` validates `src/registry/routeManifest.ts` against `CHAPTER_CATALOG`, but does **not** assert that `middleware.ts`'s duplicated `STATIC_PAGE_PATHS` / `CHAPTER_EPISODE_MANIFEST` match `src/registry/routeManifest.ts`.
- **Static Build & GEO Plugin Output (`scripts/geoPlugin.ts`):** No automated test verifies generated HTML pages, JSON-LD, `/openapi.json`, `/llms.txt`, `/api/*.json`, `sitemap.xml`, or `robots.txt`.
- **HTTP Transport for `api/mcp.js`:** `src/harness/mcpEntry.ts` and the bundled `api/mcp.js` Vercel Function HTTP handler (CORS, `GET` discovery, `POST` JSON-RPC framing) are not integration-tested over HTTP; only `handleMcpMessage` is called directly.

## Test Types

**Unit Tests:**
- Pure algorithmic logic (`statsEngine.ts`, `authorKit.ts`, `spacedReview.ts`, `deepLinks.ts`, `router.ts`, `passport.ts`, `assignment.ts`, `educatorKit.ts`, `diagnosticEngine.ts`).

**Integration / Contract Tests:**
- Full-catalog cross-registry parity (`platform.test.ts`), 110-episode headless lab execution (`harness.test.ts`), MCP JSON-RPC protocol calls (`handleMcpMessage`), and multi-policy `STEM-Lab-Bench` evaluation (`bench.test.ts`).

**E2E Tests:**
- Not used.

## Common Patterns

**Async & Extended-Timeout Catalog Sweeps (`src/__tests__/harness.test.ts`, `src/__tests__/bench.test.ts`):**
- Pass a `15000` ms timeout as the third argument to `it(..., 15000)` when iterating over all 27 chapters / 110 episodes or running full benchmark suites.
```ts
it('inspects and steps every single live episode in pure Node without DOM/WebGL errors', async () => {
  for (const ch of CHAPTER_CATALOG) {
    for (const ep of CHAPTER_GUIDES[ch.id].episodes) {
      const spec = await inspectEpisodeHeadless(ch.id, ep.episodeId);
      expect(spec.scope).toBe('pedagogical_simulation');
    }
  }
}, 15000);
```

**Cancellation & Error Testing (`src/__tests__/platform.test.ts`, `src/__tests__/educatorStudio.test.ts`):**
```ts
// Cooperative async cancellation
const pendingExp = helpersLive.experiment({
  sliders: [{ id: 'temp', label: 'Temp', min: 25, max: 98, step: 1, value: 30, onChange: () => {} }],
  evaluate: () => ({ status: 'fail', zoneId: 'cold', headline: 'Cold', detail: 'Cold' }),
});
runner.nextToken();
await expect(pendingExp).rejects.toBeInstanceOf(CancelledError);

// Safe parser rejection of hostile inputs
for (const bad of ['process.exit(1)', 'window.alert(1)', '__proto__', 'constructor()', '1 / 0', 'eval("2+2")']) {
  expect(tryEvaluateSafeFormula(bad, {}).ok, `Expected failure for "${bad}"`).toBe(false);
}
```

**Patterns for Adding Tests When Extending the Atlas:**
1. **Adding a new chapter/subject:** Update the expected counts (`CHAPTER_CATALOG`, `TOTAL_EPISODES_COUNT`, `ATLAS_CLUSTERS`, `CONSTELLATION_NODES`, `DEBUG_AI_CASES`, `DAILY_SPARKS`, `DIAGNOSTIC_ITEMS`) in `src/__tests__/platform.test.ts` and `src/__tests__/diagnostic.test.ts`, and add targeted fail/pass `stepEpisodeHeadless(...)` assertions in `src/__tests__/harness.test.ts` (following the `bioinformatics-fundamentals` pattern in lines 113–143).
2. **Adding a new calculator:** Add numerical verification against an external reference (e.g., `scipy`), edge-case/invalid-input checks, `render*Svg` `<svg` smoke test, and an `atlas_open_calculator` MCP call check in `src/__tests__/calculators.test.ts`.
3. **Adding a new MCP tool:** Update the exact `toolNames` array and `disc.tools` length in `src/__tests__/harness.test.ts`, add a `tools/call` test asserting Socratic defaults (`includeAnswers: false`) and valid deep-links, and run `npm run build` to refresh `api/mcp.js`.

---

*Testing analysis: 2026-12-26*

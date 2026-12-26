# Coding Conventions

**Analysis Date:** 2026-12-26

## Naming Patterns

**Files:**
- Use `camelCase.ts` for application modules, engines, UI controllers, and registries: `src/core/authorKit.ts`, `src/harness/headlessRunner.ts`, `src/calculators/statsEngine.ts`, `src/ui/educatorStudio.ts`.
- Use fixed lowercase filenames inside every chapter directory: `index.ts`, `stage.ts`, `episodes.ts`, `curriculum.ts` (e.g., `src/chapters/bio-ai/ml-leakage-overfitting/episodes.ts`).
- Use `camelCase.mjs` for Node ESM build/CLI wrapper scripts: `scripts/buildMcpFunction.mjs`, `scripts/runBench.mjs`.
- Use `<domain>.test.ts` under `src/__tests__/`: `src/__tests__/platform.test.ts`, `src/__tests__/harness.test.ts`, `src/__tests__/calculators.test.ts`.
- Suffix build-generated TypeScript files with `.generated.ts`: `src/harness/mcpAppHtml.generated.ts`.

**Directories & Domain IDs:**
- Use `kebab-case` for subject folders, chapter directories, `chapterId`, `episodeId`, `zoneId`, and static route slugs: `src/chapters/bio-ai/ml-leakage-overfitting/`, `donor-cell-leakage`, `sequence-homology-leakage`, `cell-leakage`, `donor-grouped`.
- Use `camelCase` or short alphanumeric/underscore identifiers (`^[a-zA-Z_][a-zA-Z0-9_]*$`) for slider parameter IDs so they work in both URLs and safe math expressions: `split`, `effect`, `cutoff`, `filterMode`, `mapqCutoff`, `bedStart`, `agpCompEnd`.

**Functions & Methods:**
- Use `camelCase` verb-first names for functions and class methods: `computeDonorLeakageMetrics`, `evaluateSafeFormula`, `inspectEpisodeHeadless`, `stepEpisodeHeadless`, `parseRoute`, `serializeRoute`, `encodeAssignment`, `decodeAssignment`.
- Prefix fallible wrapper helpers with `try*` returning discriminated unions: `tryEvaluateSafeFormula` (`src/core/authorKit.ts`).
- Prefix deterministic math helpers exported from chapter stages with `compute*Metrics`: `computeDonorLeakageMetrics`, `computeHomologyMetrics`, `computePggnMetrics`, `computeShortcutMetrics` (`src/chapters/bio-ai/ml-leakage-overfitting/stage.ts`), `computeSamMapqMetrics`, `computeHicFilterMetrics`, `computeAssemblyN50Metrics`, `computeCoordAgpMetrics` (`src/chapters/bioinformatics/bioinformatics-fundamentals/stage.ts`).

**Variables & Constants:**
- Use `UPPER_SNAKE_CASE` for module-level registries, data catalogs, and constants: `CHAPTER_CATALOG`, `CHAPTER_GUIDES`, `EPISODE_EQUATIONS`, `EPISODE_HOOKS`, `ML_LEAKAGE_EPISODES`, `ML_LEAKAGE_PLAYLISTS`, `ML_LEAKAGE_GUIDE`, `AUTHOR_STARTER_TEMPLATES`, `DIAGNOSTIC_ITEMS`, `STATIC_PAGE_PATHS`.
- Use `camelCase` for local variables, episode definitions (`ep1`, `ep2`, `ep3`), and exported chapter objects (`mlLeakageChapter`, `bioinfoFundamentalsChapter`).

**Types & Interfaces:**
- Use `PascalCase` for interfaces, type aliases, classes, and custom errors: `ChapterModule<TActors>`, `ChapterEpisode<TActors>`, `ExperimentSpec`, `ExperimentZoneResult`, `DirectorHelpers`, `CustomLabSpecV1`, `SheetRunner`, `CancelledError`.
- Name chapter actor interfaces `<Chapter>Actors` (`MlLeakageActors`, `BioinfoActors`) and stage classes `<Chapter>Stage` (`MlLeakageStage`, `BioinfoStage`).
- Version stateless wire schemas explicitly with a numeric `v` discriminant and suffix: `CustomLabSpecV1` (`v: 1`), `ProgressStateV2` (`version: 2`), `AssignmentSpec` (`v: 1`).

**CSS Custom Properties & Selectors:**
- Define design tokens on `:root` in `src/style.css` using semantic `--kebab-case` names (`--bg-canvas`, `--surface`, `--surface-strong`, `--paper`, `--card-warm`, `--ink`, `--ink-muted`, `--accent`, `--accent-soft`, `--diag-accent`, `--danger`, `--success`, `--rule`, `--rule-soft`, `--shadow-lg`, `--shadow-sm`).
- Use short local CSS custom properties (`--u`, `--tc`, `--c`) for fluid viewport scaling and per-subject accent injection (`this.card.style.setProperty('--c', subj.color)` in `src/ui/sandboxView.ts`).
- Use `.is-*` state modifier classes (`is-active`, `is-fail`, `is-pass`, `is-neutral`) alongside structural element IDs (`#landing`, `#rail`, `#stage`, `#hud`, `#sandboxHud`).

## Code Style

**TypeScript Strictness (`tsconfig.json`):**
- Target `ES2022` with `module: "ESNext"`, `moduleResolution: "bundler"`, `isolatedModules: true`, `moduleDetection: "force"`, `useDefineForClassFields: true`, `allowImportingTsExtensions: true`, `noEmit: true`, and `strict: true`.
- `lib` is strictly `["ES2022", "DOM", "DOM.Iterable"]` with **no `@types/node`**. Do not import `node:*` modules in browser/shared `src/` files. Node-only CLI code (`src/bench/cli.ts`) is explicitly excluded in `tsconfig.json` (`"exclude": ["src/bench/cli.ts"]`).
- Enforce `npm run typecheck` (`tsc --noEmit`) as the static type gate before committing.

**Formatting & Linting:**
- Linter config (`.eslintrc*`, `eslint.config.*`, `biome.json`): Not detected.
- Formatter config (`.prettierrc*`): Not detected.
- Follow the consistent codebase formatting style observed across `src/`:
  - 2-space indentation, single quotes for TypeScript strings, semicolons required, trailing commas in multiline calls/objects/arrays.
  - Prefer `const` over `let`; prefer explicit `type` annotations on exported functions and public class APIs.

**Visual & CSS Conventions (`src/style.css`):**
- Maintain the **frosted clinical daylight / lab-paper** design system (`--bg-canvas: #ebf2f5`, `--paper: #f7fafb`, `--card-warm: #fffdf8`, translucent frosted surfaces `rgba(255, 255, 255, 0.82–0.94)` with `backdrop-filter: blur(18px)`), high-contrast slate-navy ink (`--ink: #0f202e`, `--ink-muted: #4b6173`), teal scientific accent (`--accent: #0e7490`), emerald pass (`--success: #059669`), and crimson fail (`--danger: #dc2626`). Active sidebar tiles and primary action buttons invert to solid dark `--ink` (`#0f202e`) with white text.
- Pair `"Plus Jakarta Sans"` for UI prose with `"JetBrains Mono"` for equations, metrics, badges, and tabular readouts.
- Use `clamp(...)` and `--u: min(1vw, 1.778vh)` for responsive scaling from mobile to 4K without breaking 3D canvas framing.
- Mirror these semantic colors inside standalone SVG charts (`src/calculators/svgCharts.ts`, `src/core/authorKit.ts`) and the SEP-1865 MCP App inline HTML (`scripts/buildMcpFunction.mjs`).

## Import Organization

**Order:**
1. External packages (`import * as THREE from 'three';`, `import { describe, expect, it } from 'vitest';`).
2. Core / kit / shared engine relative imports (`../../types`, `../../../kit/stageStudio`, `../core/assignment`).
3. Sibling / local module imports (`./curriculum`, `./episodes`, `./stage`).

**Type-Only Imports:**
- Always use `import type` (or inline `type` specifiers) for type-only imports to comply with `isolatedModules: true` and prevent runtime Three.js/DOM side effects:
```ts
import type * as THREE from 'three';
import type { ChapterModule } from '../../types';
import {
  ML_LEAKAGE_EPISODES,
  ML_LEAKAGE_PLAYLISTS,
  type MlLeakageActors,
} from './episodes';
```

**Path Aliases:**
- None configured (`paths` is not set in `tsconfig.json`). Use explicit relative imports (`../core/runner`, `../../types`).

## Chapter Module Anatomy

Every live chapter lives at `src/chapters/<subject>/<chapterId>/` and follows a strict 4-file contract implementing `ChapterModule<TActors>` from `src/chapters/types.ts`:

| File | Responsibility | Example |
| :--- | :--- | :--- |
| `index.ts` | Assembles and exports `ChapterModule<TActors>` (both named export and `default` export), legend items, `landingControl`, `mount(scene, renderer)` creating a named `THREE.Group`, `showLandingPreview`, `update(dt)`, and `dispose()` calling `disposeObject3D(root)`. | `src/chapters/bio-ai/ml-leakage-overfitting/index.ts` |
| `stage.ts` | Owns the Three.js `<Chapter>Stage` class **plus** exported pure deterministic `compute*Metrics(...)` functions with zero DOM dependency. | `src/chapters/bio-ai/ml-leakage-overfitting/stage.ts` |
| `episodes.ts` | Exports `<Chapter>Actors`, `<CHAPTER>_PLAYLISTS`, and `<CHAPTER>_EPISODES`. Each episode implements `async run(c)` using `DirectorHelpers` (`shot`, `showLabels`, `caption`, `wait`, `predict`, `experiment`, `transferChallenge`, `offerNext`). | `src/chapters/bio-ai/ml-leakage-overfitting/episodes.ts` |
| `curriculum.ts` | Exports `<CHAPTER>_GUIDE: ChapterGuide` containing `audience`, `totalMinutes`, `prerequisites`, `standards`, `requirements`, `episodes` (objectives & terms), `glossary`, `classroomUse`, `misconceptions`, and `simplifications`. | `src/chapters/bio-ai/ml-leakage-overfitting/curriculum.ts` |

**Standard Chapter Registration Checklist:**
When adding a new chapter, update all single-source-of-truth registries and keep manifests identical:
1. `src/registry/subjects.ts` (`SUBJECTS`, `CHAPTER_CATALOG`, `CROSS_SUBJECT_PATHWAYS`)
2. `src/registry/curriculumIndex.ts` (`CHAPTER_GUIDES`)
3. `src/registry/equations.ts` (`EPISODE_EQUATIONS`)
4. `src/registry/hooks.ts` (`CHAPTER_HOOKS`, `EPISODE_HOOKS`)
5. `src/registry/courseTiers.ts` (`MASTERCLASS_COURSES`)
6. `src/map/constellationData.ts` (`ATLAS_CLUSTERS`, `CONSTELLATION_NODES`, `CONSTELLATION_EDGES`)
7. `src/spark/dailySparkData.ts` (`DAILY_SPARKS`)
8. `src/debugAi/debugAiData.ts` (`DEBUG_AI_CASES`)
9. `src/diagnostic/diagnosticEngine.ts` (`DIAGNOSTIC_ITEMS`, `DIAGNOSTIC_TRACKS`)
10. `src/registry/routeManifest.ts` **and** `middleware.ts` (`STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` must remain strictly identical).

## Zero-DOM Purity Boundary & Node/MCP Compatibility

Serverless MCP execution (`api/mcp.js`), Vitest suites, and `STEM-Lab-Bench` run in **pure Node.js with zero browser DOM and zero WebGL context**.

**Mandatory Zero-DOM Modules (never reference top-level `window`, `document`, or DOM globals):**
- `src/harness/*` (`headlessRunner.ts`, `deepLinks.ts`, `mcpServer.ts`, `mcpEntry.ts`) — except `src/harness/mcpAppClient.ts`, which is bundled separately for the browser iframe via `scripts/buildMcpFunction.mjs`
- `src/diagnostic/diagnosticEngine.ts`
- `src/calculators/statsEngine.ts` and `src/calculators/svgCharts.ts`
- `src/core/assignment.ts`, `src/core/educatorKit.ts`, `src/core/authorKit.ts`, `src/core/passport.ts`, `src/core/router.ts`, `src/core/spacedReview.ts`
- `src/registry/routeManifest.ts` (must remain tiny and free of Three.js/DOM imports)

**Cross-Environment Encoding Pattern (`src/core/authorKit.ts`):**
When base64url-encoding stateless tokens (`v1.*`, `p1.*`, `d1.*`, `c1.*`) without `@types/node`, guard `btoa`/`atob` with a `globalThis.Buffer` fallback:
```ts
const b64 =
  typeof btoa === 'function'
    ? btoa(bin)
    : (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } })
        .Buffer!.from(bin, 'binary')
        .toString('base64');
```

**Headless Episode Execution Pattern (`src/harness/headlessRunner.ts`):**
- Episodes must not crash when `c.stage` is replaced by `createHeadlessActorProxy()` (a callable `Proxy` returning `defaultBounds`, `THREE.Vector3`, or itself, and returning `undefined` for `prop === 'then'`).
- Keep `evaluate(values)` functions in `ExperimentSpec` pure and driven by exported `compute*Metrics()` helpers so `inspectEpisodeHeadless()` and `stepEpisodeHeadless()` execute authentic math without instantiating WebGL.

**Bundle Sync Rule:**
- After modifying `src/harness/*`, `src/diagnostic/*`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, or `src/core/educatorKit.ts`, always run `npm run build` so `scripts/buildMcpFunction.mjs` regenerates `src/harness/mcpAppHtml.generated.ts` and `api/mcp.js`.

## Security & DOM Sanitization Patterns

**Zero `eval()` / `new Function()` (`src/core/authorKit.ts`):**
- Never use `eval()`, `new Function()`, or dynamic code execution anywhere in the repo.
- All user-authored lab formulas run through the custom tokenizer + recursive-descent arithmetic parser `evaluateSafeFormula(expr, vars)` in `src/core/authorKit.ts`:
  - Caps expression length at `MAX_EXPR_LEN = 240`.
  - Allowlists math functions (`SAFE_FUNCTIONS`: `abs`, `sqrt`, `log`, `log10`, `exp`, `sin`, `cos`, `tan`, `min`, `max`, `pow`, `round`) and constants (`pi`, `e`) via `Object.prototype.hasOwnProperty.call(...)`.
  - Explicitly blocks prototype-pollution and host identifiers: `__proto__`, `constructor`, `prototype`, `window`, `process`.
  - Rejects division by near-zero (`Math.abs(right) < 1e-15`) and non-finite results (`!Number.isFinite(result)`).

**HTML, SVG & URL Sanitization:**
- UI views in `src/ui/` (`src/ui/educatorStudio.ts`, `src/ui/calculatorsView.ts`, `src/ui/diagnosticView.ts`, `src/ui/sandboxView.ts`) construct markup with template literals assigned to `innerHTML` and define a local `esc` helper:
```ts
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
```
- Always escape dynamic user/data strings interpolated into HTML text or attributes (in SVG generators like `renderCustomLabCurveSvg` in `src/core/authorKit.ts`, use `escXml` which also escapes `"` to `&quot;`).
- Prefer `.textContent` for plain text updates (`this.titleEl.textContent = ...` in `src/ui/sandboxView.ts`).
- Sanitize untrusted `&goal=` / `&prompt=` URL handoff strings via `sanitizeGoalText` in `src/harness/deepLinks.ts` (strips `<` and `>`, collapses whitespace, caps length at 180 characters).
- Escape `</script` sequences when embedding bundled JS inside generated HTML (`scripts/buildMcpFunction.mjs`: `.replace(/<\/script/gi, '<\\/script')`).

## Pedagogical & Domain Conventions

**Autoplay Off by Default (`src/core/runner.ts`):**
- `SheetRunner.autoplay` MUST initialize to `false`. Students manually step through captions unless they explicitly toggle autoplay on, and `nextToken()` preserves the user's `autoplay` preference while resetting `paused = false`.

**Failure-First 3D Experimentation (`src/chapters/types.ts`, `src/core/director.ts`):**
- Structure guided episodes in four pedagogical beats: `caption` → `predict` → `experiment` → `transferChallenge` → `offerNext`.
- Start `experiment` sliders in a **failing state** and set `requireFailureExploration: true`. In `src/core/director.ts`, committing a passing state before visiting any failing zone prompts the student to explore how the mechanism breaks first (`failureZones.size === 0`).
- Every `ExperimentZoneResult` must return `{ status: 'fail' | 'pass', zoneId, headline, detail }` with actionable next-step feedback.

**Distractor Explanations (`whyWrong`) & Model Honesty (`simplifications`):**
- Provide concrete mechanism-specific `whyWrong` explanations on every wrong `ChoiceOption` in `transferChallenge` specs (`src/chapters/bio-ai/ml-leakage-overfitting/episodes.ts`) and every diagnostic item (`src/diagnostic/diagnosticEngine.ts`, verified by `src/__tests__/diagnostic.test.ts` to have length `> 5`).
- Document model boundaries in every chapter's `guide.simplifications: string[]` (`src/chapters/types.ts`, `src/chapters/bio-ai/ml-leakage-overfitting/curriculum.ts`) and surface them in `HeadlessLabSpec` / MCP responses.

**Strict Scope Separation (`pedagogical_simulation` vs `exact_calculator`):**
- All 3D simulation endpoints and headless runner results tag `scope: 'pedagogical_simulation'` along with `PEDAGOGICAL_DISCLAIMER` (`src/harness/headlessRunner.ts`).
- All 6 client-side CSV/statistical tools in `src/calculators/statsEngine.ts` (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) tag `scope: 'exact_calculator'`.
- Never send raw user CSVs or PHI through MCP; `atlas_open_calculator` returns only a client-side `#/tools?tool=<id>` deep-link and privacy guarantee (`"Your CSV never leaves your browser"`).

**Socratic MCP Defaults:**
- `atlas_get_lab` and `atlas_diagnose_gaps` default to `includeAnswers: false`; `atlas_get_debug_ai_case` defaults to `includeAnswer: false`. Do not expose `expectedKey` or `answerKey` unless explicitly requested.

## Error Handling

**Patterns:**
- **Cooperative Episode Cancellation:** `SheetRunner` (`src/core/runner.ts`) increments a monotonic `token` on `nextToken()`, fires registered `abortHooks`, and rejects pending waits/experiments with `CancelledError`. Always check `runner.isStale(tok)` before mutating UI/state after an `await`.
- **Validation Return Unions:** Return structured discriminated unions from pure validators and token parsers instead of throwing to UI callers:
  - `validateCustomLabSpec`: `{ valid: true; spec: CustomLabSpecV1 } | { valid: false; errors: string[] }` (`src/core/authorKit.ts`)
  - `tryEvaluateSafeFormula`: `{ ok: true; value: number } | { ok: false; error: string }` (`src/core/authorKit.ts`)
  - `decode*Token`: returns parsed object or `null` on malformed/corrupt base64url input (`decodeAssignment`, `decodePassportToken`, `decodeDiagnosticReportToken`, `decodeCustomLabToken`).
- **Defensive Browser Storage & Hash Parsing:** Wrap `localStorage` and `window.location.hash` parsing in `try/catch` (`src/core/progress.ts`, `src/ui/educatorStudio.ts`, `src/ui/diagnosticView.ts`) so invalid hashes or private-browsing storage restrictions degrade cleanly.
- **API & Protocol Errors:** `src/harness/mcpServer.ts` returns standard JSON-RPC 2.0 error codes (`-32602` for invalid/unknown tools); `middleware.ts` returns RFC 9457 Problem JSON for unknown `/api/*` paths.

## Logging

**Framework:** Native `console` only (no third-party logging library).

**Patterns:**
- Browser/runtime modules (`src/core/`, `src/ui/`, `src/calculators/`, `src/diagnostic/`, `src/harness/`) stay silent in normal execution and surface status through UI state or structured return values.
- Build scripts (`scripts/buildMcpFunction.mjs`) and CLI tools (`src/bench/cli.ts`) log concise bracket-prefixed progress lines: `[mcp-app] ...`, `[mcp] ...`, `[bench] ...`.

## Comments

**When to Comment:**
- Add concise JSDoc blocks above exported engine functions, mathematical approximations (citing source and precision, e.g., Acklam's rational approximation `< 1.15e-9` and Lanczos log-Gamma `< 1e-13` in `src/calculators/statsEngine.ts`), and architectural invariants (`src/registry/routeManifest.ts`, `src/core/router.ts`).
- Use horizontal divider comments (`// ---------------------------------------------------------------------------`) in long pure-math modules (`src/calculators/statsEngine.ts`) to group related algorithms.
- Avoid narrating obvious syntax; document *why* an invariant exists (e.g., `// Non-destructive migration from v1 -> v2 (keeps v1 key intact for rollback)` in `src/core/progress.ts`).

## Function Design

**Size & Decomposition:**
- Keep pure math/scoring helpers small, deterministic, and stateless (`compute*Metrics`, `evaluateCustomLab`, `shuffleOptions`, `computeNextReview`).
- Separate UI rendering controllers (`src/ui/*View.ts`) from domain engines (`src/core/*`, `src/calculators/statsEngine.ts`, `src/diagnostic/diagnosticEngine.ts`) so all business logic is unit-testable in Node.

**Determinism:**
- Use seeded deterministic PRNGs/hashes (`shuffleOptions` with FNV-1a + LCG in `src/core/director.ts`; `mulberry32` + `hashSeed` in `src/bench/prng.ts`) whenever shuffling quiz options or initializing benchmark states.
- Generate tamper-evident verification codes (`STEM-XXXXXX` Proof Cards, `CERT-XXXXXX` Mastery Certificates) deterministically from canonical fields so checksum mismatches reliably catch edits.

## Module Design

**Exports:**
- Use named exports everywhere. Chapter `index.ts` files provide **both** a named export (`export const mlLeakageChapter`) and a default export (`export default mlLeakageChapter`) for dynamic `import()` loaders in `src/registry/subjects.ts`.
- Barrel files (`index.ts`) are used only as chapter module entry points (`src/chapters/<subject>/<chapterId>/index.ts`), not as global re-export barrels across `src/core/` or `src/ui/`.

**Route Parity Invariant:**
- `src/registry/routeManifest.ts` and `middleware.ts` duplicate `STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST` intentionally so Vercel Edge/Node middleware stays dependency-free (<4 KB). Keep both lists strictly synchronized whenever adding/removing pages, chapters, or episodes.

## Agent Documentation Conventions

- `AGENTS.md` is the canonical agent and contributor specification (MCP endpoints, tool contracts, deep-link protocol, guardrails, architecture map, and critical invariants).
- `CLAUDE.md` and `.github/copilot-instructions.md` are concise (~16-line) pointers that defer to `AGENTS.md` and restate the non-negotiable verification command (`npm run typecheck && npm test && npm run build`) and key invariants.
- **Maintenance note:** When expanding curriculum counts (e.g., adding the 8th subject `bioinformatics` / 27th chapter `bioinformatics-fundamentals`, 110th episode, 6th calculator `bioinfo`, 32 diagnostic items, 7 pathways), update counts in `AGENTS.md` and `docs/BENCHMARK.md` alongside the registries so agent-facing docs do not lag behind the live codebase (`AGENTS.md` currently still summarizes 7 disciplines / 26 chapters / 106 labs / 5 calculators / 28 diagnostic items).

---

*Convention analysis: 2026-12-26*

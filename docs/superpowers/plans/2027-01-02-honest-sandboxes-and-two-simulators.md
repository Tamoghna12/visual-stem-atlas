# Honest Sandboxes and Two Simulators Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every end-of-lesson question answerable in its sandbox, and add free-play simulators for 2×2 matrices and action potentials.

**Architecture:** Pure models live in `src/sim/`. A chapter's `mount()` may return a `freePlay` object, which the sandbox card shows as a "Free play" tab that drives the chapter's existing 3D stage.

**Tech Stack:** TypeScript, Vite, three.js 0.175, vitest 4 with happy-dom.

**Spec:** `docs/superpowers/specs/2027-01-02-honest-sandboxes-and-two-simulators-design.md`

## Global Constraints

- `src/sim/matrix.ts` and `src/sim/hodgkinHuxley.ts` have no DOM access. No `eval` or `new Function`. No new dependencies. No `@types/node` outside `tsconfig.node.json`.
- Works at 375 px width; every control works from the keyboard.
- Existing guided lessons and shared sandbox links keep working.
- `src/registry/routeManifest.ts` and `middleware.ts` route manifests stay identical.
- A simulator never animates a pre-drawn answer.
- Work on branch `feat/simulators`. Commit per task. Do not merge or push without asking.
- Each task ends with `npm run typecheck && npm test && npm run build` passing. Commit the regenerated `api/mcp.js` with it. Leave `.github/context-mode/` out.

## Review Focus

1. Leaving Free play (episode tab, Home, another chapter) must restore the lesson's own 3D state. Tested in Task 4.
2. A shared link with out-of-range values (`a:99`, `amp:-5`) is clamped to the control's range. Tested in Tasks 4 and 6.
3. Large matrices (all entries 2, repeat 5) still fit the view with finite readouts. Tested in Tasks 3 and 4.
4. Slider float error (0.1 + 0.2) must not turn a repeated eigenvalue into a complex pair. Tested in Task 3.
5. Extreme neuron inputs (amp 50, sodium 150%, potassium 0%) stay finite. Tested in Task 5.

---

### Task 1: Draw lesson graphs in the sandbox

**Files:**
- Modify: `src/ui/sandboxView.ts` (`render`, `updateDiag`), `src/style.css`
- Test: `src/__tests__/sandboxGraph.dom.test.ts`

**Interfaces:**
- Consumes: `ProbedSandboxLab.graph?: PlotConfig` (the probe's `showGraph` keeps updating it when a slider's `onChange` runs); `new GraphOverlay(container).render(cfg)`.
- Produces: `#sbxGraph` inside `#sandboxCard`, shown only when the lab has a graph.

- [ ] **Step 1: Write the failing test.** Build `#sandboxHud`, `#sandboxCard`, `#sandboxTitle`, `#sandboxBackBtn` in the DOM. Show a fake chapter (`subject: 'maths'`) whose episode `run(c)` calls `c.showGraph({title: 'g0', ...})` and then `c.experiment` with one slider whose `onChange(v)` calls `c.showGraph({title: 'g' + v, ...})`. With `vi.waitFor`, assert `#sbxGraph .graph-title` is `g0`; dispatch `input` with value 3 and assert it is `g3`. A second fake episode with no graph leaves `#sbxGraph` hidden.
- [ ] **Step 2:** `npx vitest run src/__tests__/sandboxGraph.dom.test.ts` fails: `#sbxGraph` is null.
- [ ] **Step 3:** Add the container below `#sbxSlidersBox` and re-render from `probed.graph` after every slider `onChange`. Reuse the `.graph-*` styles; position it in the card's flow.
- [ ] **Step 4:** The test passes. In the browser, open a sandbox for a chapter that calls `showGraph` (enzyme-catalysis) at 1280 px and 375 px and confirm the graph moves with the slider.
- [ ] **Step 5:** Commit `feat: show lesson graphs in the sandbox`.

### Task 2: Audit and rewrite the open questions

**Files:**
- Create: `docs/sandbox-question-audit.md`, `src/__tests__/node/openQuestionAudit.test.ts`
- Modify: `src/registry/openQuestions.ts`

**Interfaces:**
- Consumes: `OPEN_QUESTIONS`, each lab's sliders, `evaluate` messages, graph (Task 1) and 3D behaviour.
- Produces: one table row per key: `| chapter/episode | kept or rewritten | control moved → what visibly changes | final question |`.

- [ ] **Step 1: Write the failing test.** Read the audit file with `node:fs`. Assert the set of keys in column 1 equals `Object.keys(OPEN_QUESTIONS)`, column 4 equals `OPEN_QUESTIONS[key]`, column 2 is `kept` or `rewritten`, and column 3 is non-empty.
- [ ] **Step 2:** `npx vitest run src/__tests__/node/openQuestionAudit.test.ts` fails: file missing.
- [ ] **Step 3:** Audit chapter by chapter, reading each lab's `onChange`, `evaluate` and stage method. A question is **answerable** only if moving a control produces visible evidence bearing on the answer. Rewrite the rest so they are, without shrinking them to something trivial (asking the learner to read back a pass message is trivial).
- [ ] **Step 4:** For one lab per subject, open the sandbox in the browser and confirm the "evidence" column is what actually appears.
- [ ] **Step 5:** The test and the full checks pass. Commit `content: make open questions answerable in the sandbox`.

### Task 3: Matrix model

**Files:**
- Create: `src/sim/matrix.ts`
- Test: `src/__tests__/simMatrix.test.ts`

**Interfaces (Produces):**

```ts
export interface Mat2 { a: number; b: number; c: number; d: number } // [[a,b],[c,d]]
export type Vec2 = [number, number];
export type Eigen =
  | { kind: 'real'; values: [number, number]; vectors: [Vec2, Vec2] } // values descending
  | { kind: 'defective'; value: number; vector: Vec2 }
  | { kind: 'all'; value: number }
  | { kind: 'complex'; re: number; im: number }; // im > 0
export function eigen(m: Mat2): Eigen;   // unit vectors, first non-zero component positive, tolerance 1e-9
export function matPow(m: Mat2, n: number): Mat2;
export function applyMat(m: Mat2, v: Vec2): Vec2;
export function det(m: Mat2): number;
export function trace(m: Mat2): number;
export function fitScale(points: Vec2[], maxRadius: number): number; // min(1, maxRadius / longest)
export const PRESETS: Record<'stretch' | 'shear' | 'rotation' | 'reflection' | 'collapse', Mat2>;
```

- [ ] **Step 1: Write the failing tests** (`toBeCloseTo` for numbers; `m(a,b,c,d)` builds a `Mat2`):
  - `m(1.5,.5,.5,1.5)` → `real`, values `[2,1]`, vectors `[0.7071,0.7071]`, `[0.7071,-0.7071]`
  - `m(1,1,0,1)` → `defective`, value 1, vector `[1,0]`; `m(1,0,1,1)` → vector `[0,1]`
  - `m(2,0,0,2)` → `all`, value 2
  - `m(0,-1,1,0)` → `complex`, re 0, im 1
  - `m(1,0,0,0)` → `real`, values `[1,0]`, and `det` is 0
  - `m(0.1+0.2, 1, 0, 0.3)` → `defective`, not `complex`
  - `matPow(m(2,2,2,2), 5)` → every entry 512; `fitScale([applyMat(that, [1,0])], 1.7)` times 512·√2 ≈ 1.7
  - `fitScale([[0,0]], 1.7)` → 1
- [ ] **Step 2:** `npx vitest run src/__tests__/simMatrix.test.ts` fails: module not found.
- [ ] **Step 3:** Implement. Presets: stretch `(1.5,.5,.5,1.5)`, shear `(1,1,0,1)`, rotation `(0,-1,1,0)`, reflection `(1,0,0,-1)`, collapse `(1,1,1,1)`.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `feat: add 2x2 matrix model`.

### Task 4: Free-play tab and matrix simulator

**Files:**
- Create: `src/sim/freePlay.ts` (types), `src/chapters/maths/eigenvalues/freePlay.ts`
- Modify: `src/chapters/types.ts`, `src/chapters/maths/eigenvalues/{index,stage}.ts`, `src/ui/sandboxView.ts`, `src/main.ts` (`enterSandbox`, route dispatch), `src/core/router.ts`, `src/style.css`
- Test: `src/__tests__/freePlay.dom.test.ts`, `src/__tests__/platform.test.ts` (router cases)

**Interfaces:**

```ts
// src/sim/freePlay.ts
export interface FreePlayHandle { params(): Record<string, number>; dispose(): void }
export interface FreePlay {
  mount(panel: HTMLElement, opts: { initial?: Record<string, number>; canvas?: HTMLCanvasElement; camera?: THREE.Camera }): FreePlayHandle;
}
// chapters/types.ts: MountedChapter.freePlay?: FreePlay
// EigenStage
showFree(m: Mat2, angleDeg: number): void; // m already raised to the power; drawn exactly, no morph or normalising
exitFree(): void;                          // back to lesson state
```

- Consumes: Task 3 exports.
- Produces: route `{ mode: 'sandbox', freePlay: true }` for `ep=free` in both sandbox URL forms, round-tripped by the router's URL builder; `SandboxHudController.show(..., goal, freePlay?, openFree?)`.
- Params: `a,b,c,d` (−2..2, step 0.1), `angle` (0..360), `n` (1..5). Defaults: stretch preset, angle 30, n 1.

- [ ] **Step 1: Write the failing tests.**
  - Router: `?sandbox=1&model=eigenvalues&ep=free&params=a:-1.5` parses to `freePlay: true`, `params.a === -1.5`, no `episodeIndex`; `#/sandbox/eigenvalues?ep=free` likewise; rebuilding the URL keeps `ep=free`.
  - Panel, with a fake stage recording calls: `initial {a:99, n:40}` gives `params()` a=2, n=5. Clicking the rotation preset sets a,b,c,d to `0,-1,1,0` and the readout contains `±1i`. All four entries 2 with n=5: readouts contain no `NaN` or `Infinity`. `dispose()` calls `exitFree()`.
  - Sandbox: a chapter with `freePlay` shows a "Free play" tab; clicking "Ep 1" afterwards calls `dispose()`, and so does `hide()`. A chapter without `freePlay` shows no tab.
- [ ] **Step 2:** `npx vitest run src/__tests__/freePlay.dom.test.ts src/__tests__/platform.test.ts` fails.
- [ ] **Step 3:** Implement the tab and routing. The tab is hidden for chapters without `freePlay`; `ep=free` on such a chapter opens Ep 1. Copy Link uses `buildSandboxDeepLink(origin, id, 'free', handle.params())`.
- [ ] **Step 4:** Implement the panel: four range inputs laid out as a matrix, angle, repeat, five preset buttons, and readouts for Av, det, trace and eigenvalues, with one plain sentence for each of `complex`, `defective`, `all` and `det = 0`.
- [ ] **Step 5:** Implement `showFree`: draw the transformed grid, unit circle, v and Av, scaled together by `fitScale(points, 1.7)` with arrows at true length (no 0.18–2.2 clamp). Show eigen-axes along the computed vectors; hide them for `complex` and `all`.
- [ ] **Step 6:** Add dragging: pointer events on `canvas`, ray-cast to the y = 0 plane, set `angle = atan2(-z, x)` in degrees; `touch-action: none` while mounted; listeners removed in `dispose()`.
- [ ] **Step 7:** All checks pass. In the browser at 1280 px and 375 px: drag the vector by mouse and touch, try every preset, operate every control by keyboard, switch to Ep 1 and confirm the lesson view is normal.
- [ ] **Step 8:** Commit `feat: add matrix free-play simulator`. **Stop here for the user to try it before Task 5.**

### Task 5: Hodgkin–Huxley model

**Files:**
- Create: `src/sim/hodgkinHuxley.ts`
- Test: `src/__tests__/simNeuron.test.ts`

**Interfaces (Produces):**

```ts
export interface HHInput { amp: number; durationMs: number; gapMs: number; naPct: number; kPct: number }
export interface HHSample { t: number; v: number; m: number; h: number; n: number }
export function simulate(input: HHInput, tEndMs?: number, dtMs?: number): HHSample[]; // 50, 0.01; returns every 0.1 ms
export function spikeCount(samples: HHSample[]): number; // upward crossings of 0 mV
```

Constants: C 1; gNa 120, gK 36, gL 0.3; ENa 50, EK −77, EL −54.4. `naPct`/`kPct` scale gNa/gK. Initial V = −65 with gates at steady state. Stimulus of `amp` µA/cm² starts at t = 5 ms; a second starts at 5 + `gapMs` (0 = none). Rates (V in mV):

```
αm = 0.1(V+40)/(1−e^−(V+40)/10)   βm = 4e^−(V+65)/18     (αm → 1 at V = −40)
αh = 0.07e^−(V+65)/20             βh = 1/(1+e^−(V+35)/10)
αn = 0.01(V+55)/(1−e^−(V+55)/10)  βn = 0.125e^−(V+65)/80  (αn → 0.1 at V = −55)
```

- [ ] **Step 1: Write the failing tests** (`run` fills defaults `amp 20, durationMs 1, gapMs 0, naPct 100, kPct 100`):
  - `amp 0`: every v within −65 ± 0.5
  - `amp 2`: max v < −55, 0 spikes
  - default: 1 spike, max v between 38 and 44, min v < −72
  - `naPct 0`: 0 spikes, max v < −45
  - `gapMs 3`: 1 spike; `gapMs 25`: 2 spikes
  - `amp 50, durationMs 5, naPct 150, kPct 0`: every v, m, h, n finite
- [ ] **Step 2:** `npx vitest run src/__tests__/simNeuron.test.ts` fails.
- [ ] **Step 3:** Implement with a fixed step (forward Euler is enough at 0.01 ms).
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `feat: add Hodgkin-Huxley model`.

### Task 6: Neuron simulator

**Files:**
- Create: `src/chapters/biology/action-potentials/freePlay.ts`
- Modify: `src/chapters/biology/action-potentials/{index,stage}.ts`, `src/style.css`
- Test: `src/__tests__/freePlay.dom.test.ts`

**Interfaces:**
- Consumes: `FreePlay` (Task 4), Task 5 exports, `GraphOverlay`.
- Produces: `NeuronStage.showGates(s: HHSample): void` and `exitFree(): void`.
- Params: `amp` 0..50, `dur` 0.1..5 ms, `gap` 0..30 ms, `na` 0..150 %, `k` 0..150 %. Defaults 20, 1, 0, 100, 100.

- [ ] **Step 1: Write the failing tests.** `initial {amp:-5, na:999}` clamps to 0 and 150. Defaults give a readout containing `1 spike`; setting `na` to 0 gives `0 spikes`. The panel contains the note below. `dispose()` calls `exitFree()` and cancels the animation frame.
- [ ] **Step 2:** The tests fail.
- [ ] **Step 3:** Implement the panel: five sliders; spike count and peak mV; voltage graph; a checkbox adding a second graph of m, h, n; Play and a time scrubber (50 ms plays over about 5 s) driving the graph marker and `showGates`. Moving any slider re-runs `simulate`. Note, verbatim: "This model is fitted to a squid giant axon and rests near −65 mV. The lessons use −70 mV, a typical figure for mammalian neurons. Cell types differ, so the constants are left as published."
- [ ] **Step 4:** Implement `showGates`: Na⁺ doors open in proportion to m³h and K⁺ doors to n⁴ (each divided by 0.4, capped at 1); ions move only while their channel is open.
- [ ] **Step 5:** All checks pass; browser check at 1280 px and 375 px, keyboard only for one full run.
- [ ] **Step 6:** Commit `feat: add action potential free-play simulator`.

### Task 7: Send the two chapters' questions to Free play

**Files:**
- Modify: `src/main.ts` (`onExploreQuestion`), `src/registry/openQuestions.ts`, `docs/sandbox-question-audit.md`

**Interfaces:**
- Consumes: `enterSandbox` with `freePlay` (Task 4), the audit test (Task 2).

- [ ] **Step 1:** Re-audit the `eigenvalues` and `action-potentials` rows against the simulators. Where a simulator answers an original, bolder question better, restore it and note "Free play: …" in the evidence column.
- [ ] **Step 2:** For rows marked "Free play", make "Explore it in the sandbox" open `ep=free` with the question shown as the goal.
- [ ] **Step 3:** All checks pass; finish one lesson in each chapter in the browser and follow its question through.
- [ ] **Step 4:** Commit `feat: route simulator questions to free play`. Ask for someone who knows the subjects to try both simulators before merging.

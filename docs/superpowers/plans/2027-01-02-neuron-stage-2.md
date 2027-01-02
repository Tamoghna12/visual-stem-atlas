# Neuron Stage 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rebuild the neuron scene so it looks and moves like a cell while following the lesson and simulator.

**Architecture:** `parts.ts` builds the shapes (membrane, channel, pump, axon) and knows how to pose each one; `stage.ts` turns lesson phase or simulator gates into one channel state and drives the parts.

**Tech Stack:** TypeScript, Three.js, vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-neuron-stage-2-design.md`

## Global Constraints

- No new dependencies or downloaded models.
- `setPhase`, `setMode`, `setMyelin`, `showGates`, `exitFree`, `getVoltageMv`, `getBounds` keep their meaning.
- Pump at x = −0.56, Na⁺ channel at 0.08, K⁺ channel at 0.74. Legend colours kept.
- Fewer lipids at 768 px or narrower; no jostling or pump cycle with reduced motion.
- Colours must survive `tuneForDarkStage` (lightness under 0.6, or saturated and under 0.75).
- Commit on `feat/neuron-stage-2`. Do not merge or push without asking.

## Review Focus

- Sandbox or lesson slider scrubbed backwards: gates and plug follow, no stuck ions.
- Leaving free play: lesson phase drives the gates again.
- Channels removed (0%): shut, nothing passes, even at a large stimulus.
- Myelin toggled while the axon view is hidden, then shown.
- Switching labs repeatedly: geometries and materials released by `disposeObject3D`.

---

### Task 1: Channel state and parts

**Files:** create `src/chapters/biology/action-potentials/parts.ts`; modify `stage.ts`; test `src/__tests__/neuronStage.dom.test.ts`; update the removed-channel test in `reviewFixes.dom.test.ts`.

**Produces:** `stage.state: { naPore, naPlug, naPass, kPore, kPass }` (all 0..1); `stage.crowd: { naOut, naIn, kOut, kIn }` and `stage.transit: { na, k }` as mesh arrays.

- [ ] Failing tests: pore follows m and plug follows h (open pore with closed plug passes nothing); lesson phase 0 passes nothing, 0.3 passes sodium, 0.6 passes potassium with the sodium plug closed; removed channels stay shut; transit ions show only while passing; crowd counts and sides never change; `exitFree` returns control to the phase.
- [ ] Implement parts and stage.
- [ ] Tests, typecheck, build pass; commit.

### Task 2: Look at it

- [ ] Screenshots of lessons 1–4 and free play at 1280 and 375 px; fix what hides, clips or glares; commit.
- [ ] Show the user before merging.

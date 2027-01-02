# New Look, Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A dark, deep 3D stage and a home page that opens on a live 3D scene.

**Architecture:** Change the shared stage (`src/kit/stageStudio.ts`), the renderer and the camera rig once for all 27 labs; move the single canvas into the home hero instead of adding a second renderer; put on-stage styling in one new stylesheet.

**Tech Stack:** TypeScript, Vite, Three.js (post-processing from `three/examples/jsm`), vitest with happy-dom.

**Spec:** `docs/superpowers/specs/2027-01-02-new-look-stage-1-design.md`

## Global Constraints

- No new dependencies. No `@types/node`.
- Backdrop `#14304a` to `#081220`; on-stage text `#e6f1f7`; text contrast at least 4.5:1.
- Glow off at widths of 768 px or less. Camera drift off with reduced motion and once someone drags or zooms.
- Keep fonts, subject colours, navigation. No lesson text, route or MCP changes.
- Commit per task on `feat/new-look`. Do not merge or push without asking.
- Verify: `npm run typecheck && npm test && npm run build`.

## Review Focus

- WebGL unavailable: home must still show readable text and buttons (hero stays dark, no canvas).
- Leaving home for a lesson and coming back: the canvas returns to full screen, then to the hero.
- 375 px: the model is centred above the text, page scroll works over the hero.
- Switching labs: no leaked backdrop textures.
- Labs with thin dark lines or glass become invisible on navy (checked by screenshot after approval).

---

### Task 1: Dark shared stage

**Files:** `src/kit/stageStudio.ts`, the 14 `stage.ts` files passing `background`, `src/main.ts` (accent and clear colour), test `src/__tests__/newLook.dom.test.ts`.

**Produces:** `STAGE_BG_EDGE = '#081220'`, `setStageAccent(scene: THREE.Scene, color: string): void`.

- [ ] Failing tests: scene background is a texture; fog colour is dark (r+g+b < 0.3 linear); no `RingGeometry` in the group; `setStageAccent(scene, '#ef4444')` recolours the light named `SubjectRim`.
- [ ] Implement: radial `DataTexture` backdrop (sRGB, so not tone mapped), fog, named rim light, faint floor, no rings; drop the `background` option; main calls `setStageAccent` after mounting a chapter.
- [ ] Tests pass; commit.

### Task 2: Glow

**Files:** create `src/kit/glow.ts`; `src/main.ts`; same test file.

**Produces:** `glowAllowed(width: number): boolean`, `createGlow(renderer, scene, camera): { render(): void; setSize(w, h): void }`.

- [ ] Failing test: `glowAllowed(768) === false`, `glowAllowed(1280) === true`.
- [ ] Implement with `EffectComposer` (multisampled half-float target), `RenderPass`, `UnrealBloomPass` (high threshold), `OutputPass`; main renders through it when allowed.
- [ ] Tests pass; commit.

### Task 3: Camera drift

**Files:** `src/core/cameraRig.ts`, `src/main.ts`; same test file.

**Produces:** `CameraRig.drift: boolean`, `CameraRig.centred: boolean` (ignore a shot's side margins).

- [ ] Failing tests: with `drift` the camera moves over 2 s of `update`; without it, it does not; after `addOrbit` it stops drifting; with `centred`, a shot with `margin.l 0.52` puts the target at screen centre.
- [ ] Implement; main sets `drift` from `prefers-reduced-motion`. Easing between shots and pointer sway already exist.
- [ ] Tests pass; commit.

### Task 4: Dark glass on stage, and the neuron scene

**Files:** create `src/styles/stage-dark.css`; import in `src/main.ts`; `src/chapters/biology/action-potentials/stage.ts`.

- [ ] Restyle `#hud`, `#labels3d`, `#sandboxHud` and their graphs, legend and captions.
- [ ] Neuron: bluer membrane, stronger emissive ions and channels so they glow.
- [ ] Screenshot lesson and free play at 1280 and 375; fix anything unreadable; commit.

### Task 5: Home hero with the live scene

**Files:** create `src/ui/stageHost.ts`; `index.html`; `src/main.ts`; `src/style.css`; same test file.

**Produces:** `watchStageHost(onChange: (hosted: boolean) => void): void`, moving `#stage` into `#homeStageSlot` while home is showing and back to its original place otherwise.

- [ ] Failing tests: home showing moves `#stage` into the slot; `#landing.done`, `is-map-mode` or leaving `is-home` puts it back.
- [ ] Implement; dark hero band, copy left and model right; stacked on narrow screens with `rig.centred`; `#panel.is-home` opaque; clearer type and spacing on the home sections.
- [ ] Screenshot home at 1280 and 375; full verify; commit.

### Checkpoint

- [ ] Show the neuron scene and home page. Wait for approval before the other screens.

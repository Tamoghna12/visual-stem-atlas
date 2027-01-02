// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { NeuronStage } from '../chapters/biology/action-potentials/stage';
import { createNeuronFreePlay } from '../chapters/biology/action-potentials/freePlay';
import { createMatrixFreePlay } from '../chapters/maths/eigenvalues/freePlay';
import { EigenStage } from '../chapters/maths/eigenvalues/stage';
import { MATHS_EPISODES } from '../chapters/maths/vectors-transforms/episodes';
import { EmStage } from '../chapters/physics/em-induction/stage';
import { THERMO_EPISODES } from '../chapters/physics/thermodynamics-entropy/episodes';

vi.mock('../kit/stageStudio', async () => {
  const { Group } = await import('three');
  return { ensureStudioEnvironment: () => new Group() };
});

const input = (root: Element, key: string, value: number) => {
  const el = root.querySelector<HTMLInputElement>(`input[data-key="${key}"]`)!;
  el.value = String(value);
  el.dispatchEvent(new Event('input'));
};

/** Run an episode up to its experiment against a recording stand-in for the chapter context. */
async function lab(episode: any) {
  const stage = new Proxy({} as any, { get: (t, k) => (t[k] ??= vi.fn()) });
  let spec: any;
  const showGraph = vi.fn();
  const audio = new Proxy({} as any, { get: (t, k) => (t[k] ??= vi.fn()) });
  const c = new Proxy({ stage, audio, showGraph, experiment: (s: any) => ((spec = s), new Promise(() => {})) } as any, {
    get: (t, k) => (k === 'then' ? undefined : (t[k] ??= vi.fn(async () => {}))),
  });
  void episode.run(c);
  await vi.waitFor(() => expect(spec).toBeDefined());
  const slide = (id: string, v: number) => spec.sliders.find((s: any) => s.id === id).onChange(v);
  return { slide, showGraph, stage };
}

describe('review fixes', () => {
  it('keeps a removed channel shut and its ions still', () => {
    const stage = new (NeuronStage as any)({ add() {} }, {}) as any;
    stage.showGates({ t: 0, v: 0, m: 1, h: 1, n: 1 }, 0, 0);
    stage.update(0.4);
    expect(stage.naLeftDoor.position.x).toBeCloseTo(0.02);
    expect(stage.kLeftDoor.position.x).toBeCloseTo(0.68);
    expect(stage.naTravel + stage.kTravel).toBe(0);
  });

  it('counts no spike without sodium channels, however strong the stimulus', () => {
    const root = document.createElement('div');
    createNeuronFreePlay({ showGates: vi.fn(), exitFree: vi.fn() }).mount(root, { initial: { amp: 50, dur: 5, na: 0, k: 0 } });
    expect(root.querySelector('.fp-result')!.textContent).toContain('0 spikes');
  });

  it('draws the axes of A, not of its power, and keeps the note true for the picture', () => {
    const root = document.createElement('div');
    const stage = { showFree: vi.fn(), exitFree: vi.fn() };
    createMatrixFreePlay(stage).mount(root, { initial: { a: 0, b: -1, c: 1, d: 0, n: 2 } });
    expect(root.textContent).toContain('A applied once');
    expect(root.textContent).toContain('A^2 only scales, so every arrow stays on its own line');
    expect(stage.showFree.mock.lastCall![2]).toEqual([]);
    input(root, 'a', 0.1);
    input(root, 'b', 0.1);
    input(root, 'c', 0);
    input(root, 'd', 0);
    input(root, 'n', 5);
    const axes = stage.showFree.mock.lastCall![2] as [number, number][];
    expect(axes).toHaveLength(2);
    expect(axes[0][1]).toBeCloseTo(0);
    expect(axes[1][0]).toBeCloseTo(-axes[1][1]);
  });

  it('shows the given axes on the real stage and locks a vector that is sent to zero', () => {
    const stage = new (EigenStage as any)({ add() {} }, {}) as any;
    stage.showFree({ a: 1, b: 1, c: 1, d: 1 }, 135, [[0, 1]]);
    expect(stage.eigenAxis1.visible).toBe(true);
    expect(stage.eigenAxis1.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(stage.eigenAxis2.visible).toBe(false);
    expect(stage.freeLocked).toBe(true);
  });

  it('shifts the magnetic wave by the chosen phase offset', () => {
    const stage = new (EmStage as any)({ add() {} }, {}) as any;
    stage.setMode('wave');
    stage.update(0);
    const gap = () => Math.max(...stage.eBars.map((e: any, i: number) => Math.abs(e.scale.y - stage.bBars[i].scale.y)));
    expect(gap()).toBeCloseTo(0);
    stage.setWavePhase(90);
    stage.update(0);
    expect(gap()).toBeGreaterThan(0.3);
  });

  it('wires the phase slider to the wave', async () => {
    const { slide, stage } = await lab(
      (await import('../chapters/physics/em-induction/episodes')).EM_EPISODES[3],
    );
    slide('phaseOffset', 45);
    expect(stage.setWavePhase).toHaveBeenLastCalledWith(45);
  });

  it('draws the engine loop from both sliders', async () => {
    const { slide, showGraph } = await lab(THERMO_EPISODES[1]);
    const marker = () => showGraph.mock.lastCall![0].marker;
    slide('heat', 100);
    const hot = marker().y;
    slide('comp', 40);
    expect(marker().y).toBe(hot);
  });

  it('places the basis point from both weights', async () => {
    const { slide, stage } = await lab(MATHS_EPISODES.find((e) => e.id === 'basis'));
    slide('a', 1);
    slide('b', 4);
    expect(stage.setVectorCoords).toHaveBeenLastCalledWith(1, 4, true);
  });
});

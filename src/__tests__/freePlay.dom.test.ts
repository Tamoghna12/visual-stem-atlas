// @vitest-environment happy-dom
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNeuronFreePlay } from '../chapters/biology/action-potentials/freePlay';
import { createMatrixFreePlay } from '../chapters/maths/eigenvalues/freePlay';
import type { ChapterModule } from '../chapters/types';
import { parseRoute, serializeRoute } from '../core/router';
import { SandboxHudController } from '../ui/sandboxView';

const stage = () => ({ showFree: vi.fn(), exitFree: vi.fn() });
const text = (el: Element) => el.textContent ?? '';

describe('free-play route', () => {
  it('reads ep=free in both sandbox URL forms and writes it back', () => {
    for (const url of ['https://x.test/?sandbox=1&model=eigenvalues&ep=free&params=a:-1.5', 'https://x.test/?ep=free&params=a:-1.5#/sandbox/eigenvalues']) {
      const route = parseRoute(url);
      if (route.mode !== 'sandbox') throw new Error(route.mode);
      expect(route.freePlay).toBe(true);
      expect(route.params?.a).toBe(-1.5);
      expect(route.episodeIndex).toBeUndefined();
      expect(serializeRoute(route)).toContain('ep=free');
    }
  });
});

describe('matrix free play', () => {
  const panel = () => document.createElement('div');

  it('clamps out-of-range link values', () => {
    const handle = createMatrixFreePlay(stage()).mount(panel(), { initial: { a: 99, b: -99, n: 40, angle: NaN } });
    expect(handle.params()).toMatchObject({ a: 2, b: -2, n: 5, angle: 30 });
  });

  it('applies a preset and explains a rotation', () => {
    const root = panel();
    const s = stage();
    const handle = createMatrixFreePlay(s).mount(root, {});
    root.querySelector<HTMLButtonElement>('[data-preset="rotation"]')!.click();
    expect(handle.params()).toMatchObject({ a: 0, b: -1, c: 1, d: 0 });
    expect(text(root)).toContain('±1i');
    expect(text(root)).toContain('No real eigenvector');
    expect(s.showFree).toHaveBeenLastCalledWith({ a: 0, b: -1, c: 1, d: 0 }, 30, []);
  });

  it('stays finite at the largest settings, and gives the stage the raised matrix', () => {
    const root = panel();
    const s = stage();
    createMatrixFreePlay(s).mount(root, { initial: { a: 2, b: 2, c: 2, d: 2, n: 5 } });
    expect(text(root)).not.toMatch(/NaN|Infinity/);
    expect(s.showFree.mock.lastCall![0]).toEqual({ a: 512, b: 512, c: 512, d: 512 });
  });

  it('restores the stage on dispose', () => {
    const s = stage();
    createMatrixFreePlay(s).mount(panel(), {}).dispose();
    expect(s.exitFree).toHaveBeenCalled();
  });

  it('turns a drag on the plane into a vector angle', () => {
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(0, 5, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const canvas = document.createElement('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    const handle = createMatrixFreePlay(stage()).mount(panel(), { canvas, camera });
    const at = (type: string, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1 }));
    at('pointerdown', 180, 100);
    expect(handle.params().angle).toBe(0);
    at('pointermove', 100, 20);
    expect(handle.params().angle).toBe(90);
    at('pointerup', 100, 20);
    at('pointermove', 20, 100);
    expect(handle.params().angle).toBe(90);
    handle.dispose();
    at('pointerdown', 20, 100);
    expect(handle.params().angle).toBe(90);
    expect(canvas.style.touchAction).toBe('');
  });
});

describe('sandbox Free play tab', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="sandboxHud"><button id="sandboxBackBtn"></button><span id="sandboxTitle"></span><div id="sandboxCard"></div></div>';
  });
  const chapter = { id: 'eigenvalues', subject: 'maths', title: 'T', episodes: [{ id: 'e1', number: 1, title: 'e1', subtitle: '', run: async () => {} }] } as unknown as ChapterModule<any>;
  const rig = { shot: () => {}, cam: new THREE.PerspectiveCamera() } as any;
  const fake = () => {
    const dispose = vi.fn();
    const mount = vi.fn(() => ({ params: () => ({ a: 1 }), dispose }));
    return { mount, dispose };
  };
  const tab = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('.sbx-mode-pill')].find((b) => b.textContent === label)!;

  it('opens from the route and is torn down by an episode tab or by leaving', async () => {
    const free = fake();
    const hud = new SandboxHudController();
    hud.show(chapter, undefined, {}, rig, 0, { a: 1 }, undefined, free, true);
    await vi.waitFor(() => expect(free.mount).toHaveBeenCalledTimes(1));
    tab('Ep 1').click();
    await vi.waitFor(() => expect(free.dispose).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(tab('Free play')).toBeTruthy());
    tab('Free play').click();
    await vi.waitFor(() => expect(free.mount).toHaveBeenCalledTimes(2));
    hud.hide();
    expect(free.dispose).toHaveBeenCalledTimes(2);
  });

  it('shows no tab for a chapter without free play', async () => {
    new SandboxHudController().show(chapter, undefined, {}, rig, 0, undefined, undefined, undefined, true);
    await vi.waitFor(() => expect(tab('Ep 1')).toBeTruthy());
    expect(tab('Free play')).toBeUndefined();
  });
});

describe('neuron free play', () => {
  const stage = () => ({ showGates: vi.fn(), exitFree: vi.fn() });
  const set = (root: Element, key: string, value: number) => {
    const input = root.querySelector<HTMLInputElement>(`input[data-key="${key}"]`)!;
    input.value = String(value);
    input.dispatchEvent(new Event('input'));
  };

  it('clamps out-of-range link values', () => {
    const handle = createNeuronFreePlay(stage()).mount(document.createElement('div'), { initial: { amp: -5, na: 999 } });
    expect(handle.params()).toMatchObject({ amp: 0, na: 150, dur: 1, gap: 0, k: 100 });
  });

  it('reports spikes from the model and explains the resting voltage', () => {
    const root = document.createElement('div');
    createNeuronFreePlay(stage()).mount(root, {});
    expect(text(root)).toContain('1 spike');
    expect(text(root)).toContain('This model is fitted to a squid giant axon and rests near −65 mV. The lessons use −70 mV, a typical figure for mammalian neurons. Cell types differ, so the constants are left as published.');
    set(root, 'na', 0);
    expect(text(root)).toContain('0 spikes');
  });

  it('drives the channels from the computed gates at the scrubbed time', () => {
    const root = document.body.appendChild(document.createElement('div')); // checkboxes fire change only when attached
    const s = stage();
    createNeuronFreePlay(s).mount(root, {});
    expect(s.showGates.mock.lastCall![0].t).toBe(0);
    set(root, 'time', 7);
    expect(s.showGates.mock.lastCall![0].t).toBeCloseTo(7);
    expect(root.querySelector('.fp-gates .graph-title')).toBeNull();
    root.querySelector<HTMLInputElement>('input[data-gates]')!.click();
    expect(root.querySelector('.fp-gates .graph-title')?.textContent).toBe('Gates m, h, n');
  });

  it('stops playing and restores the stage on dispose', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const root = document.createElement('div');
    const s = stage();
    const handle = createNeuronFreePlay(s).mount(root, {});
    root.querySelector<HTMLButtonElement>('[data-play]')!.click();
    handle.dispose();
    expect(cancel).toHaveBeenCalled();
    expect(s.exitFree).toHaveBeenCalled();
    cancel.mockRestore();
  });
});

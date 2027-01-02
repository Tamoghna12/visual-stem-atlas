import * as THREE from 'three';
import type { FreePlay } from '../../../sim/freePlay';
import { applyMat, det, eigen, matPow, PRESETS, trace, type Eigen, type Mat2, type Vec2 } from '../../../sim/matrix';
import type { EigenStage } from './stage';

type Key = 'a' | 'b' | 'c' | 'd' | 'angle' | 'n';

const SPEC: Record<Key, { label: string; min: number; max: number; step: number; value: number }> = {
  a: { label: 'a (top left)', min: -2, max: 2, step: 0.1, value: PRESETS.stretch.a },
  b: { label: 'b (top right)', min: -2, max: 2, step: 0.1, value: PRESETS.stretch.b },
  c: { label: 'c (bottom left)', min: -2, max: 2, step: 0.1, value: PRESETS.stretch.c },
  d: { label: 'd (bottom right)', min: -2, max: 2, step: 0.1, value: PRESETS.stretch.d },
  angle: { label: 'Angle of v (degrees)', min: 0, max: 360, step: 1, value: 30 },
  n: { label: 'Times applied (n)', min: 1, max: 5, step: 1, value: 1 },
};
const KEYS = Object.keys(SPEC) as Key[];

const num = (x: number) => String(Number(x.toFixed(2)) || 0);
const pair = ([x, y]: Vec2) => `(${num(x)}, ${num(y)})`;

/** The directions that stay on their own lines. */
const axesOf = (e: Eigen): Vec2[] => (e.kind === 'real' ? [...e.vectors] : e.kind === 'defective' ? [e.vector] : []);

/** True when `m` only scales, compared with its own size so that tiny matrices are not lumped together. */
const onlyScales = ({ a, b, c, d }: Mat2) => {
  const size = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  return Math.max(Math.abs(b), Math.abs(c), Math.abs(a - d)) <= 1e-9 * size;
};

function describe(e: Eigen): { values: string; note: string } {
  switch (e.kind) {
    case 'real':
      return {
        values: `${num(e.values[0])} along ${pair(e.vectors[0])}; ${num(e.values[1])} along ${pair(e.vectors[1])}`,
        note: 'Two directions stay on their own lines.',
      };
    case 'defective':
      return { values: `${num(e.value)} along ${pair(e.vector)}`, note: 'Only one direction stays on its line.' };
    case 'all':
      return { values: num(e.value), note: 'Every direction is an eigenvector: all arrows stay on their lines.' };
    case 'complex':
      return {
        values: `${num(e.re) === '0' ? '' : `${num(e.re)} `}±${num(e.im)}i`,
        note: 'No real eigenvector: every arrow is turned off its own line.',
      };
  }
}

export function createMatrixFreePlay(stage: Pick<EigenStage, 'showFree' | 'exitFree'>): FreePlay {
  return {
    view: { dir: [0, 1, 0.35], down: [0, 0, 1], halfWidth: 1.8, halfHeight: 1.8 },
    mount(panel, { initial, canvas, camera }) {
      const state = {} as Record<Key, number>;
      for (const key of KEYS) {
        const { min, max, value } = SPEC[key];
        const given = initial?.[key];
        state[key] = typeof given === 'number' && Number.isFinite(given) ? Math.max(min, Math.min(max, given)) : value;
      }

      const slider = (key: Key) => {
        const s = SPEC[key];
        return `<label class="da-sim-box sbx-slider-row"><div class="da-sim-top"><span>${s.label}</span><output data-out="${key}"></output></div>
          <input type="range" data-key="${key}" min="${s.min}" max="${s.max}" step="${s.step}" aria-label="${s.label}" /></label>`;
      };
      panel.innerHTML = `
        <div class="fp-presets" role="group" aria-label="Preset matrices">
          ${Object.keys(PRESETS).map((p) => `<button type="button" class="sbx-mode-pill" data-preset="${p}">${p[0].toUpperCase()}${p.slice(1)}</button>`).join('')}
        </div>
        <div class="fp-matrix">${(['a', 'b', 'c', 'd'] as Key[]).map(slider).join('')}</div>
        ${slider('angle')}${slider('n')}
        <dl class="fp-readout" aria-live="polite"></dl>
        <p class="fp-hint">Drag on the picture to turn v.</p>`;
      const inputs = [...panel.querySelectorAll<HTMLInputElement>('input[data-key]')];
      const readout = panel.querySelector('.fp-readout')!;

      const update = () => {
        for (const input of inputs) {
          const key = input.dataset.key as Key;
          input.value = String(state[key]);
          panel.querySelector(`[data-out="${key}"]`)!.textContent = num(state[key]);
        }
        const base: Mat2 = { a: state.a, b: state.b, c: state.c, d: state.d };
        const shown = matPow(base, state.n);
        const ofA = eigen(base);
        // A and its powers share these directions, and A's are the ones free of rounding error.
        stage.showFree(shown, state.angle, axesOf(ofA));

        const rad = (state.angle * Math.PI) / 180;
        const out = applyMat(shown, [Math.cos(rad), Math.sin(rad)]);
        const power = state.n > 1 ? `A^${state.n}` : 'A';
        const { values, note } = describe(ofA);
        const once = state.n > 1 ? 'A applied once: ' : '';
        const collapsed =
          state.n > 1 && ofA.kind !== 'all' && onlyScales(shown)
            ? ` ${power} only scales, so every arrow stays on its own line.`
            : '';
        const flat = Math.abs(det(base)) < 1e-9 ? ' The determinant is 0, so the plane is flattened and this cannot be undone.' : '';
        const rows = [
          [`${power}v`, `${pair(out)}, length ${num(Math.hypot(...out))}`],
          ['Determinant of A', num(det(base))],
          ['Trace of A', num(trace(base))],
          ['Eigenvalues of A', values],
        ];
        readout.innerHTML =
          rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + `<p>${once}${note}${flat}${collapsed}</p>`;
      };

      for (const input of inputs) {
        input.addEventListener('input', () => {
          state[input.dataset.key as Key] = Number(input.value);
          update();
        });
      }
      panel.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((button) => {
        button.addEventListener('click', () => {
          Object.assign(state, PRESETS[button.dataset.preset as keyof typeof PRESETS]);
          update();
        });
      });

      // Drag on the 3D plane: the pointer ray's hit on y = 0 gives the angle of v.
      const ray = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      let dragging = false;
      const turnTo = (e: PointerEvent) => {
        if (!canvas || !camera) return;
        const box = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          -((e.clientY - box.top) / box.height) * 2 + 1,
        );
        ray.setFromCamera(ndc, camera);
        if (!ray.ray.intersectPlane(plane, hit)) return;
        state.angle = (Math.round((Math.atan2(-hit.z, hit.x) * 180) / Math.PI) + 360) % 360;
        update();
      };
      const down = (e: PointerEvent) => {
        dragging = true;
        canvas?.setPointerCapture?.(e.pointerId);
        turnTo(e);
      };
      const move = (e: PointerEvent) => {
        if (dragging) turnTo(e);
      };
      const up = () => {
        dragging = false;
      };
      const listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const;
      for (const [type, fn] of listeners) canvas?.addEventListener(type, fn);
      const touchAction = canvas?.style.touchAction ?? '';
      if (canvas) canvas.style.touchAction = 'none';

      update();

      return {
        params: () => ({ ...state }),
        dispose() {
          for (const [type, fn] of listeners) canvas?.removeEventListener(type, fn);
          if (canvas) canvas.style.touchAction = touchAction;
          stage.exitFree();
        },
      };
    },
  };
}

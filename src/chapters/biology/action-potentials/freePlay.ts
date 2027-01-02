import { GraphOverlay } from '../../../kit/graphOverlay';
import type { FreePlay } from '../../../sim/freePlay';
import { simulate, spikeCount, type HHSample } from '../../../sim/hodgkinHuxley';
import type { NeuronStage } from './stage';

type Key = 'amp' | 'dur' | 'gap' | 'na' | 'k';

const SPEC: Record<Key, { label: string; min: number; max: number; step: number; value: number; unit: string }> = {
  amp: { label: 'Stimulus strength', min: 0, max: 50, step: 1, value: 20, unit: ' µA/cm²' },
  dur: { label: 'Stimulus length', min: 0.1, max: 5, step: 0.1, value: 1, unit: ' ms' },
  gap: { label: 'Second pulse after (0 = none)', min: 0, max: 30, step: 0.5, value: 0, unit: ' ms' },
  na: { label: 'Sodium channels available', min: 0, max: 150, step: 5, value: 100, unit: '%' },
  k: { label: 'Potassium channels available', min: 0, max: 150, step: 5, value: 100, unit: '%' },
};
const KEYS = Object.keys(SPEC) as Key[];

const END_MS = 50;
const PLAY_MS_PER_SECOND = 10;

const NOTE =
  'This model is fitted to a squid giant axon and rests near −65 mV. The lessons use −70 mV, a typical figure for mammalian neurons. Cell types differ, so the constants are left as published.';

export function createNeuronFreePlay(stage: Pick<NeuronStage, 'showGates' | 'exitFree'>): FreePlay {
  return {
    view: { dir: [0, 0.2, 0.98], down: [0, -1, 0], halfWidth: 1.35, halfHeight: 0.75 },
    mount(panel, { initial }) {
      const state = {} as Record<Key, number>;
      for (const key of KEYS) {
        const { min, max, value } = SPEC[key];
        const given = initial?.[key];
        state[key] = typeof given === 'number' && Number.isFinite(given) ? Math.max(min, Math.min(max, given)) : value;
      }

      panel.innerHTML = `
        ${KEYS.map((key) => {
          const s = SPEC[key];
          return `<label class="da-sim-box sbx-slider-row"><div class="da-sim-top"><span>${s.label}</span><output data-out="${key}"></output></div>
            <input type="range" data-key="${key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${state[key]}" aria-label="${s.label}" /></label>`;
        }).join('')}
        <p class="fp-result" aria-live="polite"></p>
        <div class="fp-time">
          <button type="button" class="sbx-mode-pill" data-play>Play</button>
          <input type="range" data-key="time" min="0" max="${END_MS}" step="0.1" value="0" aria-label="Time in milliseconds" />
          <output data-out="time"></output>
        </div>
        <div class="sbx-graph fp-volts"></div>
        <label class="fp-check"><input type="checkbox" data-gates /> Show the gates</label>
        <div class="sbx-graph fp-gates" hidden></div>
        <p class="fp-hint">${NOTE}</p>`;

      const input = (key: string) => panel.querySelector<HTMLInputElement>(`input[data-key="${key}"]`)!;
      const out = (key: string) => panel.querySelector(`[data-out="${key}"]`)!;
      const voltsGraph = new GraphOverlay(panel.querySelector<HTMLElement>('.fp-volts')!);
      const gatesBox = panel.querySelector<HTMLElement>('.fp-gates')!;
      let gatesGraph: GraphOverlay | null = null;
      const play = panel.querySelector<HTMLButtonElement>('[data-play]')!;

      let samples: HHSample[] = [];
      let time = 0;
      let frame = 0;
      let last: number | null = null;

      const showTime = () => {
        const now = samples[Math.min(samples.length - 1, Math.round(time * 10))];
        input('time').value = String(time);
        out('time').textContent = `${time.toFixed(1)} ms`;
        stage.showGates(now, state.na, state.k);

        const volts = samples.map((s): [number, number] => [s.t, s.v]);
        voltsGraph.render({
          title: 'Membrane voltage',
          xLabel: 'Time (ms)',
          yLabel: 'mV',
          xRange: [0, END_MS],
          yRange: [Math.min(-90, ...samples.map((s) => s.v)), Math.max(60, ...samples.map((s) => s.v))],
          series: [{ points: volts, color: '#14b8a6' }],
          marker: { x: now.t, y: now.v, label: `${Math.round(now.v)} mV`, color: '#f59e0b' },
        });
        if (!gatesBox.hidden) {
          gatesGraph ??= new GraphOverlay(gatesBox);
          const line = (key: 'm' | 'h' | 'n', color: string) => ({ points: samples.map((s): [number, number] => [s.t, s[key]]), color });
          gatesGraph.render({
            title: 'Gates m, h, n',
            xLabel: 'Time (ms)',
            yLabel: 'open fraction',
            xRange: [0, END_MS],
            yRange: [0, 1],
            series: [line('m', '#f59e0b'), line('h', '#ef4444'), line('n', '#6366f1')],
          });
          gatesBox.querySelector('.graph-meta')!.textContent = 'm amber, h red, n indigo';
        }
      };

      const run = () => {
        for (const key of KEYS) out(key).textContent = `${Number(state[key].toFixed(1))}${SPEC[key].unit}`;
        samples = simulate({ amp: state.amp, durationMs: state.dur, gapMs: state.gap, naPct: state.na, kPct: state.k });
        // With no sodium channels a strong pulse can still charge the membrane past 0 mV; that is not a spike.
        const spikes = state.na === 0 ? 0 : spikeCount(samples);
        const peak = Math.round(Math.max(...samples.map((s) => s.v)));
        panel.querySelector('.fp-result')!.textContent = `${spikes} spike${spikes === 1 ? '' : 's'}. Highest voltage ${peak} mV.`;
        showTime();
      };

      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        last = null;
        play.textContent = 'Play';
      };
      const tick = (stamp: number) => {
        time = Math.min(END_MS, time + (last === null ? 0 : ((stamp - last) / 1000) * PLAY_MS_PER_SECOND));
        last = stamp;
        showTime();
        if (time >= END_MS) stop();
        else frame = requestAnimationFrame(tick);
      };

      for (const key of KEYS) {
        input(key).addEventListener('input', () => {
          state[key] = Number(input(key).value);
          run();
        });
      }
      input('time').addEventListener('input', () => {
        stop();
        time = Number(input('time').value);
        showTime();
      });
      play.addEventListener('click', () => {
        if (frame) return stop();
        if (time >= END_MS) time = 0;
        play.textContent = 'Pause';
        frame = requestAnimationFrame(tick);
      });
      panel.querySelector<HTMLInputElement>('input[data-gates]')!.addEventListener('change', (e) => {
        gatesBox.hidden = !(e.target as HTMLInputElement).checked;
        showTime();
      });

      run();

      return {
        params: () => ({ ...state }),
        dispose() {
          stop();
          stage.exitFree();
        },
      };
    },
  };
}

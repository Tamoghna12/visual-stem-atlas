/**
 * Hodgkin–Huxley membrane model with the standard squid giant axon constants. Pure, no DOM.
 * V in mV, t in ms, conductances in mS/cm², current in µA/cm².
 */
export interface HHInput {
  amp: number;
  durationMs: number;
  gapMs: number; // onset of a second pulse after the first; 0 = no second pulse
  naPct: number;
  kPct: number;
}

export interface HHSample {
  t: number;
  v: number;
  m: number;
  h: number;
  n: number;
}

const C = 1;
const G_NA = 120;
const G_K = 36;
const G_L = 0.3;
const E_NA = 50;
const E_K = -77;
const E_L = -54.4;
const REST = -65;
const ONSET_MS = 5;

/** x / (1 − e^(−x/10)), taking the limit at x = 0. */
const ramp = (x: number) => (Math.abs(x) < 1e-7 ? 10 : x / (1 - Math.exp(-x / 10)));

function rates(v: number) {
  return {
    am: 0.1 * ramp(v + 40),
    bm: 4 * Math.exp(-(v + 65) / 18),
    ah: 0.07 * Math.exp(-(v + 65) / 20),
    bh: 1 / (1 + Math.exp(-(v + 35) / 10)),
    an: 0.01 * ramp(v + 55),
    bn: 0.125 * Math.exp(-(v + 65) / 80),
  };
}

export function simulate(input: HHInput, tEndMs = 50, dtMs = 0.01): HHSample[] {
  const r0 = rates(REST);
  let v = REST;
  let m = r0.am / (r0.am + r0.bm);
  let h = r0.ah / (r0.ah + r0.bh);
  let n = r0.an / (r0.an + r0.bn);

  const gNa = (G_NA * input.naPct) / 100;
  const gK = (G_K * input.kPct) / 100;
  const steps = Math.round(tEndMs / dtMs);
  const every = Math.max(1, Math.round(0.1 / dtMs));
  // Compare in whole steps so a pulse lasts exactly as long as asked, free of float drift.
  const onset = Math.round(ONSET_MS / dtMs);
  const length = Math.round(input.durationMs / dtMs);
  const second = input.gapMs > 0 ? onset + Math.round(input.gapMs / dtMs) : null;
  const during = (i: number, start: number) => i >= start && i < start + length;

  const out: HHSample[] = [];
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) out.push({ t: i * dtMs, v, m, h, n });
    const current = during(i, onset) || (second !== null && during(i, second)) ? input.amp : 0;
    const r = rates(v);
    const dv = (current - gNa * m ** 3 * h * (v - E_NA) - gK * n ** 4 * (v - E_K) - G_L * (v - E_L)) / C;
    v += dtMs * dv;
    m += dtMs * (r.am * (1 - m) - r.bm * m);
    h += dtMs * (r.ah * (1 - h) - r.bh * h);
    n += dtMs * (r.an * (1 - n) - r.bn * n);
  }
  return out;
}

/** Upward crossings of 0 mV. */
export function spikeCount(samples: HHSample[]): number {
  return samples.reduce((count, s, i) => (i > 0 && samples[i - 1].v < 0 && s.v >= 0 ? count + 1 : count), 0);
}

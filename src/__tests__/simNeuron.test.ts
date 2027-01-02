import { describe, expect, it } from 'vitest';
import { simulate, spikeCount, type HHInput } from '../sim/hodgkinHuxley';

const run = (over: Partial<HHInput> = {}) =>
  simulate({ amp: 20, durationMs: 1, gapMs: 0, naPct: 100, kPct: 100, ...over });
const peak = (s: ReturnType<typeof run>) => Math.max(...s.map((p) => p.v));

describe('Hodgkin-Huxley model', () => {
  it('stays at rest with no stimulus', () => {
    for (const p of run({ amp: 0 })) expect(Math.abs(p.v + 65)).toBeLessThan(0.5);
  });
  it('returns samples every 0.1 ms over 50 ms', () => {
    const s = run();
    expect(s.length).toBe(501);
    expect(s[10].t).toBeCloseTo(1);
    expect(s[500].t).toBeCloseTo(50);
  });
  it('does not fire for a weak pulse', () => {
    const s = run({ amp: 2 });
    expect(peak(s)).toBeLessThan(-55);
    expect(spikeCount(s)).toBe(0);
  });
  it('fires one spike with an undershoot for a strong pulse', () => {
    const s = run();
    expect(spikeCount(s)).toBe(1);
    expect(peak(s)).toBeGreaterThan(38);
    expect(peak(s)).toBeLessThan(44);
    expect(Math.min(...s.map((p) => p.v))).toBeLessThan(-72);
  });
  it('cannot fire without sodium channels', () => {
    const s = run({ naPct: 0 });
    expect(spikeCount(s)).toBe(0);
    expect(peak(s)).toBeLessThan(-45);
  });
  it('is refractory to a second pulse soon after the first, but not later', () => {
    expect(spikeCount(run({ gapMs: 3 }))).toBe(1);
    expect(spikeCount(run({ gapMs: 25 }))).toBe(2);
  });
  it('stays finite at extreme inputs', () => {
    for (const p of run({ amp: 50, durationMs: 5, naPct: 150, kPct: 0 }))
      for (const x of [p.v, p.m, p.h, p.n]) expect(Number.isFinite(x)).toBe(true);
  });
});

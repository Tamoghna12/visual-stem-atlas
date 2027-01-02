import { describe, expect, it } from 'vitest';
import {
  dunnettCdf, dunnettQuantile, normalCdfExact, studentizedRangeCdf, studentizedRangeQuantile,
} from '../analysis/distributions';
import ref from './fixtures/statsReference';

describe('distributions', () => {
  it('normal CDF is accurate in the middle and the tail', () => {
    expect(normalCdfExact(1.959963984540054)).toBeCloseTo(0.975, 12);
    expect(normalCdfExact(-6) / 9.865876450376946e-10).toBeCloseTo(1, 6);
  });

  it('studentized range matches SciPy', () => {
    for (const { q, k, df, cdf } of ref.studentizedRange) {
      expect(Math.abs(studentizedRangeCdf(q, k, df) - cdf)).toBeLessThan(1e-6);
    }
  });

  it('studentized range quantile inverts the CDF', () => {
    const q = studentizedRangeQuantile(0.95, 3, 12);
    expect(studentizedRangeCdf(q, 3, 12)).toBeCloseTo(0.95, 5);
  });

  it('Dunnett p-values match SciPy', () => {
    for (const set of [ref.base, ref.unequal, ref.small]) {
      const [control, ...rest] = set.groups;
      const df = set.groups.reduce((s, g) => s + g.length - 1, 0);
      set.dunnett.t.forEach((t, i) => {
        const p = 1 - dunnettCdf(Math.abs(t), rest.map((g) => g.length), control.length, df);
        expect(Math.abs(p - set.dunnett.p[i])).toBeLessThan(3e-4);
      });
    }
  });

  it('Dunnett quantile inverts the CDF', () => {
    const c = dunnettQuantile(0.95, [5, 7], 4, 13);
    expect(dunnettCdf(c, [5, 7], 4, 13)).toBeCloseTo(0.95, 5);
  });
});

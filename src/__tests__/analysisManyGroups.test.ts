import { describe, expect, it } from 'vitest';
import { anova, kruskalWallis, welchAnova } from '../analysis/manyGroups';
import type { Group, Outcome, TestResult } from '../analysis/types';
import ref from './fixtures/statsReference';

const groups = (set: { groups: number[][] }): Group[] =>
  set.groups.map((values, i) => ({ name: 'abc'[i], values }));
const done = (o: Outcome): TestResult => {
  if (!o.ok) throw new Error(o.reason);
  return o.result;
};
const sets = [ref.base, ref.unequal, ref.small];

describe('three or more groups', () => {
  it('ANOVA and Tukey match SciPy', () => {
    for (const set of sets) {
      const r = done(anova(groups(set), 'tukey'));
      expect(r.statistic.value).toBeCloseTo(set.anova.F, 7);
      expect(r.p).toBeCloseTo(set.anova.p, 8);
      expect(r.effect!.value).toBeCloseTo(set.anova.eta2, 8);
      r.comparisons.forEach((c, i) => expect(Math.abs(c.p - set.tukey[i])).toBeLessThan(1e-5));
      for (const c of r.comparisons) expect(c.ci!.low).toBeLessThan(c.diff);
    }
  });

  it('Dunnett compares each group with the chosen control', () => {
    for (const set of sets) {
      const r = done(anova(groups(set), 'dunnett', 0));
      expect(r.comparisons.map((c) => c.a)).toEqual(['a', 'a']);
      r.comparisons.forEach((c, i) => expect(Math.abs(c.p - set.dunnett.p[i])).toBeLessThan(3e-4));
    }
    expect(done(anova(groups(ref.base), 'dunnett', 1)).comparisons.map((c) => c.b)).toEqual(['a', 'c']);
  });

  it('Welch ANOVA and Games-Howell match their formulas', () => {
    for (const set of sets) {
      const r = done(welchAnova(groups(set)));
      expect(r.statistic.value).toBeCloseTo(set.welchAnova.F, 7);
      expect(r.statistic.df[1]).toBeCloseTo(set.welchAnova.df2, 7);
      expect(r.p).toBeCloseTo(set.welchAnova.p, 8);
      r.comparisons.forEach((c, i) => expect(Math.abs(c.p - set.gamesHowell[i])).toBeLessThan(1e-5));
    }
  });

  it('Kruskal-Wallis and Dunn match', () => {
    for (const set of sets) {
      const r = done(kruskalWallis(groups(set)));
      expect(r.statistic.value).toBeCloseTo(set.kruskal.H, 7);
      expect(r.p).toBeCloseTo(set.kruskal.p, 8);
      r.comparisons.forEach((c, i) => expect(c.p).toBeCloseTo(set.dunn[i], 7));
    }
  });

  it('explains what it cannot compute and never returns NaN', () => {
    const two = groups(ref.base).slice(0, 2);
    const single: Group[] = [...two, { name: 'c', values: [1] }];
    const flat: Group[] = ['a', 'b', 'c'].map((name) => ({ name, values: [2, 2, 2] }));
    const oneFlat: Group[] = [...two, { name: 'c', values: [3, 3, 3] }];
    for (const run of [(g: Group[]) => anova(g, 'tukey'), welchAnova, kruskalWallis]) {
      for (const bad of [two, single, flat]) {
        const o = run(bad);
        expect(o.ok).toBe(false);
        expect((o as { reason: string }).reason.length).toBeGreaterThan(20);
      }
    }
    expect(welchAnova(oneFlat).ok).toBe(false);
    expect(JSON.stringify(anova(oneFlat, 'tukey'))).not.toContain('null,"p"');
    expect(done(anova(oneFlat, 'tukey')).comparisons.every((c) => Number.isFinite(c.p))).toBe(true);
  });
});

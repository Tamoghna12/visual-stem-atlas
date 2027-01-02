import { describe, expect, it } from 'vitest';
import { mannWhitney, pairedT, ranks, welchT, wilcoxonSignedRank } from '../analysis/twoGroups';
import type { Group, Outcome, TestResult } from '../analysis/types';
import ref from './fixtures/statsReference';

const g = (values: number[], name = 'g'): Group => ({ name, values });
const pair = (set: { groups: number[][] }) => [g(set.groups[0], 'a'), g(set.groups[1], 'b')] as const;
const done = (o: Outcome): TestResult => {
  if (!o.ok) throw new Error(o.reason);
  return o.result;
};
const why = (o: Outcome) => (o.ok ? '' : o.reason);

describe('two-group tests', () => {
  it('gives midranks to ties', () => {
    expect(ranks([10, 20, 20, 5])).toEqual([2, 3.5, 3.5, 1]);
  });

  it('Welch t matches SciPy, with the interval on b minus a', () => {
    for (const set of [ref.base, ref.unequal, ref.tied, ref.small]) {
      const r = done(welchT(...pair(set)));
      expect(r.statistic.value).toBeCloseTo(set.welch.t, 8);
      expect(r.statistic.df[0]).toBeCloseTo(set.welch.df, 8);
      expect(r.p).toBeCloseTo(set.welch.p, 8);
      expect(r.effect!.ci!.low).toBeCloseTo(set.welch.ci[0], 6);
      expect(r.effect!.ci!.high).toBeCloseTo(set.welch.ci[1], 6);
    }
  });

  it('paired t matches SciPy', () => {
    const r = done(pairedT(...pair(ref.base)));
    expect(r.statistic.value).toBeCloseTo(ref.base.pairedT.t, 8);
    expect(r.p).toBeCloseTo(ref.base.pairedT.p, 8);
    expect(r.effect!.value).toBeCloseTo(1.58, 8);
  });

  it('Mann-Whitney matches SciPy exactly and with ties', () => {
    for (const set of [ref.base, ref.unequal, ref.tied, ref.small]) {
      const r = done(mannWhitney(...pair(set)));
      expect(r.statistic.value).toBe(set.mannWhitney.U);
      expect(r.p).toBeCloseTo(set.mannWhitney.p, 7);
    }
    expect(done(mannWhitney(...pair(ref.tied))).notes.join(' ')).toContain('tied');
  });

  it('Wilcoxon matches SciPy exactly and with ties', () => {
    for (const set of [ref.paired, ref.base]) {
      const r = done(wilcoxonSignedRank(...pair(set)));
      expect(r.statistic.value).toBe(set.wilcoxon.W);
      expect(r.p).toBeCloseTo(set.wilcoxon.p, 7);
    }
    expect(done(wilcoxonSignedRank(...pair(ref.base))).notes.join(' ')).toContain('tied');
  });

  it('gives no 95% interval when 3 and 3 cannot support one', () => {
    expect(done(mannWhitney(...pair(ref.small))).effect!.ci).toBeNull();
    expect(done(mannWhitney(...pair(ref.base))).effect!.ci).not.toBeNull();
  });

  it('explains what it cannot compute', () => {
    expect(why(welchT(g([1]), g([2, 3])))).toContain('at least two');
    expect(why(welchT(g([2, 2, 2]), g([2, 2])))).toContain('identical');
    expect(why(mannWhitney(g([2, 2]), g([2, 2])))).toContain('identical');
    expect(why(pairedT(g([1, 2, 3]), g([1, 2])))).toContain('partner');
    expect(why(pairedT(g([1, 2, 3]), g([2, 3, 4])))).toContain('same amount');
    expect(why(wilcoxonSignedRank(g([1, 2]), g([1, 2])))).toContain('no change');
  });
});

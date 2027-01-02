import { describe, expect, it } from 'vitest';
import { runTest } from '../analysis/choose';
import { parseNumber, parsePaste } from '../analysis/data';
import { studentizedRangeCdf } from '../analysis/distributions';
import { summarise } from '../analysis/report';
import type { Group, TestId } from '../analysis/types';

const g = (name: string, values: number[]): Group => ({ name, values });
const rep = (n: number, v: number): number[] => Array(n).fill(v);
const say = (id: TestId, groups: Group[]) => {
  const o = runTest(id, groups);
  if (!o.ok) throw new Error(o.reason);
  return summarise(o.result, groups, { logged: false, yLabel: 'y' });
};

describe('review findings', () => {
  it('takes the direction of a rank test from the ranks, not the medians', () => {
    const equalMedians = [g('Ctrl', [1, 1, 1, 2, ...rep(7, 5)]), g('Drug', [...rep(6, 5), 8, 9, 9, 9, 9]), g('Other', rep(11, 5))];
    expect(say('kruskal', equalMedians).headline).toContain('Drug tended to be higher than Ctrl');
    const opposite = [g('A', [...rep(6, 110), ...rep(1, 90), 91, 92, 93, 94, 95, 96]), g('B', rep(12, 100)), g('C', rep(5, 200))];
    expect(say('kruskal', opposite).headline).not.toContain('B was');
  });

  it('never pairs "no clear difference" with a small p-value', () => {
    const s = say('mann-whitney', [g('Ctrl', [...rep(30, 0), 1, 1]), g('Drug', [...rep(18, 0), ...rep(14, 2)])]);
    expect(s.headline).toContain('Drug tended to be higher than Ctrl');
  });

  it('refuses identical replicates despite floating-point noise', () => {
    const three = [g('a', rep(3, 0.1)), g('b', rep(3, 0.2)), g('c', rep(3, 0.3))];
    expect(runTest('welch', three.slice(0, 2)).ok).toBe(false);
    for (const id of ['anova-tukey', 'anova-dunnett', 'welch-anova'] as const) expect(runTest(id, three).ok).toBe(false);
  });

  it('treats a change that is only rounding noise as no change', () => {
    const a = g('a', rep(6, 0.3));
    const b = g('b', rep(6, (0.2 + 0.4) / 2));
    expect(runTest('wilcoxon', [a, b]).ok).toBe(false);
  });

  it('keeps decimal commas and thousands in a single headed column', () => {
    expect(parsePaste('Control\n4,1\n5,0\n6,2').columns).toEqual([[4.1, 5, 6.2]]);
    const withGap = parsePaste('4,1\nn/a\n6,2');
    expect(withGap.columns).toEqual([[4.1, null, 6.2]]);
    expect(withGap.problems).toHaveLength(1);
    expect(parsePaste('1,234.5\n2,010.0').columns).toEqual([[1234.5, 2010]]);
  });

  it('does not glue separate numbers together', () => {
    for (const cell of ['12 14 13', '1 2 3', '4, 5', '1 234']) expect(parseNumber(cell)).toBeNull();
    expect(parseNumber('1\u202f234,5')).toBe(1234.5);
  });

  it('keeps a leading blank cell, and reads NA in the first row as data', () => {
    expect(parsePaste('\n61\n50\n').columns).toEqual([[null, 61, 50]]);
    const na = parsePaste('NA\t5\n4\t6');
    expect(na.headers).toEqual(['Group 1', 'Group 2']);
    expect(na.columns).toEqual([[null, 4], [5, 6]]);
  });

  it('stays accurate with very many values', () => {
    // SciPy: studentized_range.cdf(4.5, 3, df)
    expect(studentizedRangeCdf(4.5, 3, 6000)).toBeCloseTo(0.995804, 5);
    expect(studentizedRangeCdf(4.5, 3, 20001)).toBeCloseTo(0.995818, 4);
  });

  it('is quick enough with eight groups', () => {
    const groups = Array.from({ length: 8 }, (_, i) => g(`g${i}`, [i, i + 1.3, i + 2.9, i + 3.2]));
    const start = Date.now();
    expect(runTest('welch-anova', groups).ok).toBe(true);
    expect(Date.now() - start).toBeLessThan(900);
  });

  it('says in the methods what was left out, averaged and used as control', () => {
    const groups = [g('Vehicle', [1, 2, 3]), g('Low', [2, 3, 5]), g('High', [5, 7, 8])];
    const o = runTest('anova-dunnett', groups);
    if (!o.ok) throw new Error(o.reason);
    const s = summarise(o.result, groups, { logged: false, yLabel: 'y', dropped: 1, averaged: true });
    expect(s.methods).toContain('control (Vehicle)');
    expect(s.methods).toContain('1 incomplete row');
    expect(s.methods).toContain('averaged');
  });
});

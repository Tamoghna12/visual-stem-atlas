import { describe, expect, it } from 'vitest';
import { averageReplicates, logTransform, parsePaste, toGroups } from '../analysis/data';
import { look, shapiroWilk } from '../analysis/look';
import ref from './fixtures/statsReference';

const g = (name: string, values: number[]) => ({ name, values });

describe('reading pasted data', () => {
  it('reads a tab paste with headers, one column per group', () => {
    const t = parsePaste('control\ttreated\n4.1\t6.2\n5.0\t5.9\n');
    expect(t.headers).toEqual(['control', 'treated']);
    expect(t.columns).toEqual([[4.1, 5.0], [6.2, 5.9]]);
    expect(t.problems).toEqual([]);
  });

  it('reads comma files, semicolon files, decimal commas and thousands', () => {
    expect(parsePaste('a,b\n1.5,2\n').columns).toEqual([[1.5], [2]]);
    expect(parsePaste('a;b\n4,1;5,0\n').columns).toEqual([[4.1], [5]]);
    expect(parsePaste('4,1\t5,0').columns).toEqual([[4.1], [5]]);
    expect(parsePaste('1,234.5\t10').columns).toEqual([[1234.5], [10]]);
    expect(parsePaste('1\u00a0234\t\u22122.5').columns).toEqual([[1234], [-2.5]]);
  });

  it('keeps a single column of decimal commas as one column', () => {
    expect(parsePaste('4,1\n5,0\n6,25').columns).toEqual([[4.1, 5, 6.25]]);
  });

  it('asks about 1,234, which could mean two different numbers', () => {
    expect(parsePaste('1,234\t5').problems[0].text).toBe('1,234');
    expect(parsePaste('0,125\t5').columns).toEqual([[0.125], [5]]);
  });

  it('reports a cell it cannot read instead of dropping it silently', () => {
    const t = parsePaste('a\tb\n1\t2\nn/a\t3');
    expect(t.problems).toEqual([{ row: 2, column: 1, text: 'n/a' }]);
    expect(t.columns[0]).toEqual([1, null]);
  });

  it('names the rows with a missing partner', () => {
    const t = parsePaste('a\tb\n1\t2\n3\t\n5\t6');
    expect(toGroups(t.headers, t.columns, true)).toEqual({
      groups: [g('a', [1, 5]), g('b', [2, 6])], dropped: [2],
    });
    expect(toGroups(t.headers, t.columns, false).groups[1].values).toEqual([2, 6]);
  });

  it('averages technical replicates into one value each', () => {
    expect(averageReplicates([[1, 3], [4], []])).toEqual([2, 4]);
  });

  it('refuses a log transform of zero or less', () => {
    const bad = logTransform([g('a', [1, 0])]);
    expect(bad.ok).toBe(false);
    expect((bad as { reason: string }).reason).toContain('zero');
    const good = logTransform([g('a', [1, Math.E])]);
    expect(good.ok && good.groups[0].values).toEqual([0, 1]);
  });
});

describe('looking at the data', () => {
  it('Shapiro-Wilk matches SciPy', () => {
    for (const set of [ref.base, ref.unequal, ref.tied, ref.small]) {
      const samples = [[...set.groups[0], ...set.groups[1]], ...set.groups];
      samples.forEach((values, i) => {
        const r = shapiroWilk(values)!;
        expect(r.w).toBeCloseTo(set.shapiro[i].w, 5);
        expect(Math.abs(r.p - set.shapiro[i].p)).toBeLessThan(1e-3);
      });
    }
    expect(shapiroWilk([1, 2])).toBeNull();
    expect(shapiroWilk([3, 3, 3])).toBeNull();
  });

  it('says when there are too few values to judge normality', () => {
    expect(look([g('a', [1, 2, 3]), g('b', [2, 3, 4])], false).notes.join(' ')).toContain('too few');
  });

  it('points out an outlier and keeps it', () => {
    const groups = [g('a', [10, 11, 12, 11, 40]), g('b', [9, 10, 11, 10, 12])];
    expect(look(groups, false).outliers).toContainEqual({ group: 'a', value: 40 });
    expect(groups[0].values).toHaveLength(5);
  });

  it('notes unequal spread and suggests the log transform for skewed data', () => {
    const r = look([g('a', [1, 2, 2, 3, 4]), g('b', [5, 8, 11, 20, 90])], false);
    expect(r.sdRatio).toBeGreaterThan(2);
    expect(r.notes.join(' ')).toContain('spread');
    expect(r.suggestLog).toBe(true);
  });

  it('checks the differences when the data are paired', () => {
    const r = look([g('a', [1, 10, 100, 1000, 5000]), g('b', [2, 11.2, 101, 1001.1, 5000.9])], true);
    expect(r.suggestLog).toBe(false);
    expect(r.outliers).toEqual([]);
  });
});

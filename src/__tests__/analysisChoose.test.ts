import { describe, expect, it } from 'vitest';
import { chooseTest, runTest, type Answers, type Choice } from '../analysis/choose';
import ref from './fixtures/statsReference';

const base: Answers = {
  outcome: 'continuous', groups: 2, matched: false, factors: 1,
  unit: 'independent', comparison: 'all-pairs', ranksPreferred: false,
};
const pick = (a: Partial<Answers>, sizes?: number[], sdRatio?: number) =>
  chooseTest({ ...base, ...a }, sizes, sdRatio);
const test = (c: Choice) => (c.ok ? c.test : `refused: ${c.reason}`);

describe('choosing the test', () => {
  it('follows the decision table', () => {
    expect(test(pick({}))).toBe('welch');
    expect(test(pick({ matched: true }))).toBe('paired-t');
    expect(test(pick({ ranksPreferred: true }))).toBe('mann-whitney');
    expect(test(pick({ matched: true, ranksPreferred: true }))).toBe('wilcoxon');
    expect(test(pick({ groups: 3 }))).toBe('anova-tukey');
    expect(test(pick({ groups: 3, comparison: 'vs-control' }))).toBe('anova-dunnett');
    expect(test(pick({ groups: 3 }, [5, 5, 5], 3))).toBe('welch-anova');
    expect(test(pick({ groups: 3, ranksPreferred: true }))).toBe('kruskal');
  });

  it('refuses designs it does not cover, by name', () => {
    const refused = (a: Partial<Answers>) => {
      const c = pick(a);
      return c.ok ? '' : c.reason;
    };
    expect(refused({ groups: 3, matched: true })).toContain('repeated measures');
    expect(refused({ factors: 2 })).toContain('two-way');
    expect(refused({ outcome: 'time-to-event' })).toContain('Kaplan-Meier');
    expect(refused({ outcome: 'category' })).toContain('chi-square');
    expect(refused({ outcome: 'count' })).toContain('count');
    expect(refused({ outcome: 'proportion' })).toContain('percentage');
    expect(refused({ unit: 'same-sample' })).toContain('one independent experiment');
    expect(refused({ groups: 1 })).toContain('two groups');
  });

  it('warns before the test when the sample cannot reach 0.05', () => {
    const w = (a: Partial<Answers>, sizes: number[]) => {
      const c = pick(a, sizes);
      return c.ok ? c.warnings.join(' ') : '';
    };
    expect(w({ ranksPreferred: true }, [3, 3])).toContain('0.1');
    expect(w({ ranksPreferred: true }, [4, 4])).not.toContain('cannot');
    expect(w({ ranksPreferred: true, matched: true }, [5, 5])).toContain('0.0625');
  });

  it('always says why, and why not the others', () => {
    for (const a of [{}, { matched: true }, { groups: 3 }, { groups: 3, ranksPreferred: true }]) {
      const c = pick(a);
      expect(c.ok && c.why.length > 0 && c.notOthers.length > 0).toBe(true);
    }
  });

  it('runs whichever test was chosen', () => {
    const groups = ref.base.groups.map((values, i) => ({ name: 'abc'[i], values }));
    for (const id of ['welch', 'paired-t', 'mann-whitney', 'wilcoxon'] as const) {
      expect(runTest(id, groups.slice(0, 2)).ok).toBe(true);
    }
    for (const id of ['anova-tukey', 'anova-dunnett', 'welch-anova', 'kruskal'] as const) {
      const o = runTest(id, groups);
      expect(o.ok && o.result.test).toBe(id);
    }
    expect(runTest('welch', groups).ok).toBe(false);
  });
});

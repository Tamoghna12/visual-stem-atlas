// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { runTest } from '../analysis/choose';
import { figureSvg } from '../analysis/figure';
import { formatP, summarise } from '../analysis/report';
import type { Group, TestId, TestResult } from '../analysis/types';
import ref from './fixtures/statsReference';

const groups: Group[] = ref.base.groups.map((values, i) => ({ name: ['control', 'low', 'high'][i], values }));
const run = (id: TestId, g: Group[]): TestResult => {
  const o = runTest(id, g);
  if (!o.ok) throw new Error(o.reason);
  return o.result;
};
const opts = { logged: false, yLabel: 'Tumour volume (mm³)' };
const svg = (s: string) => new DOMParser().parseFromString(s, 'image/svg+xml');

describe('result wording', () => {
  it('prints p-values the way journals do', () => {
    expect(formatP(0.000001)).toBe('p < 0.0001');
    expect(formatP(0.0009017948)).toBe('p = 0.0009');
    expect(formatP(0.04321)).toBe('p = 0.043');
    expect(formatP(0.999999)).toBe('p > 0.99');
  });

  it('says which group was higher', () => {
    const two = groups.slice(0, 2);
    const s = summarise(run('welch', two), two, opts);
    expect(s.headline).toContain('low was higher than control');
    expect(s.details.join(' ')).toContain('95% interval');
  });

  it('never says there is no difference', () => {
    const same = [{ name: 'a', values: [1, 2, 3, 4] }, { name: 'b', values: [1.5, 2, 3.5, 3] }];
    const s = summarise(run('welch', same), same, opts);
    expect(s.headline).toContain('did not show a clear difference');
    expect(`${s.headline} ${s.doesNotShow.join(' ')}`).toContain('not proof');
    expect(s.headline).not.toContain('no difference');
  });

  it('writes a methods sentence with the test, follow-up and n', () => {
    const s = summarise(run('anova-dunnett', groups), groups, opts);
    expect(s.methods).toContain('one-way ANOVA');
    expect(s.methods).toContain('Dunnett');
    expect(s.methods).toContain('n = 5 per group');
    expect(s.methods).not.toContain('log');
    expect(s.table.split('\n')[0]).toContain('\t');
    expect(s.table).toContain('control vs low');
  });

  it('reports fold changes when the data were log-transformed', () => {
    const logged = groups.slice(0, 2).map((g) => ({ name: g.name, values: g.values.map(Math.log) }));
    const s = summarise(run('welch', logged), groups.slice(0, 2), { ...opts, logged: true });
    expect(s.methods).toContain('log-transformed');
    expect(s.details.join(' ')).toContain('times');
    expect(s.table).toContain('Fold change');
    // Geometric mean of the control values, not their ordinary mean of 4.78.
    expect(s.details[0]).toContain('control: geometric mean 4.76');
    const fig = figureSvg(groups, null, { yLabel: 'y', paired: false, logScale: true });
    expect(fig).toContain('geometric mean');
  });
});

describe('figure', () => {
  it('draws every point, a mean per group and stars only for clear differences', () => {
    const doc = svg(figureSvg(groups, run('anova-tukey', groups), { yLabel: 'y', paired: false }));
    expect(doc.querySelectorAll('circle')).toHaveLength(15);
    expect(doc.querySelectorAll('.centre')).toHaveLength(3);
    expect(doc.querySelectorAll('.stars')).toHaveLength(3);
    const same = [{ name: 'a', values: [1, 2, 3] }, { name: 'b', values: [1, 2.5, 3] }];
    expect(svg(figureSvg(same, run('welch', same), { yLabel: 'y', paired: false })).querySelectorAll('.stars')).toHaveLength(0);
  });

  it('joins pairs and escapes names', () => {
    const two = [{ name: '<script>', values: [1, 2, 3] }, { name: 'b&c', values: [2, 4, 5] }];
    const out = figureSvg(two, null, { yLabel: '<script>', paired: true });
    expect(out).not.toContain('<script>');
    expect(svg(out).querySelectorAll('.pair')).toHaveLength(3);
    expect(svg(out).querySelector('parsererror')).toBeNull();
  });

  it('copes with one value, equal values and no values', () => {
    for (const g of [[{ name: 'a', values: [5] }], [{ name: 'a', values: [0, 0] }], []]) {
      expect(figureSvg(g, null, { yLabel: 'y', paired: false })).not.toContain('NaN');
    }
  });
});

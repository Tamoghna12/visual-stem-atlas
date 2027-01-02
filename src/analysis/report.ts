import { mean, median } from './twoGroups';
import type { Comparison, Group, TestResult } from './types';

export interface Summary {
  headline: string;
  details: string[];
  doesNotShow: string[];
  methods: string;
  /** Tab-separated, ready to paste into a spreadsheet or a document. */
  table: string;
}

export function formatP(p: number): string {
  if (p < 0.0001) return 'p < 0.0001';
  if (p > 0.99) return 'p > 0.99';
  return `p = ${p < 0.001 ? p.toFixed(4) : p < 0.01 ? Number(p.toFixed(4)) : Number(p.toPrecision(2))}`;
}

const num = (v: number) => String(Number(v.toPrecision(3)));

const METHOD: Record<TestResult['test'], string> = {
  welch: 'Welch’s t test (two-sided)',
  'paired-t': 'a paired t test (two-sided)',
  'mann-whitney': 'the Mann-Whitney test (two-sided)',
  wilcoxon: 'the Wilcoxon signed-rank test (two-sided)',
  'anova-tukey': 'one-way ANOVA followed by Tukey’s multiple comparisons test',
  'anova-dunnett': 'one-way ANOVA followed by Dunnett’s test against the control',
  'welch-anova': 'Welch’s ANOVA followed by the Games-Howell test',
  kruskal: 'the Kruskal-Wallis test followed by Dunn’s test with Holm correction',
};

const RANKED = new Set<TestResult['test']>(['mann-whitney', 'wilcoxon', 'kruskal']);

export interface SummaryOptions {
  logged: boolean;
  yLabel: string;
  /** Rows left out for lack of a partner. */
  dropped?: number;
  /** Whether any value was the mean of technical replicates. */
  averaged?: boolean;
}

export function summarise(r: TestResult, groups: Group[], opts: SummaryOptions): Summary {
  const many = groups.length > 2;
  const paired = r.test === 'paired-t' || r.test === 'wilcoxon';
  const show = (v: number) => (opts.logged ? `${num(Math.exp(v))} times` : num(v));
  const interval = (c: { ci: { low: number; high: number } | null }) => {
    if (!c.ci) return 'no 95% interval can be given with this few values';
    const f = (v: number) => num(opts.logged ? Math.exp(v) : v);
    return `95% interval ${f(c.ci.low)} to ${f(c.ci.high)}`;
  };

  const clear = r.comparisons.filter((c) => c.p < 0.05);
  const say = (c: Comparison) => {
    const sign = c.direction ?? Math.sign(c.diff);
    if (sign === 0) return `${c.a} and ${c.b} differ`;
    return `${c.b} ${c.direction === undefined ? 'was' : 'tended to be'} ${sign > 0 ? 'higher' : 'lower'} than ${c.a}`;
  };
  let headline: string;
  if (!many) {
    headline = r.p < 0.05
      ? `${say(r.comparisons[0])} (${formatP(r.p)}).`
      : `This experiment did not show a clear difference between ${groups[0].name} and ${groups[1].name} (${formatP(r.p)}).`;
  } else if (clear.length) {
    headline = `${clear.map(say).join('; ')}.`;
  } else {
    headline = r.p < 0.05
      ? `The groups differ overall (${formatP(r.p)}), but no single comparison stood out clearly.`
      : `This experiment did not show a clear difference between the groups (${formatP(r.p)}).`;
  }

  const geometric = opts.logged && !RANKED.has(r.test);
  const centre = RANKED.has(r.test) ? median : geometric ? (v: number[]) => Math.exp(mean(v.map(Math.log))) : mean;
  const centreName = RANKED.has(r.test) ? 'median' : geometric ? 'geometric mean' : 'mean';
  const details = [
    groups.map((g) => `${g.name}: ${centreName} ${num(centre(g.values))} (n = ${g.values.length})`).join('; ') + '.',
    `${r.statistic.symbol}${r.statistic.df.length ? `(${r.statistic.df.map((d) => num(d)).join(', ')})` : ''} = ${num(r.statistic.value)}, ${formatP(r.p)}.`,
  ];
  if (r.effect && !many) details.push(`${r.effect.name}${opts.logged ? ' (as a ratio)' : ''}: ${show(r.effect.value)}, ${interval(r.effect)}.`);
  else if (r.effect) details.push(`${r.effect.name}: ${num(r.effect.value)}.`);
  if (many) for (const c of r.comparisons) details.push(`${c.a} vs ${c.b}: ${opts.logged ? 'ratio' : 'difference'} ${show(c.diff)}, ${interval(c)}, ${formatP(c.p)}.`);
  details.push(...r.notes);

  const doesNotShow = [
    'A small p-value does not say the difference is large or biologically important. Judge that from the size of the difference and its interval.',
    'It does not show why the groups differ. That depends on how the experiment was controlled.',
  ];
  if (r.p >= 0.05) doesNotShow.unshift('This is not proof that the groups are the same. The experiment may be too small to detect the difference.');

  const ns = groups.map((g) => g.values.length);
  const n = paired ? `n = ${ns[0]} pairs`
    : ns.every((x) => x === ns[0]) ? `n = ${ns[0]} per group` : `n = ${groups.map((g) => `${g.values.length} (${g.name})`).join(', ')}`;
  const methods = `${opts.yLabel} was compared between ${groups.map((g) => g.name).join(', ')} using ${METHOD[r.test]}`
    + `${opts.logged ? ' on log-transformed values, and differences are reported as fold changes' : ''}`
    + `${r.test === 'anova-dunnett' ? `; the control (${r.comparisons[0].a}) was the reference` : ''}`
    + ` (${n}; each value is one independent experiment${opts.averaged ? ', with technical replicates averaged first' : ''}).`
    + `${opts.dropped ? ` ${opts.dropped} incomplete row${opts.dropped > 1 ? 's were' : ' was'} excluded.` : ''} Differences were considered statistically significant at p < 0.05. `
    + 'Analysis was done with the Visual STEM Atlas guided analysis tool.';

  const table = [
    ['Comparison', opts.logged ? 'Fold change' : 'Difference', '95% CI low', '95% CI high', 'P value'].join('\t'),
    ...r.comparisons.map((c) => {
      const f = (v: number) => num(opts.logged ? Math.exp(v) : v);
      return [`${c.a} vs ${c.b}`, f(c.diff), c.ci ? f(c.ci.low) : '', c.ci ? f(c.ci.high) : '', formatP(c.p).replace(/^p (= )?/, '')].join('\t');
    }),
  ].join('\n');

  return { headline, details, doesNotShow, methods, table };
}

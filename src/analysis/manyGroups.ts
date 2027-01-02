import { chiSquarePValue, fCdf } from '../calculators/statsEngine';
import {
  dunnettCdf, dunnettQuantile, normalCdfExact, studentizedRangeCdf, studentizedRangeQuantile,
} from './distributions';
import { flat, mean, median, ranks, tieTerm, variance } from './twoGroups';
import type { Comparison, Group, Outcome } from './types';

const fail = (reason: string): Outcome => ({ ok: false, reason });
const clampP = (p: number) => Math.min(1, Math.max(0, p));

function problem(groups: Group[]): string | null {
  if (groups.length < 3) return 'This test is for three or more groups.';
  if (groups.some((g) => g.values.length < 2)) return 'Each group needs at least two independent values.';
  return null;
}

const NO_SPREAD = 'The values inside each group are identical, so there is no spread to test against.';

const pairs = (k: number): [number, number][] =>
  Array.from({ length: k }, (_, i) => i).flatMap((i) =>
    Array.from({ length: k - i - 1 }, (_, j) => [i, i + j + 1] as [number, number]));

export function anova(groups: Group[], followUp: 'tukey' | 'dunnett', control = 0): Outcome {
  const why = problem(groups);
  if (why) return fail(why);
  const k = groups.length;
  const N = groups.reduce((s, g) => s + g.values.length, 0);
  const grand = groups.reduce((s, g) => s + g.values.reduce((a, b) => a + b, 0), 0) / N;
  const between = groups.reduce((s, g) => s + g.values.length * (mean(g.values) - grand) ** 2, 0);
  const within = groups.reduce((s, g) => s + (g.values.length - 1) * variance(g.values), 0);
  if (groups.every((g) => flat(g.values))) return fail(NO_SPREAD);
  const df1 = k - 1;
  const df2 = N - k;
  const mse = within / df2;
  const F = between / df1 / mse;

  let comparisons: Comparison[];
  if (followUp === 'tukey') {
    const crit = studentizedRangeQuantile(0.95, k, df2);
    comparisons = pairs(k).map(([i, j]) => {
      const a = groups[i];
      const b = groups[j];
      const diff = mean(b.values) - mean(a.values);
      const se = Math.sqrt((mse / 2) * (1 / a.values.length + 1 / b.values.length));
      return {
        a: a.name, b: b.name, diff,
        ci: { low: diff - crit * se, high: diff + crit * se },
        p: clampP(1 - studentizedRangeCdf(Math.abs(diff) / se, k, df2)),
      };
    });
  } else {
    const base = groups[control];
    const others = groups.filter((_, i) => i !== control);
    const ns = others.map((g) => g.values.length);
    const n0 = base.values.length;
    const crit = dunnettQuantile(0.95, ns, n0, df2);
    comparisons = others.map((g) => {
      const diff = mean(g.values) - mean(base.values);
      const se = Math.sqrt(mse * (1 / n0 + 1 / g.values.length));
      return {
        a: base.name, b: g.name, diff,
        ci: { low: diff - crit * se, high: diff + crit * se },
        p: clampP(1 - dunnettCdf(Math.abs(diff) / se, ns, n0, df2)),
      };
    });
  }

  return {
    ok: true,
    result: {
      test: followUp === 'tukey' ? 'anova-tukey' : 'anova-dunnett',
      statistic: { symbol: 'F', value: F, df: [df1, df2] },
      p: clampP(1 - fCdf(F, df1, df2)),
      effect: { name: 'Share of the variation explained by group (eta squared)', value: between / (between + within), ci: null },
      comparisons,
      notes: [],
    },
  };
}

export function welchAnova(groups: Group[]): Outcome {
  const why = problem(groups);
  if (why) return fail(why);
  const k = groups.length;
  const v = groups.map((g) => variance(g.values));
  if (groups.some((g) => flat(g.values))) {
    return fail('One group has no spread at all, so Welch’s ANOVA cannot weigh it. Check those values were entered correctly.');
  }
  const n = groups.map((g) => g.values.length);
  const m = groups.map((g) => mean(g.values));
  const w = n.map((x, i) => x / v[i]);
  const W = w.reduce((a, b) => a + b, 0);
  const grand = m.reduce((s, x, i) => s + w[i] * x, 0) / W;
  const top = m.reduce((s, x, i) => s + w[i] * (x - grand) ** 2, 0) / (k - 1);
  const spread = w.reduce((s, x, i) => s + (1 - x / W) ** 2 / (n[i] - 1), 0);
  const F = top / (1 + (2 * (k - 2) * spread) / (k * k - 1));
  const df2 = (k * k - 1) / (3 * spread);

  const comparisons = pairs(k).map(([i, j]) => {
    const vi = v[i] / n[i];
    const vj = v[j] / n[j];
    const df = (vi + vj) ** 2 / (vi ** 2 / (n[i] - 1) + vj ** 2 / (n[j] - 1));
    const se = Math.sqrt((vi + vj) / 2);
    const diff = m[j] - m[i];
    const crit = studentizedRangeQuantile(0.95, k, df);
    return {
      a: groups[i].name, b: groups[j].name, diff,
      ci: { low: diff - crit * se, high: diff + crit * se },
      p: clampP(1 - studentizedRangeCdf(Math.abs(diff) / se, k, df)),
    };
  });

  return {
    ok: true,
    result: {
      test: 'welch-anova',
      statistic: { symbol: 'F', value: F, df: [k - 1, df2] },
      p: clampP(1 - fCdf(F, k - 1, df2)),
      effect: null,
      comparisons,
      notes: [],
    },
  };
}

export function kruskalWallis(groups: Group[]): Outcome {
  const why = problem(groups);
  if (why) return fail(why);
  const all = groups.flatMap((g) => g.values);
  const N = all.length;
  const ties = tieTerm(all);
  if (ties === N ** 3 - N) return fail('All the values are identical, so there is nothing to rank.');
  const r = ranks(all);
  let start = 0;
  const meanRank = groups.map((g) => {
    const m = mean(r.slice(start, start + g.values.length));
    start += g.values.length;
    return m;
  });
  const H = ((12 / (N * (N + 1))) * groups.reduce((s, g, i) => s + g.values.length * meanRank[i] ** 2, 0)
    - 3 * (N + 1)) / (1 - ties / (N ** 3 - N));

  const rankVar = (N * (N + 1)) / 12 - ties / (12 * (N - 1));
  const raw = pairs(groups.length).map(([i, j]) => {
    const z = (meanRank[i] - meanRank[j]) / Math.sqrt(rankVar * (1 / groups[i].values.length + 1 / groups[j].values.length));
    return { i, j, p: 2 * normalCdfExact(-Math.abs(z)) };
  });
  // Holm: multiply the smallest p by the number of comparisons, the next by one fewer, and so on.
  let running = 0;
  [...raw].sort((a, b) => a.p - b.p).forEach((c, rank) => {
    running = Math.max(running, Math.min(1, (raw.length - rank) * c.p));
    c.p = running;
  });

  return {
    ok: true,
    result: {
      test: 'kruskal',
      statistic: { symbol: 'H', value: H, df: [groups.length - 1] },
      p: chiSquarePValue(H, groups.length - 1),
      effect: { name: 'Epsilon squared (share of the rank variation explained)', value: H / (N - 1), ci: null },
      comparisons: raw.map(({ i, j, p }) => ({
        a: groups[i].name, b: groups[j].name,
        diff: median(groups[j].values) - median(groups[i].values),
        direction: Math.sign(meanRank[j] - meanRank[i]), ci: null, p,
      })),
      notes: ['Differences between groups are shown as differences in medians.'],
    },
  };
}

import { studentTCdf, studentTQuantile, normalQuantile } from '../calculators/statsEngine';
import { normalCdfExact } from './distributions';
import type { Group, Interval, Outcome } from './types';

export const mean = (v: number[]): number => v.reduce((s, x) => s + x, 0) / v.length;
export const variance = (v: number[]): number => {
  const m = mean(v);
  return v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1);
};
export const median = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** Values that differ only by floating-point noise count as equal. */
const key = (x: number) => Number(x.toPrecision(12));

export function ranks(values: number[]): number[] {
  const order = values.map((v, i) => [key(v), i]).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(values.length);
  for (let i = 0; i < order.length;) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) out[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return out;
}

/** True when values differ by no more than floating-point noise. */
export function flat(values: number[]): boolean {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return hi - lo <= 1e-12 * Math.max(Math.abs(lo), Math.abs(hi));
}

/** Sum of t^3 - t over sets of tied values. */
export function tieTerm(values: number[]): number {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(key(v), (counts.get(key(v)) ?? 0) + 1);
  let sum = 0;
  for (const t of counts.values()) sum += t ** 3 - t;
  return sum;
}

const fail = (reason: string): Outcome => ({ ok: false, reason });
const TOO_FEW = 'Each group needs at least two independent values.';
const TIE_NOTE = 'Some values are tied, so the p-value uses a normal approximation corrected for ties.';
const LARGE_NOTE = 'With this many values the p-value uses a normal approximation.';

function pooledEffectNote(a: number[], b: number[]): string {
  const sp = Math.sqrt(((a.length - 1) * variance(a) + (b.length - 1) * variance(b)) / (a.length + b.length - 2));
  const g = ((mean(b) - mean(a)) / sp) * (1 - 3 / (4 * (a.length + b.length) - 9));
  return `Standardised difference (Hedges’ g): ${g.toFixed(2)}.`;
}

export function welchT(a: Group, b: Group): Outcome {
  const x = a.values;
  const y = b.values;
  if (x.length < 2 || y.length < 2) return fail(TOO_FEW);
  const vx = variance(x) / x.length;
  const vy = variance(y) / y.length;
  const se = Math.sqrt(vx + vy);
  if (flat(x) && flat(y)) return fail('The values inside each group are identical, so there is no spread to test against.');
  const df = (vx + vy) ** 2 / (vx ** 2 / (x.length - 1) + vy ** 2 / (y.length - 1));
  const diff = mean(y) - mean(x);
  const t = -diff / se; // SciPy's sign: first group minus second
  const half = studentTQuantile(0.975, df) * se;
  const ci = { low: diff - half, high: diff + half };
  const p = 2 * studentTCdf(-Math.abs(t), df);
  return {
    ok: true,
    result: {
      test: 'welch',
      statistic: { symbol: 't', value: t, df: [df] },
      p,
      effect: { name: 'Difference in means', value: diff, ci },
      comparisons: [{ a: a.name, b: b.name, diff, ci, p }],
      notes: [pooledEffectNote(x, y)],
    },
  };
}

export function pairedT(a: Group, b: Group): Outcome {
  if (a.values.length !== b.values.length) return fail('Every value needs a partner in the other group.');
  if (a.values.length < 2) return fail('At least two pairs are needed.');
  const d = a.values.map((v, i) => b.values[i] - v);
  const n = d.length;
  const diff = mean(d);
  const se = Math.sqrt(variance(d) / n);
  if (se < 1e-12 * (1 + Math.abs(diff))) {
    return fail('Every pair changes by exactly the same amount, so there is no spread to test against.');
  }
  const t = -diff / se;
  const half = studentTQuantile(0.975, n - 1) * se;
  const ci = { low: diff - half, high: diff + half };
  const p = 2 * studentTCdf(-Math.abs(t), n - 1);
  return {
    ok: true,
    result: {
      test: 'paired-t',
      statistic: { symbol: 't', value: t, df: [n - 1] },
      p,
      effect: { name: 'Mean of the differences', value: diff, ci },
      comparisons: [{ a: a.name, b: b.name, diff, ci, p }],
      notes: [],
    },
  };
}

/**
 * Hodges-Lehmann shift and its 95% interval, given how many of the sorted candidates
 * to cut from each end. `cut < 1` means the sample is too small for a 95% interval.
 */
function shift(candidates: number[], cut: number): { value: number; ci: Interval | null } {
  const s = [...candidates].sort((a, b) => a - b);
  return { value: median(s), ci: cut >= 1 ? { low: s[cut - 1], high: s[s.length - cut] } : null };
}

/** Largest c with P(statistic <= c - 1) <= 0.025. */
function tailCut(counts: number[], total: number): number {
  let cum = 0;
  let c = 0;
  while (c < counts.length && (cum + counts[c]) / total <= 0.025) cum += counts[c++];
  return c;
}

export function mannWhitney(a: Group, b: Group): Outcome {
  const x = a.values;
  const y = b.values;
  if (x.length < 2 || y.length < 2) return fail(TOO_FEW);
  const all = [...x, ...y];
  const ties = tieTerm(all);
  const n1 = x.length;
  const n2 = y.length;
  const N = n1 + n2;
  if (ties === N ** 3 - N) return fail('All the values are identical, so there is nothing to rank.');
  const r = ranks(all);
  const u1 = r.slice(0, n1).reduce((s, v) => s + v, 0) - (n1 * (n1 + 1)) / 2;
  const U = Math.min(u1, n1 * n2 - u1);
  const notes: string[] = [];
  let p: number;
  let cut: number;
  if (ties === 0 && N <= 50) {
    const dist = gaussianBinomial(n1, n2);
    const total = dist.reduce((s, v) => s + v, 0);
    p = Math.min(1, (2 * dist.slice(0, U + 1).reduce((s, v) => s + v, 0)) / total);
    cut = tailCut(dist, total);
  } else {
    const mu = (n1 * n2) / 2;
    const sigma = Math.sqrt(((n1 * n2) / 12) * (N + 1 - ties / (N * (N - 1))));
    p = Math.min(1, 2 * normalCdfExact(-Math.max(0, mu - U - 0.5) / sigma));
    cut = Math.floor(mu - normalQuantile(0.975) * sigma);
    notes.push(ties ? TIE_NOTE : LARGE_NOTE);
  }
  const { value, ci } = shift(y.flatMap((v) => x.map((u) => v - u)), cut);
  return {
    ok: true,
    result: {
      test: 'mann-whitney',
      statistic: { symbol: 'U', value: U, df: [] },
      p,
      effect: { name: 'Typical shift (Hodges-Lehmann)', value, ci },
      // u1 counts how often a value in `a` beats one in `b`.
      comparisons: [{ a: a.name, b: b.name, diff: value, direction: Math.sign((n1 * n2) / 2 - u1), ci, p }],
      notes,
    },
  };
}

/** Number of ways to get each Mann-Whitney U for group sizes m and n. */
function gaussianBinomial(m: number, n: number): number[] {
  const row: number[][] = Array.from({ length: n + 1 }, () => [1]);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      // c(i, j, u) = c(i - 1, j, u - j) + c(i, j - 1, u)
      const next = new Array<number>(i * j + 1).fill(0);
      row[j].forEach((v, u) => { next[u + j] += v; });
      row[j - 1].forEach((v, u) => { next[u] += v; });
      row[j] = next;
    }
  }
  return row[n];
}

export function wilcoxonSignedRank(a: Group, b: Group): Outcome {
  if (a.values.length !== b.values.length) return fail('Every value needs a partner in the other group.');
  if (a.values.length < 2) return fail('At least two pairs are needed.');
  const all = a.values.map((v, i) => (flat([v, b.values[i]]) ? 0 : key(b.values[i] - v)));
  const d = all.filter((v) => v !== 0);
  if (d.length === 0) return fail('Every pair shows no change, so there is nothing to rank.');
  const n = d.length;
  const size = d.map(Math.abs);
  const r = ranks(size);
  const plus = r.reduce((s, v, i) => s + (d[i] > 0 ? v : 0), 0);
  const W = Math.min(plus, (n * (n + 1)) / 2 - plus);
  const ties = tieTerm(size);
  const notes: string[] = [];
  if (n < all.length) notes.push(`${all.length - n} pair(s) with no change are left out of the ranking.`);
  let p: number;
  let cut: number;
  if (ties === 0 && n <= 50) {
    const dist = new Array<number>((n * (n + 1)) / 2 + 1).fill(0);
    dist[0] = 1;
    for (let k = 1; k <= n; k++) {
      for (let s = dist.length - 1; s >= k; s--) dist[s] += dist[s - k];
    }
    const total = 2 ** n;
    p = Math.min(1, (2 * dist.slice(0, W + 1).reduce((s, v) => s + v, 0)) / total);
    cut = tailCut(dist, total);
  } else {
    const mu = (n * (n + 1)) / 4;
    const sigma = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24 - ties / 48);
    p = Math.min(1, 2 * normalCdfExact(-Math.max(0, mu - W - 0.5) / sigma));
    cut = Math.floor(mu - normalQuantile(0.975) * sigma);
    notes.push(ties ? TIE_NOTE : LARGE_NOTE);
  }
  const walsh = d.flatMap((v, i) => d.slice(i).map((w) => (v + w) / 2));
  const { value, ci } = shift(walsh, cut);
  return {
    ok: true,
    result: {
      test: 'wilcoxon',
      statistic: { symbol: 'W', value: W, df: [] },
      p,
      effect: { name: 'Typical change (Hodges-Lehmann)', value, ci },
      comparisons: [{ a: a.name, b: b.name, diff: value, direction: Math.sign(plus - (n * (n + 1)) / 4), ci, p }],
      notes,
    },
  };
}

import { normalQuantile } from '../calculators/statsEngine';
import { normalCdfExact } from './distributions';
import { mean, median, variance } from './twoGroups';
import type { Group } from './types';

const poly = (c: number[], x: number) => c.reduceRight((acc, v) => acc * x + v, 0);

/** Shapiro-Wilk W and p, Royston's algorithm AS R94 (1995). Null when it cannot be computed. */
export function shapiroWilk(values: number[]): { w: number; p: number } | null {
  const x = [...values].sort((a, b) => a - b);
  const n = x.length;
  if (n < 3 || n > 5000 || x[0] === x[n - 1]) return null;
  const m = x.map((_, i) => normalQuantile((i + 1 - 0.375) / (n + 0.25)));
  const ssm = m.reduce((s, v) => s + v * v, 0);
  const a = m.map((v) => v / Math.sqrt(ssm));
  if (n === 3) {
    a[0] = -Math.SQRT1_2;
    a[1] = 0;
    a[2] = Math.SQRT1_2;
  } else {
    const u = 1 / Math.sqrt(n);
    const last = a[n - 1] + poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], u);
    if (n > 5) {
      const second = a[n - 2] + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], u);
      const phi = (ssm - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * last ** 2 - 2 * second ** 2);
      for (let i = 2; i < n - 2; i++) a[i] = m[i] / Math.sqrt(phi);
      a[n - 2] = second;
      a[1] = -second;
    } else {
      const phi = (ssm - 2 * m[n - 1] ** 2) / (1 - 2 * last ** 2);
      for (let i = 1; i < n - 1; i++) a[i] = m[i] / Math.sqrt(phi);
    }
    a[n - 1] = last;
    a[0] = -last;
  }
  const bar = mean(x);
  const ss = x.reduce((s, v) => s + (v - bar) ** 2, 0);
  const w = Math.min(1, x.reduce((s, v, i) => s + a[i] * v, 0) ** 2 / ss);

  let p: number;
  if (n === 3) {
    p = Math.max(0, (6 / Math.PI) * (Math.asin(Math.sqrt(w)) - Math.asin(Math.sqrt(0.75))));
  } else {
    let y = Math.log(1 - w);
    let mu: number;
    let sigma: number;
    if (n <= 11) {
      const gamma = poly([-2.273, 0.459], n);
      if (y >= gamma) return { w, p: 1e-19 };
      y = -Math.log(gamma - y);
      mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n);
      sigma = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
    } else {
      const ln = Math.log(n);
      mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], ln);
      sigma = Math.exp(poly([-0.4803, -0.082676, 0.0030302], ln));
    }
    p = normalCdfExact(-(y - mu) / sigma);
  }
  return { w, p };
}

export interface Look {
  notes: string[];
  outliers: { group: string; value: number }[];
  /** Largest SD divided by the smallest. */
  sdRatio: number;
  suggestLog: boolean;
}

function quantile(sorted: number[], q: number): number {
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at);
  return sorted[lo] + (at - lo) * (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]);
}

export function look(groups: Group[], paired: boolean): Look {
  const notes: string[] = [];
  const usable = groups.filter((g) => g.values.length > 0);
  // For paired data the test works on the differences, so check those.
  const checked: Group[] = paired && usable.length === 2
    ? [{ name: 'differences', values: usable[0].values.map((v, i) => usable[1].values[i] - v) }]
    : usable;

  const outliers = checked.flatMap((g) => {
    if (g.values.length < 4) return [];
    const s = [...g.values].sort((a, b) => a - b);
    const q1 = quantile(s, 0.25);
    const q3 = quantile(s, 0.75);
    const reach = 1.5 * (q3 - q1);
    return g.values.filter((v) => v < q1 - reach || v > q3 + reach).map((value) => ({ group: g.name, value }));
  });
  if (outliers.length) {
    notes.push('Some points sit far from the rest. Check they were recorded correctly. They stay in the analysis.');
  }

  if (checked.some((g) => g.values.length < 5)) {
    notes.push('There are too few values to judge whether they follow a normal distribution. Rely on what you know about this kind of measurement.');
  } else {
    const odd = checked.filter((g) => (shapiroWilk(g.values)?.p ?? 1) < 0.05).map((g) => g.name);
    notes.push(odd.length
      ? `The Shapiro-Wilk check suggests ${odd.join(' and ')} may not be normally distributed.`
      : 'The Shapiro-Wilk check found no clear sign against a normal distribution. That does not prove the data are normal.');
  }

  const sds = usable.filter((g) => g.values.length > 1).map((g) => Math.sqrt(variance(g.values)));
  const sdRatio = !paired && sds.length > 1 ? Math.max(...sds) / Math.min(...sds) : 1;
  if (sdRatio > 2) notes.push('The spread differs a lot between groups: the widest is more than twice the narrowest.');

  const all = usable.flatMap((g) => g.values);
  const skewed = usable.filter((g) => g.values.length > 2).some((g) => {
    const sd = Math.sqrt(variance(g.values));
    return sd > 0 && (mean(g.values) - median(g.values)) / sd > 0.3;
  });
  const suggestLog = !paired && all.every((v) => v > 0) && skewed && Math.max(...all) / Math.min(...all) > 4;
  if (suggestLog) {
    notes.push('The values stretch towards the high end. This is common for tumour volumes and expression levels, and a log transform often helps.');
  }
  return { notes, outliers, sdRatio, suggestLog };
}

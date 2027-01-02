/** Distributions that statsEngine.ts does not have: an accurate normal CDF, studentized range, Dunnett. */
import { logGamma, normalPdf } from '../calculators/statsEngine';

/** Standard normal CDF to double precision (West 2009, "Better approximations to cumulative normal functions"). */
export function normalCdfExact(x: number): number {
  const a = Math.abs(x);
  let tail = 0;
  if (a <= 37) {
    const e = Math.exp((-a * a) / 2);
    if (a < 7.07106781186547) {
      const num = ((((((0.0352624965998911 * a + 0.700383064443688) * a + 6.37396220353165) * a
        + 33.912866078383) * a + 112.079291497871) * a + 221.213596169931) * a + 220.206867912376);
      const den = (((((((0.0883883476483184 * a + 1.75566716318264) * a + 16.064177579207) * a
        + 86.7807322029461) * a + 296.564248779674) * a + 637.333633378831) * a + 793.826512519948) * a
        + 440.413735824752);
      tail = (e * num) / den;
    } else {
      tail = e / (a + 1 / (a + 2 / (a + 3 / (a + 4 / (a + 0.65))))) / 2.506628274631;
    }
  }
  return x > 0 ? 1 - tail : tail;
}

/** Gauss-Legendre nodes on [-1, 1], found by Newton's method. */
function legendre(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 1; i <= n; i++) {
    let x = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let slope = 0;
    for (let step = 0; step < 100; step++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k];
      slope = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / slope;
      x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    out.push([x, 2 / ((1 - x * x) * slope * slope)]);
  }
  return out;
}

const RULE = legendre(16);

function nodes(lo: number, hi: number, panels: number): [number, number][] {
  const h = (hi - lo) / panels;
  const out: [number, number][] = [];
  for (let p = 0; p < panels; p++) {
    const mid = lo + h * (p + 0.5);
    for (const [x, w] of RULE) out.push([mid + (h / 2) * x, (h / 2) * w]);
  }
  return out;
}

/** [z, weight, CDF at z], computed once. */
const Z = nodes(-8, 8, 6).map(([z, w]) => [z, w * normalPdf(z), normalCdfExact(z)] as [number, number, number]);

/** Nodes and weights for s = pooled SD / true SD, which is sqrt(chi-square(df) / df). */
function pooledSd(df: number): [number, number][] {
  if (df > 20000) return [[1, 1]];
  const spread = 8 / Math.sqrt(df);
  const logConst = (df / 2) * Math.log(df) - logGamma(df / 2) - (df / 2 - 1) * Math.LN2;
  // The range must narrow with the peak, or large samples are badly under-resolved.
  return nodes(Math.max(0, 1 - spread), 1 + spread, 10)
    .map(([s, w]) => [s, w * Math.exp(logConst + (df - 1) * Math.log(s) - (df * s * s) / 2)]);
}

export function studentizedRangeCdf(q: number, k: number, df: number): number {
  if (q <= 0) return 0;
  let total = 0;
  for (const [s, ws] of pooledSd(df)) {
    let inner = 0;
    for (const [z, wz, atZ] of Z) inner += wz * (atZ - normalCdfExact(z - q * s)) ** (k - 1);
    total += ws * k * inner;
  }
  return Math.min(1, total);
}

/** P(every |t| <= c) when each group in `ns` is compared with one control. */
export function dunnettCdf(c: number, ns: number[], controlN: number, df: number): number {
  if (c <= 0) return 0;
  const lambdas = ns.map((n) => Math.sqrt(n / (n + controlN)));
  let total = 0;
  for (const [s, ws] of pooledSd(df)) {
    let inner = 0;
    for (const [z, wz] of Z) {
      let product = 1;
      for (const l of lambdas) {
        const sd = Math.sqrt(1 - l * l);
        product *= normalCdfExact((l * z + c * s) / sd) - normalCdfExact((l * z - c * s) / sd);
      }
      inner += wz * product;
    }
    total += ws * inner;
  }
  return Math.min(1, total);
}

/** Solves cdf(x) = p by false position with the Illinois correction: far fewer calls than halving. */
function invert(cdf: (x: number) => number, p: number): number {
  let lo = 0;
  let flo = -p;
  let hi = 4;
  let fhi = cdf(hi) - p;
  while (fhi < 0 && hi < 1e4) {
    hi *= 2;
    fhi = cdf(hi) - p;
  }
  let x = hi;
  let side = 0;
  for (let i = 0; i < 60; i++) {
    x = (lo * fhi - hi * flo) / (fhi - flo);
    const fx = cdf(x) - p;
    if (Math.abs(fx) < 1e-7) break;
    if (fx < 0) {
      lo = x;
      flo = fx;
      if (side < 0) fhi /= 2;
      side = -1;
    } else {
      hi = x;
      fhi = fx;
      if (side > 0) flo /= 2;
      side = 1;
    }
  }
  return x;
}

const solved = new Map<string, number>();
/** The screen recomputes on every edit, and the same critical value is needed again and again. */
function remembered(key: string, solve: () => number): number {
  const known = solved.get(key);
  if (known !== undefined) return known;
  const value = solve();
  solved.set(key, value);
  return value;
}

export const studentizedRangeQuantile = (p: number, k: number, df: number): number =>
  remembered(`q ${p} ${k} ${df}`, () => invert((q) => studentizedRangeCdf(q, k, df), p));

export const dunnettQuantile = (p: number, ns: number[], controlN: number, df: number): number =>
  remembered(`d ${p} ${ns} ${controlN} ${df}`, () => invert((c) => dunnettCdf(c, ns, controlN, df), p));

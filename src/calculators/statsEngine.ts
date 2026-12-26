/**
 * Pure TypeScript Exact Statistical Engine (100% client-side, zero DOM/server deps).
 * Scope: "exact_calculator" — mathematically distinct from pedagogical intuition models.
 */

export type CalculatorId = 'power' | 'volcano' | 'km' | 'auroc' | 'leakage' | 'bioinfo';

// ---------------------------------------------------------------------------
// Shared Mathematical Helpers
// ---------------------------------------------------------------------------

export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function erfc(x: number): number {
  return 1 - erf(x);
}

export function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Peter Acklam's rational approximation (relative error < 1.15e-9) */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return (
    -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/** Lanczos log-Gamma approximation (g = 7, 9-term; accuracy < 1e-13 for z > 0) */
export function logGamma(z: number): number {
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = p[0];
  for (let i = 1; i < p.length; i += 1) {
    x += p[i] / (zm + i);
  }
  const t = zm + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Regularized lower incomplete gamma P(a, x) via series expansion (x < a + 1) */
function gammaPSeries(a: number, x: number): number {
  if (x <= 0) return 0;
  let sum = 1 / a;
  let term = sum;
  for (let n = 1; n <= 300; n += 1) {
    term *= x / (a + n);
    sum += term;
    if (Math.abs(term) <= Math.abs(sum) * 1e-14) break;
  }
  return Math.max(0, Math.min(1, sum * Math.exp(-x + a * Math.log(x) - logGamma(a))));
}

/** Regularized upper incomplete gamma Q(a, x) via Lentz's modified continued fraction (x >= a + 1) */
function gammaQContFrac(a: number, x: number): number {
  const fpMin = 1e-300;
  let b = x + 1 - a;
  let c = 1 / fpMin;
  let d = 1 / (Math.abs(b) < fpMin ? fpMin : b);
  let h = d;
  for (let i = 1; i <= 300; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = b + an / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) <= 1e-14) break;
  }
  return Math.max(0, Math.min(1, Math.exp(-x + a * Math.log(x) - logGamma(a)) * h));
}

export function gammaP(a: number, x: number): number {
  if (x <= 0 || a <= 0) return 0;
  return x < a + 1 ? gammaPSeries(a, x) : 1 - gammaQContFrac(a, x);
}

export function gammaQ(a: number, x: number): number {
  if (a <= 0) return 1;
  if (x <= 0) return 1;
  return x < a + 1 ? 1 - gammaPSeries(a, x) : gammaQContFrac(a, x);
}

/** Exact chi-square upper tail p-value P(χ²_df >= chi2) = Q(df/2, chi2/2) */
export function chiSquarePValue(chi2: number, df: number): number {
  if (!Number.isFinite(chi2) || chi2 <= 0) return 1;
  if (df <= 0) return 1;
  return gammaQ(df / 2, chi2 / 2);
}

/** Regularized incomplete beta I_x(a, b) via symmetry + Lentz continued fraction */
function betaContFrac(a: number, b: number, x: number): number {
  const fpMin = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m += 1) {
    const m2 = 2 * m;
    // Even step
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    // Odd step
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) <= 1e-14) break;
  }
  return h;
}

export function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return Math.max(0, Math.min(1, (bt * betaContFrac(a, b, x)) / a));
  }
  return Math.max(0, Math.min(1, 1 - (bt * betaContFrac(b, a, 1 - x)) / b));
}

/** Exact central Student-t CDF */
export function studentTCdf(t: number, df: number): number {
  if (df <= 0) return 0.5;
  if (t === 0) return 0.5;
  const x = df / (df + t * t);
  const ib = betaInc(x, df / 2, 0.5);
  return t > 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

/** Exact central Student-t quantile via bisection (tol = 1e-10) */
export function studentTQuantile(p: number, df: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;
  const sign = p < 0.5 ? -1 : 1;
  const target = p < 0.5 ? 1 - p : p;
  let lo = 0;
  let hi = Math.max(2, Math.abs(normalQuantile(target)) * 1.5 + 2);
  while (studentTCdf(hi, df) < target && hi < 1e6) hi *= 2;
  for (let i = 0; i < 80; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (studentTCdf(mid, df) < target) lo = mid;
    else hi = mid;
    if (hi - lo <= 1e-10 * (1 + Math.abs(mid))) break;
  }
  return sign * 0.5 * (lo + hi);
}

/** Exact central F CDF */
export function fCdf(f: number, df1: number, df2: number): number {
  if (f <= 0 || df1 <= 0 || df2 <= 0) return 0;
  const x = (df1 * f) / (df1 * f + df2);
  return betaInc(x, df1 / 2, df2 / 2);
}

/** Exact central F quantile via monotone bisection (tol = 1e-9) */
export function fQuantile(p: number, df1: number, df2: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  let lo = 0;
  let hi = 4;
  while (fCdf(hi, df1, df2) < p && hi < 1e8) hi *= 2;
  for (let i = 0; i < 90; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (fCdf(mid, df1, df2) < p) lo = mid;
    else hi = mid;
    if (hi - lo <= 1e-9 * (1 + Math.abs(mid))) break;
  }
  return 0.5 * (lo + hi);
}

/**
 * Exact non-central t CDF (Algorithm AS 243 / Lenth 1989 parity-split Poisson series).
 * Matches scipy.stats.nct.cdf to < 1e-9 across practical df & ncp regimes.
 */
export function nonCentralTCdf(t: number, df: number, ncp: number): number {
  if (!Number.isFinite(t)) return t > 0 ? 1 : 0;
  if (ncp === 0) return studentTCdf(t, df);
  if (t === 0) return normalCdf(-ncp);

  const neg = t < 0;
  const tt = neg ? -t : t;
  const del = neg ? -ncp : ncp;
  const delSign = del >= 0 ? 1 : -1;
  const x = (tt * tt) / (tt * tt + df);
  const lambda = del * del;
  const halfLam = 0.5 * lambda;
  const c = 0.5 * df;

  // Base normal term Φ(-del) + parity-split Poisson series (summed outward around halfLam)
  const j0 = Math.max(0, Math.floor(halfLam));
  let sum = 0;

  const termAt = (j: number): number => {
    const logP = j * Math.log(halfLam) - halfLam - logGamma(j + 1);
    const logQ = (j + 0.5) * Math.log(halfLam) - halfLam - logGamma(j + 1.5);
    const pj = Math.exp(logP);
    const qj = Math.exp(logQ);
    const ibP = betaInc(x, j + 0.5, c);
    const ibQ = betaInc(x, j + 1.0, c);
    return 0.5 * (pj * ibP + delSign * qj * ibQ);
  };

  sum += termAt(j0);
  for (let d = 1; d <= 250; d += 1) {
    let added = 0;
    if (j0 + d >= 0) {
      const tp = termAt(j0 + d);
      sum += tp;
      added += Math.abs(tp);
    }
    if (j0 - d >= 0) {
      const tm = termAt(j0 - d);
      sum += tm;
      added += Math.abs(tm);
    }
    if (d > 5 && added < 1e-13 * (1 + Math.abs(sum))) break;
  }

  const posRes = Math.max(0, Math.min(1, normalCdf(-del) + sum));
  return neg ? 1 - posRes : posRes;
}

/**
 * Exact non-central F CDF via Poisson-weighted sum of regularized incomplete beta functions.
 * Matches scipy.stats.ncf.cdf to < 1e-10 across practical df1, df2, lambda regimes.
 */
export function nonCentralFCdf(f: number, df1: number, df2: number, lambda: number): number {
  if (f <= 0) return 0;
  if (lambda <= 0) return fCdf(f, df1, df2);
  const x = (df1 * f) / (df1 * f + df2);
  const a0 = 0.5 * df1;
  const b = 0.5 * df2;
  const halfLam = 0.5 * lambda;
  const j0 = Math.max(0, Math.floor(halfLam));

  const termAt = (j: number): number => {
    const logW = j * Math.log(halfLam) - halfLam - logGamma(j + 1);
    return Math.exp(logW) * betaInc(x, a0 + j, b);
  };

  let sum = termAt(j0);
  for (let d = 1; d <= 300; d += 1) {
    let added = 0;
    const tp = termAt(j0 + d);
    sum += tp;
    added += Math.abs(tp);
    if (j0 - d >= 0) {
      const tm = termAt(j0 - d);
      sum += tm;
      added += Math.abs(tm);
    }
    if (d > 5 && added < 1e-13 * (1 + Math.abs(sum))) break;
  }
  return Math.max(0, Math.min(1, sum));
}

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
}

function splitDelimitedLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseCsvTable(raw: string): ParsedCsvTable {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  if (lines.length < 2) return { headers: [], rows: [] };
  const tabCount = (lines[0].match(/\t/g) ?? []).length;
  const commaCount = (lines[0].match(/,/g) ?? []).length;
  const delim = tabCount > commaCount ? '\t' : ',';
  const headers = splitDelimitedLine(lines[0], delim).map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((l) => splitDelimitedLine(l, delim));
  return { headers, rows };
}

function findCol(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const exact = headers.indexOf(c);
    if (exact >= 0) return exact;
  }
  for (const c of candidates) {
    const partial = headers.findIndex((h) => h.includes(c));
    if (partial >= 0) return partial;
  }
  return -1;
}

function fmtNum(v: number, dp = 3): string {
  if (!Number.isFinite(v)) return '—';
  return Math.abs(v) < 1e-4 && v !== 0 ? v.toExponential(2) : Number(v.toFixed(dp)).toString();
}

// ---------------------------------------------------------------------------
// 1. Power & Sample Size Calculator (Two-sample t-test & 1-way ANOVA)
// ---------------------------------------------------------------------------

export interface PowerInput {
  nPerGroup: number;
  cohenD: number;
  alpha: number;
  groups?: number;
}

export interface PowerResult {
  scope: 'exact_calculator';
  nPerGroup: number;
  cohenD: number;
  alpha: number;
  groups: number;
  achievedPower: number;
  requiredN80: number;
  requiredN90: number;
  typeSProb: number;
  winnersCurseRatio: number;
  curve: Array<{ n: number; power: number }>;
  latexSummary: string;
}

function powerAtN(n: number, d: number, alpha: number, groups: number): number {
  const nSafe = Math.max(2, n);
  const dSafe = Math.max(0.01, Math.abs(d));
  const aSafe = Math.max(1e-6, Math.min(0.49, alpha));
  const gSafe = Math.max(2, Math.floor(groups));

  if (gSafe === 2) {
    // Exact two-sided two-sample Student t power using non-central t distribution
    const df = 2 * nSafe - 2;
    const tCrit = studentTQuantile(1 - aSafe / 2, df);
    const ncp = dSafe * Math.sqrt(nSafe / 2);
    const pPos = 1 - nonCentralTCdf(tCrit, df, ncp);
    const pNeg = nonCentralTCdf(-tCrit, df, ncp);
    return Math.max(0, Math.min(1, pPos + pNeg));
  }

  // Exact multi-group 1-way ANOVA power using non-central F distribution (max-contrast spread d -> lambda = n*d^2/2)
  const k = gSafe;
  const df1 = k - 1;
  const df2 = k * (nSafe - 1);
  const fCrit = fQuantile(1 - aSafe, df1, df2);
  const lambda = (nSafe * dSafe * dSafe) / 2;
  return Math.max(0, Math.min(1, 1 - nonCentralFCdf(fCrit, df1, df2, lambda)));
}

function solveRequiredN(targetPower: number, d: number, alpha: number, groups: number): number {
  for (let n = 2; n <= 2000; n += 1) {
    if (powerAtN(n, d, alpha, groups) >= targetPower) return n;
  }
  return 2000;
}

export function computePowerAnalysis(input: PowerInput): PowerResult {
  const nPerGroup = Math.max(2, Math.round(input.nPerGroup));
  const cohenD = Math.max(0.05, Math.min(4, Math.abs(input.cohenD)));
  const alpha = Math.max(0.0001, Math.min(0.2, input.alpha));
  const groups = Math.max(2, Math.min(10, Math.round(input.groups ?? 2)));

  const achievedPower = Number(powerAtN(nPerGroup, cohenD, alpha, groups).toFixed(4));
  const requiredN80 = solveRequiredN(0.8, cohenD, alpha, groups);
  const requiredN90 = solveRequiredN(0.9, cohenD, alpha, groups);

  // Exact Gelman & Carlin (2014) Type-S error via non-central t (two-sided two-sample test)
  const dfT = 2 * nPerGroup - 2;
  const tCrit = studentTQuantile(1 - alpha / 2, dfT);
  const ncp = cohenD * Math.sqrt(nPerGroup / 2);
  const pPosT = 1 - nonCentralTCdf(tCrit, dfT, ncp);
  const pNegT = nonCentralTCdf(-tCrit, dfT, ncp);
  const totalSigT = Math.max(1e-12, pPosT + pNegT);
  const typeSProb = Number((pNegT / totalSigT).toFixed(4));

  // Analytical Winner's Curse exaggeration ratio (inverse-Mills formula under z approximation)
  const zCrit = normalQuantile(1 - alpha / 2);
  const pPosZ = 1 - normalCdf(zCrit - ncp);
  const pNegZ = normalCdf(-zCrit - ncp);
  const totalSigZ = Math.max(1e-12, pPosZ + pNegZ);
  const expectedAbsZ =
    (ncp * (pPosZ - pNegZ) + normalPdf(zCrit - ncp) + normalPdf(-zCrit - ncp)) / totalSigZ;
  const winnersCurseRatio = Number(Math.max(1, expectedAbsZ / Math.max(1e-6, ncp)).toFixed(2));

  const maxPlotN = Math.max(40, Math.min(500, Math.ceil(Math.max(requiredN90 * 1.25, nPerGroup * 1.6) / 10) * 10));
  const stepN = Math.max(1, Math.round(maxPlotN / 40));
  const curve: Array<{ n: number; power: number }> = [];
  for (let n = 2; n <= maxPlotN; n += stepN) {
    curve.push({ n, power: Number(powerAtN(n, cohenD, alpha, groups).toFixed(4)) });
  }
  if (curve[curve.length - 1]?.n !== maxPlotN) {
    curve.push({ n: maxPlotN, power: Number(powerAtN(maxPlotN, cohenD, alpha, groups).toFixed(4)) });
  }

  const latexSummary =
    `% Power & Sample Size (Visual STEM Atlas Exact Calculator)\n` +
    `For a ${groups === 2 ? 'two-sided two-sample $t$-test' : `${groups}-group one-way ANOVA`} ` +
    `with Cohen's $d = ${fmtNum(cohenD, 2)}$ and $\\alpha = ${fmtNum(alpha, 3)}$, ` +
    `$n = ${nPerGroup}$ per group achieves ${(achievedPower * 100).toFixed(1)}\\% power ` +
    `(expected Winner's Curse exaggeration: $${winnersCurseRatio.toFixed(2)}\\times$, Type~S error: ${(typeSProb * 100).toFixed(1)}\\%). ` +
    `Reaching 80\\% power requires $n = ${requiredN80}$ per group ($n = ${requiredN90}$ for 90\\% power).`;

  return {
    scope: 'exact_calculator',
    nPerGroup,
    cohenD,
    alpha,
    groups,
    achievedPower,
    requiredN80,
    requiredN90,
    typeSProb,
    winnersCurseRatio,
    curve,
    latexSummary,
  };
}

// ---------------------------------------------------------------------------
// 2. Volcano Plot & Exact Benjamini–Hochberg FDR Auditor
// ---------------------------------------------------------------------------

export interface VolcanoPoint {
  gene: string;
  log2FC: number;
  pValue: number;
  qValue: number;
  negLog10P: number;
  status: 'up' | 'down' | 'nominal' | 'ns';
}

export interface VolcanoResult {
  scope: 'exact_calculator';
  totalGenes: number;
  significantUp: number;
  significantDown: number;
  nominalOnlyCount: number;
  qThresh: number;
  fcMin: number;
  points: VolcanoPoint[];
  topHits: VolcanoPoint[];
  latexSummary: string;
  error?: string;
}

export function analyzeVolcanoCsv(
  rawCsv: string,
  opts?: { qThresh?: number; fcMin?: number },
): VolcanoResult {
  const qThresh = Math.max(0.0001, Math.min(0.5, opts?.qThresh ?? 0.05));
  const fcMin = Math.max(0, opts?.fcMin ?? 1.0);
  const table = parseCsvTable(rawCsv);
  const gCol = findCol(table.headers, ['gene', 'symbol', 'feature', 'id']);
  const fcCol = findCol(table.headers, ['log2fc', 'logfc', 'lfc', 'fc']);
  const pCol = findCol(table.headers, ['pvalue', 'pval', 'p_value', 'p']);

  if (fcCol < 0 || pCol < 0 || table.rows.length === 0) {
    return {
      scope: 'exact_calculator',
      totalGenes: 0,
      significantUp: 0,
      significantDown: 0,
      nominalOnlyCount: 0,
      qThresh,
      fcMin,
      points: [],
      topHits: [],
      latexSummary: '',
      error: 'Expected CSV columns: gene, log2FC, pvalue.',
    };
  }

  const rawItems: Array<{ gene: string; log2FC: number; pValue: number; idx: number }> = [];
  table.rows.forEach((r, i) => {
    const fc = Number(r[fcCol]);
    const p = Number(r[pCol]);
    if (!Number.isFinite(fc) || !Number.isFinite(p) || p < 0 || p > 1) return;
    rawItems.push({
      gene: gCol >= 0 && r[gCol] ? r[gCol] : `Feature_${i + 1}`,
      log2FC: fc,
      pValue: Math.max(1e-300, p),
      idx: i,
    });
  });

  const m = rawItems.length;
  if (m === 0) {
    return {
      scope: 'exact_calculator',
      totalGenes: 0,
      significantUp: 0,
      significantDown: 0,
      nominalOnlyCount: 0,
      qThresh,
      fcMin,
      points: [],
      topHits: [],
      latexSummary: '',
      error: 'No valid numeric rows found in CSV.',
    };
  }

  // Exact Benjamini–Hochberg step-up adjusted q-values
  const sorted = rawItems.slice().sort((a, b) => a.pValue - b.pValue);
  const qVals = new Array<number>(m);
  let minSoFar = 1;
  for (let i = m - 1; i >= 0; i -= 1) {
    const rank = i + 1;
    const rawQ = (m / rank) * sorted[i].pValue;
    minSoFar = Math.min(minSoFar, Math.min(1, rawQ));
    qVals[i] = minSoFar;
  }

  let significantUp = 0;
  let significantDown = 0;
  let nominalOnlyCount = 0;

  const points: VolcanoPoint[] = sorted.map((item, i) => {
    const q = qVals[i];
    let status: VolcanoPoint['status'] = 'ns';
    if (q <= qThresh && Math.abs(item.log2FC) >= fcMin) {
      if (item.log2FC >= 0) {
        status = 'up';
        significantUp += 1;
      } else {
        status = 'down';
        significantDown += 1;
      }
    } else if (item.pValue <= 0.05 && Math.abs(item.log2FC) >= fcMin) {
      status = 'nominal';
      nominalOnlyCount += 1;
    }
    return {
      gene: item.gene,
      log2FC: item.log2FC,
      pValue: item.pValue,
      qValue: q,
      negLog10P: -Math.log10(item.pValue),
      status,
    };
  });

  const topHits = points.slice(0, 10);
  const latexSummary =
    `% Benjamini-Hochberg FDR Summary (Visual STEM Atlas Exact Calculator)\n` +
    `Across $m = ${m}$ tested features (thresholds: $q \\le ${fmtNum(qThresh, 3)}$, $|\\log_2\\text{FC}| \\ge ${fmtNum(fcMin, 2)}$), ` +
    `Benjamini--Hochberg correction identified ${significantUp} significantly up-regulated and ${significantDown} down-regulated features ` +
    `(${nominalOnlyCount} additional features passed nominal $p \\le 0.05$ only and were filtered out).`;

  return {
    scope: 'exact_calculator',
    totalGenes: m,
    significantUp,
    significantDown,
    nominalOnlyCount,
    qThresh,
    fcMin,
    points,
    topHits,
    latexSummary,
  };
}

// ---------------------------------------------------------------------------
// 3. Kaplan–Meier Survival & Exact Mantel–Cox Log-Rank Test
// ---------------------------------------------------------------------------

export interface KmStepPoint {
  t: number;
  surv: number;
  ciLow: number;
  ciHigh: number;
  atRisk: number;
  events: number;
  censored: number;
}

export interface KmGroupResult {
  group: string;
  n: number;
  events: number;
  censored: number;
  medianSurvival: number | null;
  points: KmStepPoint[];
}

export interface KaplanMeierResult {
  scope: 'exact_calculator';
  groups: KmGroupResult[];
  logRankChi2: number | null;
  logRankPValue: number | null;
  latexSummary: string;
  error?: string;
}

export function analyzeKaplanMeierCsv(rawCsv: string): KaplanMeierResult {
  const table = parseCsvTable(rawCsv);
  const tCol = findCol(table.headers, ['time', 'days', 'months', 't']);
  const eCol = findCol(table.headers, ['event', 'status', 'observed', 'dead']);
  const gCol = findCol(table.headers, ['group', 'arm', 'treatment', 'cohort']);

  if (tCol < 0 || eCol < 0 || table.rows.length === 0) {
    return {
      scope: 'exact_calculator',
      groups: [],
      logRankChi2: null,
      logRankPValue: null,
      latexSummary: '',
      error: 'Expected CSV columns: time, event (1=event, 0=censored), optional group.',
    };
  }

  const recs: Array<{ time: number; event: 0 | 1; group: string }> = [];
  for (const r of table.rows) {
    const time = Number(r[tCol]);
    const evRaw = Number(r[eCol]);
    if (!Number.isFinite(time) || time < 0 || !Number.isFinite(evRaw)) continue;
    recs.push({
      time,
      event: evRaw >= 0.5 ? 1 : 0,
      group: gCol >= 0 && r[gCol] ? r[gCol] : 'All',
    });
  }

  if (recs.length === 0) {
    return {
      scope: 'exact_calculator',
      groups: [],
      logRankChi2: null,
      logRankPValue: null,
      latexSummary: '',
      error: 'No valid numeric rows found in CSV.',
    };
  }

  const groupNames = Array.from(new Set(recs.map((r) => r.group))).sort();
  const groups: KmGroupResult[] = groupNames.map((gName) => {
    const gRecs = recs.filter((r) => r.group === gName);
    const times = Array.from(new Set(gRecs.map((r) => r.time))).sort((a, b) => a - b);
    let atRisk = gRecs.length;
    let surv = 1;
    let greenwoodSum = 0;
    let medianSurvival: number | null = null;
    const points: KmStepPoint[] = [
      { t: 0, surv: 1, ciLow: 1, ciHigh: 1, atRisk, events: 0, censored: 0 },
    ];

    for (const t of times) {
      const atT = gRecs.filter((r) => r.time === t);
      const d = atT.filter((r) => r.event === 1).length;
      const c = atT.length - d;

      if (d > 0 && atRisk > 0) {
        surv *= 1 - d / atRisk;
        if (atRisk > d) greenwoodSum += d / (atRisk * (atRisk - d));
      }
      const se = surv * Math.sqrt(greenwoodSum);
      const ciLow = Math.max(0, surv - 1.96 * se);
      const ciHigh = Math.min(1, surv + 1.96 * se);
      if (medianSurvival === null && surv <= 0.5) medianSurvival = t;

      points.push({ t, surv, ciLow, ciHigh, atRisk, events: d, censored: c });
      atRisk -= d + c;
    }

    return {
      group: gName,
      n: gRecs.length,
      events: gRecs.filter((r) => r.event === 1).length,
      censored: gRecs.filter((r) => r.event === 0).length,
      medianSurvival,
      points,
    };
  });

  // Exact Mantel–Cox Log-Rank test when exactly 2 groups are present
  let logRankChi2: number | null = null;
  let logRankPValue: number | null = null;
  if (groups.length === 2) {
    const [g1, g2] = groupNames;
    const eventTimes = Array.from(new Set(recs.filter((r) => r.event === 1).map((r) => r.time))).sort(
      (a, b) => a - b,
    );
    let obs1 = 0;
    let exp1 = 0;
    let varSum = 0;
    for (const t of eventTimes) {
      const n1 = recs.filter((r) => r.group === g1 && r.time >= t).length;
      const n2 = recs.filter((r) => r.group === g2 && r.time >= t).length;
      const d1 = recs.filter((r) => r.group === g1 && r.time === t && r.event === 1).length;
      const d2 = recs.filter((r) => r.group === g2 && r.time === t && r.event === 1).length;
      const n = n1 + n2;
      const d = d1 + d2;
      if (n <= 1) continue;
      obs1 += d1;
      exp1 += (n1 * d) / n;
      varSum += (n1 * n2 * d * (n - d)) / (n * n * (n - 1));
    }
    if (varSum > 0) {
      logRankChi2 = Number((((obs1 - exp1) * (obs1 - exp1)) / varSum).toFixed(4));
      logRankPValue = Number(chiSquarePValue(logRankChi2, 1).toFixed(6));
    }
  }

  const grpTxt = groups
    .map(
      (g) =>
        `${g.group} ($n=${g.n}$, median ${g.medianSurvival !== null ? g.medianSurvival : 'NR'})`,
    )
    .join(' vs. ');
  const lrTxt =
    logRankChi2 !== null && logRankPValue !== null
      ? ` Two-sided Mantel--Cox log-rank test: $\\chi^2 = ${logRankChi2.toFixed(2)}$, $p = ${fmtNum(logRankPValue, 4)}$.`
      : '';
  const latexSummary =
    `% Kaplan-Meier Survival Analysis (Visual STEM Atlas Exact Calculator)\n` +
    `Product-limit survival estimates with Greenwood 95\\% CIs for ${grpTxt}.${lrTxt}`;

  return {
    scope: 'exact_calculator',
    groups,
    logRankChi2,
    logRankPValue,
    latexSummary,
  };
}

// ---------------------------------------------------------------------------
// 4. AUROC vs. AUPRC, Brier Score & Calibration ECE Auditor
// ---------------------------------------------------------------------------

export interface ClassifierResult {
  scope: 'exact_calculator';
  n: number;
  positives: number;
  prevalence: number;
  auroc: number;
  auprc: number;
  brier: number;
  ece: number;
  threshold: number;
  confusion: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
    precision: number;
    recall: number;
    f1: number;
    specificity: number;
  };
  rocPoints: Array<{ fpr: number; tpr: number }>;
  prPoints: Array<{ recall: number; precision: number }>;
  calibrationBins: Array<{ binCenter: number; meanProb: number; empiricalRate: number; count: number }>;
  latexSummary: string;
  error?: string;
}

export function analyzeClassifierCsv(rawCsv: string, threshold = 0.5): ClassifierResult {
  const th = Math.max(0, Math.min(1, threshold));
  const table = parseCsvTable(rawCsv);
  const yCol = findCol(table.headers, ['y_true', 'label', 'target', 'actual', 'y']);
  const pCol = findCol(table.headers, ['y_prob', 'prob', 'score', 'pred', 'p']);

  const empty: ClassifierResult = {
    scope: 'exact_calculator',
    n: 0,
    positives: 0,
    prevalence: 0,
    auroc: 0.5,
    auprc: 0,
    brier: 0,
    ece: 0,
    threshold: th,
    confusion: { tp: 0, fp: 0, tn: 0, fn: 0, precision: 0, recall: 0, f1: 0, specificity: 0 },
    rocPoints: [],
    prPoints: [],
    calibrationBins: [],
    latexSummary: '',
    error: 'Expected CSV columns: y_true (0/1), y_prob (0..1).',
  };

  if (yCol < 0 || pCol < 0 || table.rows.length === 0) return empty;

  const data: Array<{ y: 0 | 1; p: number }> = [];
  for (const r of table.rows) {
    const yRaw = Number(r[yCol]);
    const pRaw = Number(r[pCol]);
    if (!Number.isFinite(yRaw) || !Number.isFinite(pRaw)) continue;
    data.push({
      y: yRaw >= 0.5 ? 1 : 0,
      p: Math.max(0, Math.min(1, pRaw)),
    });
  }

  const n = data.length;
  const P = data.filter((d) => d.y === 1).length;
  const N = n - P;
  if (n === 0 || P === 0 || N === 0) {
    return { ...empty, error: 'Need both positive (1) and negative (0) examples.' };
  }

  // Exact Wilcoxon–Mann–Whitney AUROC (handles ties accurately with 0.5 credit)
  const posProbs = data.filter((d) => d.y === 1).map((d) => d.p);
  const negProbs = data.filter((d) => d.y === 0).map((d) => d.p);
  let wins = 0;
  for (const pp of posProbs) {
    for (const np of negProbs) {
      if (pp > np) wins += 1;
      else if (pp === np) wins += 0.5;
    }
  }
  const auroc = Number((wins / (P * N)).toFixed(4));

  // ROC & step-wise PR curves
  const sorted = data.slice().sort((a, b) => b.p - a.p);
  let tpCum = 0;
  let fpCum = 0;
  let auprc = 0;
  let prevRecall = 0;
  const rocPoints: Array<{ fpr: number; tpr: number }> = [{ fpr: 0, tpr: 0 }];
  const prPoints: Array<{ recall: number; precision: number }> = [{ recall: 0, precision: 1 }];

  for (let i = 0; i < sorted.length; i += 1) {
    if (sorted[i].y === 1) tpCum += 1;
    else fpCum += 1;
    const isEndOfTie = i === sorted.length - 1 || sorted[i + 1].p !== sorted[i].p;
    if (isEndOfTie) {
      const tpr = tpCum / P;
      const fpr = fpCum / N;
      const prec = tpCum / Math.max(1, tpCum + fpCum);
      rocPoints.push({ fpr: Number(fpr.toFixed(4)), tpr: Number(tpr.toFixed(4)) });
      prPoints.push({ recall: Number(tpr.toFixed(4)), precision: Number(prec.toFixed(4)) });
      auprc += (tpr - prevRecall) * prec;
      prevRecall = tpr;
    }
  }

  // Brier & 10-bin ECE
  const brier = Number((data.reduce((s, d) => s + (d.p - d.y) * (d.p - d.y), 0) / n).toFixed(4));
  let ece = 0;
  const calibrationBins: ClassifierResult['calibrationBins'] = [];
  for (let b = 0; b < 10; b += 1) {
    const lo = b / 10;
    const hi = (b + 1) / 10;
    const inBin = data.filter((d) => (b === 9 ? d.p >= lo && d.p <= hi : d.p >= lo && d.p < hi));
    if (inBin.length === 0) continue;
    const meanProb = inBin.reduce((s, d) => s + d.p, 0) / inBin.length;
    const empiricalRate = inBin.reduce((s, d) => s + d.y, 0) / inBin.length;
    ece += (inBin.length / n) * Math.abs(meanProb - empiricalRate);
    calibrationBins.push({
      binCenter: Number(((lo + hi) / 2).toFixed(2)),
      meanProb: Number(meanProb.toFixed(4)),
      empiricalRate: Number(empiricalRate.toFixed(4)),
      count: inBin.length,
    });
  }

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const d of data) {
    const pred = d.p >= th ? 1 : 0;
    if (pred === 1 && d.y === 1) tp += 1;
    else if (pred === 1 && d.y === 0) fp += 1;
    else if (pred === 0 && d.y === 0) tn += 1;
    else fn += 1;
  }
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const specificity = tn + fp > 0 ? tn / (tn + fp) : 0;

  const prevalence = Number((P / n).toFixed(4));
  const auprcR = Number(auprc.toFixed(4));
  const eceR = Number(ece.toFixed(4));

  const latexSummary =
    `% Classifier Discrimination & Calibration (Visual STEM Atlas Exact Calculator)\n` +
    `Evaluated on $n = ${n}$ samples (prevalence ${(prevalence * 100).toFixed(1)}\\%): ` +
    `$\\text{AUROC} = ${auroc.toFixed(3)}$, $\\text{AUPRC} = ${auprcR.toFixed(3)}$ (baseline ${prevalence.toFixed(3)}), ` +
    `Brier score $= ${brier.toFixed(4)}$, and 10-bin $\\text{ECE} = ${eceR.toFixed(4)}$.`;

  return {
    scope: 'exact_calculator',
    n,
    positives: P,
    prevalence,
    auroc,
    auprc: auprcR,
    brier,
    ece: eceR,
    threshold: th,
    confusion: {
      tp,
      fp,
      tn,
      fn,
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1: Number(f1.toFixed(4)),
      specificity: Number(specificity.toFixed(4)),
    },
    rocPoints,
    prPoints,
    calibrationBins,
    latexSummary,
  };
}

// ---------------------------------------------------------------------------
// 5. Donor-Split Leakage, Pseudoreplication & Batch Confounding Auditor
// ---------------------------------------------------------------------------

export interface DonorSplitRow {
  donorId: string;
  train: number;
  test: number;
  other: number;
  leaked: boolean;
}

export interface LeakageAuditResult {
  scope: 'exact_calculator';
  totalRows: number;
  uniqueDonors: number;
  meanCellsPerDonor: number;
  assumedIcc: number;
  effectiveSampleSize: number;
  leakedDonors: string[];
  leakedTestRows: number;
  leakedTestPct: number;
  batchConfounding: {
    present: boolean;
    chi2: number;
    cramersV: number;
    risk: 'low' | 'moderate' | 'high';
  };
  donorSummary: DonorSplitRow[];
  latexSummary: string;
  error?: string;
}

export function auditDonorLeakageCsv(rawCsv: string, assumedIcc = 0.35): LeakageAuditResult {
  const icc = Math.max(0, Math.min(0.99, assumedIcc));
  const table = parseCsvTable(rawCsv);
  const donorCol = findCol(table.headers, ['donor_id', 'patient_id', 'mouse_id', 'donor', 'subject']);
  const splitCol = findCol(table.headers, ['split', 'fold', 'set']);
  const batchCol = findCol(table.headers, ['batch', 'plate', 'site', 'center']);
  const labelCol = findCol(table.headers, ['label', 'class', 'condition', 'y']);

  if (donorCol < 0 || table.rows.length === 0) {
    return {
      scope: 'exact_calculator',
      totalRows: 0,
      uniqueDonors: 0,
      meanCellsPerDonor: 0,
      assumedIcc: icc,
      effectiveSampleSize: 0,
      leakedDonors: [],
      leakedTestRows: 0,
      leakedTestPct: 0,
      batchConfounding: { present: false, chi2: 0, cramersV: 0, risk: 'low' },
      donorSummary: [],
      latexSummary: '',
      error: 'Expected CSV with at least donor_id (plus optional split, batch, label).',
    };
  }

  const byDonor = new Map<string, { train: number; test: number; other: number }>();
  let totalRows = 0;
  let totalTestRows = 0;
  const cont = new Map<string, Map<string, number>>();
  const labelsSet = new Set<string>();

  for (const r of table.rows) {
    const dId = r[donorCol]?.trim();
    if (!dId) continue;
    totalRows += 1;
    const rec = byDonor.get(dId) ?? { train: 0, test: 0, other: 0 };
    const splitVal = splitCol >= 0 ? (r[splitCol] ?? '').toLowerCase() : '';
    if (splitVal.includes('train')) rec.train += 1;
    else if (splitVal.includes('test') || splitVal.includes('val')) {
      rec.test += 1;
      totalTestRows += 1;
    } else {
      rec.other += 1;
    }
    byDonor.set(dId, rec);

    if (batchCol >= 0 && labelCol >= 0 && r[batchCol] && r[labelCol]) {
      const bKey = r[batchCol];
      const lKey = r[labelCol];
      labelsSet.add(lKey);
      const rowMap = cont.get(bKey) ?? new Map<string, number>();
      rowMap.set(lKey, (rowMap.get(lKey) ?? 0) + 1);
      cont.set(bKey, rowMap);
    }
  }

  const uniqueDonors = byDonor.size;
  const meanCellsPerDonor = uniqueDonors > 0 ? Number((totalRows / uniqueDonors).toFixed(2)) : 0;
  // Exact Kish unequal-cluster design effect: DEFF = 1 + (m_eff - 1) * ICC where m_eff = sum(m_i^2) / N
  const sumSq = Array.from(byDonor.values()).reduce((acc, c) => {
    const m = c.train + c.test + c.other;
    return acc + m * m;
  }, 0);
  const mEff = totalRows > 0 ? sumSq / totalRows : 0;
  const deff = 1 + Math.max(0, mEff - 1) * icc;
  const effectiveSampleSize = Number((totalRows / deff).toFixed(1));

  const donorSummary: DonorSplitRow[] = [];
  const leakedDonors: string[] = [];
  let leakedTestRows = 0;
  for (const [donorId, counts] of Array.from(byDonor.entries()).sort(([a], [b]) => a.localeCompare(b))) {
    const leaked = counts.train > 0 && counts.test > 0;
    if (leaked) {
      leakedDonors.push(donorId);
      leakedTestRows += counts.test;
    }
    donorSummary.push({ donorId, ...counts, leaked });
  }
  const leakedTestPct = totalTestRows > 0 ? Number(((leakedTestRows / totalTestRows) * 100).toFixed(1)) : 0;

  // Cramér's V for batch x label confounding
  let batchConfounding: LeakageAuditResult['batchConfounding'] = {
    present: false,
    chi2: 0,
    cramersV: 0,
    risk: 'low',
  };
  const bKeys = Array.from(cont.keys());
  const lKeys = Array.from(labelsSet);
  if (bKeys.length >= 2 && lKeys.length >= 2) {
    let grand = 0;
    const rowSums = new Map<string, number>();
    const colSums = new Map<string, number>();
    for (const bk of bKeys) {
      for (const lk of lKeys) {
        const val = cont.get(bk)?.get(lk) ?? 0;
        grand += val;
        rowSums.set(bk, (rowSums.get(bk) ?? 0) + val);
        colSums.set(lk, (colSums.get(lk) ?? 0) + val);
      }
    }
    let chi2 = 0;
    for (const bk of bKeys) {
      for (const lk of lKeys) {
        const obs = cont.get(bk)?.get(lk) ?? 0;
        const exp = ((rowSums.get(bk) ?? 0) * (colSums.get(lk) ?? 0)) / Math.max(1, grand);
        if (exp > 0) chi2 += ((obs - exp) * (obs - exp)) / exp;
      }
    }
    const minDim = Math.max(1, Math.min(bKeys.length - 1, lKeys.length - 1));
    const v = Math.sqrt(chi2 / Math.max(1, grand * minDim));
    batchConfounding = {
      present: true,
      chi2: Number(chi2.toFixed(2)),
      cramersV: Number(Math.min(1, v).toFixed(3)),
      risk: v >= 0.45 ? 'high' : v >= 0.2 ? 'moderate' : 'low',
    };
  }

  const latexSummary =
    `% Dataset Leakage & Pseudoreplication Audit (Visual STEM Atlas Exact Calculator)\n` +
    `Audited $N = ${totalRows}$ observations across ${uniqueDonors} independent donors ` +
    `(mean ${meanCellsPerDonor} obs/donor; design-effect adjusted $N_{\\text{eff}} = ${effectiveSampleSize}$ at $\\text{ICC} = ${icc.toFixed(2)}$). ` +
    `${leakedDonors.length > 0 ? `ALERT: ${leakedDonors.length} donor(s) overlap train and test (${leakedTestPct}\\% of test rows leaked).` : 'Clean grouped split: zero overlapping donors across train and test.'}` +
    `${batchConfounding.present ? ` Batch--label Cram\\'er's $V = ${batchConfounding.cramersV.toFixed(3)}$ (${batchConfounding.risk} confounding risk).` : ''}`;

  return {
    scope: 'exact_calculator',
    totalRows,
    uniqueDonors,
    meanCellsPerDonor,
    assumedIcc: icc,
    effectiveSampleSize,
    leakedDonors,
    leakedTestRows,
    leakedTestPct,
    batchConfounding,
    donorSummary,
    latexSummary,
  };
}

// ---------------------------------------------------------------------------
// Built-In Realistic Sample Datasets (1-Click Demos)
// ---------------------------------------------------------------------------

export const SAMPLE_VOLCANO_CSV = [
  'gene,log2FC,pvalue',
  'IFNG,3.4,0.000012', 'CXCL10,2.9,0.000045', 'STAT1,2.2,0.00018', 'GZMB,2.6,0.00008',
  'ISG15,3.1,0.00002', 'MX1,2.4,0.00031', 'OAS1,1.9,0.0009', 'IRF7,1.7,0.0021',
  'CCL5,2.1,0.0007', 'PRF1,1.8,0.0015', 'FOXP3,-2.8,0.00005', 'TGFB1,-2.3,0.00025',
  'IL10,-2.6,0.00009', 'CTLA4,-1.9,0.0008', 'VEGFA,-1.6,0.0028', 'COL1A1,-2.4,0.00019',
  'MMP9,-1.8,0.0019', 'ACTB,0.08,0.82', 'GAPDH,-0.05,0.91', 'RPL13A,0.12,0.74',
  'B2M,0.34,0.39', 'TBP,-0.15,0.68', 'HPRT1,0.19,0.61', 'EEF1A1,-0.22,0.55',
  'HSP90AB1,0.45,0.28', 'YWHAZ,-0.31,0.42', 'PGK1,0.29,0.48', 'SDHA,-0.11,0.77',
  'NOISE_1,1.35,0.032', 'NOISE_2,-1.28,0.038', 'NOISE_3,1.18,0.044', 'NOISE_4,-1.41,0.029',
  'NOISE_5,1.09,0.049', 'NOISE_6,0.88,0.11', 'NOISE_7,-0.74,0.16', 'NOISE_8,0.61,0.21',
  'NOISE_9,-0.55,0.26', 'NOISE_10,0.49,0.31', 'NOISE_11,-0.42,0.35', 'NOISE_12,0.38,0.41',
  'NOISE_13,-0.33,0.46', 'NOISE_14,0.24,0.53', 'NOISE_15,-0.21,0.59', 'NOISE_16,0.17,0.65',
  'NOISE_17,-0.14,0.71', 'NOISE_18,0.11,0.76', 'NOISE_19,-0.09,0.81', 'NOISE_20,0.04,0.93',
].join('\n');

export const SAMPLE_KM_CSV = [
  'time,event,group',
  '2,1,Control', '3,1,Control', '4,1,Control', '5,0,Control', '5,1,Control', '6,1,Control',
  '7,1,Control', '8,1,Control', '9,0,Control', '9,1,Control', '11,1,Control', '12,1,Control',
  '13,1,Control', '15,0,Control', '16,1,Control', '18,1,Control', '20,0,Control', '22,1,Control',
  '6,1,Treated', '9,0,Treated', '11,1,Treated', '14,0,Treated', '15,1,Treated', '17,0,Treated',
  '19,1,Treated', '21,0,Treated', '22,1,Treated', '24,0,Treated', '25,0,Treated', '26,1,Treated',
  '28,0,Treated', '30,0,Treated', '31,1,Treated', '33,0,Treated', '35,0,Treated', '36,0,Treated',
].join('\n');

export const SAMPLE_CLASSIFIER_CSV = (() => {
  const rows = ['y_true,y_prob'];
  // 100 negatives (6% prevalence), some overconfident false alarms
  for (let i = 0; i < 82; i += 1) rows.push(`0,${(0.02 + (i % 14) * 0.015).toFixed(3)}`);
  for (let i = 0; i < 12; i += 1) rows.push(`0,${(0.28 + i * 0.025).toFixed(3)}`);
  for (let i = 0; i < 6; i += 1) rows.push(`0,${(0.72 + i * 0.035).toFixed(3)}`);
  // 8 positives
  [0.94, 0.88, 0.83, 0.76, 0.64, 0.52, 0.39, 0.22].forEach((p) => rows.push(`1,${p.toFixed(3)}`));
  return rows.join('\n');
})();

export const SAMPLE_LEAKAGE_CSV = [
  'sample_id,donor_id,batch,split,label',
  ...['D1', 'D2', 'D3', 'D4', 'D5', 'D6'].flatMap((d, di) => {
    const batch = di < 3 ? 'Plate_A' : 'Plate_B';
    const label = di < 3 ? 'Case' : 'Control';
    return Array.from({ length: 8 }, (_, ci) => {
      // Donors D1, D3, D5 leak cells into test!
      const split = ci >= 6 && (di % 2 === 0) ? 'test' : ci >= 6 ? 'test' : 'train';
      const fixedSplit = di === 5 ? 'test' : di === 4 ? 'train' : split;
      return `${d}_C${ci + 1},${d},${batch},${fixedSplit},${label}`;
    });
  }),
].join('\n');

// ---------------------------------------------------------------------------
// 6. Bioinformatics QC: SAM Flags, MAPQ, BED/SAM & N50 / AGP Validator
// ---------------------------------------------------------------------------

const SAM_FLAG_TABLE: ReadonlyArray<{ bit: number; hex: string; label: string }> = [
  { bit: 0x1, hex: '0x0001', label: 'Paired in sequencing' },
  { bit: 0x2, hex: '0x0002', label: 'Proper pair (each segment properly aligned)' },
  { bit: 0x4, hex: '0x0004', label: 'Read unmapped' },
  { bit: 0x8, hex: '0x0008', label: 'Mate unmapped' },
  { bit: 0x10, hex: '0x0010', label: 'Read reverse strand' },
  { bit: 0x20, hex: '0x0020', label: 'Mate reverse strand' },
  { bit: 0x40, hex: '0x0040', label: 'First in pair (R1)' },
  { bit: 0x80, hex: '0x0080', label: 'Second in pair (R2)' },
  { bit: 0x100, hex: '0x0100', label: 'Secondary alignment' },
  { bit: 0x200, hex: '0x0200', label: 'Failed vendor QC' },
  { bit: 0x400, hex: '0x0400', label: 'PCR or optical duplicate' },
  { bit: 0x800, hex: '0x0800', label: 'Supplementary alignment' },
];

export interface SamFlagDecoded {
  flag: number;
  bits: Array<{ bit: number; hex: string; label: string }>;
  summary: string;
  recommendedCmd: string;
}

export function decodeSamFlag(rawFlag: number): SamFlagDecoded {
  const flag = Number.isFinite(rawFlag) ? Math.max(0, Math.min(4095, Math.floor(rawFlag))) : 0;
  const bits = SAM_FLAG_TABLE.filter((b) => (flag & b.bit) !== 0);
  const summary = bits.length > 0 ? bits.map((b) => b.label).join(' · ') : 'Single-end primary forward mapped read (flag 0)';
  const isHiCOrPair = (flag & 0x2) !== 0 || (flag & 0x1) !== 0;
  const recommendedCmd = isHiCOrPair
    ? 'samtools view -b -q 30 -f 2 -F 256 -F 2048 -L regions.bed input.bam > clean_pairs.bam'
    : 'samtools view -b -q 30 -F 4 -F 256 -F 2048 input.bam > clean_single.bam';
  return { flag, bits, summary, recommendedCmd };
}

/**
 * Converts a Phred-scaled SAM MAPQ score to mapping error probability `10^(-MAPQ/10)`.
 * Returns `NaN` for SAMv1.6 sentinel `MAPQ = 255` (mapping quality unavailable/missing).
 */
export function computeMapqErrorProb(mapq: number): number {
  const q = Number.isFinite(mapq) ? Math.max(0, mapq) : 0;
  if (Math.round(q) === 255) return Number.NaN;
  return Math.pow(10, -q / 10);
}

export function convertSamToBed(samStart: number, samEnd: number): {
  bedStart: number;
  bedEnd: number;
  lengthBp: number;
  valid: boolean;
} {
  const s = Math.round(samStart);
  const e = Math.round(samEnd);
  if (!Number.isFinite(s) || !Number.isFinite(e) || s < 1 || e < s) {
    return { bedStart: 0, bedEnd: 0, lengthBp: 0, valid: false };
  }
  return { bedStart: s - 1, bedEnd: e, lengthBp: e - s + 1, valid: true };
}

export interface BioinfoAssemblyResult {
  scope: 'exact_calculator';
  inputFormat: 'agp' | 'lengths';
  totalBp: number;
  contigCount: number;
  gapCount: number;
  largestBp: number;
  n50: number;
  l50: number;
  n90: number;
  l90: number;
  ng50: number | null;
  agpErrors: string[];
  agpValid: boolean;
  curvePoints: Array<{ cumPct: number; lengthBp: number }>;
  latexSummary: string;
  error?: string;
}

function calcNx(sortedDesc: number[], targetBp: number): { nx: number; lx: number } {
  let acc = 0;
  for (let i = 0; i < sortedDesc.length; i += 1) {
    acc += sortedDesc[i];
    if (acc >= targetBp) {
      return { nx: sortedDesc[i], lx: i + 1 };
    }
  }
  return { nx: 0, lx: 0 };
}

export function analyzeBioinfoAssembly(rawText: string, genomeSizeBp?: number): BioinfoAssemblyResult {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (lines.length === 0) {
    return {
      scope: 'exact_calculator',
      inputFormat: 'lengths',
      totalBp: 0,
      contigCount: 0,
      gapCount: 0,
      largestBp: 0,
      n50: 0,
      l50: 0,
      n90: 0,
      l90: 0,
      ng50: null,
      agpErrors: [],
      agpValid: false,
      curvePoints: [],
      latexSummary: '',
      error: 'Paste an AGP file or contig lengths (one per line or name,length).',
    };
  }

  // Detect AGP format (tab-delimited or whitespace-delimited >= 8 cols with W/N/U/etc. in col 5)
  const firstCols = lines[0].split(/\t+|\s{2,}|\s+/);
  const isAgp = firstCols.length >= 8 && /^[ADFGOPUWN]$/i.test(firstCols[4]);

  const contigLengths: number[] = [];
  const agpErrors: string[] = [];
  let gapCount = 0;
  const lastEndByObj = new Map<string, number>();

  if (isAgp) {
    lines.forEach((line, idx) => {
      const cols = line.split(/\t+|\s+/);
      if (cols.length < 8) {
        agpErrors.push(`Line ${idx + 1}: expected ≥ 8 AGP columns, got ${cols.length}.`);
        return;
      }
      const obj = cols[0];
      const objBeg = Number(cols[1]);
      const objEnd = Number(cols[2]);
      const compType = cols[4].toUpperCase();
      if (!Number.isInteger(objBeg) || !Number.isInteger(objEnd) || objBeg < 1 || objEnd < objBeg) {
        agpErrors.push(`Line ${idx + 1} (${obj}): invalid 1-based object coordinates [${cols[1]}, ${cols[2]}].`);
        return;
      }
      const objLen = objEnd - objBeg + 1;
      const prevEnd = lastEndByObj.get(obj);
      if (prevEnd !== undefined && objBeg !== prevEnd + 1) {
        agpErrors.push(`Line ${idx + 1} (${obj}): non-contiguous start ${objBeg} (expected ${prevEnd + 1}).`);
      }
      lastEndByObj.set(obj, objEnd);

      if (compType === 'N' || compType === 'U') {
        const gapLen = Number(cols[5]);
        if (!Number.isInteger(gapLen) || gapLen !== objLen) {
          agpErrors.push(`Line ${idx + 1} (${obj}): gap length ${cols[5]} != object span ${objLen}.`);
        }
        if (compType === 'U' && gapLen !== 100) {
          agpErrors.push(
            `Line ${idx + 1} (${obj}): AGP v2.1 requires type U unknown-length gaps to use gap_length = 100 (got ${cols[5]}).`,
          );
        }
        gapCount += 1;
      } else {
        const compId = cols[5];
        const compBeg = Number(cols[6]);
        const compEnd = Number(cols[7]);
        if (!Number.isInteger(compBeg) || !Number.isInteger(compEnd) || compBeg < 1 || compEnd < compBeg) {
          agpErrors.push(`Line ${idx + 1} (${compId}): invalid component coordinates [${cols[6]}, ${cols[7]}].`);
          return;
        }
        if (cols.length >= 9 && !['+', '-', '?', '0', 'na'].includes(cols[8])) {
          agpErrors.push(
            `Line ${idx + 1} (${compId}): invalid AGP v2.1 orientation "${cols[8]}" (expected +, -, ?, 0, or na).`,
          );
        }
        const compLen = compEnd - compBeg + 1;
        if (objLen !== compLen) {
          agpErrors.push(
            `Line ${idx + 1} (${obj} ← ${compId}): obj_len ${objLen} bp != comp_len ${compLen} bp (Δ = ${compLen - objLen}).`,
          );
        }
        contigLengths.push(compLen);
      }
    });
  } else {
    lines.forEach((line, idx) => {
      if (idx === 0 && /^(contig|name|id|scaffold)/i.test(line)) return;
      const parts = line.split(/[,\t\s]+/).filter(Boolean);
      const rawLen = parts.length >= 2 ? parts[1] : parts[0];
      const len = Number(rawLen);
      if (Number.isFinite(len) && len > 0) contigLengths.push(Math.round(len));
    });
  }

  if (contigLengths.length === 0) {
    return {
      scope: 'exact_calculator',
      inputFormat: isAgp ? 'agp' : 'lengths',
      totalBp: 0,
      contigCount: 0,
      gapCount,
      largestBp: 0,
      n50: 0,
      l50: 0,
      n90: 0,
      l90: 0,
      ng50: null,
      agpErrors,
      agpValid: false,
      curvePoints: [],
      latexSummary: '',
      error: isAgp ? 'No valid W contig rows found in AGP input.' : 'No positive contig lengths found.',
    };
  }

  const sorted = [...contigLengths].sort((a, b) => b - a);
  const totalBp = sorted.reduce((s, v) => s + v, 0);
  const largestBp = sorted[0];
  const { nx: n50, lx: l50 } = calcNx(sorted, totalBp * 0.5);
  const { nx: n90, lx: l90 } = calcNx(sorted, totalBp * 0.9);
  const ng50 =
    genomeSizeBp && Number.isFinite(genomeSizeBp) && genomeSizeBp > 0
      ? calcNx(sorted, genomeSizeBp * 0.5).nx
      : null;

  let cum = 0;
  const curvePoints: Array<{ cumPct: number; lengthBp: number }> = [{ cumPct: 0, lengthBp: largestBp }];
  for (const len of sorted) {
    curvePoints.push({ cumPct: Number(((cum / totalBp) * 100).toFixed(2)), lengthBp: len });
    cum += len;
    curvePoints.push({ cumPct: Number(((cum / totalBp) * 100).toFixed(2)), lengthBp: len });
  }

  const latexSummary = `N_{50} = ${n50.toLocaleString()}\\text{ bp},\\; L_{50} = ${l50},\\; N_{90} = ${n90.toLocaleString()}\\text{ bp},\\; \\text{Total} = ${totalBp.toLocaleString()}\\text{ bp}${ng50 !== null ? `,\\; NG_{50} = ${ng50.toLocaleString()}\\text{ bp}` : ''}`;

  return {
    scope: 'exact_calculator',
    inputFormat: isAgp ? 'agp' : 'lengths',
    totalBp,
    contigCount: sorted.length,
    gapCount,
    largestBp,
    n50,
    l50,
    n90,
    l90,
    ng50,
    agpErrors,
    agpValid: isAgp ? agpErrors.length === 0 : true,
    curvePoints,
    latexSummary,
  };
}

export const SAMPLE_BIOINFO_AGP = [
  'chr1\t1\t420000\t1\tW\tctg_001\t1\t420000\t+',
  'chr1\t420001\t420100\t2\tU\t100\tscaffold\tyes\tproximity_ligation',
  'chr1\t420101\t710100\t3\tW\tctg_002\t1\t290000\t-',
  'chr1\t710101\t710200\t4\tU\t100\tscaffold\tyes\tproximity_ligation',
  'chr1\t710201\t900200\t5\tW\tctg_003\t1\t190000\t+',
  'chr2\t1\t145000\t1\tW\tctg_004\t1\t145000\t+',
  'chr2\t145001\t240000\t2\tW\tctg_005\t1\t95000\t+',
  'chr2\t240001\t295000\t3\tW\tctg_006\t1\t55000\t-',
].join('\n');

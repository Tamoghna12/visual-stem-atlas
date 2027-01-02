export interface Group { name: string; values: number[] }
export interface Interval { low: number; high: number }
export interface Comparison {
  a: string;
  b: string;
  diff: number;
  ci: Interval | null;
  p: number;
  /** Rank tests only: +1 if b tends to be higher, -1 if lower. The median difference can disagree. */
  direction?: number;
}

export type TestId = 'welch' | 'paired-t' | 'mann-whitney' | 'wilcoxon'
  | 'anova-tukey' | 'anova-dunnett' | 'welch-anova' | 'kruskal';

export interface TestResult {
  test: TestId;
  statistic: { symbol: 't' | 'U' | 'W' | 'F' | 'H'; value: number; df: number[] };
  p: number;
  effect: { name: string; value: number; ci: Interval | null } | null;
  /** `diff` is b minus a. */
  comparisons: Comparison[];
  /** Plain-words caveats, such as tied values. */
  notes: string[];
}

export type Outcome = { ok: true; result: TestResult } | { ok: false; reason: string };

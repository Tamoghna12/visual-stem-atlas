# Guided Analysis, Stage 1 (Comparing Groups) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student who does not program can go from a question about their experiment to the right group comparison, a figure and a methods sentence, and learn why.

**Architecture:** All statistics, decisions and text are pure functions in `src/analysis/` with no DOM. One view, `src/ui/guidedView.ts`, draws the steps and holds the state, mounted from the existing Tools screen at `#/tools?tool=guide`.

**Tech Stack:** TypeScript, vitest 4, hand-written SVG. Reference values from SciPy 1.15.3 (dev machine only).

**Spec:** `docs/superpowers/specs/2027-01-02-guided-analysis-design.md`

## Global Constraints

- No new dependencies. No `eval()` or `new Function()`. No `@types/node` in `tsconfig.json`.
- `src/analysis/` is zero-DOM: no `window`, `document`, `localStorage`.
- Data never leaves the browser; nothing is added to the MCP server. Do not add `guide` to `CalculatorId`.
- Plain words first, the statistical term after it.
- The tool never removes an outlier and never picks a test from its p-value.
- A design it does not cover is refused by name, never approximated.
- All tests two-sided, alpha 0.05, 95% intervals.
- Verify with `npm run typecheck && npm test && npm run build`; commit the regenerated `api/mcp.js`.
- Work on `feat/guided-analysis`. Do not merge or push without asking. Leave `.github/context-mode/` out.

## Review Focus

1. Pasted decimal commas (`4,1`) or thousands separators: read correctly or reported by cell, never silently dropped (Task 4).
2. A group with one value, or all values identical: a plain explanation, never `NaN` (Tasks 2, 3).
3. Log transform with zero or negative values: refused with the reason (Task 4).
4. Ties in rank tests: switch to the tie-corrected approximation and say so (Tasks 2, 3).
5. Paired data with a missing partner: the row is named and left out only after the student is told (Task 4).

## Shared types (`src/analysis/types.ts`, created in Task 2)

```ts
export interface Group { name: string; values: number[] }
export interface Interval { low: number; high: number }
export interface Comparison { a: string; b: string; diff: number; ci: Interval | null; p: number }
export type TestId = 'welch' | 'paired-t' | 'mann-whitney' | 'wilcoxon'
  | 'anova-tukey' | 'anova-dunnett' | 'welch-anova' | 'kruskal';
export interface TestResult {
  test: TestId;
  statistic: { symbol: 't' | 'U' | 'W' | 'F' | 'H'; value: number; df: number[] };
  p: number;
  effect: { name: string; value: number; ci: Interval | null } | null;
  comparisons: Comparison[];   // `diff` is b minus a
  notes: string[];             // plain-words caveats, e.g. ties
}
export type Outcome = { ok: true; result: TestResult } | { ok: false; reason: string };
```

---

### Task 1: Reference values and multiple-comparison distributions

**Files:** Create `scripts/makeStatsReference.py`, `src/__tests__/fixtures/statsReference.json`, `src/analysis/distributions.ts`, `src/__tests__/analysisDistributions.test.ts`.

**Interfaces — Produces:**
- `studentizedRangeCdf(q: number, k: number, df: number): number`
- `studentizedRangeQuantile(p: number, k: number, df: number): number`
- `dunnettCdf(c: number, ns: number[], controlN: number, df: number): number` (probability that every |t| is at most `c`)
- `dunnettQuantile(p: number, ns: number[], controlN: number, df: number): number`

- [ ] **Step 1:** Write the script. It writes one JSON object keyed by test, each entry holding inputs and SciPy's outputs, for: the base groups `a=[4.1,5.0,4.6,5.4,4.8]`, `b=[6.2,5.9,7.1,6.6,6.0]`, `c=[7.9,8.8,7.2,9.1,8.3]`; unequal sizes (3, 7, 12); a tied set (`[1,2,2,3,3,3]` vs `[2,3,4,4,5]`); n = 3 per group; studentized range at k ∈ {3,4,6}, df ∈ {4, 7.3, 12, 60}; Dunnett with unequal n. Welch ANOVA, Games-Howell and Dunn are computed in the script from their published formulas, with the formula cited in a comment. Run `python3 -I scripts/makeStatsReference.py`.
- [ ] **Step 2:** Failing tests: `studentizedRangeCdf(3.5,3,12)` ≈ 0.9300045147 and `(4.0,4,7.3)` ≈ 0.9091802937 (within 1e-6); every fixture CDF within 1e-6; quantile inverts the CDF to 1e-5; `1 - dunnettCdf` at the observed statistics for a (control) vs b, c ≈ 0.002113 and 2.335e-7 (within 2e-4 and 1e-6).
- [ ] **Step 3:** Run `npx vitest run src/__tests__/analysisDistributions.test.ts`; expect failure, module not found.
- [ ] **Step 4:** Implement with Gauss-Legendre quadrature, reusing `normalCdf`, `normalPdf` and `logGamma` from `statsEngine.ts`. Integrate over the chi distribution of the pooled SD (outer) and the normal variate (inner).
- [ ] **Step 5:** Run the test, expect pass. Commit `feat: studentized range and Dunnett distributions, checked against SciPy`.

### Task 2: Two-group tests

**Files:** Create `src/analysis/types.ts`, `src/analysis/twoGroups.ts`, `src/__tests__/analysisTwoGroups.test.ts`.

**Interfaces — Consumes:** `studentTCdf`, `studentTQuantile`, `normalCdf`. **Produces:** `welchT(a: Group, b: Group): Outcome`, `pairedT(a, b)`, `mannWhitney(a, b)`, `wilcoxonSignedRank(a, b)`, and `ranks(values: number[]): number[]` (midranks).

- Effects: `welch` → difference in means with Welch interval, plus a note giving Hedges' g; `paired-t` → mean of differences; rank tests → Hodges-Lehmann shift with its exact interval, `null` when the sample is too small for 95%.

- [ ] **Step 1:** Failing tests on the base groups a, b (1e-8 unless stated): Welch t −5.126196908, df 7.995711995, p 0.0009017948164; paired t −5.169917929, df 4, p 0.006652354932; Mann-Whitney U 0, p 0.007936507937; Wilcoxon W 0, p 0.0625. Plus: ties give p matching the fixture and a note containing "tied"; one value in a group → `ok: false`, reason contains "at least two"; all identical → `ok: false`, reason contains "identical"; paired with unequal lengths → `ok: false`; 3 vs 3 Mann-Whitney gives interval `null`.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement. Exact rank distributions by dynamic programming when there are no ties and n ≤ 50; otherwise normal approximation with tie and continuity correction.
- [ ] **Step 4:** Run, expect pass. Commit `feat: two-group tests`.

### Task 3: Three or more groups

**Files:** Create `src/analysis/manyGroups.ts`, `src/__tests__/analysisManyGroups.test.ts`.

**Interfaces — Consumes:** Task 1, Task 2 `ranks`, `fCdf`, `chiSquarePValue`. **Produces:** `anova(groups: Group[], followUp: 'tukey' | 'dunnett', control?: number): Outcome`, `welchAnova(groups: Group[]): Outcome` (Games-Howell), `kruskalWallis(groups: Group[]): Outcome` (Dunn with Holm adjustment).

- [ ] **Step 1:** Failing tests on a, b, c: ANOVA F 43.87475915, p 3.031256125e-6; Tukey p 0.003003786037 (a-b), 2.044215575e-6 (a-c), 0.0006989858611 (b-c), within 1e-5; Dunnett against a within 2e-4; Kruskal H 12.5, p 0.001930454136; Welch ANOVA, Games-Howell and Dunn against fixtures; effect of ANOVA is eta squared. Plus: fewer than three groups, a one-value group and zero variance everywhere → `ok: false` with a reason; no output contains `NaN`.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run, expect pass. Commit `feat: ANOVA, Welch ANOVA and Kruskal-Wallis with follow-up comparisons`.

### Task 4: Reading the data and looking at it

**Files:** Create `src/analysis/data.ts`, `src/analysis/look.ts`, `src/__tests__/analysisData.test.ts`.

**Interfaces — Produces:**
- `parsePaste(text: string): { headers: string[]; columns: (number | null)[][]; problems: { row: number; column: number; text: string }[] }` — one column per group, tab, comma or semicolon separated; a non-numeric first row is the headers.
- `toGroups(headers, columns, paired: boolean): { groups: Group[]; dropped: number[] }` — `dropped` are 1-based rows with a missing partner.
- `averageReplicates(cells: number[][]): number[]`
- `logTransform(groups: Group[]): { ok: true; groups: Group[] } | { ok: false; reason: string }` (natural log)
- `shapiroWilk(values: number[]): { w: number; p: number } | null` (null below 3 values)
- `look(groups: Group[], paired: boolean): { notes: string[]; outliers: { group: string; value: number }[] }`

- [ ] **Step 1:** Failing tests: tab paste with headers gives two columns; `"4,1\t5,0"` with tab separation reads 4.1 and 5.0; `"1,234.5"` in a tab paste reads 1234.5; `"n/a"` appears in `problems` with its row and column; paired data with a blank cell reports that row; `averageReplicates([[1,3],[4]])` is `[2,4]`; log of a zero is refused, reason contains "zero"; Shapiro-Wilk on a+b gives W 0.9782248039 (1e-6), p 0.9549636837 (1e-4); with fewer than 5 values per group `notes` says normality cannot be judged; `[10,11,12,11,40]` lists 40 as an outlier and keeps it in the group; max/min SD ratio over 2 is noted; right-skewed positive data suggests the log transform.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement. Outliers by 1.5 × IQR; paired checks run on the differences.
- [ ] **Step 4:** Run, expect pass. Commit `feat: paste parsing, replicates, log transform and data checks`.

### Task 5: Choosing the test

**Files:** Create `src/analysis/choose.ts`, `src/__tests__/analysisChoose.test.ts`.

**Interfaces — Produces:**
```ts
export interface Answers {
  outcome: 'continuous' | 'count' | 'proportion' | 'category' | 'time-to-event';
  groups: number;
  matched: boolean;
  factors: 1 | 2;
  unit: 'independent' | 'same-sample';   // what one value in a column is
  comparison: 'all-pairs' | 'vs-control';
  ranksPreferred: boolean;               // ordinal scores or a student override
}
export type Choice =
  | { ok: true; test: TestId; why: string[]; notOthers: { test: string; reason: string }[]; warnings: string[] }
  | { ok: false; reason: string };
export function chooseTest(a: Answers, sizes?: number[], sdRatio?: number): Choice;
export function runTest(test: TestId, groups: Group[], control?: number): Outcome;
```

- [ ] **Step 1:** Failing tests: 2 independent → `welch`; 2 matched → `paired-t`; with `ranksPreferred` → `mann-whitney` / `wilcoxon`; 3 independent all-pairs → `anova-tukey`; vs-control → `anova-dunnett`; `sdRatio` 3 → `welch-anova`; 3 with ranks → `kruskal`. Refused, reason naming what is needed: 3 matched ("repeated measures"), `factors: 2` ("two-way"), `time-to-event` ("survival", pointing to the Kaplan-Meier tab), `category` ("chi-square"), `unit: 'same-sample'` ("one independent experiment"), fewer than 2 groups. Sizes `[3,3]` with Mann-Whitney warns that p cannot go below 0.1. Every `ok` choice has non-empty `why` and `notOthers`.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement as a plain decision table.
- [ ] **Step 4:** Run, expect pass. Commit `feat: test chooser with reasons`.

### Task 6: Result wording and figure

**Files:** Create `src/analysis/report.ts`, `src/analysis/figure.ts`, `src/__tests__/analysisReport.test.ts`.

**Interfaces — Produces:** `summarise(r: TestResult, groups: Group[], opts: { logged: boolean; yLabel: string }): { headline: string; details: string[]; doesNotShow: string[]; methods: string; table: string }` and `figureSvg(groups: Group[], r: TestResult | null, opts: { yLabel: string; paired: boolean }): string`.

- [ ] **Step 1:** Failing tests: headline for p ≥ 0.05 says no clear difference was shown and never "no difference"; p below 0.0001 prints as `p < 0.0001`; methods names the test, follow-up, n per group, and "log-transformed" when `logged` (differences then reported as fold changes); `table` is tab-separated; the figure has one `<circle>` per value, a mean line per group, connecting lines when paired, escaped group names (`<script>` does not appear), and stars only for comparisons under 0.05.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement. Black on white with a colour-blind-safe palette, so the figure prints.
- [ ] **Step 4:** Run, expect pass. Commit `feat: result wording, methods sentence and figure`.

### Task 7: The guided screen

**Files:** Create `src/ui/guidedView.ts`, `src/styles/guided.css`, `src/__tests__/guidedView.dom.test.ts`. Modify `src/ui/calculatorsView.ts` (a "Guide me" entry ahead of the tabs).

**Interfaces — Consumes:** Tasks 4-6. **Produces:** `new GuidedView(root: HTMLElement)`, `readToolFromUrl` accepting `guide`.

Steps in order: Your experiment, Your data, Look first, The test, Result. Earlier answers can be changed without losing data. The data table is editable cells that accept a multi-cell paste, with "add replicate" per cell. The student can override the test and is shown what that assumes. Downloads: SVG, PNG at 300 dpi (canvas, 160 mm wide = 1890 px), results table, methods copy.

- [ ] **Step 1:** Failing DOM tests: answering for two independent groups and pasting a, b shows "Welch" and p = 0.0009; going back to change to matched keeps the values; a refused design shows the reason and no p-value; override to Mann-Whitney shows its note; `#/tools?tool=guide` mounts the view; every input has a label.
- [ ] **Step 2:** Run, expect failure.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run, expect pass. Commit `feat: guided analysis screen`.

### Task 8: Examples, decision map, saving, and a look in the browser

**Files:** Create `src/analysis/examples.ts`. Modify `src/ui/guidedView.ts`, `src/styles/guided.css`, `src/__tests__/guidedView.dom.test.ts`, `CLAUDE.md` (add `src/analysis/` to the zero-DOM list).

- Three examples, labelled as made-up data: tumour volume (control, low, high dose), cell viability treated vs untreated from the same three cell lines, and an inflammation score compared by ranks.
- "Which test when?" lists every path and every refusal, readable with no data.
- State is saved to `localStorage` under `atlas.guided.v1`; "Clear my data" removes it; a note warns about shared computers.

- [ ] **Step 1:** Failing tests: each example loads and reaches a result; the map names all eight tests; a new view restores saved data; clearing removes the key; a corrupt saved value or a throwing `localStorage` still renders.
- [ ] **Step 2:** Run, expect failure. **Step 3:** Implement. **Step 4:** Run, expect pass.
- [ ] **Step 5:** `npm run typecheck && npm test && npm run build`. Then in the browser at 1280px and 375px: walk all three examples, download the SVG and PNG, and check keyboard use. Commit `feat: examples, decision map and saved data`.

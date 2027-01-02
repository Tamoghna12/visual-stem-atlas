import '../styles/guided.css';
import { chooseTest, runTest, TEST_NAMES, type Answers, type Choice } from '../analysis/choose';
import { averageReplicates, logTransform, parseNumber, parsePaste, toGroups } from '../analysis/data';
import { EXAMPLES } from '../analysis/examples';
import { figureSvg } from '../analysis/figure';
import { look } from '../analysis/look';
import { summarise, type Summary } from '../analysis/report';
import type { Group, TestId } from '../analysis/types';
import { escapeHtml as esc } from '../core/html';

const KEY = 'atlas.guided.v1';
const MAX_GROUPS = 8;
const MIN_ROWS = 6;
const MAX_ROWS = 500;

interface State {
  yLabel: string;
  answers: Partial<Answers> & { groups: number };
  names: string[];
  /** Cell text as typed, one array per row. */
  rows: string[][];
  control: number;
  override: TestId | null;
  logged: boolean;
  /** Loaded practice data, replaced entirely by the next paste. */
  example: boolean;
  /** Columns taken away by lowering the group count, so raising it brings them back. */
  spare: { name: string; cells: string[] }[];
}

const blank = (): State => ({
  yLabel: '',
  answers: { groups: 2, comparison: 'all-pairs', ranksPreferred: false },
  names: ['Group 1', 'Group 2'],
  rows: Array.from({ length: MIN_ROWS }, () => ['', '']),
  control: 0,
  override: null,
  logged: false,
  example: false,
  spare: [],
});

const ASSUMES: Record<TestId, string> = {
  welch: 'It assumes roughly normal values in two unrelated groups.',
  'paired-t': 'It assumes the differences within pairs are roughly normal.',
  'mann-whitney': 'It compares ranks. Reading it as a difference in medians assumes both groups have a similar shape.',
  wilcoxon: 'It assumes the differences are spread about evenly on both sides of their middle.',
  'anova-tukey': 'It assumes roughly normal values and similar spread in every group.',
  'anova-dunnett': 'It assumes roughly normal values and similar spread, and only compares with the control.',
  'welch-anova': 'It assumes roughly normal values. The spread may differ between groups.',
  kruskal: 'It compares ranks. Reading it as a difference in medians assumes the groups have a similar shape.',
};

const MAP: [string, TestId][] = [
  ['Two separate groups, measurements', 'welch'],
  ['The same subjects measured twice, measurements', 'paired-t'],
  ['Two separate groups, scores or ranks', 'mann-whitney'],
  ['The same subjects measured twice, scores or ranks', 'wilcoxon'],
  ['Three or more separate groups, every pair compared', 'anova-tukey'],
  ['Three or more separate groups, each compared with the control', 'anova-dunnett'],
  ['Three or more groups whose spread differs a lot', 'welch-anova'],
  ['Three or more separate groups, scores or ranks', 'kruskal'],
];

function restore(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    const ok = s && typeof s.yLabel === 'string' && Array.isArray(s.names) && Array.isArray(s.rows)
      && s.names.length >= 2 && s.names.length <= MAX_GROUPS && s.rows.length <= MAX_ROWS
      && s.answers?.groups === s.names.length
      && s.rows.every((r) => Array.isArray(r) && r.length === s.names.length && r.every((c) => typeof c === 'string'))
      && (s.override === null || s.override in TEST_NAMES);
    return ok ? { ...s, example: s.example === true, spare: Array.isArray(s.spare) ? s.spare : [] } : blank();
  } catch {
    return blank();
  }
}

/** Technical replicates share a cell, separated by ; or |. */
function readCell(text: string): number[] | null {
  const parts = text.split(/[;|]/).map((p) => p.trim()).filter(Boolean);
  const values = parts.map(parseNumber);
  return values.some((v) => v === null) ? null : (values as number[]);
}

export class GuidedView {
  private state = restore();
  private summary: Summary | null = null;
  private svg = '';
  private notice = '';

  constructor(private root: HTMLElement) {
    this.render();
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      // Private browsing or a full store: the analysis still works, it is just not remembered.
    }
  }

  private radios(name: string, legend: string, current: string | undefined, options: [string, string][]): string {
    return `<fieldset class="gd-q"><legend>${legend}</legend>${options.map(([value, label]) =>
      `<label><input type="radio" name="${name}" value="${value}"${current === value ? ' checked' : ''}/> ${label}</label>`).join('')}</fieldset>`;
  }

  private render(): void {
    const s = this.state;
    const a = s.answers;
    this.root.innerHTML = `
      <div class="gd">
        <p class="gd-intro">Answer a few questions about your experiment, enter your data, and see which test fits and why. Nothing you type leaves this computer.</p>
        <div class="gd-examples"><span>Practise with made-up data:</span>${EXAMPLES.map((e) =>
          `<button type="button" class="btn-line sm" data-example="${e.id}">${esc(e.title)}</button>`).join('')}</div>

        <section aria-labelledby="gdExp">
          <h2 id="gdExp">Your experiment</h2>
          <label class="gd-q">What did you measure, and in what unit?
            <input type="text" data-field="yLabel" value="${esc(s.yLabel)}" placeholder="Tumour volume (mm³)"/></label>
          ${this.radios('outcome', 'What kind of result is it?', a.outcome, [
            ['continuous', 'A measurement or score (volume, intensity, concentration)'],
            ['count', 'A count (colonies, cells per field)'],
            ['proportion', 'A percentage of cells or samples'],
            ['category', 'A category (responder or not)'],
            ['time-to-event', 'Time until something happens (survival)'],
          ])}
          ${this.radios('ranks', 'Is it a score on a scale, such as 0 to 10?', a.ranksPreferred ? 'yes' : 'no', [
            ['no', 'No, it is measured'], ['yes', 'Yes, it is a score'],
          ])}
          ${this.radios('factors', 'How many things are you changing on purpose?', a.factors?.toString(), [
            ['1', 'One (for example, treatment)'], ['2', 'Two (for example, drug and time)'],
          ])}
          <label class="gd-q">How many groups are you comparing?
            <input type="number" data-field="groups" min="2" max="${MAX_GROUPS}" value="${a.groups}"/></label>
          ${this.radios('matched', 'Is the same mouse, patient or cell line measured in every group?',
            a.matched === undefined ? undefined : a.matched ? 'yes' : 'no',
            [['no', 'No, each group is different'], ['yes', 'Yes, they are matched']])}
          ${this.radios('unit', 'What will each value be?', a.unit, [
            ['independent', 'One independent experiment (a different mouse or patient, or a separate run on a different day)'],
            ['same-sample', 'A repeat reading from the same dish, mouse or run'],
          ])}
          ${a.groups > 2 ? this.radios('comparison', 'Which comparisons do you care about?', a.comparison, [
            ['all-pairs', 'Every group with every other'], ['vs-control', 'Each group with the control'],
          ]) : ''}
        </section>

        <section aria-labelledby="gdData">
          <h2 id="gdData">Your data</h2>
          <p>Type, or copy from Excel and paste into the first cell. One row per independent experiment${a.matched ? ', and one subject per row' : ''}. If you read the same sample several times, put the readings in one cell like <code>4.1; 4.3; 3.9</code> and they are averaged.</p>
          ${this.notice ? `<p class="gd-warn" role="alert">${esc(this.notice)}</p>` : ''}
          <div class="gd-scroll"><table>
            <thead><tr>${s.names.map((n, i) =>
              `<th><input type="text" data-name="${i}" aria-label="Name of group ${i + 1}" value="${esc(n)}"/></th>`).join('')}</tr></thead>
            <tbody>${s.rows.map((row, r) => `<tr>${row.map((c, i) =>
              `<td><input type="text" inputmode="decimal" data-cell="${r},${i}" aria-label="${esc(s.names[i])}, row ${r + 1}" value="${esc(c)}"/></td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>
          <div class="gd-row">
            <button type="button" class="btn-line sm" data-add-row>Add a row</button>
            <button type="button" class="btn-line sm" data-clear>Clear my data</button>
            <span class="gd-note">Your data is remembered in this browser. On a shared computer, clear it when you finish.</span>
          </div>
        </section>

        <div data-out aria-live="polite"></div>

        <details data-map>
          <summary>Which test when?</summary>
          <table class="gd-map"><tbody>${MAP.map(([when, id]) => `<tr><th scope="row">${when}</th><td>${TEST_NAMES[id]}</td></tr>`).join('')}</tbody></table>
          <p>Not covered yet: three or more repeated measurements on the same subjects, two factors at once (two-way ANOVA), counts, percentages, categories (chi-square or Fisher’s exact test) and dose-response curves. For survival, use the Kaplan-Meier tab.</p>
        </details>
      </div>`;
    this.wire();
    this.renderOutput();
  }

  private wire(): void {
    const gd = this.root.querySelector<HTMLElement>('.gd')!;
    gd.addEventListener('change', (e) => this.onChange(e.target as HTMLInputElement));
    gd.addEventListener('paste', (e) => this.onPaste(e as ClipboardEvent));
    gd.addEventListener('click', (e) => this.onClick((e.target as HTMLElement).closest('button')));
  }

  private onChange(el: HTMLInputElement): void {
    const s = this.state;
    const a = s.answers;
    const cell = el.dataset.cell;
    this.notice = '';
    if (cell) {
      const [r, i] = cell.split(',').map(Number);
      s.rows[r][i] = el.value;
    } else if (el.dataset.name !== undefined) {
      const i = Number(el.dataset.name);
      s.names[i] = el.value.trim() || `Group ${i + 1}`;
      return this.commit(true);
    } else if (el.dataset.field === 'yLabel') {
      s.yLabel = el.value;
    } else if (el.dataset.field === 'override') {
      s.override = (el.value || null) as TestId | null;
    } else if (el.dataset.field === 'logged') {
      s.logged = el.checked;
    } else if (el.dataset.field === 'control') {
      s.control = Number(el.value);
    } else {
      if (el.dataset.field === 'groups') {
        // An emptied box is someone about to type, not a request for two groups.
        if (el.value.trim()) this.resize(Number(el.value));
        else return void (el.value = String(a.groups));
      }
      else if (el.name === 'outcome') a.outcome = el.value as Answers['outcome'];
      else if (el.name === 'ranks') a.ranksPreferred = el.value === 'yes';
      else if (el.name === 'factors') a.factors = Number(el.value) as 1 | 2;
      else if (el.name === 'matched') a.matched = el.value === 'yes';
      else if (el.name === 'unit') a.unit = el.value as Answers['unit'];
      else if (el.name === 'comparison') a.comparison = el.value as Answers['comparison'];
      // A different design needs a fresh suggestion.
      s.override = null;
      return this.commit(true);
    }
    this.commit(false);
  }

  private commit(redraw: boolean): void {
    this.save();
    if (!redraw) return this.renderOutput();
    const focused = document.activeElement as HTMLInputElement | null;
    const again = focused && this.root.contains(focused)
      ? focused.name ? `input[name="${focused.name}"][value="${focused.value}"]`
        : focused.dataset.field ? `[data-field="${focused.dataset.field}"]` : ''
      : '';
    this.render();
    if (again) this.root.querySelector<HTMLElement>(again)?.focus();
  }

  private resize(wanted: number): void {
    const n = Math.min(MAX_GROUPS, Math.max(2, Math.round(wanted) || 2));
    const s = this.state;
    while (s.names.length > n) {
      s.spare.push({ name: s.names.pop()!, cells: s.rows.map((r) => r.pop()!) });
    }
    while (s.names.length < n) {
      const back = s.spare.pop();
      const i = s.names.length;
      s.names.push(back?.name ?? `Group ${i + 1}`);
      s.rows.forEach((r, k) => r.push(back?.cells[k] ?? ''));
    }
    s.answers.groups = n;
    if (s.control >= n) s.control = 0;
  }

  private onPaste(e: ClipboardEvent): void {
    const cell = (e.target as HTMLElement).dataset?.cell;
    const text = (e.clipboardData?.getData('text') ?? '').replace(/[\r\n]+$/, '');
    if (!cell || !/[\t\r\n]/.test(text)) return;
    e.preventDefault();
    const [row, col] = cell.split(',').map(Number);
    const pasted = parsePaste(text);
    const width = col + pasted.columns.length;
    const height = row + (pasted.columns[0]?.length ?? 0);
    if (width > MAX_GROUPS || height > MAX_ROWS) {
      this.notice = `Nothing was pasted. The table holds ${MAX_GROUPS} groups and ${MAX_ROWS} rows, and this needs ${width} and ${height}.`;
      return this.commit(true);
    }
    this.notice = '';
    // Practice data and its answers must not carry over into your own experiment.
    if (this.state.example) this.state = blank();
    const s = this.state;
    if (width > s.names.length) {
      this.resize(width);
      s.override = null;
    }
    pasted.headers.forEach((h, i) => {
      if (!/^Group \d+$/.test(h)) s.names[col + i] = h;
    });
    while (s.rows.length < height) s.rows.push(s.names.map(() => ''));
    pasted.columns.forEach((column, i) => {
      // Whatever was below the paste belongs to the old data.
      for (let r = row; r < s.rows.length; r++) {
        const bad = pasted.problems.find((p) => p.row === r - row + 1 && p.column === i + 1);
        const value = column[r - row];
        s.rows[r][col + i] = bad ? bad.text : value === null || value === undefined ? '' : String(value);
      }
    });
    while (s.rows.length > MIN_ROWS && s.rows[s.rows.length - 1].every((c) => c === '')) s.rows.pop();
    this.commit(true);
  }

  private onClick(button: HTMLElement | null): void {
    if (!button) return;
    const d = button.dataset;
    if (d.example) {
      const ex = EXAMPLES.find((x) => x.id === d.example)!;
      this.state = {
        ...blank(), example: true, yLabel: ex.yLabel, answers: { ...ex.answers }, names: [...ex.names], rows: ex.rows.map((r) => [...r]),
      };
      this.commit(true);
    } else if (d.clear !== undefined) {
      this.state = blank();
      this.notice = '';
      try {
        localStorage.removeItem(KEY);
      } catch {
        // Nothing was stored if the store is blocked.
      }
      this.render();
    } else if (d.addRow !== undefined) {
      if (this.state.rows.length < MAX_ROWS) this.state.rows.push(this.state.names.map(() => ''));
      this.commit(true);
    } else if (d.download === 'svg') {
      this.download('figure.svg', new Blob([this.svg], { type: 'image/svg+xml' }));
    } else if (d.download === 'png') {
      this.downloadPng();
    } else if (d.copy && this.summary) {
      void navigator.clipboard?.writeText(d.copy === 'methods' ? this.summary.methods : this.summary.table);
      button.textContent = 'Copied';
    }
  }

  private download(name: string, blob: Blob): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /** 160 mm wide at 300 dots per inch. */
  private downloadPng(): void {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([this.svg], { type: 'image/svg+xml' }));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1890;
      canvas.height = Math.round((1890 * img.height) / img.width);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => blob && this.download('figure.png', blob), 'image/png');
    };
    img.src = url;
  }

  private read(): { groups: Group[]; dropped: number[]; bad: string[]; averaged: boolean } {
    const s = this.state;
    const bad: string[] = [];
    let averaged = false;
    const columns: (number | null)[][] = s.names.map(() => []);
    s.rows.forEach((row, r) => row.forEach((text, i) => {
      const values = readCell(text);
      if (values === null) bad.push(`Row ${r + 1}, ${s.names[i]}: “${text}” is not a number I can read.`);
      if (values && values.length > 1) averaged = true;
      columns[i].push(values?.length ? averageReplicates([values])[0] : null);
    }));
    return { ...toGroups(s.names, columns, s.answers.matched === true), bad, averaged };
  }

  private renderOutput(): void {
    const out = this.root.querySelector<HTMLElement>('[data-out]')!;
    out.innerHTML = this.output();
  }

  private output(): string {
    const s = this.state;
    const a = s.answers;
    this.summary = null;
    this.svg = '';
    const { groups, dropped, bad, averaged } = this.read();
    const say = (items: string[]) => items.map((t) => `<p>${esc(t)}</p>`).join('');
    if (bad.length) return `<section class="gd-stop"><h2>Fix these cells first</h2>${say(bad.slice(0, 8))}</section>`;

    let html = '';
    const ready = groups.every((g) => g.values.length >= 2) && new Set(groups.map((g) => g.name)).size === groups.length;
    const looked = ready ? look(groups, a.matched === true) : null;
    const yLabel = s.yLabel.trim() || 'Measured value';
    const logged = ready && s.logged ? logTransform(groups) : null;
    const tested = logged?.ok ? logged.groups : groups;

    if (looked) {
      // Stays on screen while ticked, so it can always be unticked.
      const canLog = s.logged || !a.matched || logTransform(groups).ok;
      html += `<section><h2>Look first</h2>
        <div class="gd-figure">${figureSvg(groups, null, { yLabel, paired: a.matched === true, logScale: !!logged?.ok })}</div>
        ${say(looked.notes)}
        ${looked.outliers.length ? say([`Far from the rest: ${looked.outliers.map((o) => `${o.value.toPrecision(3)} in ${o.group}`).join(', ')}.`]) : ''}
        ${canLog ? `<label class="gd-check"><input type="checkbox" data-field="logged"${s.logged ? ' checked' : ''}/> Compare on a log scale (differences become “how many times”)</label>` : ''}
        ${logged && !logged.ok ? say([logged.reason]) : ''}
      </section>`;
    }
    if (dropped.length) html += `<section class="gd-stop">${say([`Row ${dropped.join(', ')} has no partner in every group, so it is left out.`])}</section>`;

    const asked = a.outcome && a.factors && a.unit && a.matched !== undefined;
    if (!asked) return `${html}<section><h2>The test</h2><p>Answer every question above to get a suggestion.</p></section>`;

    const sdRatio = logged?.ok ? look(tested, false).sdRatio : looked?.sdRatio ?? 1;
    const sizes = groups.every((g) => g.values.length > 0) ? groups.map((g) => g.values.length) : [];
    const choice: Choice = chooseTest(a as Answers, sizes, sdRatio);
    if (!choice.ok) return `${html}<section class="gd-stop"><h2>This design is not covered</h2><p>${esc(choice.reason)}</p></section>`;

    const many = a.groups > 2;
    const options: TestId[] = many ? ['anova-tukey', 'anova-dunnett', 'welch-anova', 'kruskal']
      : a.matched ? ['paired-t', 'wilcoxon'] : ['welch', 'mann-whitney'];
    const id = s.override && options.includes(s.override) ? s.override : choice.test;
    html += `<section><h2>The test</h2>
      <p class="gd-pick">${TEST_NAMES[id]}</p>
      ${id === choice.test ? say(choice.why) : say([`You chose this instead of the suggested ${TEST_NAMES[choice.test]}. ${ASSUMES[id]} Decide on a test from the design, not from which one gives the smaller p-value.`])}
      ${choice.warnings.map((w) => `<p class="gd-warn">${esc(w)}</p>`).join('')}
      <details><summary>Why not another test?</summary><dl>${choice.notOthers.map((n) => `<dt>${esc(n.test)}</dt><dd>${esc(n.reason)}</dd>`).join('')}</dl><p>${ASSUMES[id]}</p></details>
      <label class="gd-q">Use a different test
        <select data-field="override"><option value="">Suggested: ${TEST_NAMES[choice.test]}</option>${options.filter((o) => o !== choice.test).map((o) =>
          `<option value="${o}"${o === s.override ? ' selected' : ''}>${TEST_NAMES[o]}</option>`).join('')}</select></label>
      ${id === 'anova-dunnett' ? `<label class="gd-q">Which group is the control?
        <select data-field="control">${s.names.map((n, i) =>
          `<option value="${i}"${i === s.control ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
    </section>`;

    if (!ready) return `${html}<section><h2>Result</h2><p>Enter at least two values in every group, and give each group a different name.</p></section>`;
    if (logged && !logged.ok) return html;
    const outcome = runTest(id, tested, s.control);
    if (!outcome.ok) return `${html}<section class="gd-stop"><h2>No result</h2><p>${esc(outcome.reason)}</p></section>`;

    const summary = summarise(outcome.result, groups, { logged: !!logged?.ok, yLabel, dropped: dropped.length, averaged });
    this.summary = summary;
    this.svg = figureSvg(groups, outcome.result, { yLabel, paired: a.matched === true, logScale: !!logged?.ok });
    return `${html}<section data-result><h2>Result</h2>
      <p class="gd-headline">${esc(summary.headline)}</p>
      <div class="gd-figure">${this.svg}</div>
      <p class="gd-note">* p &lt; 0.05, ** p &lt; 0.01, *** p &lt; 0.001, **** p &lt; 0.0001</p>
      <p>Test used: ${TEST_NAMES[id]}.</p>
      ${say(summary.details)}
      <h3>What this does not show</h3><ul>${summary.doesNotShow.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3>For your thesis</h3>
      <blockquote>${esc(summary.methods)}</blockquote>
      <div class="gd-row">
        <button type="button" class="btn-ink sm" data-download="png">Download figure (PNG, 300 dpi)</button>
        <button type="button" class="btn-line sm" data-download="svg">Download figure (SVG)</button>
        <button type="button" class="btn-line sm" data-copy="methods">Copy methods sentence</button>
        <button type="button" class="btn-line sm" data-copy="table">Copy results table</button>
      </div>
    </section>`;
  }
}

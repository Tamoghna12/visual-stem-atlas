import {
  analyzeBioinfoAssembly,
  analyzeClassifierCsv,
  analyzeKaplanMeierCsv,
  analyzeVolcanoCsv,
  auditDonorLeakageCsv,
  computeMapqErrorProb,
  computePowerAnalysis,
  convertSamToBed,
  decodeSamFlag,
  SAMPLE_BIOINFO_AGP,
  SAMPLE_CLASSIFIER_CSV,
  SAMPLE_KM_CSV,
  SAMPLE_LEAKAGE_CSV,
  SAMPLE_VOLCANO_CSV,
  type CalculatorId,
} from '../calculators/statsEngine';
import {
  renderBioinfoSvg,
  renderClassifierSvg,
  renderKmSvg,
  renderLeakageSvg,
  renderPowerSvg,
  renderVolcanoSvg,
} from '../calculators/svgCharts';

import { escapeHtml as esc } from '../core/html';
import { GuidedView } from './guidedView';

const TABS: Array<{
  id: CalculatorId;
  label: string;
  chapterId: string;
  epIndex: number;
  labLabel: string;
}> = [
  { id: 'power', label: 'Power & Sample Size', chapterId: 'sampling-pvalues', epIndex: 3, labLabel: 'Power & Winner’s Curse 3D Lab' },
  { id: 'volcano', label: 'Volcano & BH-FDR', chapterId: 'high-dim-fdr-pca', epIndex: 1, labLabel: 'FDR Volcano Plot 3D Lab' },
  { id: 'km', label: 'Kaplan–Meier', chapterId: 'survival-causal-bio', epIndex: 0, labLabel: 'Censoring & KM 3D Lab' },
  { id: 'auroc', label: 'AUROC / AUPRC & ECE', chapterId: 'ml-metrics-calibration', epIndex: 0, labLabel: 'Rare-Event Mirage 3D Lab' },
  { id: 'leakage', label: 'Leakage & Batch Audit', chapterId: 'ml-leakage-overfitting', epIndex: 0, labLabel: 'Donor Leakage 3D Lab' },
  { id: 'bioinfo', label: 'SAM Flags, BED & N50/AGP', chapterId: 'bioinformatics-fundamentals', epIndex: 0, labLabel: 'Bioinformatics Fundamentals 3D Lab' },
];

const MAX_CSV_BYTES = 10 * 1024 * 1024;
const VOLCANO_DEBOUNCE_MS = 200;

export class CalculatorsView {
  private activeTool: CalculatorId = 'power';
  /** The guided analysis is a view of its own, not one of the calculators. */
  private guided = false;
  private powerState = { nPerGroup: 10, cohenD: 0.5, alpha: 0.05, groups: 2 };
  private volcanoCsv = SAMPLE_VOLCANO_CSV;
  private volcanoOpts = { qThresh: 0.05, fcMin: 1.0 };
  private volcanoDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private kmCsv = SAMPLE_KM_CSV;
  private clfCsv = SAMPLE_CLASSIFIER_CSV;
  private clfThreshold = 0.5;
  private leakCsv = SAMPLE_LEAKAGE_CSV;
  private leakIcc = 0.35;
  private bioinfoFlag = 99;
  private bioinfoMapq = 30;
  private bioinfoSamStart = 1001;
  private bioinfoSamEnd = 2000;
  private bioinfoGenomeBp = '';
  private bioinfoText = SAMPLE_BIOINFO_AGP;
  private lastSvg = '';
  private lastLatex = '';

  constructor(
    private root: HTMLElement,
    private onOpenLab: (chapterId: string, episodeIndex: number) => void,
  ) {
    this.readToolFromUrl();
    this.render();
  }

  private readToolFromUrl(): void {
    try {
      const sp = new URLSearchParams(window.location.search);
      const hashQ = window.location.hash.split('?')[1];
      const hsp = new URLSearchParams(hashQ ?? '');
      const t = (sp.get('tool') ?? hsp.get('tool') ?? '').toLowerCase() as CalculatorId;
      if (TABS.some((x) => x.id === t)) this.activeTool = t;
      this.guided = (t as string) === 'guide';
    } catch {
      // ignore
    }
  }

  public setTool(id: CalculatorId | 'guide'): void {
    this.guided = id === 'guide';
    if (id !== 'guide') this.activeTool = id;
    this.render();
  }

  private downloadSvg(filename: string): void {
    if (!this.lastSvg) return;
    const blob = new Blob([this.lastSvg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  private render(): void {
    if (this.volcanoDebounceTimer !== null) {
      clearTimeout(this.volcanoDebounceTimer);
      this.volcanoDebounceTimer = null;
    }
    const tabMeta = TABS.find((t) => t.id === this.activeTool) ?? TABS[0];

    this.root.innerHTML = `
      <div class="calc-shell">
        <div class="calc-hero">
          <div>
            <span class="calc-privacy-badge">Exact Statistical Calculators · 100% In-Browser · Your CSV Never Leaves Your Browser</span>
            <h1>BYO-Data Lab Calculators</h1>
            <p class="calc-sub">Exact client-side calculations for Life Sciences PhDs &amp; Bio-AI researchers — clearly separated from our pedagogical 3D intuition labs.</p>
          </div>
        </div>

        <button type="button" class="calc-guide-entry${this.guided ? ' is-active' : ''}" data-guide aria-pressed="${this.guided}">
          <strong>Not sure which test? Start here</strong>
          <span>Answer questions about your experiment, learn which test fits, and get a figure for your thesis.</span>
        </button>

        <div class="calc-tabs" role="tablist" aria-label="Choose calculator">
          ${TABS.map(
            (t) => `<button type="button" class="calc-tab${!this.guided && t.id === this.activeTool ? ' is-active' : ''}" data-tool="${t.id}" role="tab" aria-selected="${!this.guided && t.id === this.activeTool}">${esc(t.label)}</button>`,
          ).join('')}
        </div>

        <div class="calc-body">
          <div class="calc-controls" id="calcControls"></div>
          <div class="calc-output">
            <div class="calc-kpis" id="calcKpis"></div>
            <div class="calc-svg-wrap" id="calcSvgWrap"></div>
            <div class="calc-diag" id="calcDiag"></div>
            <div class="calc-export-row">
              <button type="button" class="btn-ink sm" id="calcExportSvg">Export Publication SVG</button>
              <button type="button" class="btn-line sm" id="calcCopyLatex">Copy LaTeX Summary</button>
              <button type="button" class="btn-line sm" id="calcOpenLabBtn">Open ${esc(tabMeta.labLabel)} →</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('[data-guide]')!.addEventListener('click', () => {
      this.guided = true;
      this.render();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.calc-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTool = btn.dataset.tool as CalculatorId;
        this.guided = false;
        this.render();
      });
    });

    this.root.querySelector('#calcExportSvg')?.addEventListener('click', () => {
      this.downloadSvg(`visual-stem-atlas-${this.activeTool}.svg`);
    });
    this.root.querySelector('#calcCopyLatex')?.addEventListener('click', (e) => {
      void navigator.clipboard?.writeText(this.lastLatex);
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = 'LaTeX Copied ✓';
      setTimeout(() => {
        btn.textContent = 'Copy LaTeX Summary';
      }, 1600);
    });
    this.root.querySelector('#calcOpenLabBtn')?.addEventListener('click', () => {
      this.onOpenLab(tabMeta.chapterId, tabMeta.epIndex);
    });

    if (this.guided) {
      const body = this.root.querySelector<HTMLElement>('.calc-body')!;
      body.className = 'calc-guided';
      new GuidedView(body);
      return;
    }

    const ctrl = this.root.querySelector<HTMLElement>('#calcControls')!;
    if (this.activeTool === 'power') this.mountPower(ctrl);
    else if (this.activeTool === 'volcano') this.mountVolcano(ctrl);
    else if (this.activeTool === 'km') this.mountKm(ctrl);
    else if (this.activeTool === 'auroc') this.mountClassifier(ctrl);
    else if (this.activeTool === 'leakage') this.mountLeakage(ctrl);
    else this.mountBioinfo(ctrl);
  }

  private setOutput(kpis: Array<{ val: string; lbl: string; tone?: string }>, svg: string, diagHtml: string, latex: string): void {
    this.lastSvg = svg;
    this.lastLatex = latex;
    this.root.querySelector('#calcKpis')!.innerHTML = kpis
      .map((k) => `<div class="calc-kpi ${k.tone ?? ''}"><strong>${esc(k.val)}</strong><span>${esc(k.lbl)}</span></div>`)
      .join('');
    this.root.querySelector('#calcSvgWrap')!.innerHTML = svg;
    this.root.querySelector('#calcDiag')!.innerHTML = diagHtml;
  }

  private wireCsvUpload(ctrl: HTMLElement, onText: (text: string) => void, onSample: () => void): void {
    ctrl.querySelector('#calcSampleBtn')?.addEventListener('click', onSample);
    ctrl.querySelector<HTMLInputElement>('#calcFileInput')?.addEventListener('change', async (e) => {
      const input = e.target as HTMLInputElement;
      const f = input.files?.[0];
      if (!f) return;
      if (f.size > MAX_CSV_BYTES) {
        const mb = (f.size / (1024 * 1024)).toFixed(1);
        input.value = '';
        this.setOutput(
          [],
          '',
          `<strong>File too large (${esc(mb)} MB):</strong> <span>Maximum in-browser upload size is 10 MB to keep your tab responsive. Pre-filter columns to required fields and try again.</span>`,
          '',
        );
        return;
      }
      onText(await f.text());
    });
  }

  private mountPower(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <label class="calc-field"><span>Sample size per group (n)</span><input id="pwN" type="number" min="2" max="1000" value="${this.powerState.nPerGroup}" /></label>
      <label class="calc-field"><span>Expected effect size (Cohen’s d)</span><input id="pwD" type="number" min="0.05" max="4" step="0.05" value="${this.powerState.cohenD}" /></label>
      <label class="calc-field"><span>Significance level (α)</span><input id="pwA" type="number" min="0.0001" max="0.2" step="0.005" value="${this.powerState.alpha}" /></label>
      <label class="calc-field"><span>Groups (2 = t-test, 3+ = ANOVA)</span><input id="pwG" type="number" min="2" max="10" value="${this.powerState.groups}" /></label>
      <p class="calc-note">Exact two-sided power, Gelman–Carlin Type S sign-error probability, and Winner’s Curse exaggeration factor.</p>
    `;
    const refresh = () => {
      const res = computePowerAnalysis(this.powerState);
      this.setOutput(
        [
          { val: `${(res.achievedPower * 100).toFixed(1)}%`, lbl: 'Achieved Power', tone: res.achievedPower >= 0.8 ? 'ok' : 'warn' },
          { val: `${res.requiredN80}`, lbl: 'n/group (80%)' },
          { val: `${res.winnersCurseRatio.toFixed(2)}×`, lbl: 'Winner’s Curse', tone: res.winnersCurseRatio > 1.35 ? 'warn' : '' },
          { val: `${(res.typeSProb * 100).toFixed(1)}%`, lbl: 'Type S Error' },
        ],
        renderPowerSvg(res),
        `<strong>${res.achievedPower >= 0.8 ? 'Adequately powered design' : 'Underpowered — high Winner’s Curse risk'}</strong><span>Reaching 80% power requires <b>n = ${res.requiredN80}/group</b> (90%: n = ${res.requiredN90}/group).</span>`,
        res.latexSummary,
      );
    };
    ['pwN', 'pwD', 'pwA', 'pwG'].forEach((id) => {
      ctrl.querySelector<HTMLInputElement>(`#${id}`)?.addEventListener('input', () => {
        this.powerState = {
          nPerGroup: Number(ctrl.querySelector<HTMLInputElement>('#pwN')!.value) || 2,
          cohenD: Number(ctrl.querySelector<HTMLInputElement>('#pwD')!.value) || 0.5,
          alpha: Number(ctrl.querySelector<HTMLInputElement>('#pwA')!.value) || 0.05,
          groups: Number(ctrl.querySelector<HTMLInputElement>('#pwG')!.value) || 2,
        };
        refresh();
      });
    });
    refresh();
  }

  private mountVolcano(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <div class="calc-row-2">
        <label class="calc-field"><span>FDR q-value cutoff</span><input id="vlQ" type="number" min="0.001" max="0.5" step="0.01" value="${this.volcanoOpts.qThresh}" /></label>
        <label class="calc-field"><span>|log₂FC| cutoff</span><input id="vlFc" type="number" min="0" max="10" step="0.1" value="${this.volcanoOpts.fcMin}" /></label>
      </div>
      <div class="calc-csv-actions">
        <button id="calcSampleBtn" class="btn-line sm" type="button">Load Sample RNA-seq</button>
        <label class="btn-line sm pp-file-lbl" tabindex="0">Upload CSV/TSV<input id="calcFileInput" type="file" accept=".csv,.tsv,.txt" hidden /></label>
      </div>
      <textarea id="calcCsvInput" class="calc-textarea" aria-label="Paste gene, log2FC, pvalue CSV">${esc(this.volcanoCsv)}</textarea>
      <p class="calc-note">Required columns: <code>gene, log2FC, pvalue</code>. Computes exact Benjamini–Hochberg step-up adjusted q-values.</p>
    `;
    const ta = ctrl.querySelector<HTMLTextAreaElement>('#calcCsvInput')!;
    const refresh = () => {
      const res = analyzeVolcanoCsv(this.volcanoCsv, this.volcanoOpts);
      if (res.error) {
        this.setOutput([], renderVolcanoSvg(res), `<strong>Input error:</strong> <span>${esc(res.error)}</span>`, '');
        return;
      }
      const topList = res.topHits.slice(0, 5).map((h) => `${esc(h.gene)} (q=${h.qValue.toExponential(1)})`).join(' · ');
      this.setOutput(
        [
          { val: `${res.totalGenes}`, lbl: 'Tested Features' },
          { val: `${res.significantUp}`, lbl: 'Sig. Up (FDR)', tone: 'ok' },
          { val: `${res.significantDown}`, lbl: 'Sig. Down (FDR)', tone: 'ok' },
          { val: `${res.nominalOnlyCount}`, lbl: 'Nominal Only', tone: res.nominalOnlyCount > 0 ? 'warn' : '' },
        ],
        renderVolcanoSvg(res),
        `<strong>Top BH-FDR Hits:</strong> <span>${topList || 'None pass thresholds'}</span>`,
        res.latexSummary,
      );
    };
    ta.addEventListener('input', () => {
      this.volcanoCsv = ta.value;
      if (this.volcanoDebounceTimer !== null) clearTimeout(this.volcanoDebounceTimer);
      this.volcanoDebounceTimer = setTimeout(() => {
        this.volcanoDebounceTimer = null;
        refresh();
      }, VOLCANO_DEBOUNCE_MS);
    });
    ctrl.querySelector('#vlQ')?.addEventListener('input', (e) => { this.volcanoOpts.qThresh = Number((e.target as HTMLInputElement).value) || 0.05; refresh(); });
    ctrl.querySelector('#vlFc')?.addEventListener('input', (e) => { this.volcanoOpts.fcMin = Number((e.target as HTMLInputElement).value) || 0; refresh(); });
    this.wireCsvUpload(ctrl, (t) => { this.volcanoCsv = t; ta.value = t; refresh(); }, () => { this.volcanoCsv = SAMPLE_VOLCANO_CSV; ta.value = SAMPLE_VOLCANO_CSV; refresh(); });
    refresh();
  }

  private mountKm(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <div class="calc-csv-actions">
        <button id="calcSampleBtn" class="btn-line sm" type="button">Load Sample Cohort</button>
        <label class="btn-line sm pp-file-lbl" tabindex="0">Upload CSV/TSV<input id="calcFileInput" type="file" accept=".csv,.tsv,.txt" hidden /></label>
      </div>
      <textarea id="calcCsvInput" class="calc-textarea" aria-label="Paste time, event, group CSV">${esc(this.kmCsv)}</textarea>
      <p class="calc-note">Required columns: <code>time, event</code> (1=event, 0=censored) + optional <code>group</code>. Exact Greenwood CIs &amp; Mantel–Cox log-rank test.</p>
    `;
    const ta = ctrl.querySelector<HTMLTextAreaElement>('#calcCsvInput')!;
    const refresh = () => {
      const res = analyzeKaplanMeierCsv(this.kmCsv);
      if (res.error) {
        this.setOutput([], renderKmSvg(res), `<strong>Input error:</strong> <span>${esc(res.error)}</span>`, '');
        return;
      }
      const totalN = res.groups.reduce((s, g) => s + g.n, 0);
      const totalEv = res.groups.reduce((s, g) => s + g.events, 0);
      const totalC = res.groups.reduce((s, g) => s + g.censored, 0);
      this.setOutput(
        [
          { val: `${totalN}`, lbl: 'Total Subjects' },
          { val: `${totalEv}`, lbl: 'Events' },
          { val: `${totalC}`, lbl: 'Censored' },
          { val: res.logRankPValue !== null ? `${res.logRankPValue < 0.0001 ? res.logRankPValue.toExponential(1) : res.logRankPValue.toFixed(4)}` : '—', lbl: 'Log-Rank p', tone: res.logRankPValue !== null && res.logRankPValue < 0.05 ? 'ok' : '' },
        ],
        renderKmSvg(res),
        `<strong>${res.groups.map((g) => `${esc(g.group)}: median ${g.medianSurvival ?? 'Not reached'}`).join(' · ')}</strong><span>Properly accounts for right-censored observations without dropping them.</span>`,
        res.latexSummary,
      );
    };
    ta.addEventListener('input', () => { this.kmCsv = ta.value; refresh(); });
    this.wireCsvUpload(ctrl, (t) => { this.kmCsv = t; ta.value = t; refresh(); }, () => { this.kmCsv = SAMPLE_KM_CSV; ta.value = SAMPLE_KM_CSV; refresh(); });
    refresh();
  }

  private mountClassifier(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <label class="calc-field"><span>Decision Threshold: <output id="clfThOut">${this.clfThreshold.toFixed(2)}</output></span><input id="clfTh" type="range" min="0.05" max="0.95" step="0.05" value="${this.clfThreshold}" /></label>
      <div class="calc-csv-actions">
        <button id="calcSampleBtn" class="btn-line sm" type="button">Load Imbalanced Demo</button>
        <label class="btn-line sm pp-file-lbl" tabindex="0">Upload CSV/TSV<input id="calcFileInput" type="file" accept=".csv,.tsv,.txt" hidden /></label>
      </div>
      <textarea id="calcCsvInput" class="calc-textarea" aria-label="Paste y_true, y_prob CSV">${esc(this.clfCsv)}</textarea>
      <p class="calc-note">Required columns: <code>y_true (0/1), y_prob (0..1)</code>. Exact Mann–Whitney AUROC, step-wise AUPRC, Brier score, and 10-bin ECE.</p>
    `;
    const ta = ctrl.querySelector<HTMLTextAreaElement>('#calcCsvInput')!;
    const out = ctrl.querySelector<HTMLOutputElement>('#clfThOut')!;
    const refresh = () => {
      const res = analyzeClassifierCsv(this.clfCsv, this.clfThreshold);
      if (res.error) {
        this.setOutput([], renderClassifierSvg(res), `<strong>Input error:</strong> <span>${esc(res.error)}</span>`, '');
        return;
      }
      this.setOutput(
        [
          { val: res.auroc.toFixed(3), lbl: 'AUROC' },
          { val: res.auprc.toFixed(3), lbl: `AUPRC (base ${res.prevalence.toFixed(2)})`, tone: res.auprc < res.auroc - 0.25 ? 'warn' : 'ok' },
          { val: res.brier.toFixed(4), lbl: 'Brier Score' },
          { val: res.ece.toFixed(4), lbl: '10-Bin ECE', tone: res.ece > 0.08 ? 'warn' : 'ok' },
        ],
        renderClassifierSvg(res),
        `<strong>At threshold ${res.threshold.toFixed(2)}:</strong> <span>TP=${res.confusion.tp}, FP=${res.confusion.fp}, FN=${res.confusion.fn}, TN=${res.confusion.tn} · Precision=${(res.confusion.precision * 100).toFixed(1)}% · Recall=${(res.confusion.recall * 100).toFixed(1)}% · F1=${res.confusion.f1.toFixed(2)}.</span>`,
        res.latexSummary,
      );
    };
    ctrl.querySelector('#clfTh')?.addEventListener('input', (e) => {
      this.clfThreshold = Number((e.target as HTMLInputElement).value);
      out.textContent = this.clfThreshold.toFixed(2);
      refresh();
    });
    ta.addEventListener('input', () => { this.clfCsv = ta.value; refresh(); });
    this.wireCsvUpload(ctrl, (t) => { this.clfCsv = t; ta.value = t; refresh(); }, () => { this.clfCsv = SAMPLE_CLASSIFIER_CSV; ta.value = SAMPLE_CLASSIFIER_CSV; refresh(); });
    refresh();
  }

  private mountLeakage(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <label class="calc-field"><span>Assumed Intra-Donor ICC: <output id="lkIccOut">${this.leakIcc.toFixed(2)}</output></span><input id="lkIcc" type="range" min="0" max="0.9" step="0.05" value="${this.leakIcc}" /></label>
      <div class="calc-csv-actions">
        <button id="calcSampleBtn" class="btn-line sm" type="button">Load Leaky Demo</button>
        <label class="btn-line sm pp-file-lbl" tabindex="0">Upload CSV/TSV<input id="calcFileInput" type="file" accept=".csv,.tsv,.txt" hidden /></label>
      </div>
      <textarea id="calcCsvInput" class="calc-textarea" aria-label="Paste sample_id, donor_id, batch, split, label CSV">${esc(this.leakCsv)}</textarea>
      <p class="calc-note">Required: <code>donor_id</code>. Optional: <code>split</code> (train/test/val), <code>batch</code>, <code>label</code>. Flags overlapping donors, computes effective <i>N<sub>eff</sub></i>, and tests batch confounding.</p>
    `;
    const ta = ctrl.querySelector<HTMLTextAreaElement>('#calcCsvInput')!;
    const out = ctrl.querySelector<HTMLOutputElement>('#lkIccOut')!;
    const refresh = () => {
      const res = auditDonorLeakageCsv(this.leakCsv, this.leakIcc);
      if (res.error) {
        this.setOutput([], renderLeakageSvg(res), `<strong>Input error:</strong> <span>${esc(res.error)}</span>`, '');
        return;
      }
      this.setOutput(
        [
          { val: `${res.leakedDonors.length}`, lbl: 'Leaked Donors', tone: res.leakedDonors.length > 0 ? 'warn' : 'ok' },
          { val: `${res.leakedTestPct}%`, lbl: 'Test Rows Leaked', tone: res.leakedTestPct > 0 ? 'warn' : 'ok' },
          { val: `${res.effectiveSampleSize}`, lbl: `N_eff (vs ${res.totalRows})` },
          { val: res.batchConfounding.present ? `${res.batchConfounding.cramersV.toFixed(2)} (${res.batchConfounding.risk})` : '—', lbl: 'Batch Cramér’s V', tone: res.batchConfounding.risk === 'high' ? 'warn' : '' },
        ],
        renderLeakageSvg(res),
        `<strong>${res.leakedDonors.length > 0 ? `Leakage detected in: ${esc(res.leakedDonors.join(', '))}` : 'Clean donor-grouped split!'}</strong><span>${res.batchConfounding.present ? `Batch–label χ² = ${res.batchConfounding.chi2} (${res.batchConfounding.risk} confounding risk).` : 'Add batch and label columns to audit shortcut confounding.'}</span>`,
        res.latexSummary,
      );
    };
    ctrl.querySelector('#lkIcc')?.addEventListener('input', (e) => {
      this.leakIcc = Number((e.target as HTMLInputElement).value);
      out.textContent = this.leakIcc.toFixed(2);
      refresh();
    });
    ta.addEventListener('input', () => { this.leakCsv = ta.value; refresh(); });
    this.wireCsvUpload(ctrl, (t) => { this.leakCsv = t; ta.value = t; refresh(); }, () => { this.leakCsv = SAMPLE_LEAKAGE_CSV; ta.value = SAMPLE_LEAKAGE_CSV; refresh(); });
    refresh();
  }

  private mountBioinfo(ctrl: HTMLElement): void {
    ctrl.innerHTML = `
      <div class="calc-row-2">
        <label class="calc-field"><span>SAM Flag (0–4095)</span><input id="biFlag" type="number" min="0" max="4095" value="${this.bioinfoFlag}" /></label>
        <label class="calc-field"><span>MAPQ Score</span><input id="biMapq" type="number" min="0" max="60" value="${this.bioinfoMapq}" /></label>
      </div>
      <div class="calc-row-2">
        <label class="calc-field"><span>SAM 1-Based Start</span><input id="biSamS" type="number" min="1" value="${this.bioinfoSamStart}" /></label>
        <label class="calc-field"><span>SAM 1-Based End</span><input id="biSamE" type="number" min="1" value="${this.bioinfoSamEnd}" /></label>
      </div>
      <label class="calc-field"><span>Expected Genome Size (bp, optional for NG50)</span><input id="biGenome" type="number" min="0" placeholder="e.g. 1500000" value="${esc(this.bioinfoGenomeBp)}" /></label>
      <div class="calc-csv-actions">
        <button id="calcSampleBtn" class="btn-line sm" type="button">Load Sample AGP</button>
        <label class="btn-line sm pp-file-lbl" tabindex="0">Upload .agp/.txt/.csv<input id="calcFileInput" type="file" accept=".agp,.txt,.csv,.tsv" hidden /></label>
      </div>
      <textarea id="calcCsvInput" class="calc-textarea" aria-label="Paste AGP rows or contig lengths">${esc(this.bioinfoText)}</textarea>
      <p class="calc-note">Accepts AGP v2 rows (validating <code>obj_len == comp_len</code> &amp; contiguity) or plain contig lengths (<code>name,len</code> or integer per line).</p>
    `;
    const ta = ctrl.querySelector<HTMLTextAreaElement>('#calcCsvInput')!;
    const fmtKb = (bp: number) => (bp >= 1_000_000 ? `${(bp / 1_000_000).toFixed(2)} Mb` : bp >= 1_000 ? `${(bp / 1_000).toFixed(0)} kb` : `${bp} bp`);

    const refresh = () => {
      const f = decodeSamFlag(this.bioinfoFlag);
      const errP = computeMapqErrorProb(this.bioinfoMapq);
      const bed = convertSamToBed(this.bioinfoSamStart, this.bioinfoSamEnd);
      const expectedBp = Number(this.bioinfoGenomeBp) > 0 ? Number(this.bioinfoGenomeBp) : undefined;
      const res = analyzeBioinfoAssembly(this.bioinfoText, expectedBp);
      const bedMsg = bed.valid
        ? `BED 0-based [${bed.bedStart}, ${bed.bedEnd}) = ${bed.lengthBp.toLocaleString()} bp`
        : 'Invalid SAM interval (require 1 ≤ start ≤ end)';
      const agpMsg =
        res.inputFormat === 'agp'
          ? res.agpValid
            ? 'AGP coordinates & lengths valid.'
            : `AGP Errors: ${res.agpErrors.slice(0, 3).map(esc).join(' · ')}`
          : 'Parsed contig length list.';
      const errStr = errP >= 0.01 ? `${(errP * 100).toFixed(2)}%` : `${errP.toExponential(1)}`;
      this.setOutput(
        res.error
          ? [
              { val: `${f.flag}`, lbl: 'SAM Flag' },
              { val: errStr, lbl: `MAPQ ${this.bioinfoMapq} P(err)` },
              { val: bed.valid ? `${bed.bedStart}..${bed.bedEnd}` : '—', lbl: 'BED [start,end)' },
              { val: 'ERR', lbl: 'Assembly Input', tone: 'warn' },
            ]
          : [
              { val: fmtKb(res.n50), lbl: `N50 (L50 = ${res.l50})`, tone: 'ok' },
              { val: fmtKb(res.totalBp), lbl: `Total (${res.contigCount} ctgs)` },
              { val: res.ng50 !== null ? fmtKb(res.ng50) : fmtKb(res.n90), lbl: res.ng50 !== null ? 'NG50' : `N90 (L90 = ${res.l90})` },
              {
                val: res.inputFormat === 'agp' ? (res.agpValid ? 'VALID' : `${res.agpErrors.length} ERR`) : 'OK',
                lbl: res.inputFormat === 'agp' ? 'AGP Validation' : 'Lengths',
                tone: res.agpValid ? 'ok' : 'warn',
              },
            ],
        renderBioinfoSvg(res),
        `<strong>Flag ${f.flag}: ${esc(f.summary)}</strong><span>MAPQ ${this.bioinfoMapq} → P(wrong) = ${errStr} · ${esc(bedMsg)} · ${agpMsg}</span><span><code>${esc(f.recommendedCmd)}</code></span>`,
        res.latexSummary,
      );
    };

    ctrl.querySelector<HTMLInputElement>('#biFlag')?.addEventListener('input', (e) => {
      this.bioinfoFlag = Number((e.target as HTMLInputElement).value) || 0;
      refresh();
    });
    ctrl.querySelector<HTMLInputElement>('#biMapq')?.addEventListener('input', (e) => {
      this.bioinfoMapq = Number((e.target as HTMLInputElement).value) || 0;
      refresh();
    });
    ctrl.querySelector<HTMLInputElement>('#biSamS')?.addEventListener('input', (e) => {
      this.bioinfoSamStart = Number((e.target as HTMLInputElement).value) || 1;
      refresh();
    });
    ctrl.querySelector<HTMLInputElement>('#biSamE')?.addEventListener('input', (e) => {
      this.bioinfoSamEnd = Number((e.target as HTMLInputElement).value) || 1;
      refresh();
    });
    ctrl.querySelector<HTMLInputElement>('#biGenome')?.addEventListener('input', (e) => {
      this.bioinfoGenomeBp = (e.target as HTMLInputElement).value;
      refresh();
    });
    ta.addEventListener('input', () => { this.bioinfoText = ta.value; refresh(); });
    this.wireCsvUpload(
      ctrl,
      (t) => { this.bioinfoText = t; ta.value = t; refresh(); },
      () => { this.bioinfoText = SAMPLE_BIOINFO_AGP; ta.value = SAMPLE_BIOINFO_AGP; refresh(); },
    );
    refresh();
  }
}

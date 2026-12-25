import type { CalculatorId } from '../calculators/statsEngine';
import type { ProgressTracker } from '../core/progress';
import {
  DIAGNOSTIC_ITEMS,
  DIAGNOSTIC_TRACKS,
  buildDiagnosticReport,
  createDiagnosticSession,
  decodeDiagnosticReportToken,
  getDiagnosticTrack,
  recordDiagnosticAnswer,
  renderDiagnosticProfileSvg,
  selectNextDiagnosticItem,
  type ConfidenceLevel,
  type DiagnosticItem,
  type DiagnosticReport,
  type DiagnosticState,
  type DiagnosticTrackId,
} from '../diagnostic/diagnosticEngine';
import { SUBJECT_MAP } from '../registry/subjects';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CALC_LABELS: Record<CalculatorId, string> = {
  power: 'Power & Sample Size',
  volcano: 'Volcano & BH-FDR',
  km: 'Kaplan–Meier',
  auroc: 'AUROC / AUPRC & ECE',
  leakage: 'Leakage & Batch Audit',
  bioinfo: 'SAM Flags, BED & N50/AGP',
};

export class DiagnosticView {
  private mode: 'start' | 'active' | 'report' = 'start';
  private state: DiagnosticState | null = null;
  private currentItem: DiagnosticItem | null = null;
  private selectedKey: string | null = null;
  private selectedConfidence: ConfidenceLevel = 'medium';
  private lastFeedback: { correct: boolean; explanation: string; chosenWhyWrong?: string } | null = null;
  private report: DiagnosticReport | null = null;
  private questionStartedAt = 0;

  constructor(
    private root: HTMLElement,
    private progress: ProgressTracker,
    private callbacks: {
      onOpenLab: (chapterId: string, episodeIndex: number) => void;
      onOpenSandbox: (chapterId: string, episodeIndex: number, goal: string) => void;
      onOpenCalculator: (toolId: CalculatorId) => void;
    },
  ) {
    this.syncFromHash();
    this.render();
  }

  public syncFromHash(): void {
    try {
      const hashQ = window.location.hash.split('?')[1];
      if (!hashQ) return;
      const hsp = new URLSearchParams(hashQ);
      const reportToken = hsp.get('report');
      if (reportToken) {
        const decoded = decodeDiagnosticReportToken(reportToken);
        if (decoded) {
          this.state = decoded;
          this.report = buildDiagnosticReport(decoded, window.location.origin);
          this.mode = 'report';
          this.render();
          return;
        }
      }
      const trackParam = hsp.get('track') as DiagnosticTrackId | null;
      if (trackParam && DIAGNOSTIC_TRACKS.some((t) => t.id === trackParam) && this.mode === 'start') {
        this.startTrack(trackParam);
      }
    } catch {
      // ignore invalid hash
    }
  }

  public startTrack(track: DiagnosticTrackId): void {
    this.state = createDiagnosticSession(track);
    this.currentItem = selectNextDiagnosticItem(this.state);
    this.selectedKey = null;
    this.selectedConfidence = 'medium';
    this.lastFeedback = null;
    this.report = null;
    this.questionStartedAt = Date.now();
    this.mode = this.currentItem ? 'active' : 'start';
    this.render();
  }

  private submitAnswer(): void {
    if (!this.state || !this.currentItem || !this.selectedKey || this.lastFeedback) return;
    const elapsedSec = (Date.now() - this.questionStartedAt) / 1000;
    const { nextState, item, correct } = recordDiagnosticAnswer(
      this.state,
      this.currentItem.id,
      this.selectedKey,
      this.selectedConfidence,
      elapsedSec,
    );
    this.state = nextState;
    const chosenOpt = item.options.find((o) => o.key === this.selectedKey);
    this.lastFeedback = {
      correct,
      explanation: item.explanation,
      chosenWhyWrong: !correct ? chosenOpt?.whyWrong : undefined,
    };
    this.render();
  }

  private advance(): void {
    if (!this.state) return;
    const next = selectNextDiagnosticItem(this.state);
    if (next) {
      this.currentItem = next;
      this.selectedKey = null;
      this.selectedConfidence = 'medium';
      this.lastFeedback = null;
      this.questionStartedAt = Date.now();
      this.render();
      return;
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
    this.report = buildDiagnosticReport(this.state, origin);
    this.progress.recordDiagnosticResult({
      track: this.report.track,
      accuracyPct: this.report.accuracyPct,
      blindspotsCount: this.report.blindspotsCount,
      topChapterId: this.report.prescriptions[0]?.chapterId,
    });
    this.mode = 'report';
    this.render();
  }

  private render(): void {
    if (this.mode === 'active' && this.state && this.currentItem) {
      this.renderActive(this.state, this.currentItem);
    } else if (this.mode === 'report' && this.report) {
      this.renderReport(this.report);
    } else {
      this.renderStart();
    }
  }

  private renderStart(): void {
    const latest = this.progress.getLatestDiagnostic();
    const coreTracks = DIAGNOSTIC_TRACKS.slice(0, 2);
    const subjTracks = DIAGNOSTIC_TRACKS.slice(2);

    this.root.innerHTML = `
      <div class="diag-shell">
        <header class="diag-hero">
          <span class="diag-kicker">Adaptive Diagnostic · 100% Client-Side · Zero Sign-Up</span>
          <h1>Find Your Starting Point in 5 Minutes</h1>
          <p class="diag-sub">
            An adaptive 1PL check paired with confidence calibration. We catch overconfident blindspots first,
            then prescribe exact 3D failure-state labs and BYO-Data calculators tailored to you.
          </p>
        </header>

        ${
          latest
            ? `<div class="diag-prev-banner">
                <div>
                  <strong>Last diagnostic:</strong> ${esc(getDiagnosticTrack(latest.track as DiagnosticTrackId).title)}
                  · <span>${latest.accuracyPct}% accuracy</span>
                  · <span>${latest.blindspotsCount} blindspot${latest.blindspotsCount === 1 ? '' : 's'}</span>
                </div>
                <span class="diag-prev-date">${esc(latest.completedAt.slice(0, 10))}</span>
              </div>`
            : ''
        }

        <div class="diag-track-grid">
          ${coreTracks
            .map(
              (t) => `
            <article class="diag-track-card diag-track-featured">
              <div class="diag-track-top">
                <span class="diag-track-pill">${t.maxQuestions} Adaptive Qs · ~${t.estimatedMinutes} min</span>
              </div>
              <h2>${esc(t.title)}</h2>
              <p>${esc(t.subtitle)}</p>
              <button type="button" class="btn-ink" data-start-track="${esc(t.id)}">Start ${esc(t.title)} →</button>
            </article>`,
            )
            .join('')}
        </div>

        <h3 class="diag-section-head">Or Quick-Check One Discipline (4 Qs · ~2 min)</h3>
        <div class="diag-subj-grid">
          ${subjTracks
            .map((t) => {
              const subj = SUBJECT_MAP[t.subjects[0]];
              return `
              <button type="button" class="diag-subj-card" data-start-track="${esc(t.id)}" style="--c:${subj?.color ?? '#0e7490'}">
                <span class="diag-subj-dot" style="background:${subj?.color ?? '#0e7490'}"></span>
                <strong>${esc(subj?.name ?? t.title)}</strong>
                <span>${t.maxQuestions} questions · ~${t.estimatedMinutes} min</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('[data-start-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.startTrack(btn.dataset.startTrack as DiagnosticTrackId);
      });
    });
  }

  private renderActive(state: DiagnosticState, item: DiagnosticItem): void {
    const subj = SUBJECT_MAP[item.subject];
    const stepNum = state.answers.length + (this.lastFeedback ? 0 : 1);
    const pct = Math.min(100, Math.round((state.answers.length / state.maxQuestions) * 100));
    const isAnswered = Boolean(this.lastFeedback);

    this.root.innerHTML = `
      <div class="diag-shell diag-active">
        <div class="diag-topbar">
          <button type="button" class="btn-line sm" id="diagQuitBtn">← Change Track</button>
          <span class="diag-step-label">Question ${Math.min(state.maxQuestions, stepNum)} of ${state.maxQuestions}</span>
          <span class="diag-tier-pill" style="--c:${subj?.color ?? '#0e7490'}">
            <i style="background:${subj?.color ?? '#0e7490'}"></i>${esc(subj?.name ?? item.subject)} · Tier ${item.tier}
          </span>
        </div>

        <div class="diag-prog-track"><div class="diag-prog-fill" style="width:${pct}%"></div></div>

        <div class="diag-q-card">
          <span class="diag-concept-tag">${esc(item.conceptTag)}</span>
          <h2 class="diag-prompt">${esc(item.prompt)}</h2>
          ${item.equation ? `<code class="diag-eq">${esc(item.equation)}</code>` : ''}

          <div class="diag-opts">
            ${item.options
              .map((o) => {
                const isSelected = this.selectedKey === o.key;
                let cls = 'diag-opt';
                if (isSelected) cls += ' is-selected';
                if (isAnswered) {
                  if (o.key === item.answerKey) cls += ' is-correct';
                  else if (isSelected) cls += ' is-wrong';
                }
                return `<button type="button" class="${cls}" data-opt="${esc(o.key)}" ${isAnswered ? 'disabled' : ''}>
                  <span class="diag-opt-k">${esc(o.key)}</span>
                  <span class="diag-opt-txt">${esc(o.label)}</span>
                </button>`;
              })
              .join('')}
          </div>

          ${
            !isAnswered
              ? `
            <div class="diag-conf-row">
              <span class="diag-conf-label">How confident are you?</span>
              <div class="diag-conf-pills">
                ${(['low', 'medium', 'high'] as ConfidenceLevel[])
                  .map(
                    (c) =>
                      `<button type="button" class="diag-conf-pill${this.selectedConfidence === c ? ' is-active' : ''}" data-conf="${c}">${c === 'low' ? 'Unsure' : c === 'medium' ? 'Likely' : 'Certain'}</button>`,
                  )
                  .join('')}
              </div>
              <button type="button" class="btn-ink" id="diagSubmitBtn" ${this.selectedKey ? '' : 'disabled'}>Check Answer →</button>
            </div>`
              : `
            <div class="diag-feedback ${this.lastFeedback!.correct ? 'is-ok' : 'is-bad'}">
              <strong>${this.lastFeedback!.correct ? 'Correct' : this.selectedConfidence === 'high' ? 'High-Confidence Blindspot Caught!' : 'Not quite — good catch'}</strong>
              ${this.lastFeedback!.chosenWhyWrong ? `<p class="diag-why-wrong">${esc(this.lastFeedback!.chosenWhyWrong)}</p>` : ''}
              <p>${esc(this.lastFeedback!.explanation)}</p>
              <div class="diag-fb-actions">
                <button type="button" class="btn-ink" id="diagNextBtn">${state.answers.length >= state.maxQuestions ? 'View Personalized Prescription →' : 'Next Question →'}</button>
              </div>
            </div>`
          }
        </div>
      </div>
    `;

    this.root.querySelector('#diagQuitBtn')?.addEventListener('click', () => {
      this.mode = 'start';
      this.render();
    });

    if (!isAnswered) {
      this.root.querySelectorAll<HTMLButtonElement>('[data-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedKey = btn.dataset.opt!;
          this.render();
        });
      });
      this.root.querySelectorAll<HTMLButtonElement>('[data-conf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedConfidence = btn.dataset.conf as ConfidenceLevel;
          this.render();
        });
      });
      this.root.querySelector('#diagSubmitBtn')?.addEventListener('click', () => this.submitAnswer());
    } else {
      this.root.querySelector('#diagNextBtn')?.addEventListener('click', () => this.advance());
    }
  }

  private renderReport(report: DiagnosticReport): void {
    const svg = renderDiagnosticProfileSvg(report);
    const maxTier = report.subjectScores.length
      ? (report.subjectScores.reduce((s, r) => s + r.estimatedTier, 0) / report.subjectScores.length).toFixed(1)
      : '—';
    const trackMeta = getDiagnosticTrack(report.track);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
    const shareUrl = `${origin}/#/diagnostic?report=${encodeURIComponent(report.shareToken)}`;

    this.root.innerHTML = `
      <div class="diag-shell">
        <header class="diag-report-head">
          <div>
            <span class="diag-kicker">Personalized 3D Study Prescription · ${esc(trackMeta.title)}</span>
            <h1>Your Diagnostic Mastery Profile</h1>
          </div>
          <button type="button" class="btn-line" id="diagRetakeBtn">Retake Diagnostic</button>
        </header>

        <div class="diag-kpis">
          <div class="diag-kpi"><strong>${report.accuracyPct}%</strong><span>Accuracy (${report.totalCorrect}/${report.totalAnswered})</span></div>
          <div class="diag-kpi"><strong>${report.calibrationScore}%</strong><span>Confidence Calibration</span></div>
          <div class="diag-kpi ${report.blindspotsCount > 0 ? 'warn' : 'ok'}"><strong>${report.blindspotsCount}</strong><span>High-Conf Blindspots</span></div>
          <div class="diag-kpi"><strong>T${maxTier}</strong><span>Estimated Tier</span></div>
        </div>

        <div class="diag-svg-wrap">${svg}</div>

        <div class="diag-export-row">
          <button type="button" class="btn-ink sm" id="diagDlSvgBtn">Download Report SVG</button>
          <button type="button" class="btn-line sm" id="diagCopyMdBtn">Copy Study Plan (Markdown)</button>
          <button type="button" class="btn-line sm" id="diagCopyLinkBtn">Copy Share Link</button>
        </div>

        <h2 class="diag-section-head">Your Prioritized 3D Study Prescription</h2>
        <div class="diag-rx-list">
          ${report.prescriptions
            .map((p) => {
              const subj = SUBJECT_MAP[p.subject];
              return `
              <article class="diag-rx-card${p.overconfidentBlindspot ? ' is-blindspot' : ''}" style="--c:${subj?.color ?? '#0e7490'}">
                <div class="diag-rx-top">
                  <span class="diag-rx-prio">#${p.priority}</span>
                  <span class="diag-rx-subj" style="color:${subj?.color ?? '#0e7490'}">${esc(subj?.name ?? p.subject)}</span>
                  ${p.overconfidentBlindspot ? '<span class="diag-blindspot-badge">Blindspot</span>' : ''}
                </div>
                <h3>${esc(p.conceptTag)}</h3>
                <p>${esc(p.reason)}</p>
                <div class="diag-rx-actions">
                  <button type="button" class="btn-ink sm" data-open-lab="${esc(p.chapterId)}" data-ep="${p.episodeIndex}">Open 3D Lab →</button>
                  <button type="button" class="btn-line sm" data-open-sbx="${esc(p.chapterId)}" data-ep="${p.episodeIndex}" data-goal="${esc(p.sandboxGoal)}">Test in 3D Sandbox →</button>
                  ${
                    p.relatedCalculatorId
                      ? `<button type="button" class="btn-line sm" data-open-calc="${esc(p.relatedCalculatorId)}">Exact Calculator: ${esc(CALC_LABELS[p.relatedCalculatorId])} →</button>`
                      : ''
                  }
                </div>
              </article>`;
            })
            .join('')}
        </div>
      </div>
    `;

    this.root.querySelector('#diagRetakeBtn')?.addEventListener('click', () => {
      this.mode = 'start';
      this.report = null;
      this.state = null;
      this.render();
    });

    this.root.querySelector('#diagDlSvgBtn')?.addEventListener('click', () => {
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `stem-atlas-diagnostic-${report.track}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    const mdBtn = this.root.querySelector<HTMLButtonElement>('#diagCopyMdBtn');
    mdBtn?.addEventListener('click', () => {
      void navigator.clipboard?.writeText(report.markdownPlan);
      mdBtn.textContent = 'Copied ✓';
      setTimeout(() => (mdBtn.textContent = 'Copy Study Plan (Markdown)'), 1600);
    });

    const linkBtn = this.root.querySelector<HTMLButtonElement>('#diagCopyLinkBtn');
    linkBtn?.addEventListener('click', () => {
      void navigator.clipboard?.writeText(shareUrl);
      linkBtn.textContent = 'Copied Link ✓';
      setTimeout(() => (linkBtn.textContent = 'Copy Share Link'), 1600);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-open-lab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onOpenLab(btn.dataset.openLab!, Number(btn.dataset.ep ?? '0'));
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-open-sbx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onOpenSandbox(
          btn.dataset.openSbx!,
          Number(btn.dataset.ep ?? '0'),
          btn.dataset.goal ?? 'Verify concept in 3D',
        );
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-open-calc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onOpenCalculator(btn.dataset.openCalc as CalculatorId);
      });
    });
  }
}

export { DIAGNOSTIC_ITEMS };

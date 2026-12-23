import type { LandingControlSpec } from '../chapters/types';
import type { ProgressTracker } from '../core/progress';
import { SUBJECT_MAP } from '../registry/subjects';
import { DEBUG_AI_CASES, type DebugAiCase } from './debugAiData';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class DebugAiHudController {
  private root = document.getElementById('debugAiHud')!;
  private card = document.getElementById('debugAiCard')!;
  private scorePill = document.getElementById('debugAiScorePill')!;
  private caseNumEl = document.getElementById('debugAiCaseNum')!;

  private currentIdx = 0;
  private landingControl: LandingControlSpec | null = null;
  private wrongFeedback = '';
  private solvedCurrent = false;

  public onExit?: () => void;
  public onSelectCase?: (spec: DebugAiCase) => void;
  public onOpenFullLab?: (chapterId: string, episodeIndex: number) => void;

  public selectCaseByChapter(chapterId: string): DebugAiCase | undefined {
    const idx = DEBUG_AI_CASES.findIndex((c) => c.chapterId === chapterId);
    if (idx < 0) return undefined;
    this.currentIdx = idx;
    this.wrongFeedback = '';
    return DEBUG_AI_CASES[idx];
  }

  constructor(private progress: ProgressTracker) {
    document.getElementById('debugAiBackBtn')?.addEventListener('click', () => this.onExit?.());
    document.getElementById('debugAiPrevBtn')?.addEventListener('click', () => {
      this.currentIdx = (this.currentIdx - 1 + DEBUG_AI_CASES.length) % DEBUG_AI_CASES.length;
      this.wrongFeedback = '';
      this.onSelectCase?.(DEBUG_AI_CASES[this.currentIdx]);
    });
    document.getElementById('debugAiNextBtn')?.addEventListener('click', () => {
      this.currentIdx = (this.currentIdx + 1) % DEBUG_AI_CASES.length;
      this.wrongFeedback = '';
      this.onSelectCase?.(DEBUG_AI_CASES[this.currentIdx]);
    });
  }

  public getCurrentCase(): DebugAiCase {
    return DEBUG_AI_CASES[this.currentIdx];
  }

  public show(spec: DebugAiCase, landingControl: LandingControlSpec | undefined): void {
    const idx = DEBUG_AI_CASES.findIndex((c) => c.id === spec.id);
    if (idx >= 0) this.currentIdx = idx;
    this.landingControl = landingControl ?? null;
    this.wrongFeedback = '';
    this.solvedCurrent = this.progress.isDebugAiSolved(spec.id);
    this.root.classList.remove('off');
    this.render();
  }

  public hide(): void {
    this.root.classList.add('off');
  }

  private render(): void {
    const spec = DEBUG_AI_CASES[this.currentIdx];
    const subj = SUBJECT_MAP[spec.subject];
    const solvedCount = this.progress.getDebugAiSolvedCount();

    this.scorePill.textContent = `${solvedCount} / ${DEBUG_AI_CASES.length} AI Bugs Caught`;
    this.caseNumEl.textContent = `Case ${this.currentIdx + 1} / ${DEBUG_AI_CASES.length} · ${subj.name}`;
    this.card.style.setProperty('--c', subj.color);

    const ctrl = this.landingControl;
    const fmt = (v: number) => `${Number(v.toFixed(2))}${ctrl?.unit ?? ''}`;

    this.card.innerHTML = `
      <div class="da-head">
        <span class="da-trap-badge">${esc(spec.trapType)}</span>
        <span class="da-subj" style="color:${subj.color}">${esc(subj.name)}</span>
      </div>
      <h2>${esc(spec.title)}</h2>

      <div class="da-chat">
        <div class="da-msg da-student">
          <span class="da-role">Student</span>
          <p>${esc(spec.studentPrompt)}</p>
        </div>
        <div class="da-msg da-ai">
          <span class="da-role">AI Tutor · <i>Suspicious Claim</i></span>
          <p>${esc(spec.aiClaim)}</p>
        </div>
      </div>

      ${
        ctrl
          ? `<div class="da-sim-box">
              <div class="da-sim-top">
                <span>Live 3D Evidence · ${esc(ctrl.label)}</span>
                <output id="daSliderOut">${esc(fmt(ctrl.value))}</output>
              </div>
              <input id="daSlider" type="range" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${ctrl.value}" aria-label="${esc(ctrl.label)}" />
            </div>`
          : ''
      }

      <p class="da-prompt">${esc(spec.labPrompt)}</p>

      ${
        this.solvedCurrent
          ? `<div class="da-solved-box">
              <div class="da-solved-head">✓ AI Bug Exposed!</div>
              <p class="da-exp">${esc(spec.explanation)}</p>
              <code class="da-eq">${esc(spec.equation)}</code>
              <p class="da-take">${esc(spec.takeaway)}</p>
              <div class="da-actions">
                <button id="daNextBugBtn" class="sk-btn-primary" type="button">Next AI Bug →</button>
                <button id="daOpenLabBtn" class="sk-btn-line" type="button">Open Full 3D Lab →</button>
              </div>
            </div>`
          : `<div class="da-options">
              ${spec.options
                .map(
                  (opt, i) => `
                  <button type="button" class="da-opt" data-key="${esc(opt.key)}">
                    <span class="da-opt-letter">${String.fromCharCode(65 + i)}</span>
                    <span>${esc(opt.label)}</span>
                  </button>`,
                )
                .join('')}
            </div>
            ${this.wrongFeedback ? `<div class="sk-feedback is-high">${esc(this.wrongFeedback)}</div>` : ''}`
      }
    `;

    const slider = this.card.querySelector<HTMLInputElement>('#daSlider');
    const out = this.card.querySelector<HTMLOutputElement>('#daSliderOut');
    if (slider && out && ctrl) {
      slider.addEventListener('input', () => {
        const val = Number(slider.value);
        out.textContent = fmt(val);
        ctrl.onChange(val);
      });
    }

    if (this.solvedCurrent) {
      this.card.querySelector('#daNextBugBtn')?.addEventListener('click', () => {
        this.currentIdx = (this.currentIdx + 1) % DEBUG_AI_CASES.length;
        this.wrongFeedback = '';
        this.onSelectCase?.(DEBUG_AI_CASES[this.currentIdx]);
      });
      this.card.querySelector('#daOpenLabBtn')?.addEventListener('click', () => {
        this.onOpenFullLab?.(spec.chapterId, spec.episodeIndex);
      });
    } else {
      this.card.querySelectorAll<HTMLButtonElement>('.da-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.key;
          if (picked === spec.answerKey) {
            this.solvedCurrent = true;
            this.wrongFeedback = '';
            this.progress.recordDebugAiSolved(spec.id);
            this.render();
          } else {
            const opt = spec.options.find((o) => o.key === picked);
            this.wrongFeedback = opt?.whyWrong ?? 'Not quite — test the 3D model and check the governing law!';
            this.render();
          }
        });
      });
    }
  }
}

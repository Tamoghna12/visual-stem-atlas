import type { LandingControlSpec } from '../chapters/types';
import type { ProgressTracker } from '../core/progress';
import { SUBJECT_MAP } from '../registry/subjects';
import {
  buildSparkShareText,
  evaluateSparkAttempt,
  getDailySpark,
  type DailySparkSpec,
} from './dailySparkData';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class SparkHudController {
  private root = document.getElementById('sparkHud')!;
  private card = document.getElementById('sparkCard')!;
  private topBadge = document.getElementById('sparkBadge')!;
  private streakEl = document.getElementById('sparkStreak')!;

  private currentNumber = 1;
  private currentDayKey = '';
  private currentSpec: DailySparkSpec | null = null;
  private attempts = 0;
  private solved = false;
  private currentValue = 0;
  private landingControl: LandingControlSpec | null = null;

  public onExitSpark?: () => void;
  public onOpenFullCourse?: (chapterId: string) => void;

  constructor(private progress: ProgressTracker) {
    document.getElementById('sparkBackBtn')!.addEventListener('click', () => this.onExitSpark?.());
  }

  public show(landingControl: LandingControlSpec | undefined): void {
    const daily = getDailySpark();
    this.currentNumber = daily.number;
    this.currentDayKey = daily.dayKey;
    this.currentSpec = daily.spec;
    this.landingControl = landingControl ?? null;

    const existing = this.progress.getSparkRecord(daily.dayKey);
    this.solved = Boolean(existing);
    this.attempts = existing?.attempts ?? 0;
    this.currentValue = existing ? daily.spec.targetValue : daily.spec.startValue;

    if (this.landingControl) {
      daily.spec.applyToChapter(this.currentValue, this.landingControl.onChange);
    }

    this.topBadge.textContent = `Daily Spark #${daily.number}`;
    const streak = this.progress.getSparkStreak(daily.dayKey);
    this.streakEl.textContent = streak > 0 ? `🔥 ${streak} day streak` : '60s 3D Challenge';
    this.root.classList.remove('off');
    this.renderCard('');
  }

  public hide(): void {
    this.root.classList.add('off');
  }

  private renderCard(feedback: string, outcome?: 'correct' | 'low' | 'high'): void {
    const spec = this.currentSpec;
    if (!spec) return;
    const subj = SUBJECT_MAP[spec.subject];
    const fmt = (v: number) => `${Number(v.toFixed(2))}${spec.unit}`;

    if (this.solved) {
      const shareText = buildSparkShareText(
        this.currentNumber,
        spec,
        this.attempts,
        `${location.origin}${location.pathname}#/spark`,
      );
      this.card.style.setProperty('--c', subj.color);
      this.card.innerHTML = `
        <div class="sk-head">
          <span class="sk-pill solved">✓ Solved in ${this.attempts} ${this.attempts === 1 ? 'try' : 'tries'}</span>
          <span class="sk-subj" style="color:${subj.color}">${esc(subj.name)}</span>
        </div>
        <h2>${esc(spec.title)}</h2>
        <p class="sk-fact">${esc(spec.fact)}</p>
        <div class="sk-target">Target: <b>${esc(fmt(spec.targetValue))}</b> (±${spec.tolerance}${esc(spec.unit)})</div>
        <div class="sk-actions">
          <button id="sparkShareBtn" class="sk-btn-primary" type="button">Copy Share Card</button>
          <button id="sparkCourseBtn" class="sk-btn-line" type="button">Open Full ${esc(subj.name)} Course →</button>
        </div>
      `;
      this.card.querySelector('#sparkShareBtn')!.addEventListener('click', (e) => {
        void navigator.clipboard?.writeText(shareText);
        const btn = e.currentTarget as HTMLButtonElement;
        btn.textContent = 'Copied Result ✓';
        setTimeout(() => { btn.textContent = 'Copy Share Card'; }, 1800);
      });
      this.card.querySelector('#sparkCourseBtn')!.addEventListener('click', () => {
        this.onOpenFullCourse?.(spec.chapterId);
      });
      return;
    }

    this.card.style.setProperty('--c', subj.color);
    this.card.innerHTML = `
      <div class="sk-head">
        <span class="sk-pill" style="--c:${subj.color}">${esc(subj.name)} · 60s Challenge</span>
        <span class="sk-tries">${this.attempts === 0 ? 'Drag slider & lock in' : `Attempts: ${this.attempts}`}</span>
      </div>
      <h2>${esc(spec.title)}</h2>
      <p class="sk-mystery">${esc(spec.mystery)}</p>
      <div class="sk-control">
        <div class="sk-ctrl-top">
          <span>${esc(spec.label)}</span>
          <output id="sparkOut">${esc(fmt(this.currentValue))}</output>
        </div>
        <input id="sparkSlider" type="range" min="${spec.min}" max="${spec.max}" step="${spec.step}" value="${this.currentValue}" aria-label="${esc(spec.label)}" />
      </div>
      ${feedback ? `<div class="sk-feedback is-${outcome ?? 'low'}">${esc(feedback)}</div>` : ''}
      <button id="sparkLockBtn" class="sk-btn-primary" type="button">Lock In Answer ⚡</button>
    `;

    const slider = this.card.querySelector<HTMLInputElement>('#sparkSlider')!;
    const out = this.card.querySelector<HTMLOutputElement>('#sparkOut')!;
    slider.addEventListener('input', () => {
      this.currentValue = Number(slider.value);
      out.textContent = fmt(this.currentValue);
      if (this.landingControl) {
        spec.applyToChapter(this.currentValue, this.landingControl.onChange);
      }
    });

    this.card.querySelector('#sparkLockBtn')!.addEventListener('click', () => {
      this.attempts += 1;
      const result = evaluateSparkAttempt(spec, this.currentValue);
      if (result === 'correct') {
        this.solved = true;
        this.progress.recordSparkSolved(this.currentDayKey, this.attempts);
        const streak = this.progress.getSparkStreak(this.currentDayKey);
        this.streakEl.textContent = `🔥 ${streak} day streak`;
        this.renderCard('', 'correct');
      } else {
        this.renderCard(result === 'low' ? spec.hintLow : spec.hintHigh, result);
      }
    });
  }
}

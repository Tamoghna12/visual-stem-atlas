import type { ChapterModule, LandingControlSpec } from '../chapters/types';
import { escapeHtml } from '../core/html';
import { SUBJECT_MAP } from '../registry/subjects';

export class EmbedHudController {
  private root = document.getElementById('embedHud')!;
  private titleEl = document.getElementById('embedTitle')!;
  private linkEl = document.getElementById('embedFullLink') as HTMLAnchorElement;
  private ctrlWrap = document.getElementById('embedControl')!;

  public show(chapter: ChapterModule<any>, control?: LandingControlSpec, episodeIndex = 0): void {
    const subj = SUBJECT_MAP[chapter.subject];
    this.root.style.setProperty('--c', subj.color);
    this.titleEl.textContent = `${subj.name}: ${chapter.title}`;
    this.linkEl.href = `${location.origin}${location.pathname}?model=${encodeURIComponent(chapter.id)}&ep=${episodeIndex + 1}`;

    this.ctrlWrap.innerHTML = '';
    if (control) {
      const fmt = (v: number) => `${Number(v.toFixed(2))}${control.unit ?? ''}`;
      const safeLabel = escapeHtml(control.label);
      this.ctrlWrap.innerHTML = `
        <div class="emb-ctrl-top">
          <span>${safeLabel}</span>
          <output>${escapeHtml(fmt(control.value))}</output>
        </div>
        <input type="range" min="${control.min}" max="${control.max}" step="${control.step}" value="${control.value}" aria-label="${safeLabel}" />
      `;
      const slider = this.ctrlWrap.querySelector('input')!;
      const out = this.ctrlWrap.querySelector('output')!;
      slider.addEventListener('input', () => {
        const val = Number(slider.value);
        out.textContent = fmt(val);
        control.onChange(val);
      });
    }

    this.root.classList.remove('off');
  }

  public hide(): void {
    this.root.classList.add('off');
  }
}

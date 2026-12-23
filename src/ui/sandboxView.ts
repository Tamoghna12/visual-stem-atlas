import type { ChapterModule, LandingControlSpec } from '../chapters/types';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { SUBJECT_MAP } from '../registry/subjects';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Direct 3D Formula Sandbox overlay (?sandbox=1&model=<id> or #/sandbox/<id>).
 * Lets students visually sanity-check homework values or AI-generated answers against
 * the live 3D simulation and every governing equation in the chapter.
 */
export class SandboxHudController {
  private root = document.getElementById('sandboxHud')!;
  private card = document.getElementById('sandboxCard')!;
  private titleEl = document.getElementById('sandboxTitle')!;

  private activeChapterId = '';

  public onExit?: () => void;
  public onOpenGuided?: (chapterId: string) => void;

  constructor() {
    document.getElementById('sandboxBackBtn')?.addEventListener('click', () => this.onExit?.());
  }

  public show(chapter: ChapterModule<any>, landingControl: LandingControlSpec | undefined): void {
    this.activeChapterId = chapter.id;
    const subj = SUBJECT_MAP[chapter.subject];
    this.titleEl.textContent = `${subj.name} · Formula Sandbox`;
    this.card.style.setProperty('--c', subj.color);

    const equations = Object.entries(EPISODE_EQUATIONS)
      .filter(([key]) => key.startsWith(`${chapter.id}/`))
      .map(([key, spec]) => {
        const epSlug = key.split('/')[1] ?? '';
        const ep = chapter.episodes.find((e) => e.id === epSlug);
        return {
          title: ep ? `Ep ${ep.number} · ${ep.title}` : epSlug,
          spec,
        };
      });

    const fmt = (v: number) => `${Number(v.toFixed(2))}${landingControl?.unit ?? ''}`;
    const shareUrl = `${location.origin}${location.pathname}?sandbox=1&model=${encodeURIComponent(chapter.id)}`;

    this.card.innerHTML = `
      <div class="da-head">
        <span class="da-trap-badge" style="background:rgba(14,116,144,0.12);color:#0e7490">Formula Sandbox</span>
        <span class="da-subj" style="color:${subj.color}">${esc(subj.name)}</span>
      </div>
      <h2>${esc(chapter.title)}</h2>
      <p class="da-prompt" style="font-weight:400;color:var(--ink-muted)">${esc(chapter.subtitle)}</p>

      ${
        landingControl
          ? `<div class="da-sim-box">
              <div class="da-sim-top">
                <span>Live 3D Control · ${esc(landingControl.label)}</span>
                <output id="sbxSliderOut">${esc(fmt(landingControl.value))}</output>
              </div>
              <input id="sbxSlider" type="range" min="${landingControl.min}" max="${landingControl.max}" step="${landingControl.step}" value="${landingControl.value}" aria-label="${esc(landingControl.label)}" />
            </div>`
          : ''
      }

      <div class="sbx-eq-list">
        ${equations
          .map(
            (item) => `
          <div class="sbx-eq-item">
            <span class="sbx-eq-ep">${esc(item.title)}</span>
            <code class="da-eq">${esc(item.spec.formula)}</code>
            <div class="sbx-vars">
              ${item.spec.variables
                .map((v) => `<span><b>${esc(v.sym)}</b> ${esc(v.desc)}</span>`)
                .join('')}
            </div>
          </div>`,
          )
          .join('')}
      </div>

      <div class="da-actions">
        <button id="sbxGuidedBtn" class="sk-btn-primary" type="button">Start Guided 3D Lab →</button>
        <button id="sbxCopyBtn" class="sk-btn-line" type="button">Copy Sandbox Link</button>
      </div>
    `;

    const slider = this.card.querySelector<HTMLInputElement>('#sbxSlider');
    const out = this.card.querySelector<HTMLOutputElement>('#sbxSliderOut');
    if (slider && out && landingControl) {
      slider.addEventListener('input', () => {
        const val = Number(slider.value);
        out.textContent = fmt(val);
        landingControl.onChange(val);
      });
    }

    this.card.querySelector('#sbxGuidedBtn')?.addEventListener('click', () => {
      this.onOpenGuided?.(this.activeChapterId);
    });

    this.card.querySelector('#sbxCopyBtn')?.addEventListener('click', (e) => {
      void navigator.clipboard?.writeText(shareUrl);
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = 'Copied ✓';
      setTimeout(() => {
        btn.textContent = 'Copy Sandbox Link';
      }, 1600);
    });

    this.root.classList.remove('off');
  }

  public hide(): void {
    this.root.classList.add('off');
  }
}

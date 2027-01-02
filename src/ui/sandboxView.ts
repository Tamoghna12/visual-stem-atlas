import * as THREE from 'three';
import type { ChapterModule, LandingControlSpec } from '../chapters/types';
import type { CameraRig } from '../core/cameraRig';
import { probeEpisodeLab, type ProbedSandboxLab } from '../core/sandboxProbe';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import { OPEN_QUESTIONS } from '../registry/openQuestions';
import { buildSandboxDeepLink } from '../harness/deepLinks';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { SUBJECT_MAP } from '../registry/subjects';
import { GraphOverlay } from '../kit/graphOverlay';
import type { FreePlay, FreePlayHandle } from '../sim/freePlay';

import { escapeHtml as esc } from '../core/html';

/**
 * Multi-Mode 3D Formula Sandbox overlay (?sandbox=1&model=<id> or #/sandbox/<id>).
 * Lets students switch across ALL episode 3D modes in a chapter, manipulate ALL sliders
 * with live physics diagnostics, sanity-check homework equations, or jump to that chapter's
 * Debug-the-AI anti-sycophancy challenge.
 */
export class SandboxHudController {
  private root = document.getElementById('sandboxHud')!;
  private card = document.getElementById('sandboxCard')!;
  private titleEl = document.getElementById('sandboxTitle')!;

  private activeChapter: ChapterModule<any> | null = null;
  private activeActors: any = null;
  private activeRig: CameraRig | null = null;
  private fallbackControl: LandingControlSpec | undefined;
  private activeEpIdx = 0;
  private activeGoal: string | undefined;
  private freePlay: FreePlay | undefined;
  private freeOpen = false;
  private freeHandle: FreePlayHandle | null = null;
  /** Bumped on every mode change so a slow episode probe cannot overwrite a newer view. */
  private loadSeq = 0;

  public onExit?: () => void;
  public onOpenGuided?: (chapterId: string, episodeIndex: number) => void;
  public onOpenDebugAi?: (chapterId: string) => void;

  constructor() {
    document.getElementById('sandboxBackBtn')?.addEventListener('click', () => this.onExit?.());
  }

  public show(
    chapter: ChapterModule<any>,
    landingControl: LandingControlSpec | undefined,
    actors?: any,
    rig?: CameraRig,
    initialEpIdx = 0,
    initialParams?: Record<string, number>,
    goal?: string,
    freePlay?: FreePlay,
    openFree = false,
  ): void {
    this.closeFreePlay();
    this.freePlay = freePlay;
    this.activeChapter = chapter;
    this.fallbackControl = landingControl;
    this.activeActors = actors ?? null;
    this.activeRig = rig ?? null;
    this.activeGoal = goal;
    const clampedIdx = Math.max(0, Math.min(chapter.episodes.length - 1, initialEpIdx));
    this.activeEpIdx = clampedIdx;

    const subj = SUBJECT_MAP[chapter.subject];
    this.titleEl.textContent = `${subj.name} · Multi-Mode Sandbox`;
    this.card.style.setProperty('--c', subj.color);
    this.root.classList.remove('off');

    if (openFree && freePlay) this.openFreePlay(initialParams);
    else void this.loadEpisodeMode(clampedIdx, initialParams);
  }

  /**
   * Margins only set the zoom, so the camera also aims past the card (right on desktop,
   * bottom on phones) to move the simulator into the clear area.
   */
  private frameFreePlay(): void {
    const view = this.freePlay?.view;
    if (!view) return;
    const { halfWidth: w, halfHeight: h } = view;
    const narrow = window.innerWidth <= 900;
    const aspect = window.innerWidth / window.innerHeight;
    const card = Math.min(0.5, 490 / window.innerWidth);
    const down = new THREE.Vector3(...view.down);
    const target = narrow
      ? down.clone().multiplyScalar(Math.max((0.385 * w) / aspect, 0.74 * h))
      : new THREE.Vector3(card * Math.max(w / ((1 - card) * 0.96), (h * aspect) / 0.9), 0, 0);
    this.activeRig?.shot(
      {
        target,
        dir: new THREE.Vector3(...view.dir),
        pts: [-w, w].flatMap((x) => [-h, h].map((y) => down.clone().multiplyScalar(y).setX(x))),
        margin: { l: 0.04, r: narrow ? 0.04 : Math.min(0.62, 2 * card), t: 0.12, b: narrow ? 0.42 : 0.08 },
        pad: 1.04,
      },
      0,
    );
  }

  private closeFreePlay(): void {
    this.freeHandle?.dispose();
    this.freeHandle = null;
    this.freeOpen = false;
    this.root.classList.remove('sbx-free');
  }

  private openFreePlay(initial?: Record<string, number>): void {
    this.closeFreePlay();
    this.loadSeq++;
    this.freeOpen = true;
    this.root.classList.add('sbx-free');
    if (this.activeRig) this.activeRig.shiftX = 0; // free play frames itself
    // Look down on the plane, keeping it clear of the card (right on desktop, bottom on phones).
    this.frameFreePlay();
    this.render(null, initial);
  }

  private async loadEpisodeMode(epIdx: number, initialParams?: Record<string, number>): Promise<void> {
    const chapter = this.activeChapter;
    if (!chapter) return;
    this.closeFreePlay();
    const seq = ++this.loadSeq;
    this.activeEpIdx = Math.max(0, Math.min(chapter.episodes.length - 1, epIdx));
    const ep = chapter.episodes[this.activeEpIdx];
    let probed: ProbedSandboxLab | null = null;

    // The card covers the right of a wide screen, so the scene is framed in what is left.
    const card = window.innerWidth > 900 ? Math.min(0.5, 490 / window.innerWidth) : 0;
    if (this.activeRig) this.activeRig.shiftX = card / 2;

    if (this.activeActors && this.activeRig && ep) {
      probed = await probeEpisodeLab(ep, this.activeActors, this.activeRig);
      // Re-frame with right-side drawer margin so the 3D scene stays crisp beside the card
      if (probed.shot) {
        this.activeRig.shot(
          {
            ...probed.shot,
            margin: card ? { l: card + 0.02, r: card + 0.02, t: 0.16, b: 0.14 } : { l: 0.08, r: 0.08, t: 0.16, b: 0.14 },
          },
          0,
        );
      }
    }

    if (seq !== this.loadSeq) return;
    this.render(probed, initialParams);
  }

  private render(probed: ProbedSandboxLab | null, initialParams?: Record<string, number>): void {
    const chapter = this.activeChapter;
    if (!chapter) return;
    const subj = SUBJECT_MAP[chapter.subject];
    const ep = chapter.episodes[this.activeEpIdx];
    const eqSpec = ep ? EPISODE_EQUATIONS[`${chapter.id}/${ep.id}`] : undefined;
    const hasDebugAi = DEBUG_AI_CASES.some((c) => c.chapterId === chapter.id);

    // Prefer probed multi-slider controls; fall back to chapter landingControl
    const sliders =
      probed && probed.sliders.length > 0
        ? probed.sliders
        : this.fallbackControl
          ? [
              {
                id: 'primary',
                label: this.fallbackControl.label,
                min: this.fallbackControl.min,
                max: this.fallbackControl.max,
                step: this.fallbackControl.step,
                value: this.fallbackControl.value,
                unit: this.fallbackControl.unit,
                onChange: this.fallbackControl.onChange,
              },
            ]
          : [];

    const values: Record<string, number> = {};
    for (const s of sliders) {
      const override = initialParams?.[s.id];
      if (typeof override === 'number' && Number.isFinite(override)) {
        const clamped = Math.max(s.min, Math.min(s.max, override));
        values[s.id] = clamped;
        s.onChange(clamped);
      } else {
        values[s.id] = s.value;
      }
    }

    const isOpenQuestion = Boolean(this.activeGoal && Object.values(OPEN_QUESTIONS).includes(this.activeGoal));
    const hasHandoff = Boolean(this.activeGoal || (initialParams && Object.keys(initialParams).length > 0));
    const handoffBanner = hasHandoff
      ? `<div class="sbx-handoff-banner" role="status">
          <div class="sbx-handoff-top">
            <span class="sbx-handoff-badge">${isOpenQuestion ? 'Open question' : this.activeGoal ? 'AI Tutor Handoff' : 'Parameterized 3D State'}</span>
            ${this.activeEpIdx < chapter.episodes.length - 1 ? `<button type="button" id="sbxHandoffNext" class="sbx-handoff-next">Next Lab →</button>` : ''}
          </div>
          ${this.activeGoal ? `<p class="sbx-handoff-goal">${esc(this.activeGoal)}</p>` : '<p class="sbx-handoff-goal">Opened directly to a pre-configured simulation state. Drag any slider below to test what breaks first.</p>'}
        </div>`
      : '';

    this.card.innerHTML = `
      ${handoffBanner}
      <div class="da-head">
        <span class="da-trap-badge" style="background:rgba(14,116,144,0.12);color:#0e7490">Multi-Mode Sandbox</span>
        <span class="da-subj" style="color:${subj.color}">${esc(subj.name)}</span>
      </div>
      <h2>${esc(chapter.title)}</h2>

      <div class="sbx-mode-tabs" role="tablist" aria-label="Choose 3D simulation mode">
        ${chapter.episodes
          .map(
            (e, i) => `<button type="button" class="sbx-mode-pill${!this.freeOpen && i === this.activeEpIdx ? ' is-active' : ''}" data-ep-idx="${i}" title="${esc(e.title)}">Ep ${e.number}</button>`,
          )
          .join('')}
        ${this.freePlay ? `<button type="button" class="sbx-mode-pill${this.freeOpen ? ' is-active' : ''}" data-free="1">Free play</button>` : ''}
      </div>

      ${this.freeOpen ? '<div id="sbxFree" class="sbx-free-panel"></div>' : `
      ${ep ? `<div class="sbx-ep-head"><strong>Ep ${ep.number} · ${esc(ep.title)}</strong><span>${esc(ep.subtitle)}</span></div>` : ''}

      <div id="sbxSlidersBox" class="sbx-sliders"></div>
      <div id="sbxGraph" class="sbx-graph" hidden></div>
      <div id="sbxDiagBox" class="exp-diag off"></div>

      ${
        eqSpec
          ? `<div class="sbx-eq-item">
              <span class="sbx-eq-ep">Governing Law</span>
              <code class="da-eq">${esc(eqSpec.formula)}</code>
              <div class="sbx-vars">
                ${eqSpec.variables.map((v) => `<span><b>${esc(v.sym)}</b> ${esc(v.desc)}</span>`).join('')}
              </div>
            </div>`
          : ''
      }`}

      <div class="da-actions">
        <button id="sbxGuidedBtn" class="sk-btn-primary" type="button">Guided Ep ${ep?.number ?? 1} →</button>
        ${hasDebugAi ? '<button id="sbxDebugBtn" class="sk-btn-line" type="button">Debug AI 🛡</button>' : ''}
        <button id="sbxCopyBtn" class="sk-btn-line" type="button">Copy Link</button>
      </div>
    `;

    // Wire episode mode tabs
    this.card.querySelector('[data-free]')?.addEventListener('click', () => this.openFreePlay());
    this.card.querySelectorAll<HTMLButtonElement>('.sbx-mode-pill[data-ep-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void this.loadEpisodeMode(Number(btn.dataset.epIdx));
      });
    });

    this.card.querySelector('#sbxGuidedBtn')?.addEventListener('click', () => {
      this.onOpenGuided?.(chapter.id, this.activeEpIdx);
    });
    this.card.querySelector('#sbxDebugBtn')?.addEventListener('click', () => {
      this.onOpenDebugAi?.(chapter.id);
    });
    this.card.querySelector('#sbxHandoffNext')?.addEventListener('click', () => {
      void this.loadEpisodeMode(this.activeEpIdx + 1);
    });
    this.card.querySelector('#sbxCopyBtn')?.addEventListener('click', (e) => {
      const shareUrl = this.freeHandle
        ? buildSandboxDeepLink(location.origin, chapter.id, 'free', this.freeHandle.params(), this.activeGoal)
        : buildSandboxDeepLink(location.origin, chapter.id, ep?.id, values, this.activeGoal);
      void navigator.clipboard?.writeText(shareUrl);
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = 'Copied ✓';
      setTimeout(() => {
        btn.textContent = 'Copy Link';
      }, 1600);
    });
    if (this.freeOpen && this.freePlay) {
      this.freeHandle = this.freePlay.mount(this.card.querySelector<HTMLElement>('#sbxFree')!, {
        initial: initialParams,
        canvas: document.querySelector<HTMLCanvasElement>('#stage canvas') ?? undefined,
        camera: this.activeRig?.cam,
      });
      return;
    }

    // Wire all sliders + live evaluate() diagnostics
    const slidersBox = this.card.querySelector('#sbxSlidersBox')!;
    const diagBox = this.card.querySelector<HTMLElement>('#sbxDiagBox')!;
    const graphBox = this.card.querySelector<HTMLElement>('#sbxGraph')!;
    const graph = new GraphOverlay(graphBox);
    // The probe keeps writing into `probed.graph` whenever a slider calls showGraph/hideGraph.
    const updateGraph = () => {
      graphBox.hidden = !probed?.graph;
      if (probed?.graph) graph.render(probed.graph);
    };
    const updateDiag = () => {
      if (!probed?.evaluate) {
        diagBox.classList.add('off');
        diagBox.hidden = true;
        return;
      }
      const res = probed.evaluate(values);
      diagBox.hidden = false;
      diagBox.className = `exp-diag is-${res.status}`;
      diagBox.innerHTML = `<strong>${esc(res.headline)}</strong><span>${esc(res.detail)}</span>`;
    };

    for (const s of sliders) {
      const fmt = (v: number) => `${Number(v.toFixed(2))}${s.unit ?? ''}`;
      const row = document.createElement('label');
      row.className = 'da-sim-box sbx-slider-row';
      row.innerHTML = `
        <div class="da-sim-top">
          <span>${esc(s.label)}</span>
          <output>${esc(fmt(values[s.id]))}</output>
        </div>
        <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${values[s.id]}" aria-label="${esc(s.label)}" />
      `;
      const input = row.querySelector('input')!;
      const out = row.querySelector('output')!;
      input.addEventListener('input', () => {
        const val = Number(input.value);
        values[s.id] = val;
        out.textContent = fmt(val);
        s.onChange(val);
        updateDiag();
        updateGraph();
      });
      slidersBox.appendChild(row);
    }
    updateDiag();
    updateGraph();

  }

  public hide(): void {
    this.closeFreePlay();
    this.loadSeq++;
    this.root.classList.add('off');
  }
}

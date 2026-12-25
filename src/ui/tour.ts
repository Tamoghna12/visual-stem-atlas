import { ALL_GLOSSARY_TERMS, TOTAL_EPISODES_COUNT } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG, SUBJECTS } from '../registry/subjects';

export interface TourStep {
  selector: string;
  title: string;
  body: string;
}

const STORAGE_KEY = 'stem_atlas_tour_v1_done';

function getTourSteps(): TourStep[] {
  return [
    {
      selector: '#homeNextCard',
      title: 'Start or Continue Here',
      body: 'Your next recommended 3D lab lives right here—and once you start learning, it becomes your Continue button. Try dragging the live 3D slider before opening Lesson 1.',
    },
    {
      selector: '#homeSubjectPaths',
      title: `Choose Any Subject (Beginner → Mastery)`,
      body: `All ${SUBJECTS.length} STEM & Life Sciences subjects are laid out step by step from Beginner to Mastery. Click any course to jump straight into its interactive 3D lab.`,
    },
    {
      selector: '#globalSearch',
      title: 'Search Any Topic, Calculator, or Tool',
      body: `Looking for DNA, CRISPR, Volcano plots, Diagnostic, or Fourier? Search across all ${CHAPTER_CATALOG.length} courses, ${TOTAL_EPISODES_COUNT} labs, ${ALL_GLOSSARY_TERMS.length} glossary terms, plus BYO-Data calculators & tools in one click.`,
    },
    {
      selector: '.rail-nav-list',
      title: 'Explore the 3D Map, Diagnostic & Calculators',
      body: 'Switch anytime to the 3D Knowledge Map, test yourself with a 60-second Daily Spark puzzle, catch AI mistakes in Debug the AI, run the 5-Min Diagnostic, or open the 5 BYO-Data Lab Calculators.',
    },
    {
      selector: '.rail-foot',
      title: 'Passport, Educator Studio & Pacing',
      body: 'Every 3D lab starts with Autoplay off—advance step by step at your own pace. Open your Learning Passport & SVG Certificate, launch Educator Studio, or replay this tour anytime from here.',
    },
  ];
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class GuidedTour {
  private root: HTMLElement | null;
  private stepIdx = 0;
  private active = false;
  private currentTarget: HTMLElement | null = null;

  constructor() {
    this.root = document.getElementById('guidedTour');
  }

  public shouldAutoStart(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  }

  public start(force = false): void {
    if (!this.root) return;
    if (!force && !this.shouldAutoStart()) return;
    this.stepIdx = 0;
    this.active = true;
    this.root.hidden = false;
    this.root.classList.remove('off');
    window.addEventListener('keydown', this.handleKey);
    window.addEventListener('resize', this.reposition);
    document.getElementById('panel')?.addEventListener('scroll', this.reposition, { passive: true });
    this.renderStep();
  }

  public close(markDone = true): void {
    if (!this.root) return;
    this.active = false;
    this.clearTargetHighlight();
    this.root.classList.add('off');
    this.root.hidden = true;
    this.root.innerHTML = '';
    window.removeEventListener('keydown', this.handleKey);
    window.removeEventListener('resize', this.reposition);
    document.getElementById('panel')?.removeEventListener('scroll', this.reposition);
    if (markDone) {
      try {
        localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        // Ignore storage errors (private browsing)
      }
    }
  }

  private clearTargetHighlight(): void {
    if (this.currentTarget) {
      this.currentTarget.classList.remove('tour-highlight');
      this.currentTarget = null;
    }
  }

  private handleKey = (e: KeyboardEvent): void => {
    if (!this.active) return;
    const steps = getTourSteps();
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close(true);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (this.stepIdx < steps.length - 1) {
        this.stepIdx += 1;
        this.renderStep();
      } else {
        this.close(true);
      }
    } else if (e.key === 'ArrowLeft' && this.stepIdx > 0) {
      e.preventDefault();
      this.stepIdx -= 1;
      this.renderStep();
    }
  };

  private renderStep(): void {
    if (!this.root || !this.active) return;
    const steps = getTourSteps();
    const step = steps[this.stepIdx];
    let target = document.querySelector<HTMLElement>(step.selector);
    if (step.selector === '.rail-foot' && target) {
      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        target = document.getElementById('mobileRailMenuBtn') ?? target;
      }
    }

    this.clearTargetHighlight();
    if (target) {
      target.classList.add('tour-highlight');
      this.currentTarget = target;
      if (typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    const isFirst = this.stepIdx === 0;
    const isLast = this.stepIdx === steps.length - 1;

    this.root.innerHTML = `
      <div class="tour-backdrop" data-tour-skip></div>
      <div class="tour-spotlight" aria-hidden="true"></div>
      <div class="tour-card" role="document">
        <div class="tour-top">
          <span class="tour-count">Step ${this.stepIdx + 1} of ${steps.length}</span>
          <button type="button" class="tour-skip" data-tour-skip>Skip</button>
        </div>
        <h3 class="tour-title">${esc(step.title)}</h3>
        <p class="tour-body">${esc(step.body)}</p>
        <div class="tour-dots" aria-hidden="true">
          ${steps.map((_, i) => `<span class="tour-dot${i === this.stepIdx ? ' is-active' : i < this.stepIdx ? ' is-done' : ''}"></span>`).join('')}
        </div>
        <div class="tour-actions">
          <button type="button" class="btn-line sm tour-back" ${isFirst ? 'disabled' : ''}>← Back</button>
          <button type="button" class="btn-ink sm tour-next">${isLast ? 'Start Exploring →' : 'Next →'}</button>
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLElement>('[data-tour-skip]').forEach((el) => {
      el.addEventListener('click', () => this.close(true));
    });
    this.root.querySelector<HTMLButtonElement>('.tour-back')?.addEventListener('click', () => {
      if (this.stepIdx > 0) {
        this.stepIdx -= 1;
        this.renderStep();
      }
    });
    this.root.querySelector<HTMLButtonElement>('.tour-next')?.addEventListener('click', () => {
      if (isLast) {
        this.close(true);
      } else {
        this.stepIdx += 1;
        this.renderStep();
      }
    });

    this.reposition();
    requestAnimationFrame(() => this.reposition());
    window.setTimeout(() => this.reposition(), 280);
  }

  private reposition = (): void => {
    if (!this.root || !this.active) return;
    const spot = this.root.querySelector<HTMLElement>('.tour-spotlight');
    const card = this.root.querySelector<HTMLElement>('.tour-card');
    if (!spot || !card) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const target = this.currentTarget;

    if (!target) {
      spot.style.display = 'none';
      return;
    }

    const r = target.getBoundingClientRect();
    const visible = r.width > 0 && r.height > 0;
    if (!visible) {
      spot.style.display = 'none';
      return;
    }

    const pad = 6;
    const sx = Math.max(4, r.left - pad);
    const sy = Math.max(4, r.top - pad);
    const sw = Math.min(vw - 8 - sx, r.width + pad * 2);
    const sh = Math.min(vh - 8 - sy, r.height + pad * 2);

    spot.style.display = 'block';
    spot.style.left = `${sx}px`;
    spot.style.top = `${sy}px`;
    spot.style.width = `${Math.max(24, sw)}px`;
    spot.style.height = `${Math.max(24, sh)}px`;

    // On mobile, CSS anchors the card cleanly to the bottom edge
    if (vw <= 768) {
      card.style.left = '';
      card.style.top = '';
      return;
    }

    const cardRect = card.getBoundingClientRect();
    const cw = cardRect.width || 356;
    const ch = cardRect.height || 210;
    const gap = 16;

    let left = r.right + gap;
    let top = r.top;

    // Prefer right, then below, then above, then left
    if (left + cw > vw - 16) {
      if (r.bottom + gap + ch <= vh - 16) {
        left = r.left;
        top = r.bottom + gap;
      } else if (r.top - gap - ch >= 16) {
        left = r.left;
        top = r.top - gap - ch;
      } else if (r.left - gap - cw >= 16) {
        left = r.left - gap - cw;
        top = r.top;
      } else {
        left = vw - cw - 16;
        top = Math.max(16, (vh - ch) / 2);
      }
    }

    left = Math.max(16, Math.min(vw - cw - 16, left));
    top = Math.max(16, Math.min(vh - ch - 16, top));

    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  };
}

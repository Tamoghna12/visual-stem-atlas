// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChapterModule } from '../chapters/types';
import { AUTHOR_STARTER_TEMPLATES, encodeCustomLabToken } from '../core/authorKit';
import { ProgressTracker } from '../core/progress';
import { applyRouteToHistory, parseRoute, type AppRoute } from '../core/router';
import { EDUCATOR_COURSE_PACKS } from '../core/educatorKit';
import { EducatorStudioView } from '../ui/educatorStudio';
import { HudController } from '../ui/hud';
import { PassportModal } from '../ui/passportModal';

const DIV_IDS = [
  'landing',
  'hud',
  'journeyCrumb',
  'crumbPlaylist',
  'crumbSheet',
  'toolsPopover',
  'experimentDock',
  'proofCardModal',
  'playlistDrawer',
  'playlistBody',
  'legend',
  'captionDock',
  'captionCard',
  'captionText',
  'progressFill',
  'hintBadge',
  'choices',
  'offerRow',
  'transcriptDrawer',
  'transcriptBody',
  'transcriptStatus',
  'drawerChapterTitle',
  'hudModelPills',
  'hudEquationBox',
  'hudComponentsBox',
  'labels3d',
  'beatPill',
  'paramDock',
  'graphOverlay',
];

const BUTTON_IDS = [
  'homeBtn',
  'playlistBtn',
  'toolsBtn',
  'closeDrawer',
  'autoplayBtn',
  'soundBtn',
  'againBtn',
  'nextBtn',
  'resetViewBtn',
  'embedBtn',
  'shareLinkBtn',
  'eqToggleBtn',
  'lblToggleBtn',
  'transcriptBtn',
  'narrateBtn',
  'narrateRateBtn',
  'closeTranscriptBtn',
  'copyTranscriptBtn',
  'stepBackBtn',
  'stepNextBtn',
];

function seedHudDom(): void {
  const parts: string[] = [];
  for (const id of DIV_IDS) parts.push(`<div id="${id}"></div>`);
  for (const id of BUTTON_IDS) parts.push(`<button id="${id}" type="button"></button>`);
  parts.push('<button id="pauseBtn" type="button"><svg class="ic-pause"></svg><svg class="ic-play"></svg></button>');
  document.body.innerHTML = parts.join('');
}

const memStore = new Map<string, string>();
const storageShim = {
  getItem: (k: string) => memStore.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memStore.set(k, String(v));
  },
  removeItem: (k: string) => {
    memStore.delete(k);
  },
  clear: () => {
    memStore.clear();
  },
};
Object.defineProperty(globalThis, 'localStorage', { value: storageShim, configurable: true });
Object.defineProperty(window, 'localStorage', { value: storageShim, configurable: true });

afterEach(() => {
  document.body.innerHTML = '';
  memStore.clear();
  window.history.replaceState(null, '', '/');
  window.location.hash = '';
});

describe('HudController (happy-dom)', () => {
  beforeEach(() => {
    seedHudDom();
  });

  it('renders Tier 1–4 switcher, highlights T4 on atp-synthase, shows new discipline short labels, and escapes XSS', () => {
    const progress = new ProgressTracker();
    const hud = new HudController(progress);
    const onSelectModel = vi.fn();
    hud.onSelectModel = onSelectModel;

    const xss = '<img src=x onerror=alert(1)><script>alert(2)</script>';
    const stubChapter = {
      id: 'atp-synthase',
      subject: 'biology',
      title: `ATP Synthase ${xss}`,
      subtitle: 'Rotary proton turbine',
      level: 'Systems',
      minutes: 20,
      legend: [{ color: '#0e7490', label: `Proton ${xss}` }],
      playlists: [
        {
          id: 'pl1',
          code: '01',
          title: `Playlist ${xss}`,
          episodeIds: ['electron-chain'],
        },
      ],
      episodes: [
        {
          id: 'electron-chain',
          number: 1,
          playlistTitle: '01',
          title: `Electron Chain ${xss}`,
          subtitle: `Sub ${xss}`,
          run: async () => {},
        },
      ],
      createStage: () => {
        throw new Error('Not used in DOM unit test');
      },
      getPreviewShot: () => {
        throw new Error('Not used in DOM unit test');
      },
    } as unknown as ChapterModule<unknown>;

    hud.setChapter(stubChapter);

    const tierBtns = [...document.querySelectorAll<HTMLButtonElement>('.hud-tier-row .rt-btn')];
    expect(tierBtns.map((b) => b.textContent)).toEqual(['T1', 'T2', 'T3', 'T4']);
    expect(tierBtns.filter((b) => b.classList.contains('is-active')).map((b) => b.textContent)).toEqual(['T4']);

    const pillLabels = [...document.querySelectorAll('#hudModelPills .rm-pill span')].map((el) => el.textContent);
    for (const label of ['Bio', 'Biotech', 'Chem', 'Phys', 'Maths', 'Biostats', 'Bio-AI', 'Bioinfo']) {
      expect(pillLabels).toContain(label);
    }

    tierBtns[0].click();
    expect(onSelectModel).toHaveBeenCalledWith('central-dogma');

    const playlistBody = document.getElementById('playlistBody')!;
    const legend = document.getElementById('legend')!;
    expect(playlistBody.querySelectorAll('script, img').length).toBe(0);
    expect(legend.querySelectorAll('script, img').length).toBe(0);
    expect(playlistBody.textContent).toContain('Playlist <img');
    expect(legend.textContent).toContain('Proton <img');
  });
});

describe('PassportModal (happy-dom)', () => {
  it('renders XSS-bearing learner name safely in #ppNameInput and cleans up on close()', () => {
    const payload = '"><script>alert(1)</script><input onfocus="alert(2)';
    localStorage.setItem('stem_atlas_learner_name_v1', payload);

    const modal = new PassportModal(new ProgressTracker(), () => {});
    try {
      modal.open();
      const overlay = document.querySelector('.pp-overlay');
      expect(overlay).not.toBeNull();

      const nameInput = document.querySelector<HTMLInputElement>('#ppNameInput');
      expect(nameInput).not.toBeNull();
      expect(nameInput!.value).toBe(payload);

      expect(document.querySelectorAll('.pp-overlay script, .pp-overlay img, .pp-overlay [onfocus]').length).toBe(0);
      expect(document.querySelectorAll('.pp-overlay input[type="text"]').length).toBe(1);
    } finally {
      modal.close();
    }

    expect(document.querySelector('.pp-overlay')).toBeNull();
  });
});

describe('EducatorStudioView (happy-dom)', () => {
  it('renders all EDUCATOR_COURSE_PACKS on default Assign tab and safely decodes XSS c1.* tokens on Author tab', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    new EducatorStudioView(root);
    const packCards = root.querySelectorAll('.edu-pack-card');
    expect(packCards).toHaveLength(EDUCATOR_COURSE_PACKS.length);

    const xss = '"><img src=x onerror=alert(1)><script>alert(2)</script>';
    const spec = structuredClone(AUTHOR_STARTER_TEMPLATES[0]);
    spec.title = `Lab ${xss}`;
    spec.subtitle = `Sub ${xss}`;
    spec.goal = `Goal ${xss}`;
    spec.sliders[0].label = `Slider ${xss}`;
    const token = encodeCustomLabToken(spec);

    window.location.hash = `#/teach?tab=author&lab=${encodeURIComponent(token)}`;
    const authorRoot = document.createElement('div');
    document.body.appendChild(authorRoot);
    new EducatorStudioView(authorRoot);

    const activeAuthorTab = authorRoot.querySelector('[data-edu-tab="author"].is-active');
    expect(activeAuthorTab).not.toBeNull();
    expect(authorRoot.querySelectorAll('script, img').length).toBe(0);

    const titleInput = authorRoot.querySelector<HTMLInputElement>('#authTitle');
    expect(titleInput?.value).toBe(spec.title);
    expect(authorRoot.querySelector('#authSvgWrap svg')).not.toBeNull();
  });
});

describe('Router History Mode Transitions (happy-dom)', () => {
  it('round-trips mode transitions cleanly via applyRouteToHistory() and parseRoute()', () => {
    const sequence: AppRoute[] = [
      { mode: 'home' },
      { mode: 'atlas', view: '3d' },
      { mode: 'episode', chapterId: 'ml-leakage-overfitting', episodeIndex: 1 },
      {
        mode: 'sandbox',
        chapterId: 'bioinformatics-fundamentals',
        episodeIndex: 1,
        params: { order: 0 },
        goal: 'Test SAM flags',
      },
      { mode: 'embed', chapterId: 'pcr-amplification', episodeIndex: 1 },
      { mode: 'spark' },
      { mode: 'debug-ai' },
      { mode: 'reference', view: 'tools' },
    ];

    for (const route of sequence) {
      applyRouteToHistory(route, true);
      expect(parseRoute(window.location.href)).toEqual(route);
    }
  });
});

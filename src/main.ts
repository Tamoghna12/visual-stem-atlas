import './style.css';
import './styles/stage-dark.css';
import './styles/home.css';
import './styles/theme.css';
import * as THREE from 'three';
import type { ChapterModule, MountedChapter } from './chapters/types';
import { AssignmentSession } from './core/assignment';
import { ProceduralAudio } from './core/audio';
import { CameraRig } from './core/cameraRig';
import { createDirectorHelpers } from './core/director';
import { ProgressTracker } from './core/progress';
import { applyRouteToHistory, parseRoute, type AppRoute } from './core/router';
import { CancelledError, SheetRunner } from './core/runner';
import { probeEpisodeLab } from './core/sandboxProbe';
import { OPEN_QUESTIONS, opensFreePlay } from './registry/openQuestions';
import { APP_VERSION } from './registry/routeManifest';
import { CHAPTER_SOURCES } from './registry/sources';
import { tuneForDarkStage } from './kit/darkStage';
import { createGlow } from './kit/glow';
import { STAGE_BG_EDGE, setStageAccent } from './kit/stageStudio';
import { SUBJECTS } from './registry/subjects';
import type { ConstellationStage } from './map/constellationStage';
import { MapHudController } from './map/mapView';
import { CHAPTER_CATALOG } from './registry/subjects';
import { initHome } from './ui/homePlain';
import { buildEmbedSnippet, getDailySpark } from './spark/dailySparkData';
import { SparkHudController } from './spark/sparkView';
import { DEBUG_AI_CASES, type DebugAiCase } from './debugAi/debugAiData';
import { DebugAiHudController } from './debugAi/debugAiView';
import { EmbedHudController } from './ui/embedView';
import { HudController } from './ui/hud';
import { Landing } from './ui/landing';
import { PassportModal } from './ui/passportModal';
import { SandboxHudController } from './ui/sandboxView';
import { GuidedTour } from './ui/tour';
import { applyPassportToTracker, decodePassportToken } from './core/passport';

const CHUNK_RELOAD_KEY = 'stem_atlas_chunk_reload_at';

function reloadForStaleChunk(targetUrl: string): boolean {
  try {
    const now = Date.now();
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? '0');
    if (Number.isFinite(last) && now - last < 10_000) return false;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
    window.location.assign(targetUrl);
    return true;
  } catch {
    return false;
  }
}

type AppMode = 'home' | 'map' | 'episode' | 'spark' | 'debug-ai' | 'sandbox' | 'embed';

class PlatformApp {
  private renderer: THREE.WebGLRenderer | null = null;
  private webglFailed = false;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private rig: CameraRig;
  private audio = new ProceduralAudio();
  private runner = new SheetRunner();
  private progress = new ProgressTracker();
  private hud: HudController;
  private mapHud: MapHudController;
  private sparkHud: SparkHudController;
  private debugAiHud: DebugAiHudController;
  private sandboxHud: SandboxHudController;
  private embedHud: EmbedHudController;
  private landing: Landing;
  private passportModal: PassportModal;
  private tour: GuidedTour;

  private activeChapter: ChapterModule<any> | null = null;
  private mountedChapter: MountedChapter<any> | null = null;
  private mapStage: ConstellationStage | null = null;
  private assignmentSession: AssignmentSession | null = null;
  private assignRawToken = '';

  private activeMode: AppMode = 'home';
  private loadRequest = 0;
  private mapViewMode: '3d' | '2d' = '3d';
  private currentEpIdx = 0;
  private currentStepIdx = 0;
  private activeKeyHandler: ((key: string) => void) | null = null;
  private clock = new THREE.Clock();
  private glow: ReturnType<typeof createGlow> | null = null;

  constructor() {
    const container = document.getElementById('stage')!;
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(initW, initH, false);
      // Routes with no mounted model have no scene.background; without this the canvas clears to black.
      this.renderer.setClearColor(STAGE_BG_EDGE);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      container.appendChild(this.renderer.domElement);

      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.webglFailed = true;
        if (this.activeMode === 'map') {
          void this.enterAtlas('2d', undefined, 'WebGL context lost — switched to 2D Atlas.');
        }
      });
    } catch {
      this.webglFailed = true;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, initW / initH, 0.05, 60);
    this.rig = new CameraRig(this.camera);
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.rig.drift = !motion?.matches;
    motion?.addEventListener('change', (e) => (this.rig.drift = !e.matches));
    if (this.renderer) {
      this.glow = createGlow(this.renderer, this.scene, this.camera);
      this.glow.setSize(initW, initH);
    }

    this.hud = new HudController(this.progress);
    this.mapHud = new MapHudController(this.progress);
    this.sparkHud = new SparkHudController(this.progress);
    this.debugAiHud = new DebugAiHudController(this.progress);
    this.sandboxHud = new SandboxHudController();
    this.embedHud = new EmbedHudController();
    this.passportModal = new PassportModal(this.progress, () => this.landing.refreshProgress());
    this.tour = new GuidedTour();
    this.landing = new Landing(
      this.progress,
      (chId, epIdx) => void this.launchChapterEpisode(chId, epIdx),
      (chId) => void this.browseChapter(chId),
      (chId) => void this.previewChapter(chId),
    );
    this.landing.onEnterHome = () => void this.enterHome();
    this.landing.onEnterMap = () => void this.enterAtlas(this.webglFailed ? '2d' : this.mapViewMode);
    this.landing.onEnterSpark = () => void this.enterSpark();
    this.landing.onEnterDebugAi = () => void this.enterDebugAi();
    this.landing.onOpenDebugAiChapter = (chId) => {
      const target = this.debugAiHud.selectCaseByChapter(chId);
      void this.enterDebugAi(target);
    };
    this.landing.onOpenSandbox = (chId) => void this.enterSandbox(chId);
    this.landing.onOpenSandboxWithGoal = (chId, epIdx, goal) => void this.enterSandbox(chId, epIdx, undefined, goal);

    this.sandboxHud.onExit = () => void this.enterHome();
    this.sandboxHud.onOpenGuided = (chId, epIdx) => {
      this.transitionMode('episode');
      void this.launchChapterEpisode(chId, epIdx);
    };
    this.sandboxHud.onOpenDebugAi = (chId) => {
      const target = this.debugAiHud.selectCaseByChapter(chId);
      void this.enterDebugAi(target);
    };

    this.sparkHud.onExitSpark = () => void this.enterHome();
    this.sparkHud.onOpenFullCourse = (chId) => {
      this.transitionMode('episode');
      void this.launchChapterEpisode(chId, 0);
    };

    this.debugAiHud.onExit = () => void this.enterHome();
    this.debugAiHud.onSelectCase = (spec) => void this.enterDebugAi(spec);
    this.debugAiHud.onOpenFullLab = (chId, epIdx) => {
      this.transitionMode('episode');
      void this.launchChapterEpisode(chId, epIdx);
    };

    this.mapHud.onLaunchLesson = (chId, epIdx) => {
      void this.launchChapterEpisode(chId, epIdx);
    };
    this.mapHud.onFocusCluster = (subj) => {
      if (!this.mapStage) return;
      this.rig.shot(subj === 'all' ? this.mapStage.getOverviewShot() : this.mapStage.getClusterShot(subj), 0.95);
    };
    this.mapHud.onZoomChapter = (chapterId) => {
      if (!this.mapStage) return;
      const shot = this.mapStage.zoomIntoChapter(chapterId);
      this.rig.shot(shot, 0.85);
    };
    this.mapHud.onResetView = () => {
      if (!this.mapStage) return;
      this.rig.shot(this.mapStage.getOverviewShot(), 0.9);
    };
    this.mapHud.onToggleViewMode = (mode, reason) => {
      void this.enterAtlas(mode, undefined, reason);
    };
    this.mapHud.onGoHome = () => void this.enterHome();
    this.mapHud.onOpenReference = (view) => {
      if (view === 'spark') {
        void this.enterSpark();
      } else {
        this.openReferenceView(view);
      }
    };

    this.audio.onChange = (muted) => this.hud.setMuted(muted);
    this.runner.onPauseChange = (paused) => this.hud.setPaused(paused);
    this.runner.onAutoplayChange = (enabled) => this.hud.setAutoplay(enabled);
    this.runner.onWaitingChange = (waiting) => this.hud.setWaitingForNext(waiting);

    this.hud.onTogglePause = () => this.runner.togglePause();
    this.hud.onToggleAutoplay = () => this.runner.toggleAutoplay();
    this.hud.setAutoplay(this.runner.autoplay);
    this.hud.onToggleSound = () => this.audio.toggle();
    const railEl = document.getElementById('rail');
    const mobileMenuBtn = document.getElementById('mobileRailMenuBtn');
    const setMobileDrawerOpen = (open: boolean) => {
      if (!railEl || !mobileMenuBtn) return;
      railEl.classList.toggle('is-mob-open', open);
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileMenuBtn.textContent = open ? 'Close ✕' : 'More ☰';
    };
    mobileMenuBtn?.addEventListener('click', () => {
      setMobileDrawerOpen(!railEl?.classList.contains('is-mob-open'));
    });
    railEl?.querySelectorAll('.tile, .rail-meta-links a').forEach((el) => {
      el.addEventListener('click', () => setMobileDrawerOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && railEl?.classList.contains('is-mob-open')) {
        setMobileDrawerOpen(false);
        mobileMenuBtn?.focus();
      }
    });

    document.getElementById('startTourBtn')?.addEventListener('click', () => {
      setMobileDrawerOpen(false);
      void this.enterHome().then(() => this.tour.start(true));
    });
    document.getElementById('homePassportBtn')?.addEventListener('click', () => this.passportModal.open());
    document.getElementById('homeTourBtn')?.addEventListener('click', () => this.tour.start(true));
    document.getElementById('openPassportBtn')?.addEventListener('click', () => {
      setMobileDrawerOpen(false);
      this.passportModal.open();
    });
    this.hud.onSelectEpisode = (idx) => {
      if (this.activeChapter) void this.startEpisode(idx);
    };
    this.hud.onSelectAssignedEpisode = (idx) => {
      if (this.activeChapter) void this.startEpisode(idx);
    };
    this.hud.onSelectModel = (chId) => void this.launchChapterEpisode(chId, 0);
    this.hud.onStateToggle = () => this.syncUrlState();
    this.hud.onReplay = () => void this.startEpisode(this.currentEpIdx);
    this.hud.onNext = () => this.handleNextEpisode();
    this.hud.onExploreQuestion = (question) => {
      if (this.activeChapter) void this.enterSandbox(this.activeChapter.id, this.currentEpIdx, undefined, question, opensFreePlay(question));
    };
    this.hud.onGoHome = () => void this.enterHome();
    this.hud.onDrawerToggle = (open) => {
      this.rig.setViewportInset({ left: open && window.innerWidth > 900 ? 0.24 : 0 });
    };
    this.hud.onOpenProofCard = () => {
      if (!this.assignmentSession) return;
      this.hud.showProofCardModal(this.assignmentSession, () => {
        this.clearAssignmentMode();
        void this.enterAtlas(this.webglFailed ? '2d' : '3d');
      });
    };
    this.rig.onOrbitChange = (mod) => this.hud.setOrbitModified(mod);
    this.hud.onResetView = () => this.rig.resetOrbit();
    this.hud.onStepBack = () => {
      if (this.currentStepIdx > 0) {
        void this.startEpisode(this.currentEpIdx, this.currentStepIdx - 1);
      }
    };
    this.hud.onStepNext = () => this.runner.skipWait();
    this.hud.onShareLink = () => {
      if (!this.activeChapter) return;
      this.syncUrlState();
      void navigator.clipboard?.writeText(location.href);
      this.hud.showShareCopied();
    };
    this.hud.onCopyEmbed = () => {
      if (!this.activeChapter) return;
      const snippet = buildEmbedSnippet(location.origin, location.pathname, this.activeChapter.id);
      void navigator.clipboard?.writeText(snippet);
      this.hud.showEmbedCopied();
    };

    this.bindEvents();
    initHome();
    this.exposeAgentBridge();
    this.consumePassportParam();
    this.animate();
    void this.bootFromRoute(parseRoute(location.href));
  }

  private consumePassportParam(): void {
    try {
      const url = new URL(window.location.href);
      const token = url.searchParams.get('passport');
      if (!token) return;
      url.searchParams.delete('passport');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);

      const passport = decodePassportToken(token);
      if (!passport) {
        this.showToast('Passport link could not be decoded.');
        return;
      }
      if (passport.name) {
        localStorage.setItem('stem_atlas_learner_name_v1', passport.name);
      }
      const merged = applyPassportToTracker(this.progress, passport);
      this.landing.refreshProgress();
      this.showToast(
        `Learning Passport synced — +${merged.addedEpisodes} labs, +${merged.addedDebugAi} Debug-AI.`,
      );
    } catch {
      // Ignore malformed URL
    }
  }

  private showToast(message: string): void {
    const el = document.createElement('div');
    el.className = 'pp-toast';
    el.setAttribute('role', 'status');
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('is-visible'), 20);
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 300);
    }, 4200);
  }

  private exposeAgentBridge(): void {
    (window as unknown as Record<string, unknown>).__STEM_ATLAS_AGENT__ = {
      version: APP_VERSION,
      getCatalogSummary: () => ({
        subjects: SUBJECTS.map((s) => ({ id: s.id, name: s.name })),
        chapters: CHAPTER_CATALOG.filter((c) => c.status === 'live').map((c) => ({
          id: c.id,
          subject: c.subject,
          title: c.title,
          episodeCount: c.episodeCount,
        })),
      }),
      openSandbox: (chapterId: string, episodeIndex = 0, params?: Record<string, number>) => {
        void this.enterSandbox(chapterId, episodeIndex, params);
      },
      openEpisode: (chapterId: string, episodeIndex = 0) => {
        void this.launchChapterEpisode(chapterId, episodeIndex);
      },
      getCurrentUrl: () => window.location.href,
    };
  }

  private async bootFromRoute(route: AppRoute): Promise<void> {
    switch (route.mode) {
      case 'embed':
        await this.enterEmbed(route.chapterId, route.episodeIndex, route.params);
        return;
      case 'sandbox':
        await this.enterSandbox(route.chapterId, route.episodeIndex ?? 0, route.params, route.goal, route.freePlay);
        return;
      case 'assign':
        this.assignmentSession = new AssignmentSession(route.assignment);
        this.assignRawToken = route.rawToken;
        this.hud.setAssignmentSession(this.assignmentSession);
        await this.launchChapterEpisode(
          route.assignment.chapterId,
          (route.assignment.episodes[route.episodeIndex] ?? 1) - 1,
        );
        return;
      case 'episode':
        if (typeof route.eq === 'boolean') this.hud.toggleEquations(route.eq);
        if (typeof route.labels === 'boolean') this.hud.toggleLabels(route.labels);
        await this.launchChapterEpisode(route.chapterId, route.episodeIndex);
        return;
      case 'spark':
        await this.enterSpark();
        return;
      case 'debug-ai':
        await this.enterDebugAi();
        return;
      case 'reference':
        await this.ensureFallbackChapterLoaded();
        this.openReferenceView(route.view);
        return;
      case 'home':
        await this.enterHome();
        return;
      case 'atlas': {
        const explicitView = new URLSearchParams(location.search).get('view');
        const isPhone = typeof window !== 'undefined' && window.innerWidth <= 768;
        const targetView = this.webglFailed ? '2d' : explicitView ? route.view : isPhone ? '2d' : route.view;
        await this.enterAtlas(targetView, route.focusChapterId, route.notice);
        return;
      }
    }
  }

  private async ensureFallbackChapterLoaded(): Promise<void> {
    if (this.activeChapter) return;
    const first = CHAPTER_CATALOG.find((c) => c.id === 'pcr-amplification') ?? CHAPTER_CATALOG[0];
    if (first?.load) {
      const mod = await first.load();
      this.activeChapter = mod;
      this.landing.setChapter(mod);
    }
  }

  private clearAssignmentMode(): void {
    this.assignmentSession = null;
    this.assignRawToken = '';
    this.hud.setAssignmentSession(null);
  }

  private isMode(mode: AppMode): boolean {
    return this.activeMode === mode;
  }

  private transitionMode(next: AppMode): void {
    this.rig.shiftX = 0;
    if (next !== 'map') this.unmountMap();
    if (next !== 'spark') this.sparkHud.hide();
    if (next !== 'debug-ai') this.debugAiHud.hide();
    if (next !== 'sandbox') this.sandboxHud.hide();
    if (next !== 'embed') this.embedHud.hide();
    this.runner.nextToken();
    this.activeKeyHandler = null;
    this.hud.clearTransient();
    this.activeMode = next;
  }

  private openReferenceView(
    view: 'subjects' | 'episodes' | 'learn' | 'glossary' | 'teach' | 'about' | 'tools' | 'diagnostic',
  ): void {
    this.transitionMode('home');
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.remove('done', 'is-map-mode');
    document.getElementById('hud')!.classList.add('off');
    this.landing.showReferenceView(view);
    this.landing.refreshProgress();
    applyRouteToHistory({ mode: 'reference', view }, true);
  }

  private async enterEmbed(
    chapterId: string,
    episodeIndex?: number,
    params?: Record<string, number>,
  ): Promise<void> {
    this.transitionMode('embed');
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.add('done');
    document.getElementById('hud')!.classList.add('off');
    const mod = await this.loadChapter(chapterId);
    if (!mod || !this.mountedChapter) return;

    let control = this.mountedChapter.landingControl;
    const epIdx =
      typeof episodeIndex === 'number'
        ? Math.max(0, Math.min(mod.episodes.length - 1, episodeIndex))
        : 0;

    if (typeof episodeIndex === 'number' || params) {
      const ep = mod.episodes[epIdx];
      if (ep) {
        const probed = await probeEpisodeLab(ep, this.mountedChapter.actors, this.rig);
        if (probed.shot) {
          this.rig.shot(
            {
              ...probed.shot,
              margin: { l: 0.08, r: 0.08, t: 0.16, b: 0.24 },
              pad: 1.08,
            },
            0,
          );
        }
        if (params) {
          for (const s of probed.sliders) {
            const override = params[s.id];
            if (typeof override === 'number' && Number.isFinite(override)) {
              const clamped = Math.max(s.min, Math.min(s.max, override));
              s.onChange(clamped);
            }
          }
        }
        if (probed.sliders[0]) {
          const s0 = probed.sliders[0];
          const initVal =
            typeof params?.[s0.id] === 'number' && Number.isFinite(params[s0.id])
              ? Math.max(s0.min, Math.min(s0.max, params[s0.id]))
              : s0.value;
          control = {
            label: s0.label,
            min: s0.min,
            max: s0.max,
            step: s0.step,
            value: initVal,
            unit: s0.unit,
            prompt: probed.instruction ?? s0.label,
            onChange: s0.onChange,
          };
        }
      }
    } else {
      this.mountedChapter.showLandingPreview(this.rig, true);
      this.rig.shot(
        {
          target: new THREE.Vector3(0, 0.14, 0),
          dir: new THREE.Vector3(0.1, 0.18, 0.98),
          pts: [new THREE.Vector3(-1.35, -0.75, -0.75), new THREE.Vector3(1.35, 0.85, 0.75)],
          margin: { l: 0.08, r: 0.08, t: 0.16, b: 0.24 },
          pad: 1.08,
        },
        0,
      );
    }

    this.embedHud.show(mod, control, epIdx);
  }

  private async enterSpark(): Promise<void> {
    if (this.activeMode === 'spark') return;
    this.tour.close(false);
    this.clearAssignmentMode();
    this.transitionMode('spark');
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.add('done');
    document.getElementById('hud')!.classList.add('off');
    applyRouteToHistory({ mode: 'spark' }, true);

    const daily = getDailySpark();
    await this.loadChapter(daily.spec.chapterId);
    if (!this.isMode('spark') || !this.mountedChapter) return;
    this.mountedChapter.showLandingPreview(this.rig, true);
    this.rig.shot(
      {
        target: new THREE.Vector3(0.25, 0.14, 0),
        dir: new THREE.Vector3(0.08, 0.16, 0.98),
        pts: [new THREE.Vector3(-1.25, -0.65, -0.7), new THREE.Vector3(1.25, 0.8, 0.7)],
        margin: { l: 0.08, r: 0.34, t: 0.16, b: 0.14 },
        pad: 1.08,
      },
      0,
    );
    this.sparkHud.show(this.mountedChapter.landingControl);
  }

  private async exitSpark(): Promise<void> {
    this.sparkHud.hide();
    await this.enterAtlas(this.webglFailed ? '2d' : this.mapViewMode);
  }

  private async enterSandbox(
    chapterId: string,
    episodeIndex = 0,
    params?: Record<string, number>,
    goal?: string,
    freePlay?: boolean,
  ): Promise<void> {
    this.tour.close(false);
    this.clearAssignmentMode();
    this.transitionMode('sandbox');
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.add('done');
    document.getElementById('hud')!.classList.add('off');
    applyRouteToHistory(
      {
        mode: 'sandbox',
        chapterId,
        ...(episodeIndex > 0 ? { episodeIndex } : {}),
        ...(freePlay ? { freePlay } : {}),
        ...(params ? { params } : {}),
        ...(goal ? { goal } : {}),
      },
      true,
    );

    const mod = await this.loadChapter(chapterId);
    if (this.activeMode !== 'sandbox' || !mod || !this.mountedChapter) return;
    this.mountedChapter.showLandingPreview(this.rig, true);
    this.rig.shot(
      {
        target: new THREE.Vector3(0.28, 0.12, 0),
        dir: new THREE.Vector3(0.08, 0.16, 0.98),
        pts: [new THREE.Vector3(-1.25, -0.65, -0.7), new THREE.Vector3(1.25, 0.8, 0.7)],
        margin: { l: 0.08, r: 0.38, t: 0.16, b: 0.14 },
        pad: 1.08,
      },
      0,
    );
    this.sandboxHud.show(
      mod,
      this.mountedChapter.landingControl,
      this.mountedChapter.actors,
      this.rig,
      episodeIndex,
      params,
      goal,
      this.mountedChapter.freePlay,
      freePlay,
    );
  }

  private async enterDebugAi(caseSpec?: DebugAiCase): Promise<void> {
    this.tour.close(false);
    this.clearAssignmentMode();
    this.transitionMode('debug-ai');
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.add('done');
    document.getElementById('hud')!.classList.add('off');
    applyRouteToHistory({ mode: 'debug-ai' }, true);

    const spec = caseSpec ?? this.debugAiHud.getCurrentCase() ?? DEBUG_AI_CASES[0];
    await this.loadChapter(spec.chapterId);
    if (this.activeMode !== 'debug-ai' || !this.mountedChapter) return;
    this.mountedChapter.showLandingPreview(this.rig, true);
    this.rig.shot(
      {
        target: new THREE.Vector3(0.28, 0.12, 0),
        dir: new THREE.Vector3(0.08, 0.16, 0.98),
        pts: [new THREE.Vector3(-1.25, -0.65, -0.7), new THREE.Vector3(1.25, 0.8, 0.7)],
        margin: { l: 0.08, r: 0.38, t: 0.16, b: 0.14 },
        pad: 1.08,
      },
      0,
    );
    this.debugAiHud.show(spec, this.mountedChapter.landingControl);
  }

  private async enterHome(): Promise<void> {
    this.clearAssignmentMode();
    this.transitionMode('home');
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    document.getElementById('landing')!.classList.remove('done', 'is-map-mode');
    document.getElementById('hud')!.classList.add('off');
    this.landing.showHomeView();
    this.landing.refreshProgress();
    applyRouteToHistory({ mode: 'home' }, true);

    const preferredId = this.activeChapter?.id ?? this.progress.getLastVisited()?.chapterId ?? 'central-dogma';
    const mod = await this.loadChapter(preferredId);
    if (mod && this.mountedChapter && this.activeMode === 'home') {
      this.mountedChapter.showLandingPreview(this.rig, true);
    }
  }

  private async enterAtlas(mode: '3d' | '2d' = '3d', focusChapterId?: string, notice?: string): Promise<void> {
    this.tour.close(false);
    const effectiveMode = this.webglFailed ? '2d' : mode;
    this.clearAssignmentMode();
    this.transitionMode('map');
    await import('./styles/map.css');
    if (this.activeMode !== 'map') return;
    this.hud.setLandingVisible(true);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    const landingEl = document.getElementById('landing')!;
    landingEl.classList.remove('done');
    landingEl.classList.add('is-map-mode');
    document.querySelectorAll<HTMLElement>('#rail .tile').forEach((t) => {
      const on = t.dataset.route === 'map';
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    document.getElementById('hud')!.classList.add('off');

    this.mountedChapter?.dispose();
    this.mountedChapter = null;

    this.mapViewMode = effectiveMode;
    this.rig.setViewportInset({ left: 0, right: 0, bottom: 0 });
    applyRouteToHistory({ mode: 'atlas', view: effectiveMode, focusChapterId }, true);

    if (effectiveMode === '2d') {
      this.mapStage?.dispose();
      this.mapStage = null;
      this.mapHud.setNotice(notice ?? null, !this.webglFailed && Boolean(notice));
      this.mapHud.setVisible(true, null, '2d');
      return;
    }

    this.mapHud.setNotice(notice ?? null, false);
    this.mapHud.resetFpsProbe();
    let StageCtor: typeof ConstellationStage;
    try {
      ({ ConstellationStage: StageCtor } = await import('./map/constellationStage'));
    } catch {
      if (reloadForStaleChunk('/#/map')) return;
      this.mapHud.setNotice('Could not load 3D Map bundle — switched to 2D Atlas.', true);
      this.mapHud.setVisible(true, null, '2d');
      return;
    }
    if (this.activeMode !== 'map' || this.mapViewMode !== '3d') return;

    this.mapStage?.dispose();
    this.mapStage = new StageCtor(this.scene, this.progress);
    this.mapHud.setVisible(true, this.mapStage, '3d');
    if (focusChapterId) {
      const shot = this.mapStage.zoomIntoChapter(focusChapterId);
      this.rig.shot(shot, 0);
      this.mapHud.selectHit({ kind: 'cluster', id: focusChapterId });
    } else {
      this.rig.shot(this.mapStage.getOverviewShot(), 0);
    }
  }

  private unmountMap(): void {
    document.getElementById('landing')?.classList.remove('is-map-mode');
    if (this.activeMode !== 'map' && !this.mapStage) return;
    this.mapHud.setVisible(false, null, this.mapViewMode);
    this.mapStage?.dispose();
    this.mapStage = null;
  }

  private async loadChapter(chapterId: string, fallbackUrl?: string): Promise<ChapterModule<any> | null> {
    const request = ++this.loadRequest;
    this.unmountMap();
    if (this.activeMode !== 'spark') this.sparkHud.hide();
    if (this.activeChapter?.id === chapterId && this.mountedChapter) {
      return this.activeChapter;
    }
    const entry = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.load);
    if (!entry?.load) return null;

    this.runner.nextToken();
    this.activeKeyHandler = null;
    this.mountedChapter?.dispose();
    this.mountedChapter = null;

    let mod: ChapterModule<any>;
    try {
      mod = await entry.load();
    } catch {
      const target = fallbackUrl ?? `/?model=${encodeURIComponent(chapterId)}&ep=1`;
      reloadForStaleChunk(target);
      return null;
    }
    // A newer request has started since: mounting this one too would stack two scenes.
    if (request !== this.loadRequest) return null;
    this.activeChapter = mod;
    if (this.renderer) {
      this.mountedChapter = mod.mount(this.scene, this.renderer);
      tuneForDarkStage(this.scene);
      setStageAccent(this.scene, SUBJECTS.find((sub) => sub.id === mod.subject)?.color ?? '#38bdf8');
    }
    this.hud.setChapter(mod);
    this.landing.setChapter(mod, this.mountedChapter?.landingControl);
    return mod;
  }

  private async browseChapter(chapterId: string): Promise<void> {
    await this.loadChapter(chapterId);
    this.openReferenceView('episodes');
  }

  private async previewChapter(chapterId: string): Promise<void> {
    await this.loadChapter(chapterId);
    this.mountedChapter?.showLandingPreview(this.rig, true);
  }

  private async launchChapterEpisode(chapterId: string, episodeIndex: number): Promise<void> {
    this.tour.close(false);
    const epParam = Math.max(1, episodeIndex + 1);
    const mod = await this.loadChapter(chapterId, `/?model=${encodeURIComponent(chapterId)}&ep=${epParam}`);
    if (!mod) return;
    if (!this.mountedChapter) {
      if (this.webglFailed) {
        await this.enterAtlas('2d', chapterId, 'WebGL is unavailable in this browser — switched to 2D Atlas.');
      }
      return;
    }
    const clampedIdx = Math.max(0, Math.min(mod.episodes.length - 1, episodeIndex));
    const soundEl = document.getElementById('landingSound') as HTMLInputElement | null;
    this.audio.enable(soundEl ? soundEl.checked : false);
    this.transitionMode('episode');
    this.hud.setLandingVisible(false);
    this.rig.setViewportInset({ left: 0, right: 0, bottom: this.measureCaptionDockFrac() });
    await this.startEpisode(clampedIdx);
  }

  private handleNextEpisode(): void {
    if (!this.activeChapter) return;
    if (this.assignmentSession) {
      const eps = this.assignmentSession.spec.episodes;
      const currentEpNum = this.currentEpIdx + 1;
      const pos = eps.indexOf(currentEpNum);
      if (pos >= 0 && pos + 1 < eps.length) {
        void this.startEpisode(eps[pos + 1] - 1);
        return;
      }
      this.hud.showProofCardModal(this.assignmentSession, () => {
        this.clearAssignmentMode();
        void this.enterAtlas(this.webglFailed ? '2d' : '3d');
      });
      return;
    }
    void this.startEpisode((this.currentEpIdx + 1) % this.activeChapter.episodes.length);
  }

  private measureCaptionDockFrac(): number {
    const dock = document.getElementById('captionDock');
    const h = window.innerHeight || 1;
    if (!dock || dock.classList.contains('off')) return 0.18;
    const rect = dock.getBoundingClientRect();
    if (rect.height < 12) return 0.18;
    // Include bottom margin gap (~20px) so the 3D scene clears the dock with breathing room
    return Math.min(0.52, Math.max(0.16, (h - rect.top + 18) / h));
  }

  private syncUrlState(): void {
    if (!this.activeChapter || document.getElementById('hud')?.classList.contains('off')) return;
    if (this.assignmentSession) {
      const idxInAssign = Math.max(0, this.assignmentSession.spec.episodes.indexOf(this.currentEpIdx + 1));
      applyRouteToHistory(
        {
          mode: 'assign',
          assignment: this.assignmentSession.spec,
          rawToken: this.assignRawToken,
          episodeIndex: idxInAssign,
        },
        true,
      );
      return;
    }
    applyRouteToHistory(
      {
        mode: 'episode',
        chapterId: this.activeChapter.id,
        episodeIndex: this.currentEpIdx,
        eq: this.hud.equationsEnabled,
        labels: this.hud.labelsEnabled,
      },
      true,
    );
  }

  private bindEvents(): void {
    const syncSize = () => {
      if (!this.renderer) return;
      const stage = document.getElementById('stage')!;
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(w, h, false);
      this.glow?.setSize(w, h);
      this.rig.refit(0);
    };

    window.addEventListener('resize', syncSize);
    new ResizeObserver(syncSize).observe(document.getElementById('stage')!);

    // Continuously reserve bottom viewport clearance whenever #captionDock grows/shrinks in episodes
    const captionDockEl = document.getElementById('captionDock');
    if (captionDockEl) {
      new ResizeObserver(() => {
        const hudOff = document.getElementById('hud')?.classList.contains('off');
        this.rig.setViewportInset({ bottom: hudOff ? 0 : this.measureCaptionDockFrac() });
      }).observe(captionDockEl);
    }

    window.addEventListener('hashchange', () => {
      const next = parseRoute(location.href);
      if (next.mode === 'atlas' && this.activeMode === 'map') return;
      if (next.mode === 'spark' && this.activeMode === 'spark') return;
      if (next.mode === 'debug-ai' && this.activeMode === 'debug-ai') return;
      void this.bootFromRoute(next);
    });

    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      this.rig.setPointer(nx, ny);
    });

    const stageEl = document.getElementById('stage')!;
    // Orbit & zoom + two-finger pinch-to-zoom on #stage
    const activePointers = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let lastPinchDist = 0;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;
    const isInteractive3D = () =>
      (this.activeMode === 'map' && this.mapViewMode === '3d') ||
      this.activeMode === 'spark' ||
      this.activeMode === 'embed' ||
      !document.getElementById('hud')!.classList.contains('off');

    stageEl.addEventListener('pointerdown', (e) => {
      if (!isInteractive3D()) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stageEl.setPointerCapture(e.pointerId);
      if (activePointers.size === 1) {
        dragging = true;
        movedDist = 0;
        downX = e.clientX;
        downY = e.clientY;
        lastX = e.clientX;
        lastY = e.clientY;
        lastPinchDist = 0;
      } else if (activePointers.size === 2) {
        dragging = false;
        movedDist = 999; // suppress tap-select after pinch
        const pts = [...activePointers.values()];
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    stageEl.addEventListener('pointermove', (e) => {
      if (this.activeMode === 'map' && this.mapViewMode === '3d' && this.mapStage && activePointers.size === 0) {
        const rect = stageEl.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.mapHud.setHovered(this.mapStage.pick(nx, ny, this.camera));
      }
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 0 && dist > 0) {
          const delta = (lastPinchDist - dist) * 0.0045;
          this.rig.addZoom(delta);
        }
        lastPinchDist = dist;
        return;
      }

      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
      this.rig.addOrbit(-dx * 0.0055, dy * 0.0045);
    });

    const endDrag = (e: PointerEvent) => {
      const wasSingle = activePointers.size === 1;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 1) {
        const remaining = [...activePointers.values()][0];
        lastX = remaining.x;
        lastY = remaining.y;
        dragging = true;
        return;
      }
      if (!dragging && !wasSingle) return;
      dragging = false;
      const tapThreshold = e.pointerType === 'touch' ? 14 : 7;
      if (this.activeMode === 'map' && this.mapViewMode === '3d' && this.mapStage && movedDist < tapThreshold) {
        const rect = stageEl.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.mapHud.selectHit(this.mapStage.pick(nx, ny, this.camera));
      }
    };
    stageEl.addEventListener('pointerup', endDrag);
    stageEl.addEventListener('pointercancel', (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        dragging = false;
        lastPinchDist = 0;
      }
    });

    stageEl.addEventListener(
      'wheel',
      (e) => {
        if (!isInteractive3D()) return;
        e.preventDefault();
        this.rig.addZoom(e.deltaY * 0.0008);
      },
      { passive: false },
    );

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      const k = e.key.toUpperCase();
      if (this.activeMode === 'spark') {
        if (e.key === 'Escape' || k === 'H') void this.exitSpark();
        return;
      }
      if (this.activeMode === 'map') {
        if (e.key === 'Escape' && this.mapStage?.getZoomedChapterId()) {
          this.mapHud.selectHit(null);
        } else if (e.key === '+' || e.key === '=') this.rig.addZoom(-0.12);
        else if (e.key === '-' || e.key === '_') this.rig.addZoom(0.12);
        else if (k === 'W' || k === 'A' || k === 'S' || k === 'D') {
          this.rig.addOrbit(k === 'A' ? 0.1 : k === 'D' ? -0.1 : 0, k === 'W' ? -0.08 : k === 'S' ? 0.08 : 0);
        }
        return;
      }

      if (document.getElementById('hud')!.classList.contains('off')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.runner.togglePause();
      } else if (k === 'L') {
        this.hud.toggleDrawer();
      } else if (k === 'H' && !this.assignmentSession) {
        void this.enterAtlas(this.webglFailed ? '2d' : this.mapViewMode);
      } else if (k === 'M') {
        this.audio.toggle();
      } else if (k === 'V' && !this.activeKeyHandler) {
        this.hud.toggleNarration();
      } else if (e.key === 'Escape') {
        this.hud.setToolsOpen(false);
        this.hud.setDrawerOpen(false);
      } else if (k === 'E' && !this.activeKeyHandler) {
        this.hud.toggleEquations();
      } else if ((e.key === '+' || e.key === '=') && !this.activeKeyHandler) {
        this.rig.addZoom(-0.12);
      } else if ((e.key === '-' || e.key === '_') && !this.activeKeyHandler) {
        this.rig.addZoom(0.12);
      } else if (!this.activeKeyHandler && (k === 'W' || k === 'A' || k === 'S' || k === 'D')) {
        this.rig.addOrbit(k === 'A' ? 0.1 : k === 'D' ? -0.1 : 0, k === 'W' ? -0.08 : k === 'S' ? 0.08 : 0);
      } else if (e.key === 'ArrowRight') {
        this.runner.skipWait();
      } else if (e.key === 'ArrowLeft' && this.currentStepIdx > 0) {
        void this.startEpisode(this.currentEpIdx, this.currentStepIdx - 1);
      } else if (k.length === 1 && /[A-Z0-9]/.test(k)) {
        this.activeKeyHandler?.(k);
      } else if (e.key === 'Enter' && this.activeChapter) {
        const offerRow = document.getElementById('offerRow');
        if (offerRow && !offerRow.classList.contains('off')) {
          this.handleNextEpisode();
        }
      }
    });
  }

  private async startEpisode(index: number, targetStep = 0): Promise<void> {
    if (!this.activeChapter || !this.mountedChapter) return;
    const chapter = this.activeChapter;
    const ep = chapter.episodes[index];
    if (!ep) return;

    this.currentEpIdx = index;
    this.currentStepIdx = targetStep;
    const tok = this.runner.nextToken();
    this.activeKeyHandler = null;
    this.hud.setActiveEpisode(index, ep);
    this.hud.clearTransient();
    if (!this.assignmentSession) {
      this.progress.setLastVisited(chapter.id, ep.id);
    }
    this.syncUrlState();

    let epFailures = 0;

    const helpers = createDirectorHelpers({
      tok,
      chapterId: chapter.id,
      episodeId: ep.id,
      targetStep,
      variantSeed: this.assignmentSession?.spec.variantSeed,
      runner: this.runner,
      audio: this.audio,
      rig: this.rig,
      hud: this.hud,
      setActiveKeyHandler: (fn) => {
        this.activeKeyHandler = fn;
      },
      onStepChange: (stepIdx) => {
        this.currentStepIdx = stepIdx;
      },
      onRecordFailureState: (zoneId) => {
        epFailures += 1;
        this.assignmentSession?.recordFailureState(`${chapter.id}/${ep.id}:${zoneId}`);
        if (!this.assignmentSession) {
          this.progress.recordEpisodeAttempt(chapter.id, ep.id, { failureStatesExplored: epFailures });
        }
      },
      onRecordCheckResult: (firstTry) => {
        this.assignmentSession?.recordCheck(firstTry);
      },
      onQuizComplete: (firstTry, total) => {
        if (!this.assignmentSession) {
          this.progress.recordQuizScore(chapter.id, ep.id, firstTry, total);
        }
      },
      onEpisodeComplete: (offerLabel) => {
        if (this.assignmentSession) {
          this.assignmentSession.markEpisodeDone(ep.number);
          this.hud.renderJourneyBreadcrumb(ep.number);
          const allDone = this.assignmentSession.isAllComplete();
          this.hud.showOffer(allDone ? 'View Completion Proof Card →' : offerLabel);
        } else {
          this.progress.markCompleted(chapter.id, ep.id);
          this.hud.refreshCompletion(chapter.id, chapter.episodes);
          this.landing.refreshProgress();
          this.hud.showOffer(offerLabel, OPEN_QUESTIONS[`${chapter.id}/${ep.id}`], CHAPTER_SOURCES[chapter.id]);
        }
      },
    });

    try {
      await ep.run({ ...helpers, ...this.mountedChapter.actors });
    } catch (err) {
      if (!(err instanceof CancelledError)) throw err;
    }
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    // Track active foreground time in Classroom Focus Mode
    if (this.assignmentSession && document.visibilityState === 'visible') {
      this.assignmentSession.addActiveTime(dt);
    }

    this.runner.tick(dt);
    this.rig.update(dt);

    if (this.activeMode === 'map' && this.mapViewMode === '3d' && this.mapStage) {
      const switched = this.mapHud.sampleFrame(dt);
      if (!switched && this.mapStage) {
        this.mapStage.update(dt);
        this.mapHud.updateLabels(this.camera);
      }
    } else if (this.mountedChapter) {
      this.mountedChapter.update(dt);
      if (!document.getElementById('hud')!.classList.contains('off')) {
        this.hud.updateLabels(this.camera);
      }
    }

    // Home and the reading pages cover the canvas completely, so there is nothing to draw.
    const covered = this.activeMode === 'home' || (this.activeMode === 'map' && this.mapViewMode === '2d');
    if (this.renderer && !covered) {
      if (this.glow) this.glow.render();
      else this.renderer.render(this.scene, this.camera);
    }
  };
}

// Automatically recover from stale content-hashed dynamic import chunks after a fresh deployment
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadForStaleChunk(window.location.href);
});

// Remove static prerendered SEO fallback once the interactive 3D runtime boots
document.getElementById('seo-prerender')?.remove();

new PlatformApp();

import type * as THREE from 'three';
import type { SubjectId } from '../chapters/types';
import type { ProgressTracker } from '../core/progress';
import { getDueChapterIds, getDueReviews, type DueReviewItem } from '../core/spacedReview';
import { Label3DOverlay, type Label3DSpec } from '../kit/labels3d';
import { TOTAL_EPISODES_COUNT } from '../registry/curriculumIndex';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { CHAPTER_HOOKS, EPISODE_HOOKS } from '../registry/hooks';
import {
  ATLAS_CAUSAL_BRIDGES,
  ATLAS_CLUSTERS,
  DISCIPLINE_PILLARS,
  getClusterByChapterId,
  getNodesForChapter,
  type AtlasCluster,
  type ConstellationEdge,
  type ConstellationNode,
} from './constellationData';
import type { ConstellationStage, PickHit } from './constellationStage';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class MapHudController {
  private root = document.getElementById('mapHud')!;
  private focusBar = document.getElementById('mapFocusPills')!;
  private masteryEl = document.getElementById('mapMasteryPill')!;
  private bridgesBtn = document.getElementById('mapBridgesBtn')!;
  private viewToggleBtn = document.getElementById('atlasViewToggleBtn')!;
  private reviewBanner = document.getElementById('reviewBanner')!;
  private atlasNotice = document.getElementById('atlasNotice')!;
  private atlas2dRoot = document.getElementById('atlas2dView')!;
  private inspector = document.getElementById('mapInspector')!;
  private labels = new Label3DOverlay(document.getElementById('mapLabels3d')!);

  private stage: ConstellationStage | null = null;
  private bridgesVisible = true;
  private activeFocus: 'all' | SubjectId = 'all';
  private viewMode: '3d' | '2d' = '3d';
  private selectedHit: PickHit | null = null;
  private hoveredHit: PickHit | null = null;
  private reviewDismissed = false;

  // Option C: foreground FPS probe (skip 3 warmup frames, sample 2.0s; <15 FPS -> auto 2D)
  private fpsSamples: number[] = [];
  private fpsElapsed = 0;
  private fpsWarmup = 0;
  private fpsProbeDone = false;
  private manual3DOverride = false;

  public onLaunchLesson?: (chapterId: string, episodeIndex: number) => void;
  public onFocusCluster?: (subject: 'all' | SubjectId) => void;
  public onZoomChapter?: (chapterId: string | null) => void;
  public onResetView?: () => void;
  public onToggleViewMode?: (mode: '3d' | '2d', reason?: string) => void;
  public onOpenReference?: (view: 'spark' | 'glossary' | 'teach' | 'subjects') => void;
  public onGoHome?: () => void;

  constructor(private progress: ProgressTracker) {
    document.getElementById('mapHomeBtn')?.addEventListener('click', () => {
      this.onGoHome?.();
    });
    document.getElementById('mapResetBtn')?.addEventListener('click', () => {
      this.activeFocus = 'all';
      this.selectedHit = null;
      this.stage?.setSelected(null);
      this.onZoomChapter?.(null);
      this.renderFocusPills();
      this.renderInspector();
      this.syncLabels();
      this.onResetView?.();
    });

    this.bridgesBtn?.addEventListener('click', () => {
      this.bridgesVisible = !this.bridgesVisible;
      this.bridgesBtn.classList.toggle('is-on', this.bridgesVisible);
      this.stage?.setBridgesVisible(this.bridgesVisible);
      if (!this.bridgesVisible && this.selectedHit?.kind === 'edge') {
        this.selectedHit = null;
        this.stage?.setSelected(null);
        this.renderInspector();
      }
      this.syncLabels();
    });

    this.viewToggleBtn?.addEventListener('click', () => {
      const next = this.viewMode === '3d' ? '2d' : '3d';
      if (next === '3d') this.manual3DOverride = true;
      this.onToggleViewMode?.(next);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-atlas-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.atlasNav as 'spark' | 'glossary' | 'teach' | 'subjects';
        if (target) this.onOpenReference?.(target);
      });
    });

    this.renderFocusPills();
  }

  public resetFpsProbe(): void {
    this.fpsSamples = [];
    this.fpsElapsed = 0;
    this.fpsWarmup = 0;
    this.fpsProbeDone = false;
  }

  /** Option C foreground frame probe; returns true if sustained FPS < 15 triggered auto-2D switch */
  public sampleFrame(dt: number): boolean {
    if (this.viewMode !== '3d' || this.fpsProbeDone || this.manual3DOverride) return false;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return false;
    if (dt <= 0 || dt > 1) return false;

    if (this.fpsWarmup < 3) {
      this.fpsWarmup += 1;
      return false;
    }

    this.fpsSamples.push(1 / dt);
    this.fpsElapsed += dt;

    if (this.fpsElapsed >= 2.0 && this.fpsSamples.length >= 6) {
      this.fpsProbeDone = true;
      const sorted = [...this.fpsSamples].sort((a, b) => a - b);
      const medianFps = sorted[Math.floor(sorted.length / 2)];
      if (medianFps < 15) {
        this.onToggleViewMode?.('2d', 'Switched to 2D Atlas for smoother speed on this device.');
        return true;
      }
    }
    return false;
  }

  public setNotice(text: string | null, showTry3D = false): void {
    if (!this.atlasNotice) return;
    if (!text) {
      this.atlasNotice.hidden = true;
      this.atlasNotice.innerHTML = '';
      return;
    }
    this.atlasNotice.hidden = false;
    this.atlasNotice.innerHTML = `
      <span>${esc(text)}</span>
      ${showTry3D ? '<button type="button" class="atlas-try3d-btn">Try 3D Atlas</button>' : ''}
    `;
    const btn = this.atlasNotice.querySelector('.atlas-try3d-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.manual3DOverride = true;
        this.setNotice(null);
        this.onToggleViewMode?.('3d');
      });
    }
  }

  public setVisible(visible: boolean, stage: ConstellationStage | null, viewMode: '3d' | '2d' = '3d'): void {
    this.stage = stage;
    this.viewMode = viewMode;
    this.root.classList.toggle('off', !visible);
    this.atlas2dRoot.classList.toggle('off', !visible || viewMode !== '2d');
    this.inspector.classList.toggle('off', !visible || viewMode === '2d');
    this.viewToggleBtn.textContent = viewMode === '3d' ? '2D List' : '3D Atlas';
    this.bridgesBtn.style.display = viewMode === '3d' ? '' : 'none';

    if (!visible) {
      this.labels.hide();
      this.selectedHit = null;
      this.hoveredHit = null;
      return;
    }

    const dueIds = getDueChapterIds(this.progress);
    this.stage?.refreshMastery(this.progress, dueIds);
    this.stage?.setBridgesVisible(this.bridgesVisible);
    this.updateMastery();
    this.renderFocusPills();
    this.renderReviewBanner();
    if (viewMode === '2d') {
      this.labels.hide();
      this.render2DAtlasList();
    } else {
      this.renderInspector();
      this.syncLabels();
    }
  }

  public setHovered(hit: PickHit | null): void {
    if (hit?.kind === this.hoveredHit?.kind && hit?.id === this.hoveredHit?.id) return;
    this.hoveredHit = hit;
    this.stage?.setHovered(hit?.id ?? null);
    document.body.style.cursor = hit ? 'pointer' : '';
    if (this.viewMode === '3d' && this.activeFocus === 'all' && !this.stage?.getZoomedChapterId()) {
      this.syncLabels();
    }
  }

  public selectHit(hit: PickHit | null): void {
    this.selectedHit = hit;
    this.stage?.setSelected(hit?.id ?? null);
    if (hit?.kind === 'cluster') {
      this.onZoomChapter?.(hit.id);
    } else if (!hit && this.stage?.getZoomedChapterId()) {
      this.onZoomChapter?.(null);
    }
    this.renderInspector();
    this.syncLabels();
  }

  public updateLabels(camera: THREE.PerspectiveCamera): void {
    if (this.viewMode === '3d') {
      this.labels.update(camera);
    }
  }

  private updateMastery(): void {
    const done = this.progress.getTotalCompletedCount();
    this.masteryEl.textContent = `${done} / ${TOTAL_EPISODES_COUNT} Completed`;
  }

  private renderReviewBanner(): void {
    if (!this.reviewBanner) return;
    const due = getDueReviews(this.progress);
    if (this.reviewDismissed || due.length === 0) {
      this.reviewBanner.hidden = true;
      this.reviewBanner.innerHTML = '';
      return;
    }
    const first = due[0];
    this.reviewBanner.hidden = false;
    this.reviewBanner.innerHTML = `
      <span class="rb-dot" aria-hidden="true"></span>
      <span class="rb-txt"><strong>${due.length} concept${due.length === 1 ? '' : 's'} ready</strong> for a quick retention check (${esc(first.chapterTitle)} · Ep ${first.episodeNumber})</span>
      <button type="button" class="rb-go">Review Now →</button>
      <button type="button" class="rb-x" aria-label="Dismiss review reminder">✕</button>
    `;
    this.reviewBanner.querySelector('.rb-go')!.addEventListener('click', () => {
      this.openQuickReview(first);
    });
    this.reviewBanner.querySelector('.rb-x')!.addEventListener('click', () => {
      this.reviewDismissed = true;
      this.reviewBanner.hidden = true;
    });
  }

  private openQuickReview(item: DueReviewItem): void {
    // Launch directly into the episode or let student mark review recalled
    const eq = EPISODE_EQUATIONS[`${item.chapterId}/${item.episodeId}`];
    const hook = EPISODE_HOOKS[`${item.chapterId}/${item.episodeId}`];
    this.inspector.classList.remove('off');
    this.inspector.innerHTML = `
      <div class="mi-kicker" style="color:#f59e0b">Spaced Review · Stage ${item.reviewStage + 1}/4</div>
      <h3>${esc(item.chapterTitle)} — Ep ${item.episodeNumber}</h3>
      <p class="mi-sub">${esc(hook?.headline ?? 'Recall the core physical mechanism before checking.')}</p>
      <div class="mi-review-box" id="revRevealBox" hidden>
        ${eq ? `<code class="mi-eq">${esc(eq.formula)}</code>` : ''}
        <p class="mi-sub">${esc(hook?.application ?? '')}</p>
      </div>
      <div class="mi-actions">
        <button type="button" class="btn-primary sm" id="revShowBtn">Reveal Mechanism</button>
        <button type="button" class="btn-line sm" id="revJumpBtn">Open 3D Lab →</button>
      </div>
    `;
    const showBtn = this.inspector.querySelector<HTMLButtonElement>('#revShowBtn')!;
    const revealBox = this.inspector.querySelector<HTMLElement>('#revRevealBox')!;
    this.inspector.querySelector('#revJumpBtn')!.addEventListener('click', () => {
      this.onLaunchLesson?.(item.chapterId, item.episodeIndex);
    });
    showBtn.addEventListener('click', () => {
      revealBox.hidden = false;
      const actions = this.inspector.querySelector('.mi-actions')!;
      actions.innerHTML = `
        <button type="button" class="btn-primary sm" id="revYes">Recalled Cleanly (+Next Interval)</button>
        <button type="button" class="btn-line sm" id="revNo">Need Practice (Open 3D)</button>
      `;
      actions.querySelector('#revYes')!.addEventListener('click', () => {
        this.progress.recordReviewOutcome(item.chapterId, item.episodeId, true);
        this.stage?.refreshMastery(this.progress, getDueChapterIds(this.progress));
        this.renderReviewBanner();
        this.renderInspector();
        if (this.viewMode === '2d') this.render2DAtlasList();
      });
      actions.querySelector('#revNo')!.addEventListener('click', () => {
        this.progress.recordReviewOutcome(item.chapterId, item.episodeId, false);
        this.onLaunchLesson?.(item.chapterId, item.episodeIndex);
      });
    });
  }

  private renderFocusPills(): void {
    this.focusBar.innerHTML = '';
    const mk = (id: 'all' | SubjectId, label: string, color?: string) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mf-pill' + (this.activeFocus === id ? ' is-active' : '');
      btn.innerHTML = `${color ? `<i style="background:${color}"></i>` : ''}<span>${esc(label)}</span>`;
      btn.addEventListener('click', () => {
        this.activeFocus = id;
        this.selectedHit = null;
        this.stage?.setSelected(null);
        this.onZoomChapter?.(null);
        this.renderFocusPills();
        if (this.viewMode === '2d') {
          this.render2DAtlasList();
        } else {
          this.renderInspector();
          this.syncLabels();
          this.onFocusCluster?.(id);
        }
      });
      this.focusBar.appendChild(btn);
    };

    mk('all', 'All 5 Pillars');
    for (const p of DISCIPLINE_PILLARS) {
      mk(p.subject, p.name, p.color);
    }
  }

  private syncLabels(): void {
    if (!this.stage || this.viewMode !== '3d') return;
    const specs: Label3DSpec[] = [];
    const zoomedId = this.stage.getZoomedChapterId();

    if (zoomedId) {
      const cl = getClusterByChapterId(zoomedId);
      const nodes = getNodesForChapter(zoomedId);
      for (const n of nodes) {
        const pos = this.stage.getNodeWorldPos(n.id);
        if (!pos) continue;
        const done = this.progress.isCompleted(n.chapterId, n.episodeId);
        specs.push({
          id: `ep-${n.id}`,
          text: `${done ? '✓ ' : ''}${n.title}`,
          pos: pos.add({ x: 0, y: 0.24, z: 0 } as THREE.Vector3),
          color: done ? '#34d399' : (cl?.color ?? '#38bdf8'),
        });
      }
    } else if (this.activeFocus === 'all') {
      // Clean overview: show 5 crisp Discipline Pillar headers + only the hovered/selected chapter label (zero overlap!)
      for (const p of DISCIPLINE_PILLARS) {
        const topCluster = ATLAS_CLUSTERS.filter((c) => c.subject === p.subject).slice(-1)[0];
        const pos = topCluster ? this.stage.getClusterWorldPos(topCluster.chapterId) : null;
        if (!pos) continue;
        specs.push({
          id: `pillar-${p.subject}`,
          text: p.name,
          pos: pos.add({ x: 0, y: 0.65, z: 0 } as THREE.Vector3),
          color: p.color,
        });
      }
      const activeClusterId =
        (this.hoveredHit?.kind === 'cluster' ? this.hoveredHit.id : null) ??
        (this.selectedHit?.kind === 'cluster' ? this.selectedHit.id : null);
      if (activeClusterId) {
        const cl = getClusterByChapterId(activeClusterId);
        const pos = cl ? this.stage.getClusterWorldPos(cl.chapterId) : null;
        if (cl && pos) {
          specs.push({
            id: `cl-${cl.chapterId}`,
            text: `${cl.tierBadge} · ${cl.title}`,
            pos: pos.add({ x: 0, y: 0.44, z: 0 } as THREE.Vector3),
            color: cl.color,
          });
        }
      }
    } else {
      // Single-pillar focus: vertical stack has zero horizontal collisions
      for (const cl of ATLAS_CLUSTERS) {
        if (cl.subject !== this.activeFocus) continue;
        const pos = this.stage.getClusterWorldPos(cl.chapterId);
        if (!pos) continue;
        specs.push({
          id: `cl-${cl.chapterId}`,
          text: `${cl.tierBadge} · ${cl.title}`,
          pos: pos.add({ x: 0, y: 0.44, z: 0 } as THREE.Vector3),
          color: cl.color,
        });
      }
    }

    if (this.selectedHit?.kind === 'edge') {
      const edge = ATLAS_CAUSAL_BRIDGES.find((e) => e.id === this.selectedHit!.id);
      const mid = edge ? this.stage.getBridgeMidPos(edge.id) : null;
      if (edge && mid) {
        specs.push({
          id: `edge-${edge.id}`,
          text: edge.title ?? 'Causal Bridge',
          pos: mid.add({ x: 0, y: 0.16, z: 0 } as THREE.Vector3),
          color: '#fbbf24',
        });
      }
    }

    this.labels.show(specs);
  }

  private renderInspector(): void {
    const zoomedId = this.stage?.getZoomedChapterId();
    this.inspector.classList.remove('is-overview');
    if (this.selectedHit?.kind === 'node') {
      const allNodes = zoomedId ? getNodesForChapter(zoomedId) : [];
      const node = allNodes.find((n) => n.id === this.selectedHit!.id);
      if (node) {
        this.renderNodeCard(node);
        return;
      }
    }
    if (this.selectedHit?.kind === 'cluster') {
      const cl = getClusterByChapterId(this.selectedHit.id);
      if (cl) {
        this.renderClusterCard(cl);
        return;
      }
    }
    if (this.selectedHit?.kind === 'edge') {
      const edge = ATLAS_CAUSAL_BRIDGES.find((e) => e.id === this.selectedHit!.id);
      if (edge) {
        this.renderBridgeCard(edge);
        return;
      }
    }

    // Default Atlas overview card
    this.inspector.classList.add('is-overview');
    const done = this.progress.getTotalCompletedCount();
    this.inspector.innerHTML = `
      <div class="mi-mobile-hint">Tap any glowing star to zoom · ${ATLAS_CLUSTERS.length} Chapters · ${TOTAL_EPISODES_COUNT} Labs</div>
      <div class="mi-overview-body">
        <div class="mi-kicker">Visual STEM Atlas · ${ATLAS_CLUSTERS.length} Courses · ${TOTAL_EPISODES_COUNT} Episodes</div>
        <h3>Navigate Science Like a Map</h3>
        <p class="mi-sub">5 discipline pillars rise from <strong>Tier 1 Foundations</strong> to <strong>Tier 4 Systems</strong>. Click any glowing chapter cluster to zoom into its orbital episodes.</p>
        <div class="mi-stats">
          <div><strong>${done}/${TOTAL_EPISODES_COUNT}</strong><span>Completed</span></div>
          <div><strong>${ATLAS_CLUSTERS.length}</strong><span>3D Chapters</span></div>
          <div><strong>${ATLAS_CAUSAL_BRIDGES.length}</strong><span>Causal Bridges</span></div>
        </div>
        <div class="mi-quick-links">
          <button type="button" class="btn-primary sm" id="miQuickStart">Start Flagship: PCR Lab →</button>
          <button type="button" class="btn-line sm" id="miSparkBtn">⚡ Daily 60s Spark</button>
        </div>
        <div class="mi-tips">
          <span><b>Click cluster</b> Zoom into episodes</span>
          <span><b>Drag / Scroll</b> Orbit &amp; zoom 3D</span>
          <span><b>2D List</b> Keyboard-accessible Atlas</span>
        </div>
      </div>
    `;
    this.inspector.querySelector('#miQuickStart')!.addEventListener('click', () => {
      this.onLaunchLesson?.('pcr-amplification', 0);
    });
    this.inspector.querySelector('#miSparkBtn')!.addEventListener('click', () => {
      this.onOpenReference?.('spark');
    });
  }

  private renderClusterCard(cl: AtlasCluster): void {
    const nodes = getNodesForChapter(cl.chapterId);
    const done = nodes.filter((n) => this.progress.isCompleted(n.chapterId, n.episodeId)).length;
    const hook = CHAPTER_HOOKS[cl.chapterId];
    this.inspector.innerHTML = `
      <div class="mi-head-row">
        <div class="mi-kicker" style="color:${cl.color}">${esc(cl.subjectName)} · ${esc(cl.tierBadge)} ${esc(cl.tierLabel)}</div>
        <button type="button" class="mi-close-btn" aria-label="Close panel">✕</button>
      </div>
      <h3>${esc(cl.title)}</h3>
      <p class="mi-sub">${esc(hook?.headline ?? cl.hook)}</p>
      <div class="mi-ep-list">
        ${nodes
          .map((n) => {
            const isDone = this.progress.isCompleted(n.chapterId, n.episodeId);
            return `<button type="button" class="mi-ep-btn${isDone ? ' is-done' : ''}" data-ep-idx="${n.episodeIndex}">
              <span>${esc(n.title)}</span>
              <b>${isDone ? '✓' : 'Open →'}</b>
            </button>`;
          })
          .join('')}
      </div>
      <div class="mi-actions">
        <button type="button" class="btn-primary sm" id="miLaunchCl">Start Ep 01 →</button>
        <button type="button" class="btn-line sm" id="miZoomOut">← Back to Atlas (${done}/${nodes.length})</button>
      </div>
    `;
    this.inspector.querySelectorAll<HTMLButtonElement>('.mi-ep-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onLaunchLesson?.(cl.chapterId, Number(btn.dataset.epIdx));
      });
    });
    this.inspector.querySelector('#miLaunchCl')!.addEventListener('click', () => {
      this.onLaunchLesson?.(cl.chapterId, 0);
    });
    this.inspector.querySelector('.mi-close-btn')?.addEventListener('click', () => {
      this.selectHit(null);
    });
    this.inspector.querySelector('#miZoomOut')!.addEventListener('click', () => {
      this.selectHit(null);
    });
  }

  private renderNodeCard(node: ConstellationNode): void {
    const cl = getClusterByChapterId(node.chapterId);
    const hook = EPISODE_HOOKS[node.id];
    const eq = EPISODE_EQUATIONS[node.id];
    const done = this.progress.isCompleted(node.chapterId, node.episodeId);

    this.inspector.innerHTML = `
      <div class="mi-kicker" style="color:${cl?.color ?? '#38bdf8'}">${esc(cl?.subjectName ?? node.subject)} · ${esc(cl?.title ?? '')}</div>
      <h3>${esc(node.title)}</h3>
      ${hook ? `<p class="mi-sub">${esc(hook.headline)}</p>` : ''}
      ${eq ? `<code class="mi-eq">${esc(eq.formula)}</code>` : ''}
      <div class="mi-actions">
        <button type="button" class="btn-primary sm" id="miLaunchNode">${done ? 'Replay 3D Episode →' : 'Launch 3D Episode →'}</button>
        <button type="button" class="btn-line sm" id="miBackCluster">← Back to Chapter</button>
      </div>
    `;
    this.inspector.querySelector('#miLaunchNode')!.addEventListener('click', () => {
      this.onLaunchLesson?.(node.chapterId, node.episodeIndex);
    });
    this.inspector.querySelector('#miBackCluster')!.addEventListener('click', () => {
      this.selectHit({ kind: 'cluster', id: node.chapterId });
    });
  }

  private renderBridgeCard(edge: ConstellationEdge): void {
    const fromCl = getClusterByChapterId(edge.fromChapterId);
    const toCl = getClusterByChapterId(edge.toChapterId);
    this.inspector.innerHTML = `
      <div class="mi-kicker" style="color:#fbbf24">Cross-Subject Causal Bridge</div>
      <h3>${esc(edge.title ?? 'Connection')}</h3>
      <p class="mi-sub">${esc(edge.explanation ?? '')}</p>
      <div class="mi-bridge-pair">
        <button type="button" class="mi-mini" id="miBridgeFrom">
          <span style="color:${fromCl?.color ?? '#38bdf8'}">${esc(fromCl?.subjectName ?? '')}</span>
          <strong>${esc(fromCl?.title ?? edge.fromChapterId)}</strong>
        </button>
        <span class="mi-arrow">→</span>
        <button type="button" class="mi-mini" id="miBridgeTo">
          <span style="color:${toCl?.color ?? '#38bdf8'}">${esc(toCl?.subjectName ?? '')}</span>
          <strong>${esc(toCl?.title ?? edge.toChapterId)}</strong>
        </button>
      </div>
    `;
    this.inspector.querySelector('#miBridgeFrom')!.addEventListener('click', () => {
      this.selectHit({ kind: 'cluster', id: edge.fromChapterId });
    });
    this.inspector.querySelector('#miBridgeTo')!.addEventListener('click', () => {
      this.selectHit({ kind: 'cluster', id: edge.toChapterId });
    });
  }

  /** Accessible keyboard-navigable 2D Atlas List (also used on Option C automatic low-FPS fallback) */
  private render2DAtlasList(): void {
    const dueIds = getDueChapterIds(this.progress);
    const visiblePillars =
      this.activeFocus === 'all'
        ? DISCIPLINE_PILLARS
        : DISCIPLINE_PILLARS.filter((p) => p.subject === this.activeFocus);

    this.atlas2dRoot.innerHTML = `
      <div class="a2d-grid">
        ${visiblePillars
          .map((pillar) => {
            const chapters = ATLAS_CLUSTERS.filter((c) => c.subject === pillar.subject);
            return `
              <section class="a2d-col" style="--c:${pillar.color}">
                <header class="a2d-col-head">
                  <span class="a2d-dot" style="background:${pillar.color}"></span>
                  <h2>${esc(pillar.name)}</h2>
                  <span>3 Tiers</span>
                </header>
                ${chapters
                  .map((cl) => {
                    const eps = getNodesForChapter(cl.chapterId);
                    const done = eps.filter((n) => this.progress.isCompleted(n.chapterId, n.episodeId)).length;
                    const isDue = dueIds.has(cl.chapterId);
                    return `
                      <article class="a2d-card${isDue ? ' is-due' : ''}">
                        <div class="a2d-card-top">
                          <span class="a2d-tier">${esc(cl.tierBadge)} · ${esc(cl.tierLabel)}</span>
                          <span class="a2d-prog">${done}/${eps.length}${isDue ? ' · Review Due' : ''}</span>
                        </div>
                        <h3>${esc(cl.title)}</h3>
                        <p class="a2d-hook">${esc(cl.hook)}</p>
                        <div class="a2d-eps">
                          ${eps
                            .map((n) => {
                              const ok = this.progress.isCompleted(n.chapterId, n.episodeId);
                              return `<button type="button" class="a2d-ep${ok ? ' done' : ''}" data-ch="${esc(n.chapterId)}" data-idx="${n.episodeIndex}">
                                <span>${esc(n.title)}</span>
                                <b>${ok ? '✓' : '→'}</b>
                              </button>`;
                            })
                            .join('')}
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </section>
            `;
          })
          .join('')}
      </div>
    `;

    this.atlas2dRoot.querySelectorAll<HTMLButtonElement>('.a2d-ep').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.ch;
        const idx = Number(btn.dataset.idx);
        if (ch) this.onLaunchLesson?.(ch, idx);
      });
    });
  }
}

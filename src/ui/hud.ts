import type { Source } from '../registry/sources';
import type * as THREE from 'three';
import type { ChapterEpisode, ChapterModule, ChoiceOption, LegendItem } from '../chapters/types';
import {
  buildProofCard,
  formatProofCardText,
  type AssignmentSession,
  type AssignmentSpec,
} from '../core/assignment';
import type { DirectorHudBridge, ExperimentDockBinding } from '../core/director';
import type { ProgressTracker } from '../core/progress';
import { NarrationController } from '../core/narrator';
import { ParameterControls, type SliderSpec } from '../kit/controls';
import { GraphOverlay, type PlotConfig } from '../kit/graphOverlay';
import { Label3DOverlay, type Label3DSpec } from '../kit/labels3d';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { EPISODE_HOOKS } from '../registry/hooks';
import { escapeHtml } from '../core/html';
import { MASTERCLASS_COURSES, getCoursesByTier } from '../registry/courseTiers';
import { CHAPTER_CATALOG, SUBJECTS, SUBJECT_MAP } from '../registry/subjects';

export class HudController implements DirectorHudBridge {
  private landing = document.getElementById('landing')!;
  private hudRoot = document.getElementById('hud')!;
  private homeBtn = document.getElementById('homeBtn')!;
  private journeyCrumb = document.getElementById('journeyCrumb')!;
  private crumbPlaylist = document.getElementById('crumbPlaylist')!;
  private crumbSheet = document.getElementById('crumbSheet')!;
  private playlistBtn = document.getElementById('playlistBtn')!;
  private toolsBtn = document.getElementById('toolsBtn')!;
  private toolsPopover = document.getElementById('toolsPopover')!;
  private experimentDock = document.getElementById('experimentDock')!;
  private proofCardModal = document.getElementById('proofCardModal')!;
  private drawer = document.getElementById('playlistDrawer')!;
  private closeDrawerBtn = document.getElementById('closeDrawer')!;
  private playlistBody = document.getElementById('playlistBody')!;
  private pauseBtn = document.getElementById('pauseBtn')!;
  private autoplayBtn = document.getElementById('autoplayBtn') as HTMLButtonElement | null;
  private icPause = this.pauseBtn.querySelector('.ic-pause') as SVGElement;
  private icPlay = this.pauseBtn.querySelector('.ic-play') as SVGElement;
  private soundBtn = document.getElementById('soundBtn')!;
  private legendEl = document.getElementById('legend')!;

  private captionDock = document.getElementById('captionDock')!;
  private captionCard = document.getElementById('captionCard')!;
  private captionText = document.getElementById('captionText')!;
  private progressFill = document.getElementById('progressFill')!;
  private hintBadge = document.getElementById('hintBadge')!;
  private choicesEl = document.getElementById('choices')!;
  private offerRow = document.getElementById('offerRow')!;
  private againBtn = document.getElementById('againBtn')!;
  private nextBtn = document.getElementById('nextBtn')!;
  private resetViewBtn = document.getElementById('resetViewBtn')!;
  private embedBtn = document.getElementById('embedBtn')!;
  private shareLinkBtn = document.getElementById('shareLinkBtn')!;
  private eqToggleBtn = document.getElementById('eqToggleBtn')!;
  private lblToggleBtn = document.getElementById('lblToggleBtn')!;
  private transcriptBtn = document.getElementById('transcriptBtn')!;
  private narrateBtn = document.getElementById('narrateBtn')!;
  private narrateRateBtn = document.getElementById('narrateRateBtn')!;
  private transcriptDrawer = document.getElementById('transcriptDrawer')!;
  private closeTranscriptBtn = document.getElementById('closeTranscriptBtn')!;
  private copyTranscriptBtn = document.getElementById('copyTranscriptBtn')!;
  private transcriptBody = document.getElementById('transcriptBody')!;
  private transcriptStatus = document.getElementById('transcriptStatus')!;
  private drawerChapterTitle = document.getElementById('drawerChapterTitle')!;
  private hudModelPills = document.getElementById('hudModelPills')!;
  private hudEquationBox = document.getElementById('hudEquationBox')!;
  private hudComponentsBox = document.getElementById('hudComponentsBox')!;
  private labelsRoot = document.getElementById('labels3d')!;
  private stepBackBtn = document.getElementById('stepBackBtn') as HTMLButtonElement;
  private stepNextBtn = document.getElementById('stepNextBtn') as HTMLButtonElement;
  private beatPill = document.getElementById('beatPill')!;
  private controls = new ParameterControls(document.getElementById('paramDock')!);
  private graph = new GraphOverlay(document.getElementById('graphOverlay')!);
  private labels3d = new Label3DOverlay(this.labelsRoot);

  private activeChapterId = '';
  private activeEpisodeTitle = 'Episode';
  public equationsEnabled = true;
  public labelsEnabled = true;
  public narrator = new NarrationController(() => this.renderTranscript());

  public onTogglePause?: () => void;
  public onToggleAutoplay?: () => void;
  public onToggleSound?: () => void;
  public onSelectEpisode?: (index: number) => void;
  public onSelectModel?: (chapterId: string) => void;
  public onStateToggle?: () => void;
  public onReplay?: () => void;
  public onNext?: () => void;
  public onExploreQuestion?: (question: string) => void;
  public onGoHome?: () => void;
  public onResetView?: () => void;
  public onStepBack?: () => void;
  public onStepNext?: () => void;
  public onShareLink?: () => void;
  public onCopyEmbed?: () => void;
  public onDrawerToggle?: (open: boolean) => void;
  public onSelectAssignedEpisode?: (episodeIndex: number) => void;
  public onOpenProofCard?: () => void;

  private activeAssignment: AssignmentSession | null = null;
  private activeChapterModule: ChapterModule<any> | null = null;

  constructor(private progress: ProgressTracker) {
    this.homeBtn.addEventListener('click', () => this.onGoHome?.());
    this.playlistBtn.addEventListener('click', () => this.toggleDrawer());
    this.closeDrawerBtn.addEventListener('click', () => this.setDrawerOpen(false));
    this.pauseBtn.addEventListener('click', () => this.onTogglePause?.());
    this.autoplayBtn?.addEventListener('click', () => this.onToggleAutoplay?.());
    this.soundBtn.addEventListener('click', () => this.onToggleSound?.());
    this.againBtn.addEventListener('click', () => this.onReplay?.());
    this.nextBtn.addEventListener('click', () => this.onNext?.());
    document.getElementById('openQuestionBtn')?.addEventListener('click', () => {
      const text = document.getElementById('openQuestionText')?.textContent;
      if (text) this.onExploreQuestion?.(text);
    });
    this.resetViewBtn.addEventListener('click', () => {
      this.setToolsOpen(false);
      this.onResetView?.();
    });
    this.stepBackBtn.addEventListener('click', () => this.onStepBack?.());
    this.stepNextBtn.addEventListener('click', () => this.onStepNext?.());
    this.shareLinkBtn.addEventListener('click', () => this.onShareLink?.());
    this.embedBtn.addEventListener('click', () => this.onCopyEmbed?.());
    this.eqToggleBtn.addEventListener('click', () => this.toggleEquations());
    this.lblToggleBtn.addEventListener('click', () => this.toggleLabels());
    this.transcriptBtn.addEventListener('click', () => {
      this.setToolsOpen(false);
      this.toggleTranscript();
    });
    this.closeTranscriptBtn.addEventListener('click', () => this.setTranscriptOpen(false));
    this.copyTranscriptBtn.addEventListener('click', () => this.copyTranscript());
    this.narrateBtn.addEventListener('click', () => this.toggleNarration());
    this.narrateRateBtn.addEventListener('click', () => {
      const rate = this.narrator.cycleRate();
      this.narrateRateBtn.textContent = `Speed: ${rate.toFixed(rate === 1 ? 1 : 2)}×`;
    });
    this.toolsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setToolsOpen(this.toolsPopover.classList.contains('off'));
    });
    document.addEventListener('click', (e) => {
      if (!this.toolsPopover.contains(e.target as Node) && e.target !== this.toolsBtn) {
        this.setToolsOpen(false);
      }
    });
  }

  public setToolsOpen(open: boolean): void {
    this.toolsPopover.classList.toggle('off', !open);
    this.toolsBtn.setAttribute('aria-expanded', String(open));
  }

  public setAssignmentSession(session: AssignmentSession | null): void {
    this.activeAssignment = session;
    // Hide cross-subject switchers in Classroom Focus Mode
    this.hudModelPills.style.display = session ? 'none' : '';
    this.homeBtn.style.display = session ? 'none' : '';
    this.renderJourneyBreadcrumb();
  }

  public renderJourneyBreadcrumb(activeEpisodeNumber?: number): void {
    if (!this.activeAssignment) {
      // Restore default Explore breadcrumb button
      this.journeyCrumb.innerHTML = '';
      this.journeyCrumb.appendChild(this.playlistBtn);
      return;
    }

    const spec: AssignmentSpec = this.activeAssignment.spec;
    const allDone = this.activeAssignment.isAllComplete();
    this.journeyCrumb.innerHTML = `
      <span class="jc-assign-title">${this.escapeHtml(spec.title)}</span>
      <span class="jc-sep">›</span>
      ${spec.episodes
        .map((epNum) => {
          const done = this.activeAssignment!.isEpisodeDone(epNum);
          const active = epNum === activeEpisodeNumber;
          return `<button type="button" class="jc-step${done ? ' done' : ''}${active ? ' active' : ''}" data-aep="${epNum}">Ep ${epNum} ${done ? '✓' : active ? '●' : '○'}</button>`;
        })
        .join('')}
      <button type="button" class="jc-proof${allDone ? ' ready' : ''}" id="jcProofBtn">Proof Card${allDone ? ' ✓' : ''}</button>
    `;
    this.journeyCrumb.querySelectorAll<HTMLButtonElement>('.jc-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epNum = Number(btn.dataset.aep);
        this.onSelectAssignedEpisode?.(epNum - 1);
      });
    });
    this.journeyCrumb.querySelector('#jcProofBtn')?.addEventListener('click', () => {
      this.onOpenProofCard?.();
    });
  }

  public showProofCardModal(session: AssignmentSession, onUnlockAtlas: () => void): void {
    const spec = session.spec;
    let studentName = '';
    let explainBack = '';
    const render = () => {
      const card = buildProofCard(spec, session.state, studentName || 'Student', explainBack);
      const cardText = formatProofCardText(card);
      this.proofCardModal.innerHTML = `
        <div class="proof-card-box">
          <div class="pc-head">
            <div>
              <span class="pc-kicker">Classroom Completion Receipt · 100% Client-Side</span>
              <h3>${this.escapeHtml(spec.title)}${spec.variantSeed ? ` · Seed ${this.escapeHtml(spec.variantSeed)}` : ''}</h3>
            </div>
            <button type="button" class="icon-btn sm" id="pcCloseBtn" aria-label="Close proof card">✕</button>
          </div>
          <label class="pc-name-row">
            <span>Student Name / Initials (local only, never uploaded)</span>
            <input id="pcNameInput" type="text" maxlength="48" value="${this.escapeHtml(studentName)}" placeholder="e.g. Alex R." />
          </label>
          <label class="pc-name-row">
            <span>Causal Explain-Back (1–2 sentences in your own words: what failed &amp; why did the fix work?)</span>
            <textarea id="pcExplainInput" rows="2" maxlength="220" placeholder="e.g. Raising voltage above 155 V overheated the gel; 110 V resolved all 5 bands cleanly.">${this.escapeHtml(explainBack)}</textarea>
          </label>
          <pre class="pc-pre" id="pcPre">${this.escapeHtml(cardText)}</pre>
          <div class="pc-actions">
            <button type="button" class="btn-primary sm" id="pcCopyBtn">Copy Proof Card</button>
            <button type="button" class="btn-line sm" id="pcPrintBtn">Print</button>
            <button type="button" class="btn-line sm" id="pcUnlockBtn">Explore Full Atlas →</button>
          </div>
        </div>
      `;
      const nameInput = this.proofCardModal.querySelector<HTMLInputElement>('#pcNameInput')!;
      const explainInput = this.proofCardModal.querySelector<HTMLTextAreaElement>('#pcExplainInput')!;
      const pre = this.proofCardModal.querySelector<HTMLElement>('#pcPre')!;
      const syncPre = () => {
        const nextCard = buildProofCard(spec, session.state, studentName || 'Student', explainBack);
        pre.textContent = formatProofCardText(nextCard);
      };
      nameInput.addEventListener('input', () => {
        studentName = nameInput.value;
        syncPre();
      });
      explainInput.addEventListener('input', () => {
        explainBack = explainInput.value;
        syncPre();
      });
      this.proofCardModal.querySelector('#pcCopyBtn')!.addEventListener('click', (e) => {
        void navigator.clipboard?.writeText(pre.textContent ?? '');
        const b = e.currentTarget as HTMLButtonElement;
        b.textContent = 'Copied ✓';
        setTimeout(() => {
          b.textContent = 'Copy Proof Card';
        }, 1600);
      });
      this.proofCardModal.querySelector('#pcPrintBtn')!.addEventListener('click', () => window.print());
      this.proofCardModal.querySelector('#pcCloseBtn')!.addEventListener('click', () => this.hideProofCardModal());
      this.proofCardModal.querySelector('#pcUnlockBtn')!.addEventListener('click', () => {
        this.hideProofCardModal();
        onUnlockAtlas();
      });
    };
    render();
    this.proofCardModal.classList.remove('off');
  }

  public hideProofCardModal(): void {
    this.proofCardModal.classList.add('off');
  }

  public showExperimentDock(binding: ExperimentDockBinding): void {
    const values: Record<string, number> = {};
    for (const s of binding.sliders) values[s.id] = s.value;

    this.experimentDock.innerHTML = `
      <div class="exp-sliders"></div>
      <div class="exp-diag" id="expDiag"></div>
      <div class="exp-foot">
        <button type="button" class="btn-primary sm" id="expCommitBtn">${this.escapeHtml(binding.commitLabel)}</button>
      </div>
    `;

    const slidersBox = this.experimentDock.querySelector('.exp-sliders')!;
    const diagEl = this.experimentDock.querySelector('#expDiag')!;
    const commitBtn = this.experimentDock.querySelector<HTMLButtonElement>('#expCommitBtn')!;

    let lastZone = binding.onEvaluate(values);
    const updateDiag = () => {
      lastZone = binding.onEvaluate(values);
      diagEl.className = `exp-diag is-${lastZone.status}`;
      diagEl.innerHTML = `<strong>${this.escapeHtml(lastZone.headline)}</strong><span>${this.escapeHtml(lastZone.detail)}</span>`;
    };

    for (const s of binding.sliders) {
      const row = document.createElement('label');
      row.className = 'exp-slider-row';
      const fmt = (v: number) => `${Number(v.toFixed(2))}${s.unit ?? ''}`;
      row.innerHTML = `
        <div class="exp-sr-top"><span>${this.escapeHtml(s.label)}</span><output>${this.escapeHtml(fmt(s.value))}</output></div>
        <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}" />
      `;
      const input = row.querySelector('input')!;
      const out = row.querySelector('output')!;
      input.addEventListener('input', () => {
        const val = Number(input.value);
        values[s.id] = val;
        out.textContent = fmt(val);
        s.onChange(val);
        updateDiag();
      });
      slidersBox.appendChild(row);
    }

    commitBtn.addEventListener('click', () => {
      updateDiag();
      binding.onCommit(values, lastZone);
    });

    updateDiag();
    this.experimentDock.classList.remove('off');
  }

  public hideExperimentDock(): void {
    this.experimentDock.classList.add('off');
    this.experimentDock.innerHTML = '';
  }

  public toggleTranscript(force?: boolean): void {
    const open = force ?? this.transcriptDrawer.classList.contains('off');
    this.setTranscriptOpen(open);
  }

  public setTranscriptOpen(open: boolean): void {
    this.transcriptDrawer.classList.toggle('off', !open);
    this.transcriptBtn.classList.toggle('is-on', open);
    if (open) this.renderTranscript();
  }

  public toggleNarration(): void {
    const on = this.narrator.toggle();
    this.narrateBtn.classList.toggle('is-on', on);
    this.narrateBtn.textContent = on ? 'Voice On' : 'Voice';
    this.narrateRateBtn.classList.toggle('off', !on);
    this.renderTranscript();
  }

  public stopNarration(): void {
    this.narrator.stop();
  }

  private copyTranscript(): void {
    const text = this.narrator.exportPlainText(this.activeEpisodeTitle);
    void navigator.clipboard?.writeText(text);
    const prev = this.copyTranscriptBtn.textContent;
    this.copyTranscriptBtn.textContent = 'Copied ✓';
    setTimeout(() => {
      this.copyTranscriptBtn.textContent = prev || 'Copy';
    }, 1500);
  }

  private renderTranscript(): void {
    if (!this.narrator.supported) {
      this.transcriptStatus.innerHTML = 'Transcript mode active (browser speech synthesis unavailable).';
    } else if (this.narrator.enabled) {
      this.transcriptStatus.innerHTML = `<strong>Voice narration on (${this.narrator.rate.toFixed(this.narrator.rate === 1 ? 1 : 2)}×)</strong> — click any line to replay.`;
    } else {
      this.transcriptStatus.innerHTML = 'Enable <strong>Voice</strong> in the top bar for synced read-aloud, or click any line to hear it.';
    }

    this.transcriptBody.innerHTML = '';
    if (this.narrator.entries.length === 0) {
      this.transcriptBody.innerHTML = '<div class="td-empty">Captions appear here as the episode progresses.</div>';
      return;
    }

    this.narrator.entries.forEach((entry, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'td-line' + (i === this.narrator.activeIndex ? ' is-active' : '');
      const stepTag = typeof entry.stepIndex === 'number'
        ? `Step ${entry.stepIndex + 1}${entry.totalSteps ? `/${entry.totalSteps}` : ''}`
        : entry.timestamp;
      btn.innerHTML = `<span class="td-meta"><span>${this.escapeHtml(stepTag)}</span><span>${this.escapeHtml(entry.timestamp)}</span></span><span class="td-text">${this.escapeHtml(entry.text)}</span>`;
      btn.addEventListener('click', () => {
        this.narrator.replayEntry(i);
        this.narrateBtn.classList.toggle('is-on', this.narrator.enabled);
        this.narrateBtn.textContent = this.narrator.enabled ? 'Voice On' : 'Voice';
        this.narrateRateBtn.classList.toggle('off', !this.narrator.enabled);
      });
      this.transcriptBody.appendChild(btn);
    });
    const active = this.transcriptBody.querySelector('.td-line.is-active');
    active?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  public toggleEquations(force?: boolean): void {
    this.equationsEnabled = force ?? !this.equationsEnabled;
    this.eqToggleBtn.classList.toggle('is-on', this.equationsEnabled);
    this.hudEquationBox.hidden = !this.equationsEnabled;
    this.onStateToggle?.();
  }

  public toggleLabels(force?: boolean): void {
    this.labelsEnabled = force ?? !this.labelsEnabled;
    this.lblToggleBtn.classList.toggle('is-on', this.labelsEnabled);
    this.labelsRoot.style.visibility = this.labelsEnabled ? 'visible' : 'hidden';
    this.onStateToggle?.();
  }

  public setChapter(chapter: ChapterModule<any>): void {
    this.activeChapterId = chapter.id;
    this.activeChapterModule = chapter;
    this.drawerChapterTitle.textContent = chapter.title;
    this.renderHudModels(chapter.id);
    this.renderPlaylists(chapter);
    this.renderLegend(chapter.legend);
  }

  private renderHudModels(activeId: string): void {
    const shortLabel: Record<string, string> = {
      biology: 'Bio',
      biotech: 'Biotech',
      chemistry: 'Chem',
      physics: 'Phys',
      maths: 'Maths',
      biostats: 'Biostats',
      'bio-ai': 'Bio-AI',
      bioinformatics: 'Bioinfo',
    };
    const activeEntry = CHAPTER_CATALOG.find((c) => c.id === activeId);
    const activeSubj = activeEntry?.subject ?? 'biology';
    const tierOrder = ['foundations', 'mechanisms', 'frontiers', 'systems'] as const;
    const activeTierCourse =
      MASTERCLASS_COURSES.find((c) => c.liveChapterId === activeId)?.tier ?? 'foundations';

    this.hudModelPills.innerHTML = '';
    for (const s of SUBJECTS) {
      const targetCourse = getCoursesByTier(activeTierCourse).find((c) => c.subject === s.id);
      const targetId = targetCourse?.liveChapterId ?? CHAPTER_CATALOG.find((c) => c.subject === s.id)?.id;
      if (!targetId) continue;
      const on = s.id === activeSubj;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rm-pill' + (on ? ' is-active' : '');
      btn.title = `${s.name}`;
      btn.innerHTML = `<i style="background:${s.color}"></i><span>${this.escapeHtml(shortLabel[s.id] ?? s.name)}</span>`;
      btn.addEventListener('click', () => {
        if (targetId !== activeId) this.onSelectModel?.(targetId);
      });
      this.hudModelPills.appendChild(btn);
    }

    const tierRow = document.createElement('div');
    tierRow.className = 'hud-tier-row';
    tierOrder.forEach((tier, idx) => {
      const course = getCoursesByTier(tier).find((c) => c.subject === activeSubj);
      if (!course?.liveChapterId) return;
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'rt-btn' + (tier === activeTierCourse ? ' is-active' : '');
      tb.textContent = `T${idx + 1}`;
      tb.title = course.title;
      tb.addEventListener('click', () => {
        if (course.liveChapterId && course.liveChapterId !== activeId) {
          this.onSelectModel?.(course.liveChapterId);
        }
      });
      tierRow.appendChild(tb);
    });
    this.hudModelPills.appendChild(tierRow);
  }

  public refreshCompletion(chapterId: string, episodes: Array<ChapterEpisode<any>>): void {
    this.playlistBody.querySelectorAll<HTMLElement>('.pl-item').forEach((el) => {
      const idx = Number(el.dataset.idx);
      const ep = episodes[idx];
      if (!ep) return;
      el.classList.toggle('done', this.progress.isCompleted(chapterId, ep.id));
    });
  }

  public setLandingVisible(visible: boolean): void {
    this.landing.classList.toggle('done', !visible);
    this.hudRoot.classList.toggle('off', visible);
    this.setToolsOpen(false);
    this.setDrawerOpen(false);
    if (visible) {
      this.setTranscriptOpen(false);
      this.hideProofCardModal();
      this.narrator.stop();
    }
  }

  private renderLegend(items: LegendItem[]): void {
    this.legendEl.innerHTML = items
      .map((it) => `<span><i style="background:${it.color}"></i>${this.escapeHtml(it.label)}</span>`)
      .join('');
    this.legendEl.style.display = items.length ? 'flex' : 'none';
  }

  private renderPlaylists(chapter: ChapterModule<any>): void {
    this.playlistBody.innerHTML = '';

    for (const pl of chapter.playlists) {
      const sec = document.createElement('div');
      sec.className = 'pl-section';

      const head = document.createElement('div');
      head.className = 'pl-label';
      head.innerHTML = `<span>${this.escapeHtml(pl.code)} · ${this.escapeHtml(pl.title)}</span><span>${pl.episodeIds.length} ${pl.episodeIds.length === 1 ? 'ep' : 'eps'}</span>`;
      sec.appendChild(head);

      for (const epId of pl.episodeIds) {
        const idx = chapter.episodes.findIndex((e) => e.id === epId);
        const ep = chapter.episodes[idx];
        if (!ep) continue;

        const btn = document.createElement('button');
        btn.className = 'pl-item' + (this.progress.isCompleted(chapter.id, ep.id) ? ' done' : '');
        btn.dataset.idx = String(idx);
        btn.innerHTML = `<span class="pl-num">${ep.number}</span><span><span class="pl-title">${this.escapeHtml(ep.title)}</span><span class="pl-sub">${this.escapeHtml(ep.subtitle)}</span></span><span class="pl-check" aria-hidden="true">✓</span>`;
        btn.addEventListener('click', () => {
          if (window.innerWidth <= 900) this.setDrawerOpen(false);
          this.onSelectEpisode?.(idx);
        });
        sec.appendChild(btn);
      }

      this.playlistBody.appendChild(sec);
    }
  }

  public setActiveEpisode(index: number, ep: ChapterEpisode<any>): void {
    this.activeEpisodeTitle = ep.title;
    this.narrator.clear();
    const subj = this.activeChapterModule ? SUBJECT_MAP[this.activeChapterModule.subject]?.name : '';
    this.crumbPlaylist.textContent = subj ? `Atlas › ${subj} › ${this.activeChapterModule?.title ?? ''}` : ep.playlistTitle;
    this.crumbSheet.textContent = `Ep ${ep.number} · ${ep.title}`;
    if (this.activeAssignment) {
      this.renderJourneyBreadcrumb(ep.number);
    }
    this.playlistBody.querySelectorAll('.pl-item').forEach((el) => {
      el.classList.toggle('active', Number((el as HTMLElement).dataset.idx) === index);
    });

    const spec = EPISODE_EQUATIONS[`${this.activeChapterId}/${ep.id}`];
    const hook = EPISODE_HOOKS[`${this.activeChapterId}/${ep.id}`];
    if (spec) {
      this.hudEquationBox.innerHTML = `
        <div class="heq-head">Governing Equation</div>
        <code class="heq-formula">${this.escapeHtml(spec.formula)}</code>
        <div class="heq-vars">
          ${spec.variables
            .map(
              (v) =>
                `<div class="heq-var"><b>${this.escapeHtml(v.sym)}</b><span>${this.escapeHtml(v.desc)}</span></div>`,
            )
            .join('')}
        </div>
      `;
      this.hudEquationBox.hidden = !this.equationsEnabled;
      this.hudComponentsBox.innerHTML = `
        ${hook ? `<div class="hcomp-hook"><b>${this.escapeHtml(hook.badge)}</b><span>${this.escapeHtml(hook.application)}</span></div>` : ''}
        <div class="heq-head">Active 3D Components</div>
        <ul class="hcomp-list">${spec.components.map((c) => `<li>${this.escapeHtml(c)}</li>`).join('')}</ul>
      `;
      this.hudComponentsBox.hidden = false;
    } else {
      this.hudEquationBox.innerHTML = '';
      this.hudEquationBox.hidden = true;
      this.hudComponentsBox.hidden = true;
    }
  }

  public toggleDrawer(): void {
    const nextOpen = this.drawer.classList.contains('off');
    this.setDrawerOpen(nextOpen);
  }

  public setDrawerOpen(open: boolean): void {
    this.drawer.classList.toggle('off', !open);
    this.onDrawerToggle?.(open);
  }

  public setPaused(paused: boolean): void {
    this.icPause.style.display = paused ? 'none' : '';
    this.icPlay.style.display = paused ? '' : 'none';
    if (paused) this.narrator.stop();
  }

  public setAutoplay(enabled: boolean): void {
    if (!this.autoplayBtn) return;
    this.autoplayBtn.textContent = enabled ? 'Autoplay: On' : 'Autoplay: Off';
    this.autoplayBtn.classList.toggle('is-on', enabled);
    this.autoplayBtn.setAttribute('aria-pressed', String(enabled));
  }

  public setWaitingForNext(waiting: boolean): void {
    this.stepNextBtn.classList.toggle('is-ready', waiting);
    this.stepNextBtn.textContent = waiting ? 'Next Step →' : 'Next →';
  }

  public setMuted(muted: boolean): void {
    this.soundBtn.classList.toggle('muted', muted);
  }

  public shakeCaption(): void {
    this.captionCard.classList.remove('shake');
    void this.captionCard.offsetWidth;
    this.captionCard.classList.add('shake');
  }

  public setOrbitModified(modified: boolean): void {
    this.resetViewBtn.classList.toggle('off', !modified);
  }

  public showShareCopied(): void {
    const prev = this.shareLinkBtn.textContent;
    this.shareLinkBtn.textContent = 'Copied ✓';
    setTimeout(() => {
      this.shareLinkBtn.textContent = prev || 'Share';
    }, 1600);
  }

  public showEmbedCopied(): void {
    const prev = this.embedBtn.textContent;
    this.embedBtn.textContent = 'Copied ✓';
    setTimeout(() => {
      this.embedBtn.textContent = prev || 'Embed';
    }, 1600);
  }

  public async setCaption(text: string, stepIndex?: number, totalSteps = 5, instant = false): Promise<void> {
    this.captionDock.classList.remove('off');
    if (!instant) {
      this.captionText.classList.add('fade');
      await new Promise((r) => setTimeout(r, 150));
    }
    this.captionText.textContent = text;
    this.captionText.classList.remove('fade');
    this.narrator.recordAndSpeak(text, stepIndex, totalSteps);

    if (typeof stepIndex === 'number') {
      const pct = Math.min(100, Math.round(((stepIndex + 1) / totalSteps) * 100));
      this.progressFill.style.width = `${pct}%`;
      this.beatPill.textContent = `Step ${stepIndex + 1} / ${totalSteps}`;
      this.stepBackBtn.disabled = stepIndex <= 0;
    } else {
      this.beatPill.textContent = '';
      this.stepBackBtn.disabled = true;
    }
  }

  public setHint(html: string | null): void {
    if (!html) {
      this.hintBadge.classList.add('off');
      return;
    }
    this.hintBadge.innerHTML = html;
    this.hintBadge.classList.remove('off');
  }

  public showChoices(options: ChoiceOption[], onPick: (key: string, btn: HTMLButtonElement) => void): void {
    this.choicesEl.innerHTML = '';
    options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = `ch${opt.mono ? ' mono' : ''}`;
      const badge = opt.key.length <= 2 ? opt.key : String.fromCharCode(65 + idx);
      btn.innerHTML = `<span class="kc" style="--kc:${opt.color ?? '#0f202e'}">${this.escapeHtml(badge)}</span><span class="tx">${this.escapeHtml(opt.label)}</span>`;
      btn.addEventListener('click', () => onPick(opt.key, btn));
      this.choicesEl.appendChild(btn);
    });
    this.choicesEl.classList.remove('off');
  }

  public hideChoices(): void {
    this.choicesEl.classList.add('off');
  }

  public showOffer(label: string, openQuestion?: string, sources: readonly Source[] = []): void {
    this.nextBtn.textContent = label;
    const details = document.getElementById('lessonSources');
    if (details) {
      details.hidden = sources.length === 0;
      document.getElementById('lessonSourcesList')!.replaceChildren(
        ...sources.map((source) => {
          const link = document.createElement('a');
          link.href = source.url;
          link.textContent = source.label;
          link.target = '_blank';
          link.rel = 'noopener';
          const item = document.createElement('li');
          item.append(link);
          return item;
        }),
      );
    }
    const box = document.getElementById('openQuestion');
    if (box) {
      box.hidden = !openQuestion;
      document.getElementById('openQuestionText')!.textContent = openQuestion ?? '';
    }
    this.offerRow.classList.remove('off');
  }

  public hideOffer(): void {
    this.offerRow.classList.add('off');
  }

  public clearTransient(): void {
    this.setHint(null);
    this.hideChoices();
    this.hideOffer();
    this.hideExperimentDock();
    this.controls.hide();
    this.graph.hide();
    this.labels3d.hide();
  }

  public showSliders(specs: SliderSpec[]): void {
    this.controls.show(specs);
  }

  public hideSliders(): void {
    this.controls.hide();
  }

  public sandboxSliders(specs: SliderSpec[], hintText = 'Free Explore — Drag sliders & 3D scene'): void {
    this.controls.show(specs);
    this.setHint(hintText);
  }

  public showGraph(cfg: PlotConfig): void {
    this.graph.render(cfg);
  }

  public hideGraph(): void {
    this.graph.hide();
  }

  public showLabels(specs: Label3DSpec[]): void {
    this.labels3d.show(specs);
  }

  public hideLabels(): void {
    this.labels3d.hide();
  }

  public updateLabels(camera: THREE.PerspectiveCamera): void {
    this.labels3d.update(camera);
  }

  private escapeHtml(str: string): string {
    return escapeHtml(str);
  }
}

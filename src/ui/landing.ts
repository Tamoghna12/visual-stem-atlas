import { renderHomeReview } from './homeReview';
import type { ChapterModule, LandingControlSpec } from '../chapters/types';
import { BASE_COLORS, type BaseLetter } from '../chapters/biology/central-dogma/biology';
import type { ProgressTracker } from '../core/progress';
import { EPISODE_EQUATIONS } from '../registry/equations';
import {
  COURSE_TIERS,
  MASTERCLASS_COURSES,
  getCoursesBySubject,
  getCoursesByTier,
  type CourseTierId,
} from '../registry/courseTiers';
import { CHAPTER_HOOKS } from '../registry/hooks';
import { getDailySpark } from '../spark/dailySparkData';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import { CalculatorsView } from './calculatorsView';
import { DiagnosticView } from './diagnosticView';
import { EducatorStudioView } from './educatorStudio';
import {
  ALL_GLOSSARY_TERMS,
  ALL_LEARNING_OBJECTIVES,
  CHAPTER_GUIDES,
  TOTAL_EPISODES_COUNT,
} from '../registry/curriculumIndex';
import {
  CHAPTER_CATALOG,
  CROSS_SUBJECT_PATHWAYS,
  SUBJECTS,
  SUBJECT_MAP,
} from '../registry/subjects';

type Route = 'home' | 'subjects' | 'episodes' | 'learn' | 'glossary' | 'teach' | 'about' | 'tools' | 'diagnostic';
const ROUTES: Route[] = ['home', 'subjects', 'episodes', 'learn', 'glossary', 'teach', 'about', 'tools', 'diagnostic'];

import { escapeHtml as esc } from '../core/html';

function artHtml(code: string): string {
  // If it's a biology base-chip sequence (only A/T/U/C/G/|/>// and lowercase intron letters)
  if (/^[ATUCGatucg|>/]+$/.test(code)) {
    return code
      .split('/')
      .map((row) => {
        const cells = [...row].map((ch) => {
          if (ch === '|') return '<span class="gap"></span>';
          if (ch === '>') return '<span class="arr">→</span>';
          if (ch === ch.toLowerCase()) return `<span class="chip intron">${ch.toUpperCase()}</span>`;
          return `<span class="chip" style="--c:${BASE_COLORS[ch as BaseLetter]}">${ch}</span>`;
        });
        return `<div class="art-row">${cells.join('')}</div>`;
      })
      .join('');
  }
  return `<span class="art-formula">${esc(code)}</span>`;
}

export class Landing {
  private panel = document.getElementById('panel')!;
  private activeChapter: ChapterModule<any> | null = null;
  private activeHomeTier: CourseTierId | 'all' = 'foundations';
  private calculatorsView: CalculatorsView | null = null;
  private diagnosticView: DiagnosticView | null = null;
  private educatorStudio: EducatorStudioView | null = null;
  public onEnterHome?: () => void;
  public onEnterMap?: () => void;
  public onEnterSpark?: () => void;
  public onEnterDebugAi?: () => void;
  public onOpenDebugAiChapter?: (chapterId: string) => void;
  public onOpenSandbox?: (chapterId: string) => void;
  public onOpenSandboxWithGoal?: (chapterId: string, episodeIndex: number, goal?: string) => void;

  constructor(
    private progress: ProgressTracker,
    private onOpenChapterEpisode: (chapterId: string, episodeIndex: number) => void,
    private onBrowseChapter?: (chapterId: string) => void,
    private onPreviewChapter?: (chapterId: string) => void,
  ) {
    this.renderRailDeck();
    this.initGlobalSearch();
    this.renderHomePortalSections();
    this.renderSubjectsPage();
    this.renderLearn();
    this.renderGlossary();
    const toolsRoot = document.getElementById('toolsPageRoot');
    if (toolsRoot) {
      this.calculatorsView = new CalculatorsView(toolsRoot, (chId, epIdx) => this.onOpenChapterEpisode(chId, epIdx));
    }
    const diagRoot = document.getElementById('diagnosticPageRoot');
    if (diagRoot) {
      this.diagnosticView = new DiagnosticView(diagRoot, this.progress, {
        onOpenLab: (chId, epIdx) => this.onOpenChapterEpisode(chId, epIdx),
        onOpenSandbox: (chId, epIdx, goal) => {
          if (this.onOpenSandboxWithGoal) this.onOpenSandboxWithGoal(chId, epIdx, goal);
          else if (this.onOpenSandbox) this.onOpenSandbox(chId);
          else this.onOpenChapterEpisode(chId, epIdx);
        },
        onOpenCalculator: (toolId) => {
          location.hash = `#/tools?tool=${encodeURIComponent(toolId)}`;
        },
      });
    }
    const eduRoot = document.getElementById('educatorStudioRoot');
    if (eduRoot) {
      this.educatorStudio = new EducatorStudioView(eduRoot);
    }
    this.updateCounts();
    this.updateResumeButton();
    window.addEventListener('hashchange', () => this.route());
    this.route();
  }

  private renderHomeHookAndSlider(chapter: ChapterModule<any>, ctrl?: LandingControlSpec): void {
    const tryEl = document.getElementById('homeTryWidget');
    const subj = SUBJECT_MAP[chapter.subject];
    if (!tryEl) return;
    if (!ctrl) {
      tryEl.hidden = true;
      tryEl.innerHTML = '';
      return;
    }
    tryEl.hidden = false;
    tryEl.style.setProperty('--c', subj.color);
    const fmt = (v: number) => `${Number(v.toFixed(2))}${ctrl.unit ?? ''}`;
    tryEl.innerHTML = `
      <div class="htw-top">
        <span class="htw-prompt">${esc(ctrl.prompt)}</span>
        <output class="htw-val">${esc(ctrl.label)}: ${esc(fmt(ctrl.value))}</output>
      </div>
      <input class="htw-slider" type="range" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${ctrl.value}" aria-label="${esc(ctrl.label)}" />
    `;
    const input = tryEl.querySelector('input')!;
    const out = tryEl.querySelector('output')!;
    input.addEventListener('input', () => {
      const val = Number(input.value);
      out.textContent = `${ctrl.label}: ${fmt(val)}`;
      ctrl.onChange(val);
    });
  }

  private renderRailDeck(): void {
    const pillsEl = document.getElementById('railModelPills');
    const tierEl = document.getElementById('railTierTabs');
    const subjLabel = document.getElementById('railActiveSubjName');
    const eqCard = document.getElementById('railEquationCard');
    const walkTitle = document.getElementById('railWalkTitle');
    const runBtn = document.getElementById('railRunBtn');
    const treeEl = document.getElementById('railWalkTree');

    const shortLabel: Record<string, string> = {
      biology: 'Bio',
      biotech: 'Biotech',
      bioinformatics: 'Bioinfo',
      chemistry: 'Chem',
      physics: 'Phys',
      maths: 'Maths',
      biostats: 'Stats',
      'bio-ai': 'Bio AI',
    };

    const currentSubj = this.activeChapter?.subject ?? 'biology';
    const currentTier: CourseTierId =
      MASTERCLASS_COURSES.find((c) => c.liveChapterId === this.activeChapter?.id)?.tier ??
      (this.activeHomeTier === 'all' ? 'foundations' : this.activeHomeTier);

    if (pillsEl) {
      pillsEl.innerHTML = '';
      for (const s of SUBJECTS) {
        const tierCourse = getCoursesByTier(currentTier).find((c) => c.subject === s.id);
        const targetId =
          tierCourse?.liveChapterId ??
          CHAPTER_CATALOG.find((c) => c.subject === s.id && c.status === 'live')?.id;
        if (!targetId) continue;
        const isActive = s.id === currentSubj;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rm-pill' + (isActive ? ' is-active' : '');
        btn.style.setProperty('--c', s.color);
        btn.title = `${s.name}: ${tierCourse?.title ?? ''}`;
        btn.setAttribute('aria-pressed', String(isActive));
        btn.innerHTML = `<i style="background:${s.color}"></i><span>${esc(shortLabel[s.id] ?? s.name)}</span>`;
        btn.addEventListener('click', () => {
          if (this.onPreviewChapter) this.onPreviewChapter(targetId);
        });
        pillsEl.appendChild(btn);
      }
    }

    if (tierEl) {
      tierEl.innerHTML = '';
      COURSE_TIERS.forEach((tier, idx) => {
        const target = getCoursesByTier(tier.id).find((c) => c.subject === currentSubj);
        const isActive = tier.id === currentTier;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rt-btn' + (isActive ? ' is-active' : '');
        btn.textContent = `T${idx + 1} · ${tier.label}`;
        btn.title = target?.title ?? tier.label;
        btn.addEventListener('click', () => {
          this.activeHomeTier = tier.id;
          if (target?.liveChapterId && this.onPreviewChapter) {
            this.onPreviewChapter(target.liveChapterId);
          }
          this.renderHomePortalSections();
        });
        tierEl.appendChild(btn);
      });
    }

    if (!this.activeChapter) return;
    const ch = this.activeChapter;
    const subj = SUBJECT_MAP[ch.subject];
    if (subjLabel) {
      subjLabel.textContent = subj.name;
      subjLabel.style.color = subj.color;
    }
    if (eqCard) {
      const firstEp = ch.episodes[0];
      const spec = firstEp ? EPISODE_EQUATIONS[`${ch.id}/${firstEp.id}`] : undefined;
      eqCard.style.setProperty('--c', subj.color);
      eqCard.innerHTML = spec
        ? `<span class="req-kicker">Core Law / Formula</span><code class="req-code">${esc(spec.formula)}</code>`
        : '';
      eqCard.hidden = !spec;
    }
    if (walkTitle) {
      walkTitle.textContent = `Walkthrough · ${ch.episodes.length}`;
    }
    if (runBtn) {
      runBtn.style.setProperty('--c', subj.color);
      runBtn.onclick = () => this.onOpenChapterEpisode(ch.id, 0);
    }

    if (treeEl) {
      treeEl.innerHTML = '';
      treeEl.style.setProperty('--c', subj.color);
      for (const pl of ch.playlists) {
        const group = document.createElement('div');
        group.className = 'rw-group';
        group.innerHTML = `<div class="rw-group-head">${esc(pl.title)}</div>`;
        const ul = document.createElement('div');
        ul.className = 'rw-steps';

        for (const epId of pl.episodeIds) {
          const idx = ch.episodes.findIndex((e) => e.id === epId);
          const ep = ch.episodes[idx];
          if (!ep) continue;
          const guide = ch.guide.episodes.find((g) => g.episodeId === ep.id);
          const isDone = this.progress.isCompleted(ch.id, ep.id);
          const step = document.createElement('button');
          step.type = 'button';
          step.className = 'rw-step' + (isDone ? ' is-done' : '');
          step.innerHTML = `
            <span class="rw-node" aria-hidden="true">${isDone ? '✓' : ''}</span>
            <span class="rw-num">0${ep.number}</span>
            <span class="rw-txt">${esc(ep.title)}</span>
            <span class="rw-dur">${guide?.minutes ?? 6}m</span>
          `;
          step.addEventListener('click', () => this.onOpenChapterEpisode(ch.id, idx));
          ul.appendChild(step);
        }
        group.appendChild(ul);
        treeEl.appendChild(group);
      }
      const foot = document.createElement('div');
      foot.className = 'rw-foot';
      foot.innerHTML = `<span>${esc(ch.guide.standards)}</span><b>~${ch.guide.totalMinutes} min · Watch · Try · Check</b>`;
      treeEl.appendChild(foot);
    }
  }

  private initGlobalSearch(): void {
    const input = document.getElementById('globalSearch') as HTMLInputElement | null;
    const box = document.getElementById('globalSearchResults') as HTMLElement | null;
    if (!input || !box) return;

    const renderResults = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        box.hidden = true;
        box.innerHTML = '';
        return;
      }

      const hits: Array<{ badge: string; color: string; title: string; sub: string; action: () => void }> = [];

      const PLATFORM_TOOLS: Array<{
        badge: string;
        color: string;
        title: string;
        sub: string;
        keywords: string;
        action: () => void;
      }> = [
        {
          badge: 'Tool · Calculator',
          color: '#ea580c',
          title: 'Power & Sample Size Calculator',
          sub: 'Exact t-test/ANOVA power, Winner’s Curse & Type S sign-error probability.',
          keywords: 'calculator tool power sample size cohen d anova winners curse type s stats',
          action: () => { location.hash = '#/tools?tool=power'; },
        },
        {
          badge: 'Tool · Calculator',
          color: '#ea580c',
          title: 'Volcano Plot & BH-FDR Calculator',
          sub: 'Upload RNA-seq/proteomics CSV locally for exact Benjamini–Hochberg q-values.',
          keywords: 'calculator tool volcano rna-seq fdr bh benjamini hochberg q-value log2fc csv',
          action: () => { location.hash = '#/tools?tool=volcano'; },
        },
        {
          badge: 'Tool · Calculator',
          color: '#ea580c',
          title: 'Kaplan–Meier Survival Calculator',
          sub: 'Exact Greenwood CIs and Mantel–Cox log-rank test for right-censored cohorts.',
          keywords: 'calculator tool kaplan meier km survival censoring log-rank greenwood csv',
          action: () => { location.hash = '#/tools?tool=km'; },
        },
        {
          badge: 'Tool · Calculator',
          color: '#ea580c',
          title: 'AUROC / AUPRC & Calibration (ECE)',
          sub: 'Exact Mann–Whitney AUROC, step-wise AUPRC, Brier score & 10-bin ECE.',
          keywords: 'calculator tool auroc auprc roc pr brier ece calibration threshold imbalance csv',
          action: () => { location.hash = '#/tools?tool=auroc'; },
        },
        {
          badge: 'Tool · Calculator',
          color: '#ea580c',
          title: 'Leakage & Batch Confounding Audit',
          sub: 'Detect overlapping donors, compute Kish N_eff, and Cramér’s V batch risk.',
          keywords: 'calculator tool leakage donor batch confounding icc cramers v n_eff split csv',
          action: () => { location.hash = '#/tools?tool=leakage'; },
        },
        {
          badge: 'Tool · Calculator',
          color: '#059669',
          title: 'SAM Flags, BED & N50/AGP Validator',
          sub: 'Decode bitwise SAM flags, MAPQ error, 1-based SAM → 0-based BED, and validate AGP v2 + N50/NG50.',
          keywords: 'calculator tool bioinformatics sam bam flag mapq cigar bed agp n50 l50 ng50 hi-c hifi assembly',
          action: () => { location.hash = '#/tools?tool=bioinfo'; },
        },
        {
          badge: 'Tool · Placement',
          color: '#7c3aed',
          title: 'Adaptive 5-Min Diagnostic',
          sub: '1PL adaptive check with confidence calibration and personalized 3D lab prescriptions.',
          keywords: 'diagnostic placement quiz blindspot adaptive 5-min test assess',
          action: () => { location.hash = '#/diagnostic'; },
        },
        {
          badge: 'Educator Studio',
          color: '#0e7490',
          title: 'Assignments & Course Packs',
          sub: 'Create distraction-free ?assign=v1.* links and curated multi-chapter syllabi.',
          keywords: 'educator teacher assignment homework course pack syllabus embed iframe lms',
          action: () => { location.hash = '#/teach?tab=assign'; },
        },
        {
          badge: 'Educator Studio',
          color: '#0e7490',
          title: 'Batch Proof Card Grader',
          sub: 'Verify formative integrity checksums on STEM-XXXXXX Proof Cards and export RFC-4180 gradebook CSV.',
          keywords: 'educator teacher proof card grader batch csv checksum verify gradebook',
          action: () => { location.hash = '#/teach?tab=grader'; },
        },
        {
          badge: 'Educator Studio',
          color: '#0e7490',
          title: 'Custom Lab Authoring Kit',
          sub: 'Build and share safe zero-eval custom interactive labs with SVG curve previews.',
          keywords: 'educator teacher author custom lab formula builder kit pr boilerplate',
          action: () => { location.hash = '#/teach?tab=author'; },
        },
        {
          badge: 'Progress · Local',
          color: '#059669',
          title: 'Learning Passport & SVG Certificate',
          sub: 'Sync progress across devices or download your verifiable CERT-XXXXXX certificate.',
          keywords: 'passport certificate sync backup json export cert progress',
          action: () => { document.getElementById('openPassportBtn')?.click(); },
        },
      ];

      for (const tool of PLATFORM_TOOLS) {
        if (`${tool.title} ${tool.sub} ${tool.keywords}`.toLowerCase().includes(q)) {
          hits.push({
            badge: tool.badge,
            color: tool.color,
            title: tool.title,
            sub: tool.sub,
            action: tool.action,
          });
        }
      }

      for (const o of ALL_LEARNING_OBJECTIVES) {
        const hay = `${o.subjectName} ${o.chapterTitle} ${o.episodeId} ${o.objectives.join(' ')} ${o.terms.join(' ')}`.toLowerCase();
        if (hay.includes(q)) {
          hits.push({
            badge: `${o.subjectName} · Ep 0${o.episodeNumber}`,
            color: o.subjectColor,
            title: `${o.chapterTitle} — Episode 0${o.episodeNumber}`,
            sub: o.objectives[0] ?? '',
            action: () => this.onOpenChapterEpisode(o.chapterId, o.episodeIndex),
          });
        }
      }

      for (const g of ALL_GLOSSARY_TERMS) {
        if (`${g.term} ${g.def}`.toLowerCase().includes(q)) {
          const matchEp = ALL_LEARNING_OBJECTIVES.find(
            (o) => o.chapterId === g.chapterId && o.terms.some((t) => t.toLowerCase() === g.term.toLowerCase()),
          );
          hits.push({
            badge: `${g.subjectName} · Term`,
            color: g.subjectColor,
            title: g.term,
            sub: g.def,
            action: () => this.onOpenChapterEpisode(g.chapterId, matchEp?.episodeIndex ?? 0),
          });
        }
      }

      box.innerHTML = '';
      if (hits.length === 0) {
        box.innerHTML = `<div class="gs-empty">No lessons or terms match "${esc(input.value.trim())}".</div>`;
      } else {
        for (const h of hits.slice(0, 7)) {
          const btn = document.createElement('button');
          btn.className = 'gs-item';
          btn.innerHTML = `<span class="gs-badge" style="--c:${h.color}">${esc(h.badge)}</span><div class="gs-main"><strong>${esc(h.title)}</strong><span>${esc(h.sub)}</span></div><span class="gs-go">Open →</span>`;
          btn.addEventListener('click', () => {
            box.hidden = true;
            input.value = '';
            h.action();
          });
          box.appendChild(btn);
        }
      }
      box.hidden = false;
    };

    input.addEventListener('input', renderResults);
    input.addEventListener('focus', renderResults);
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target as Node) && !box.contains(e.target as Node)) {
        box.hidden = true;
      }
    });
  }

  public setChapter(chapter: ChapterModule<any>, landingControl?: LandingControlSpec): void {
    this.activeChapter = chapter;
    this.renderHomeHookAndSlider(chapter, landingControl);
    const eduRoot = document.getElementById('educatorStudioRoot');
    if (eduRoot && !this.educatorStudio) {
      this.educatorStudio = new EducatorStudioView(eduRoot);
    }
    this.updateCounts();
    this.updateNextCard();
    this.renderRailDeck();
    this.renderHomePortalSections();
    this.renderEpisodes();
    this.renderLearn();
    this.renderGlossary();
    this.educatorStudio?.setChapterId(chapter.id);
    this.renderAbout();
    this.renderSubjectsPage();
  }

  public refreshProgress(): void {
    this.renderReview();
    if (!this.activeChapter) return;
    const ch = this.activeChapter;
    document.querySelectorAll<HTMLElement>('#epGrid .ep-card').forEach((card, i) => {
      const ep = ch.episodes[i];
      if (!ep) return;
      card.classList.toggle('done', this.progress.isCompleted(ch.id, ep.id));
    });
    const eduRoot = document.getElementById('educatorStudioRoot');
    if (eduRoot && !this.educatorStudio) {
      this.educatorStudio = new EducatorStudioView(eduRoot);
    }
    this.updateCounts();
    this.updateResumeButton();
    this.updateNextCard();
    this.renderRailDeck();
    this.renderHomePortalSections();
    this.renderSubjectsPage();
  }

  private updateNextCard(): void {
    const statusEl = document.getElementById('homeNextStatus');
    const metaEl = document.getElementById('homeNextMeta');
    const titleEl = document.getElementById('homeNextTitle');
    const subEl = document.getElementById('homeNextSub');
    const startBtn = document.getElementById('startChapterBtn') as HTMLButtonElement | null;
    const cardEl = document.getElementById('homeNextCard');
    if (!titleEl || !startBtn) return;

    const tierLabel: Record<CourseTierId, string> = {
      foundations: 'Beginner',
      mechanisms: 'Intermediate',
      frontiers: 'Advanced',
      systems: 'Mastery',
    };

    const last = this.progress.getLastVisited();
    const lastCh = last ? CHAPTER_CATALOG.find((c) => c.id === last.chapterId) : undefined;
    const lastGuide = last ? CHAPTER_GUIDES[last.chapterId] : undefined;
    const lastEpIdx = last && lastGuide ? lastGuide.episodes.findIndex((e) => e.episodeId === last.episodeId) : -1;

    if (lastCh && lastEpIdx >= 0) {
      const subj = SUBJECT_MAP[lastCh.subject];
      const spec = MASTERCLASS_COURSES.find((m) => m.liveChapterId === lastCh.id);
      const levelStr = spec ? tierLabel[spec.tier] : lastCh.level;
      if (cardEl) cardEl.style.setProperty('--c', subj.color);
      if (statusEl) statusEl.textContent = 'Continue where you left off';
      if (metaEl) metaEl.textContent = `${subj.name} · ${levelStr} · Lesson ${lastEpIdx + 1} of ${lastCh.episodeCount}`;
      titleEl.textContent = lastCh.title;
      if (subEl) subEl.textContent = lastCh.subtitle;
      startBtn.textContent = `Continue Lesson ${lastEpIdx + 1} →`;
      startBtn.onclick = () => this.onOpenChapterEpisode(lastCh.id, lastEpIdx);
      return;
    }

    const ch = this.activeChapter;
    const fallbackEntry =
      (ch ? CHAPTER_CATALOG.find((c) => c.id === ch.id) : undefined) ??
      CHAPTER_CATALOG.find((c) => c.id === 'central-dogma') ??
      CHAPTER_CATALOG[0];
    if (!fallbackEntry) return;
    const subj = SUBJECT_MAP[fallbackEntry.subject];
    const spec = MASTERCLASS_COURSES.find((m) => m.liveChapterId === fallbackEntry.id);
    const levelStr = spec ? tierLabel[spec.tier] : 'Beginner';
    if (cardEl) cardEl.style.setProperty('--c', subj.color);
    if (statusEl) statusEl.textContent = 'Recommended first lesson';
    if (metaEl) metaEl.textContent = `${subj.name} · ${levelStr} · ${fallbackEntry.episodeCount} lessons · ${fallbackEntry.minutes} min`;
    titleEl.textContent = fallbackEntry.title;
    if (subEl) subEl.textContent = fallbackEntry.subtitle;
    startBtn.textContent = 'Start Lesson 1 →';
    startBtn.onclick = () => this.onOpenChapterEpisode(fallbackEntry.id, 0);
  }

  private updateResumeButton(): void {
    const btn = document.getElementById('resumeBtn') as HTMLButtonElement | null;
    if (!btn) return;
    btn.hidden = true;
  }

  private updateCounts(): void {
    const epCount = document.querySelector('[data-count="episodes"]');
    const objCount = document.querySelector('[data-count="objectives"]');
    const termCount = document.querySelector('[data-count="terms"]');
    if (epCount && this.activeChapter) epCount.textContent = String(this.activeChapter.episodes.length);
    if (objCount) objCount.textContent = String(ALL_LEARNING_OBJECTIVES.length);
    if (termCount) termCount.textContent = String(ALL_GLOSSARY_TERMS.length);

    document.querySelectorAll<HTMLElement>('[data-count="courses"]').forEach((el) => {
      el.textContent = String(CHAPTER_CATALOG.length);
    });
    document.querySelectorAll<HTMLElement>('[data-count="map"]').forEach((el) => {
      el.textContent = String(CHAPTER_CATALOG.length);
    });
    document.querySelectorAll<HTMLElement>('[data-home-all-courses]').forEach((el) => {
      el.textContent = `Browse All ${CHAPTER_CATALOG.length} →`;
    });
    document.querySelectorAll<HTMLElement>('[data-home-obj-count]').forEach((el) => {
      el.textContent = String(ALL_LEARNING_OBJECTIVES.length);
    });
    document.querySelectorAll<HTMLElement>('[data-home-term-count]').forEach((el) => {
      el.textContent = String(ALL_GLOSSARY_TERMS.length);
    });
    const heroBadge = document.getElementById('homeHeroBadge');
    if (heroBadge) heroBadge.textContent = `${CHAPTER_CATALOG.length} COURSES`;
    const heroMeta = document.getElementById('homeHeroMeta');
    if (heroMeta) {
      heroMeta.textContent = `${SUBJECTS.length} Disciplines · ${COURSE_TIERS.length} Tiers · ${TOTAL_EPISODES_COUNT} 3D Labs →`;
    }
    const searchInput = document.getElementById('globalSearch') as HTMLInputElement | null;
    if (searchInput) {
      searchInput.placeholder = `Search ${CHAPTER_CATALOG.length} courses, ${TOTAL_EPISODES_COUNT} labs and tools…`;
    }

    const totalDone = this.progress.getTotalCompletedCount();
    const pct = Math.round((totalDone / Math.max(1, TOTAL_EPISODES_COUNT)) * 100);
    const masteryText = document.getElementById('railMasteryText');
    const mobileMasteryPill = document.getElementById('mobileMasteryPill');
    const masteryFill = document.getElementById('railMasteryFill');
    const portalPill = document.getElementById('portalProgressPill');
    document.querySelectorAll<HTMLElement>('[data-home-progress]').forEach((el) => {
      el.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT}`;
    });
    document.querySelectorAll<HTMLElement>('[data-count="labs"]').forEach((el) => {
      el.textContent = String(TOTAL_EPISODES_COUNT);
    });
    if (masteryText) masteryText.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT}`;
    if (mobileMasteryPill) mobileMasteryPill.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT}`;
    if (masteryFill) masteryFill.style.width = `${pct}%`;
    if (portalPill) portalPill.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT} Completed`;
    document.querySelectorAll<HTMLElement>('[data-map-stars]').forEach((el) => {
      el.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT} lit`;
    });

    const daily = getDailySpark();
    const solved = this.progress.getSparkRecord(daily.dayKey);
    const sparkBadge = document.querySelector('[data-spark-badge]');
    const kEl = document.getElementById('homeSparkKicker');
    const tEl = document.getElementById('homeSparkTitle');
    const sEl = document.getElementById('homeSparkSub');
    const cEl = document.getElementById('homeSparkCta');
    if (sparkBadge) sparkBadge.textContent = solved ? '✓' : '60s';
    if (kEl) kEl.textContent = `Daily Spark #${daily.number} · ${SUBJECT_MAP[daily.spec.subject].name}`;
    if (tEl) tEl.textContent = daily.spec.title;
    if (sEl) sEl.textContent = daily.spec.mystery;
    if (cEl) cEl.textContent = solved ? `Solved (${solved.attempts} ${solved.attempts === 1 ? 'try' : 'tries'}) · Share →` : 'Play 60s Challenge →';

    const bugsCaught = this.progress.getDebugAiSolvedCount();
    const totalBugs = DEBUG_AI_CASES.length;
    const daBadge = document.querySelector('[data-debug-ai-badge]');
    const daCta = document.getElementById('homeDebugAiCta');
    if (daBadge) daBadge.textContent = `${bugsCaught}/${totalBugs}`;
    if (daCta) daCta.textContent = bugsCaught > 0 ? `Debug AI (${bugsCaught}/${totalBugs} caught) →` : `Catch AI Bugs (0/${totalBugs}) →`;
  }

  private current(): Route {
    const raw = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] as Route;
    return ROUTES.includes(raw) ? raw : 'home';
  }

  public route(): void {
    const raw = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
    if (raw === 'map') {
      this.onEnterMap?.();
      return;
    }
    if (raw === 'spark') {
      this.onEnterSpark?.();
      return;
    }
    if (raw === 'debug-ai') {
      this.onEnterDebugAi?.();
      return;
    }
    // Lab addresses are opened by the app itself. Showing home here as well would load a second scene.
    if (raw === 'chapter' || raw === 'chapters') return;
    if (!raw || raw === 'home') {
      this.showHomeView();
      this.onEnterHome?.();
      return;
    }
    const r = this.current();
    if (r === 'tools') {
      const q = location.hash.split('?')[1];
      const tool = new URLSearchParams(q ?? '').get('tool') as
        | 'power'
        | 'volcano'
        | 'km'
        | 'auroc'
        | 'leakage'
        | 'bioinfo'
        | 'guide'
        | null;
      if (tool && ['power', 'volcano', 'km', 'auroc', 'leakage', 'bioinfo', 'guide'].includes(tool)) {
        this.calculatorsView?.setTool(tool);
      }
    } else if (r === 'diagnostic') {
      this.diagnosticView?.syncFromHash();
    } else if (r === 'teach') {
      this.educatorStudio?.syncFromHash();
    }
    document.querySelectorAll<HTMLElement>('#panel .page').forEach((p) => {
      p.classList.toggle('active', p.dataset.page === r);
    });
    let color = '#0f202e';
    document.querySelectorAll<HTMLElement>('#rail .tile').forEach((t) => {
      const on = t.dataset.route === r;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
      if (on && t.style.getPropertyValue('--tc')) color = t.style.getPropertyValue('--tc');
    });
    this.panel.style.setProperty('--pc', color);
    this.panel.classList.toggle('is-home', r === 'home');
    this.panel.scrollTop = 0;
  }

  public showHomeView(): void {
    document.querySelectorAll<HTMLElement>('#panel .page').forEach((p) => {
      p.classList.toggle('active', p.dataset.page === 'home');
    });
    document.querySelectorAll<HTMLElement>('#rail .tile').forEach((t) => {
      const on = t.dataset.route === 'home';
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    this.panel.style.setProperty('--pc', '#0e7490');
    this.panel.classList.add('is-home');
    this.panel.scrollTop = 0;
    this.renderReview();
  }

  private renderReview(): void {
    const root = document.getElementById('homeReview');
    if (root) renderHomeReview(root, this.progress, this.onOpenChapterEpisode);
  }

  public showReferenceView(view: Exclude<Route, 'home'>): void {
    if (view === 'tools') void import('../styles/calculators.css');
    else if (view === 'diagnostic') void import('../styles/diagnostic.css');
    else if (view === 'teach') void import('../styles/educatorStudio.css');

    document.querySelectorAll<HTMLElement>('#panel .page').forEach((p) => {
      p.classList.toggle('active', p.dataset.page === view);
    });
    let color = '#0f202e';
    document.querySelectorAll<HTMLElement>('#rail .tile').forEach((t) => {
      const on = t.dataset.route === view;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
      if (on && t.style.getPropertyValue('--tc')) color = t.style.getPropertyValue('--tc');
    });
    this.panel.style.setProperty('--pc', color);
    this.panel.classList.remove('is-home');
    this.panel.scrollTop = 0;
  }

  public goHome(): void {
    if (location.hash !== '#/home') location.hash = '#/home';
    else this.onEnterHome?.();
  }

  private renderSubjectsPage(): void {
    const filters = document.getElementById('subjFilters')!;
    const grid = document.getElementById('subjGrid')!;
    const pathways = document.getElementById('pathwayGrid')!;
    filters.innerHTML = '';
    grid.innerHTML = '';
    pathways.innerHTML = '';

    const mkChip = (id: string, label: string, count: number, color?: string) => {
      const c = document.createElement('button');
      c.className = 'chip-filter' + (id === 'all' ? ' on' : '');
      c.setAttribute('role', 'tab');
      c.innerHTML = `${color ? `<i style="background:${color}"></i>` : ''}${esc(label)} <b>${count}</b>`;
      c.addEventListener('click', () => {
        filters.querySelectorAll('.chip-filter').forEach((x) => x.classList.toggle('on', x === c));
        grid.querySelectorAll<HTMLElement>('.ep-card').forEach((card) => {
          card.hidden = id !== 'all' && card.dataset.subj !== id;
        });
      });
      filters.appendChild(c);
    };

    mkChip('all', 'All', CHAPTER_CATALOG.length);
    for (const s of SUBJECTS) {
      const cnt = CHAPTER_CATALOG.filter((c) => c.subject === s.id).length;
      mkChip(s.id, s.name, cnt, s.color);
    }

    const progressEl = document.getElementById('subjProgress');
    if (progressEl) {
      const totalDone = this.progress.getTotalCompletedCount();
      progressEl.textContent = `${totalDone} / ${TOTAL_EPISODES_COUNT} episodes completed`;
    }

    const exportBtn = document.getElementById('exportCsvBtn');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const lines = ['Subject,Chapter,Episode,Completed,FirstTryScore'];
        for (const obj of ALL_LEARNING_OBJECTIVES) {
          const done = this.progress.isCompleted(obj.chapterId, obj.episodeId) ? 'Yes' : 'No';
          const score = this.progress.getQuizScore(obj.chapterId, obj.episodeId);
          const scoreStr = score ? `${score.firstTry}/${score.total}` : '-';
          lines.push(`"${obj.subjectName}","${obj.chapterTitle}","Ep 0${obj.episodeNumber}",${done},${scoreStr}`);
        }
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'stem-visual-atlas-progress.csv';
        a.click();
        URL.revokeObjectURL(a.href);
      };
    }

    for (const entry of CHAPTER_CATALOG) grid.appendChild(this.buildCourseCard(entry));
    for (const pw of CROSS_SUBJECT_PATHWAYS) pathways.appendChild(this.buildPathwayCard(pw));
  }

  private buildCourseCard(entry: (typeof CHAPTER_CATALOG)[number]): HTMLElement {
    const subj = SUBJECT_MAP[entry.subject];
    const isLive = entry.status === 'live';
    const guide = CHAPTER_GUIDES[entry.id];
    const epIds = guide?.episodes.map((e) => e.episodeId) ?? [];
    const doneCount = isLive ? this.progress.getChapterCompletedCount(entry.id, epIds) : 0;
    const pct = Math.round((doneCount / Math.max(1, entry.episodeCount)) * 100);

    const hook = CHAPTER_HOOKS[entry.id];
    const card = document.createElement('article');
    card.className = 'ep-card' + (isLive ? '' : ' is-planned');
    card.dataset.subj = entry.subject;
    card.style.setProperty('--c', subj.color);
    card.innerHTML = `
      <div class="ep-card-head">
        <span class="ep-tab">${esc(subj.name)} · ${isLive ? `${entry.minutes} min` : esc(entry.phaseLabel ?? 'Planned')}</span>
        <span class="ep-level">${esc(entry.level)}</span>
      </div>
      <div class="ep-art">${artHtml(entry.artPreview)}</div>
      <div class="ep-body">
        <h3>${esc(entry.title)}</h3>
        ${hook ? `<div class="ep-hook-line">${esc(hook.headline)}</div>` : ''}
        <p>${esc(entry.subtitle)}</p>
        <div class="ep-tags">${entry.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </div>
      <div class="ep-prog-row">
        <div class="ep-prog-bar"><div style="width:${pct}%"></div></div>
        <span>${doneCount}/${entry.episodeCount} lessons</span>
      </div>
      ${
        isLive
          ? `<div class="ep-card-actions"><button class="ep-open">Start Lesson 01 →</button><button type="button" class="ep-sandbox">Sandbox</button><button type="button" class="ep-debug-btn">Debug AI</button><a class="ep-browse" href="#/episodes">Syllabus (${entry.episodeCount})</a></div>`
          : `<span class="ep-soon">Planned in roadmap (${esc(entry.phaseLabel ?? 'Upcoming')})</span>`
      }
    `;
    if (isLive) {
      card.querySelector('.ep-open')!.addEventListener('click', () => this.onOpenChapterEpisode(entry.id, 0));
      card.querySelector('.ep-sandbox')?.addEventListener('click', () => this.onOpenSandbox?.(entry.id));
      card.querySelector('.ep-debug-btn')?.addEventListener('click', () => this.onOpenDebugAiChapter?.(entry.id));
      card.querySelector('.ep-browse')!.addEventListener('click', (e) => {
        e.preventDefault();
        if (this.onBrowseChapter) this.onBrowseChapter(entry.id);
        else location.hash = '#/episodes';
      });
    }
    return card;
  }

  private buildPathwayCard(pw: (typeof CROSS_SUBJECT_PATHWAYS)[number]): HTMLElement {
    const box = document.createElement('div');
    box.className = 'pathway-card';
    box.innerHTML = `
      <h4>${esc(pw.title)}</h4>
      <p>${esc(pw.summary)}</p>
      <ol>${pw.steps
        .map((st) => {
          const subj = SUBJECT_MAP[st.subject];
          const ch = CHAPTER_CATALOG.find((c) => c.id === st.chapterId);
          return `<li><button type="button" class="pw-step" data-ch="${esc(st.chapterId)}"><span class="pw-tag" style="--c:${subj.color}">${esc(subj.name)}</span><div><strong>${esc(ch?.title ?? st.chapterId)}</strong><span>${esc(st.note)}</span></div><span class="pw-go">Open →</span></button></li>`;
        })
        .join('')}</ol>
    `;
    box.querySelectorAll<HTMLButtonElement>('.pw-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chId = btn.dataset.ch;
        if (chId) this.onOpenChapterEpisode(chId, 0);
      });
    });
    return box;
  }

  private renderHomePortalSections(): void {
    const pathsGrid = document.getElementById('homeSubjectPaths');
    if (pathsGrid) {
      const levelNames: Record<CourseTierId, string> = {
        foundations: 'Beginner',
        mechanisms: 'Intermediate',
        frontiers: 'Advanced',
        systems: 'Mastery',
      };
      pathsGrid.innerHTML = '';

      for (const subj of SUBJECTS) {
        const tracks = getCoursesBySubject(subj.id);
        const liveTracks = tracks.filter((t) => t.liveChapterId);
        let subjDone = 0;
        let subjTotal = 0;
        let firstUnfinished: { chapterId: string; epIdx: number } | null = null;

        const waveLabel = (tier: CourseTierId) =>
          tier === 'mechanisms' ? 'Wave 2' : tier === 'frontiers' ? 'Wave 3' : tier === 'systems' ? 'Wave 4' : 'Wave 1';

        const rowsHtml = tracks
          .map((track, idx) => {
            if (!track.liveChapterId) {
              return `
                <div class="sp-row is-planned" aria-disabled="true">
                  <span class="sp-step">${idx + 1}</span>
                  <span class="sp-main">
                    <span class="sp-title">${esc(track.title)}</span>
                    <span class="sp-level">${esc(levelNames[track.tier])} · Planned · ${track.minutes}m</span>
                  </span>
                  <span class="sp-status sp-soon">${waveLabel(track.tier)}</span>
                </div>
              `;
            }
            const chId = track.liveChapterId;
            const entry = CHAPTER_CATALOG.find((c) => c.id === chId);
            const guide = CHAPTER_GUIDES[chId];
            const epIds = guide?.episodes.map((e) => e.episodeId) ?? [];
            const done = this.progress.getChapterCompletedCount(chId, epIds);
            const total = entry?.episodeCount ?? epIds.length;
            subjDone += done;
            subjTotal += total;
            if (!firstUnfinished && done < total) {
              const nextEpIdx = Math.max(
                0,
                epIds.findIndex((id) => !this.progress.isCompleted(chId, id)),
              );
              firstUnfinished = { chapterId: chId, epIdx: nextEpIdx };
            }
            const isComplete = total > 0 && done >= total;
            return `
              <button type="button" class="sp-row${isComplete ? ' is-done' : ''}" data-ch="${esc(chId)}">
                <span class="sp-step">${isComplete ? '✓' : idx + 1}</span>
                <span class="sp-main">
                  <span class="sp-title">${esc(track.title)}</span>
                  <span class="sp-level">${esc(levelNames[track.tier])} · ${total} labs · ${track.minutes}m</span>
                </span>
                <span class="sp-status">${done > 0 ? `${done}/${total}` : 'Start →'}</span>
              </button>
            `;
          })
          .join('');

        const pct = Math.round((subjDone / Math.max(1, subjTotal)) * 100);
        const startTarget = firstUnfinished ?? { chapterId: liveTracks[0]?.liveChapterId ?? 'central-dogma', epIdx: 0 };
        const card = document.createElement('article');
        card.className = 'subject-path-card';
        card.style.setProperty('--c', subj.color);
        card.innerHTML = `
          <div class="sp-head">
            <div class="sp-head-left">
              <span class="sp-dot" style="background:${subj.color}" aria-hidden="true"></span>
              <h3>${esc(subj.name)}</h3>
            </div>
            <span class="sp-prog-txt">${subjDone}/${subjTotal} labs</span>
          </div>
          <div class="sp-prog-bar" aria-hidden="true"><div style="width:${pct}%"></div></div>
          <div class="sp-list">${rowsHtml}</div>
          <div class="sp-foot">
            <button type="button" class="sp-cta">${subjDone > 0 ? `Continue ${esc(subj.name)} →` : `Start ${esc(subj.name)} →`}</button>
          </div>
        `;

        card.querySelectorAll<HTMLButtonElement>('.sp-row').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chId = btn.dataset.ch;
            if (chId) this.onOpenChapterEpisode(chId, 0);
          });
        });
        card.querySelector<HTMLButtonElement>('.sp-cta')?.addEventListener('click', () => {
          this.onOpenChapterEpisode(startTarget.chapterId, startTarget.epIdx);
        });

        pathsGrid.appendChild(card);
      }
    }
  }

  private renderEpisodes(): void {
    const filters = document.getElementById('epFilters')!;
    const grid = document.getElementById('epGrid')!;
    filters.innerHTML = '';
    grid.innerHTML = '';
    if (!this.activeChapter) return;
    const ch = this.activeChapter;
    const subj = SUBJECT_MAP[ch.subject];

    document.getElementById('epChapterKicker')!.textContent = `${subj.name} · Watch · Try · Check`;
    document.getElementById('epChapterTitle')!.textContent = `${ch.title} — Episodes`;
    document.getElementById('epChapterSub')!.textContent = ch.subtitle;

    const mkChip = (id: string, label: string, count: number, color?: string) => {
      const c = document.createElement('button');
      c.className = 'chip-filter' + (id === 'all' ? ' on' : '');
      c.setAttribute('role', 'tab');
      c.innerHTML = `${color ? `<i style="background:${color}"></i>` : ''}${esc(label)} <b>${count}</b>`;
      c.addEventListener('click', () => {
        filters.querySelectorAll('.chip-filter').forEach((x) => x.classList.toggle('on', x === c));
        grid.querySelectorAll<HTMLElement>('.ep-card').forEach((card) => {
          card.hidden = id !== 'all' && card.dataset.pl !== id;
        });
      });
      filters.appendChild(c);
    };

    mkChip('all', 'All', ch.episodes.length);
    for (const pl of ch.playlists) mkChip(pl.id, pl.title, pl.episodeIds.length, pl.color);

    ch.episodes.forEach((ep, idx) => {
      const pl = ch.playlists.find((p) => p.id === ep.playlistId)!;
      const guide = ch.guide.episodes.find((g) => g.episodeId === ep.id);
      const isDone = this.progress.isCompleted(ch.id, ep.id);
      const card = document.createElement('article');
      card.className = 'ep-card' + (isDone ? ' done' : '');
      card.dataset.pl = ep.playlistId;
      card.style.setProperty('--c', pl.color);
      card.innerHTML = `
        <span class="ep-tab">${esc(pl.code)} · ${guide?.minutes ?? 6} min</span>
        <div class="ep-art">${artHtml(ep.artCode ?? '')}</div>
        <div class="ep-body">
          <span class="ep-num">Episode 0${ep.number}<span class="done-badge"> · ✓ Completed</span></span>
          <h3>${esc(ep.title)}</h3>
          <p>${esc(ep.subtitle)}</p>
          <div class="ep-tags"><span>Guided 3D</span><span>Hands-on step</span><span>Self-check</span></div>
        </div>
        <button class="ep-open">Open episode →</button>
      `;
      card.querySelector('.ep-open')!.addEventListener('click', () => this.onOpenChapterEpisode(ch.id, idx));
      grid.appendChild(card);
    });
  }

  private renderLearn(): void {
    const filters = document.getElementById('learnFilters')!;
    const list = document.getElementById('rsObjectives')!;
    filters.innerHTML = '';
    list.innerHTML = '';

    let activeSubj = 'all';
    const applyFilter = () => {
      list.querySelectorAll<HTMLElement>('.obj-row').forEach((row) => {
        row.hidden = activeSubj !== 'all' && row.dataset.subj !== activeSubj;
      });
    };

    const mkChip = (id: string, label: string, count: number, color?: string) => {
      const c = document.createElement('button');
      c.className = 'chip-filter' + (id === 'all' ? ' on' : '');
      c.setAttribute('role', 'tab');
      c.innerHTML = `${color ? `<i style="background:${color}"></i>` : ''}${esc(label)} <b>${count}</b>`;
      c.addEventListener('click', () => {
        activeSubj = id;
        filters.querySelectorAll('.chip-filter').forEach((x) => x.classList.toggle('on', x === c));
        applyFilter();
      });
      filters.appendChild(c);
    };

    mkChip('all', 'All', ALL_LEARNING_OBJECTIVES.length);
    for (const s of SUBJECTS) {
      const cnt = ALL_LEARNING_OBJECTIVES.filter((o) => o.subject === s.id).length;
      mkChip(s.id, s.name, cnt, s.color);
    }

    for (const g of ALL_LEARNING_OBJECTIVES) {
      const ch = CHAPTER_CATALOG.find((c) => c.id === g.chapterId);
      const row = document.createElement('div');
      row.className = 'obj-row';
      row.dataset.subj = g.subject;
      row.style.setProperty('--c', g.subjectColor);
      row.innerHTML = `
        <div class="obj-head">
          <span class="obj-num">0${g.episodeNumber}</span>
          <span class="obj-subj">${esc(g.subjectName)}</span>
          <h3>${esc(g.chapterTitle)} · Ep 0${g.episodeNumber}</h3>
          <span class="obj-time">${g.minutes} min</span>
          <button class="link">Open episode →</button>
        </div>
        <ul>${g.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
        <p class="obj-terms"><span>Key terms</span>${g.terms.map(esc).join(' · ')}</p>
      `;
      row.querySelector('button')!.addEventListener('click', () => {
        if (ch) this.onOpenChapterEpisode(ch.id, g.episodeIndex);
      });
      list.appendChild(row);
    }

    const printLearnBtn = document.getElementById('printLearnBtn');
    if (printLearnBtn) printLearnBtn.onclick = () => window.print();
  }

  private renderGlossary(): void {
    const filters = document.getElementById('glossFilters')!;
    const dl = document.getElementById('rsGlossary')!;
    const empty = document.getElementById('glossEmpty')!;
    const search = document.getElementById('glossSearch') as HTMLInputElement;
    filters.innerHTML = '';
    dl.innerHTML = '';

    let activeSubj = 'all';
    const applyFilter = () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      dl.querySelectorAll<HTMLElement>('.gloss-item').forEach((it) => {
        const subjMatch = activeSubj === 'all' || it.dataset.subj === activeSubj;
        const textMatch = !q || it.dataset.q!.includes(q);
        const hit = subjMatch && textMatch;
        it.hidden = !hit;
        if (hit) shown++;
      });
      empty.hidden = shown > 0;
    };

    const mkChip = (id: string, label: string, count: number, color?: string) => {
      const c = document.createElement('button');
      c.className = 'chip-filter' + (id === 'all' ? ' on' : '');
      c.setAttribute('role', 'tab');
      c.innerHTML = `${color ? `<i style="background:${color}"></i>` : ''}${esc(label)} <b>${count}</b>`;
      c.addEventListener('click', () => {
        activeSubj = id;
        filters.querySelectorAll('.chip-filter').forEach((x) => x.classList.toggle('on', x === c));
        applyFilter();
      });
      filters.appendChild(c);
    };

    mkChip('all', 'All', ALL_GLOSSARY_TERMS.length);
    for (const s of SUBJECTS) {
      const cnt = ALL_GLOSSARY_TERMS.filter((t) => t.subject === s.id).length;
      mkChip(s.id, s.name, cnt, s.color);
    }

    for (const g of ALL_GLOSSARY_TERMS) {
      const matchEp = ALL_LEARNING_OBJECTIVES.find(
        (o) =>
          o.chapterId === g.chapterId &&
          o.terms.some((t) => t.toLowerCase() === g.term.toLowerCase()),
      );
      const epIdx = matchEp?.episodeIndex ?? 0;
      const epNum = matchEp?.episodeNumber ?? 1;
      const item = document.createElement('div');
      item.className = 'gloss-item';
      item.dataset.subj = g.subject;
      item.dataset.q = `${g.term} ${g.def} ${g.subjectName} ${g.chapterTitle}`.toLowerCase();
      item.innerHTML = `<div class="gloss-top"><dt>${esc(g.term)}</dt><span class="gloss-subj" style="--c:${g.subjectColor}">${esc(g.subjectName)}</span></div><dd>${esc(g.def)}</dd><button class="gloss-jump" style="--c:${g.subjectColor}">See in Ep 0${epNum} →</button>`;
      item.querySelector('.gloss-jump')!.addEventListener('click', () => {
        this.onOpenChapterEpisode(g.chapterId, epIdx);
      });
      dl.appendChild(item);
    }

    search.oninput = applyFilter;
  }

  private renderAbout(): void {
    const facts = document.getElementById('rsFacts')!;
    const simp = document.getElementById('rsSimplify')!;
    if (!this.activeChapter) return;

    let aboutSelected = 'all';
    const existingPicker = document.getElementById('aboutChapterPicker');
    const picker = existingPicker ?? document.createElement('div');
    picker.id = 'aboutChapterPicker';
    picker.className = 'teach-ch-picker';
    if (!existingPicker) {
      facts.parentElement?.insertBefore(picker, facts);
    }

    const renderAboutBody = () => {
      facts.innerHTML = '';
      simp.innerHTML = '';

      if (aboutSelected === 'all') {
        const totalMin = CHAPTER_CATALOG.reduce((s, c) => s + c.minutes, 0);
        const rows = [
          { k: 'Scope', v: `${CHAPTER_CATALOG.length} interactive 3D chapters (${TOTAL_EPISODES_COUNT} labs) across ${SUBJECTS.length} disciplines × 4 mastery tiers.` },
          { k: 'Total runtime', v: `~${totalMin} minutes (~${Math.round(totalMin / 60)} hours) of self-paced active learning.` },
          { k: 'Audience', v: 'High school, AP/IB, JEE/NEET, pre-med, and introductory university STEM learners.' },
          { k: 'Privacy & Architecture', v: '100% client-side, zero user accounts, zero tracking cookies, offline-capable local mastery.' },
          { k: 'Public API & Agents', v: 'OpenAPI 3.1 (/openapi.json), JSON catalog (/api/catalog.json), Markdown negotiation, and /llms.txt.' },
        ];
        for (const f of rows) {
          const d = document.createElement('div');
          d.className = 'fact';
          d.innerHTML = `<dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd>`;
          facts.appendChild(d);
        }
        for (const chEntry of CHAPTER_CATALOG) {
          const g = CHAPTER_GUIDES[chEntry.id];
          if (!g) continue;
          for (const s of g.simplifications) {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${esc(chEntry.title)}:</strong> ${esc(s)}`;
            simp.appendChild(li);
          }
        }
      } else {
        const g = CHAPTER_GUIDES[aboutSelected];
        if (!g) return;
        const rows = [
          { k: 'Audience', v: g.audience },
          { k: 'Total time', v: `About ${g.totalMinutes} minutes. Each episode stands on its own.` },
          { k: 'Prerequisites', v: g.prerequisites },
          { k: 'Standards', v: g.standards },
          { k: 'Requirements', v: g.requirements },
        ];
        for (const f of rows) {
          const d = document.createElement('div');
          d.className = 'fact';
          d.innerHTML = `<dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd>`;
          facts.appendChild(d);
        }
        for (const s of g.simplifications) {
          const li = document.createElement('li');
          li.textContent = s;
          simp.appendChild(li);
        }
      }
    };

    picker.innerHTML = `
      <label for="aboutChSelect">Inspect Chapter Scope &amp; Simplifications</label>
      <select id="aboutChSelect">
        <option value="all">Platform Overview &amp; All ${CHAPTER_CATALOG.length} Chapters</option>
        ${CHAPTER_CATALOG.map((c) => `<option value="${esc(c.id)}">${esc(SUBJECT_MAP[c.subject].name)} · ${esc(c.title)}</option>`).join('')}
      </select>
    `;
    const aboutSel = picker.querySelector<HTMLSelectElement>('#aboutChSelect')!;
    aboutSel.onchange = () => {
      aboutSelected = aboutSel.value;
      renderAboutBody();
    };
    renderAboutBody();
  }
}

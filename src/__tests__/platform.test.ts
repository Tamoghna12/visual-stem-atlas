import { beforeEach, describe, expect, it } from 'vitest';
import {
  AssignmentSession,
  buildProofCard,
  decodeAssignment,
  encodeAssignment,
  formatProofCardText,
  verifyProofCardText,
} from '../core/assignment';
import { createDirectorHelpers, shuffleOptions, type DirectorHudBridge } from '../core/director';
import { ProgressTracker } from '../core/progress';
import { NarrationController } from '../core/narrator';
import { parseRoute, serializeRoute } from '../core/router';
import { CancelledError, SheetRunner } from '../core/runner';
import { computeNextReview, getDueReviews } from '../core/spacedReview';
import {
  COURSE_TIERS,
  MASTERCLASS_COURSES,
  getCoursesBySubject,
  getCoursesByTier,
} from '../registry/courseTiers';
import {
  ATLAS_CLUSTERS,
  CONSTELLATION_CLUSTERS,
  CONSTELLATION_EDGES,
  CONSTELLATION_NODES,
} from '../map/constellationData';
import {
  DAILY_SPARKS,
  buildEmbedSnippet,
  buildSparkShareText,
  evaluateSparkAttempt,
  getDailySpark,
  getDayKey,
} from '../spark/dailySparkData';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import {
  ALL_GLOSSARY_TERMS,
  ALL_LEARNING_OBJECTIVES,
  CHAPTER_GUIDES,
  TOTAL_EPISODES_COUNT,
} from '../registry/curriculumIndex';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { CHAPTER_HOOKS, EPISODE_HOOKS } from '../registry/hooks';
import { CHAPTER_CATALOG, CROSS_SUBJECT_PATHWAYS, SUBJECTS } from '../registry/subjects';
import { CHAPTER_EPISODE_MANIFEST, VALID_API_PATHS, VALID_STATIC_PATHS } from '../registry/routeManifest';

// Minimal in-memory localStorage mock for Node test environment
const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStore.set(k, v);
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
    clear: () => {
      memStore.clear();
    },
  },
  configurable: true,
});

describe('Platform Curriculum & Registry Integrity', () => {
  it('covers all 8 STEM subjects with live chapters and hooks', () => {
    expect(SUBJECTS).toHaveLength(8);
    expect(CHAPTER_CATALOG).toHaveLength(27);
    for (const ch of CHAPTER_CATALOG) {
      expect(ch.status).toBe('live');
      expect(typeof ch.load).toBe('function');
      expect(CHAPTER_GUIDES[ch.id]).toBeDefined();
      expect(CHAPTER_HOOKS[ch.id]).toBeDefined();
      expect(CHAPTER_GUIDES[ch.id].episodes).toHaveLength(ch.episodeCount);
    }
  });

  it('registers equations and real-world hooks for every single episode across all chapters', () => {
    expect(ALL_LEARNING_OBJECTIVES).toHaveLength(TOTAL_EPISODES_COUNT);
    expect(TOTAL_EPISODES_COUNT).toBe(110);
    for (const obj of ALL_LEARNING_OBJECTIVES) {
      const key = `${obj.chapterId}/${obj.episodeId}`;
      expect(EPISODE_EQUATIONS[key], `Missing equation for ${key}`).toBeDefined();
      expect(EPISODE_EQUATIONS[key].formula.length).toBeGreaterThan(3);
      expect(EPISODE_HOOKS[key], `Missing hook for ${key}`).toBeDefined();
      expect(EPISODE_HOOKS[key].headline.length).toBeGreaterThan(8);
    }
  });

  it('aggregates cross-subject glossary terms cleanly', () => {
    expect(ALL_GLOSSARY_TERMS.length).toBeGreaterThanOrEqual(40);
    const subjectsPresent = new Set(ALL_GLOSSARY_TERMS.map((t) => t.subject));
    expect(subjectsPresent.size).toBe(8);
  });
});

describe('ProgressTracker', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('persists completed episodes, lastVisited, and quiz accuracy scores', () => {
    const tracker = new ProgressTracker();
    expect(tracker.getTotalCompletedCount()).toBe(0);

    tracker.markCompleted('waves-optics', 'superposition');
    tracker.recordQuizScore('waves-optics', 'superposition', 2, 2);

    const reloaded = new ProgressTracker();
    expect(reloaded.isCompleted('waves-optics', 'superposition')).toBe(true);
    expect(reloaded.getTotalCompletedCount()).toBe(1);
    expect(reloaded.getLastVisited()).toEqual({
      chapterId: 'waves-optics',
      episodeId: 'superposition',
    });
    expect(reloaded.getQuizScore('waves-optics', 'superposition')).toEqual({
      firstTry: 2,
      total: 2,
    });
  });
});

describe('SheetRunner', () => {
  it('invalidates stale tokens, defaults autoplay off, preserves autoplay preference, and supports pause/resume', () => {
    const runner = new SheetRunner();
    const events: boolean[] = [];
    runner.onAutoplayChange = (on) => events.push(on);

    expect(runner.autoplay).toBe(false);
    expect(runner.toggleAutoplay()).toBe(true);
    expect(events).toEqual([true]);

    const t1 = runner.nextToken();
    expect(runner.isStale(t1)).toBe(false);
    expect(runner.autoplay).toBe(true);

    runner.togglePause();
    expect(runner.paused).toBe(true);

    const t2 = runner.nextToken();
    expect(runner.isStale(t1)).toBe(true);
    expect(runner.isStale(t2)).toBe(false);
    expect(runner.paused).toBe(false);
    expect(runner.autoplay).toBe(true);

    runner.setAutoplay(false);
    expect(runner.autoplay).toBe(false);
    expect(events).toEqual([true, false]);
  });
});

describe('Tree of Science Constellation', () => {
  it('maps all 27 clusters and 110 constellation nodes 1-to-1 with real curriculum episodes', () => {
    expect(CONSTELLATION_CLUSTERS).toHaveLength(8);
    expect(ATLAS_CLUSTERS).toHaveLength(27);
    expect(CONSTELLATION_NODES).toHaveLength(110);

    const epIds = new Set(ALL_LEARNING_OBJECTIVES.map((o) => `${o.chapterId}/${o.episodeId}`));
    const nodeIds = new Set(CONSTELLATION_NODES.map((n) => n.id));
    expect(nodeIds.size).toBe(110);
    for (const id of nodeIds) {
      expect(epIds.has(id), `Node ${id} does not match any curriculum episode`).toBe(true);
    }
  });

  it('connects only valid nodes and explains every cross-subject causal bridge', () => {
    const nodeIds = new Set(CONSTELLATION_NODES.map((n) => n.id));
    const bridges = CONSTELLATION_EDGES.filter((e) => e.kind === 'bridge');
    expect(bridges.length).toBeGreaterThanOrEqual(8);

    for (const edge of CONSTELLATION_EDGES) {
      expect(nodeIds.has(edge.from), `Invalid edge.from: ${edge.from}`).toBe(true);
      expect(nodeIds.has(edge.to), `Invalid edge.to: ${edge.to}`).toBe(true);
      if (edge.kind === 'bridge') {
        expect(edge.title && edge.title.length > 4).toBe(true);
        expect(edge.explanation && edge.explanation.length > 20).toBe(true);
      }
    }
  });
});

describe('Phase C: Daily Spark & Embed Utilities', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('defines at least 10 valid daily sparks covering all 8 subjects', () => {
    expect(DAILY_SPARKS.length).toBeGreaterThanOrEqual(10);
    const chapterIds = new Set(CHAPTER_CATALOG.map((c) => c.id));
    const subjects = new Set(DAILY_SPARKS.map((s) => s.subject));
    expect(subjects.size).toBe(8);

    const ids = new Set<string>();
    for (const spark of DAILY_SPARKS) {
      expect(ids.has(spark.id)).toBe(false);
      ids.add(spark.id);
      expect(chapterIds.has(spark.chapterId), `Invalid chapterId: ${spark.chapterId}`).toBe(true);
      expect(spark.targetValue).toBeGreaterThanOrEqual(spark.min);
      expect(spark.targetValue).toBeLessThanOrEqual(spark.max);
    }
  });

  it('deterministically picks and rotates the daily spark across UTC days', () => {
    const d1 = new Date(Date.UTC(2026, 0, 1, 12, 0));
    const d1Late = new Date(Date.UTC(2026, 0, 1, 23, 59));
    const d2 = new Date(Date.UTC(2026, 0, 2, 0, 1));

    const s1 = getDailySpark(d1);
    const s1Late = getDailySpark(d1Late);
    const s2 = getDailySpark(d2);

    expect(s1.number).toBe(1);
    expect(s1.dayKey).toBe('2026-01-01');
    expect(s1Late).toEqual(s1);
    expect(s2.number).toBe(2);
    expect(s2.dayKey).toBe('2026-01-02');
    expect(s2.spec.id).not.toBe(s1.spec.id);
  });

  it('evaluates spark attempts accurately as low, high, or correct', () => {
    const spark = DAILY_SPARKS[0]; // target 180, tolerance 10
    expect(evaluateSparkAttempt(spark, spark.targetValue)).toBe('correct');
    expect(evaluateSparkAttempt(spark, spark.targetValue - spark.tolerance)).toBe('correct');
    expect(evaluateSparkAttempt(spark, spark.targetValue - spark.tolerance - 1)).toBe('low');

    const melting = DAILY_SPARKS[1]; // target 95, tolerance 3
    expect(evaluateSparkAttempt(melting, 95)).toBe('correct');
    expect(evaluateSparkAttempt(melting, 90)).toBe('low');
    expect(evaluateSparkAttempt(melting, 99)).toBe('high');
  });

  it('builds share text and iframe embed snippets cleanly', () => {
    const spark = DAILY_SPARKS[0];
    const share1 = buildSparkShareText(42, spark, 1, 'https://example.org/#/spark');
    expect(share1).toContain('Spark #42');
    expect(share1).toContain('1 try');
    expect(share1).toContain('https://example.org/#/spark');

    const share3 = buildSparkShareText(42, spark, 3, 'https://example.org/#/spark');
    expect(share3).toContain('3 tries');

    const snippet = buildEmbedSnippet('https://example.org', '/', 'waves-optics');
    expect(snippet).toContain('<iframe');
    expect(snippet).toContain('?embed=1&model=waves-optics');
    expect(snippet).toContain('allowfullscreen');
  });

  it('tracks Daily Spark completions and consecutive-day streaks', () => {
    const tracker = new ProgressTracker();
    const today = new Date();
    const todayKey = getDayKey(today);
    const yesterday = new Date(today.getTime() - 86_400_000);
    const twoDaysAgo = new Date(today.getTime() - 2 * 86_400_000);

    expect(tracker.getSparkStreak(todayKey)).toBe(0);

    tracker.recordSparkSolved(getDayKey(twoDaysAgo), 2);
    tracker.recordSparkSolved(getDayKey(yesterday), 1);
    expect(tracker.getSparkStreak(todayKey)).toBe(2);

    tracker.recordSparkSolved(todayKey, 3);

    const reloaded = new ProgressTracker();
    expect(reloaded.getSparkRecord(todayKey)?.attempts).toBe(3);
    expect(reloaded.getSparkRecord(getDayKey(yesterday))?.attempts).toBe(1);
    expect(reloaded.getSparkStreak(todayKey)).toBe(3);
  });
});

describe('Phase D: Multi-Tier Masterclass Courses & Narration', () => {
  it('defines Foundations, Mechanisms, and Frontiers tiers for all 8 subjects', () => {
    expect(COURSE_TIERS).toHaveLength(4);
    expect(MASTERCLASS_COURSES).toHaveLength(32);
    const liveIds = new Set(CHAPTER_CATALOG.map((c) => c.id));

    for (const subj of SUBJECTS) {
      const tracks = getCoursesBySubject(subj.id);
      expect(tracks.length).toBeGreaterThanOrEqual(3);
      const tiers = new Set(tracks.map((t) => t.tier));
      expect(tiers.has('foundations')).toBe(true);
      expect(tiers.has('mechanisms')).toBe(true);
      expect(tiers.has('frontiers')).toBe(true);
    }

    expect(getCoursesByTier('foundations')).toHaveLength(8);
    expect(getCoursesByTier('mechanisms')).toHaveLength(8);
    expect(getCoursesByTier('frontiers')).toHaveLength(8);
    expect(getCoursesByTier('systems')).toHaveLength(8);

    for (const course of MASTERCLASS_COURSES) {
      expect(course.hook.length).toBeGreaterThan(15);
      expect(course.equationPreview.length).toBeGreaterThan(3);
      expect(course.episodePreviews).toHaveLength(3);
      if (course.status === 'live') {
        expect(liveIds.has(course.liveChapterId ?? '')).toBe(true);
      } else {
        expect(liveIds.has(course.prerequisiteChapterId ?? '')).toBe(true);
      }
    }
  });

  it('logs synced transcript beats, suppresses duplicates, cycles rate, and exports notes', () => {
    const narrator = new NarrationController();
    expect(narrator.enabled).toBe(false);
    expect(narrator.rate).toBe(1.0);

    narrator.recordAndSpeak('First beat in the helix.', 0, 5);
    narrator.recordAndSpeak('First beat in the helix.', 0, 5); // duplicate suppressed
    narrator.recordAndSpeak('Second beat unzips the strands.', 1, 5);

    expect(narrator.entries).toHaveLength(2);
    expect(narrator.activeIndex).toBe(1);

    const exported = narrator.exportPlainText('Opening the Vault');
    expect(exported).toContain('Opening the Vault — Live Transcript');
    expect(exported).toContain('[Step 1/5]');
    expect(exported).toContain('Second beat unzips the strands.');

    expect(narrator.cycleRate()).toBe(1.25);
    expect(narrator.cycleRate()).toBe(0.9);
    expect(narrator.cycleRate()).toBe(1.0);

    narrator.clear();
    expect(narrator.entries).toHaveLength(0);
    expect(narrator.activeIndex).toBe(-1);
  });
});

describe('Phase 1 Redesign: Router, Assignments, Spaced Review & Director', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('enforces strict URL route precedence and normalizes / and #/home to 3D Atlas', () => {
    const token = encodeAssignment({
      v: 1,
      id: 'LAB-101',
      title: 'Period 3 PCR',
      chapterId: 'pcr-amplification',
      episodes: [1, 2, 3, 4],
    });

    // Embed wins over everything
    expect(parseRoute(`https://x.org/?embed=1&model=pcr-amplification&assign=${token}`)).toEqual({
      mode: 'embed',
      chapterId: 'pcr-amplification',
    });

    // Assign wins over model/hash
    const assignRoute = parseRoute(`https://x.org/?assign=${token}&model=waves-optics#/teach`);
    expect(assignRoute.mode).toBe('assign');
    if (assignRoute.mode === 'assign') {
      expect(assignRoute.assignment.id).toBe('LAB-101');
      expect(assignRoute.assignment.episodes).toEqual([1, 2, 3, 4]);
    }

    // Malformed assign falls back to Study Home with a notice
    const badAssign = parseRoute('https://x.org/?assign=v1.not-valid-base64');
    expect(badAssign.mode).toBe('home');
    if (badAssign.mode === 'home') {
      expect(badAssign.notice).toBeTruthy();
    }

    // Default / and #/home boot into Study Platform Home; #/map opens 3D/2D Atlas
    expect(parseRoute('https://x.org/')).toEqual({ mode: 'home' });
    expect(parseRoute('https://x.org/#/home')).toEqual({ mode: 'home' });
    expect(parseRoute('https://x.org/#/map')).toEqual({ mode: 'atlas', view: '3d', focusChapterId: undefined });
    expect(parseRoute('https://x.org/?view=2d#/map')).toEqual({ mode: 'atlas', view: '2d', focusChapterId: undefined });

    // Round-trip serialization
    expect(serializeRoute({ mode: 'reference', view: 'teach' })).toBe('/#/teach');
    expect(serializeRoute({ mode: 'episode', chapterId: 'pcr-amplification', episodeIndex: 1 })).toBe(
      '/?model=pcr-amplification&ep=2',
    );
  });

  it('encodes/decodes assignments and verifies deterministic Proof Card checksums with tamper detection', () => {
    const spec = {
      v: 1 as const,
      id: 'LAB-PCR3',
      title: 'Period 3 PCR Lab',
      chapterId: 'pcr-amplification',
      episodes: [1, 2, 3, 4],
    };
    const token = encodeAssignment(spec);
    expect(decodeAssignment(token)).toEqual(spec);

    const session = new AssignmentSession(spec);
    session.recordFailureState('denat-too-cold');
    session.recordFailureState('anneal-too-hot');
    session.recordCheck(true);
    session.recordCheck(false);
    session.addActiveTime(4);
    session.markEpisodeDone(1);
    session.markEpisodeDone(2);
    session.markEpisodeDone(3);
    session.markEpisodeDone(4);
    expect(session.isAllComplete()).toBe(true);

    const card = buildProofCard(spec, session.state, 'Alex R.');
    const text = formatProofCardText(card);
    const verified = verifyProofCardText(text);
    expect(verified.valid).toBe(true);
    expect(verified.parsed?.studentName).toBe('Alex R.');
    expect(verified.parsed?.failureStatesCount).toBe(2);

    // Tampering with Transfer Score invalidates checksum
    const tampered = text.replace('Transfer Score: 1/2', 'Transfer Score: 2/2');
    const badCheck = verifyProofCardText(tampered);
    expect(badCheck.valid).toBe(false);
    expect(badCheck.reason).toContain('Checksum mismatch');

    // Upgrades 2 & 3: variantSeed + causal explainBack round-trip & tamper detection
    const seededSpec = { ...spec, variantSeed: 'P3-A' };
    const seededToken = encodeAssignment(seededSpec);
    expect(decodeAssignment(seededToken)).toEqual(seededSpec);

    const explainCard = buildProofCard(
      seededSpec,
      session.state,
      'Alex R.',
      'Heating past 95C denatures enzyme; 55C lets primers anneal cleanly.',
    );
    expect(explainCard.variantSeed).toBe('P3-A');
    const explainText = formatProofCardText(explainCard);
    expect(explainText).toContain('Variant Seed: P3-A');
    expect(explainText).toContain('Explain-Back: Heating past 95C');

    const explainVerified = verifyProofCardText(explainText);
    expect(explainVerified.valid).toBe(true);
    expect(explainVerified.parsed?.variantSeed).toBe('P3-A');
    expect(explainVerified.parsed?.explainBack).toBe(
      'Heating past 95C denatures enzyme; 55C lets primers anneal cleanly.',
    );

    // Tampering with Explain-Back invalidates checksum
    const tamperedExplain = explainText.replace('55C lets primers anneal cleanly.', 'Copied from friend.');
    expect(verifyProofCardText(tamperedExplain).valid).toBe(false);
  });

  it('migrates ProgressTracker v1 -> v2 non-destructively and schedules 1d/3d/7d/21d spaced review', () => {
    const v1Payload = JSON.stringify({
      completedEpisodes: { 'pcr-amplification/denaturation': true },
      quizScores: { 'pcr-amplification/denaturation': { firstTry: 1, total: 1 } },
    });
    localStorage.setItem('stem_visual_progress_v1', v1Payload);

    const tracker = new ProgressTracker();
    // Preserves v1 key untouched
    expect(localStorage.getItem('stem_visual_progress_v1')).toBe(v1Payload);
    expect(tracker.isCompleted('pcr-amplification', 'denaturation')).toBe(true);

    const rec = tracker.getEpisodeRecord('pcr-amplification', 'denaturation');
    expect(rec?.reviewStage).toBe(0);
    expect(rec?.nextReviewAt).toBeTruthy();

    // Fast-forward 2 days -> should show as due
    const twoDaysLater = Date.now() + 2 * 86_400_000;
    const due = getDueReviews(tracker, twoDaysLater);
    expect(due.some((d) => d.chapterId === 'pcr-amplification' && d.episodeId === 'denaturation')).toBe(true);

    // Progression: 0 -> 1 (3d) -> 2 (7d) -> 3 (21d) -> 4 (mastered/null), miss -> 0 (1d)
    const now = Date.UTC(2026, 5, 1);
    const s1 = computeNextReview(0, true, now);
    expect(s1.nextStage).toBe(1);
    const s2 = computeNextReview(1, true, now);
    expect(s2.nextStage).toBe(2);
    const s3 = computeNextReview(2, true, now);
    expect(s3.nextStage).toBe(3);
    const s4 = computeNextReview(3, true, now);
    expect(s4.nextStage).toBe(4);
    expect(s4.nextReviewAt).toBeNull();

    const missed = computeNextReview(3, false, now);
    expect(missed.nextStage).toBe(0);
    expect(missed.nextReviewAt).toBeTruthy();
  });

  it('cancels registered abort hooks on SheetRunner.nextToken and fast-forwards DirectorHelpers safely', async () => {
    const runner = new SheetRunner();
    const tok1 = runner.nextToken();
    let aborted = false;
    runner.registerAbort(tok1, () => {
      aborted = true;
    });
    runner.nextToken();
    expect(aborted).toBe(true);

    // Shuffling options preserves all choices deterministically
    const opts = [
      { key: 'A', label: 'Alpha' },
      { key: 'B', label: 'Beta' },
      { key: 'C', label: 'Gamma' },
      { key: 'D', label: 'Delta' },
    ];
    const sh1 = shuffleOptions(opts, 'seed-1');
    const sh2 = shuffleOptions(opts, 'seed-1');
    expect(sh1).toEqual(sh2);
    expect(new Set(sh1.map((o) => o.key))).toEqual(new Set(['A', 'B', 'C', 'D']));

    // Fast-forward step-back skips waitForKey & experiment without hanging
    const tok2 = runner.nextToken();
    const stubHud: DirectorHudBridge = {
      setCaption: async () => {},
      setHint: () => {},
      showChoices: () => {},
      hideChoices: () => {},
      shakeCaption: () => {},
      showOffer: () => {},
      showSliders: () => {},
      hideSliders: () => {},
      sandboxSliders: () => {},
      showExperimentDock: () => {},
      hideExperimentDock: () => {},
      showGraph: () => {},
      hideGraph: () => {},
      showLabels: () => {},
      hideLabels: () => {},
    };
    const helpers = createDirectorHelpers({
      tok: tok2,
      chapterId: 'pcr-amplification',
      episodeId: 'denaturation',
      targetStep: 3,
      runner,
      audio: { keyStrike: () => {}, chime: () => {}, wrong: () => {}, snip: () => {} } as any,
      rig: { shot: () => {} } as any,
      hud: stubHud,
      setActiveKeyHandler: () => {},
      onStepChange: () => {},
      onRecordFailureState: () => {},
      onRecordCheckResult: () => {},
      onQuizComplete: () => {},
      onEpisodeComplete: () => {},
    });

    const key = await helpers.waitForKey('A', [{ key: 'A', label: 'A' }], 'try A');
    expect(key).toBe('A');

    const expRes = await helpers.experiment({
      sliders: [{ id: 'temp', label: 'Temp', min: 25, max: 98, step: 1, value: 30, onChange: () => {} }],
      evaluate: () => ({ status: 'pass', zoneId: 'ok', headline: 'OK', detail: 'OK' }),
    });
    expect(expRes.finalValues.temp).toBe(30);

    // Cancelling an active wait rejects with CancelledError
    const tok3 = runner.nextToken();
    const helpersLive = createDirectorHelpers({
      tok: tok3,
      chapterId: 'pcr-amplification',
      episodeId: 'denaturation',
      targetStep: 0,
      runner,
      audio: { keyStrike: () => {}, chime: () => {}, wrong: () => {}, snip: () => {} } as any,
      rig: { shot: () => {} } as any,
      hud: stubHud,
      setActiveKeyHandler: () => {},
      onStepChange: () => {},
      onRecordFailureState: () => {},
      onRecordCheckResult: () => {},
      onQuizComplete: () => {},
      onEpisodeComplete: () => {},
    });
    const pendingExp = helpersLive.experiment({
      sliders: [{ id: 'temp', label: 'Temp', min: 25, max: 98, step: 1, value: 30, onChange: () => {} }],
      evaluate: () => ({ status: 'fail', zoneId: 'cold', headline: 'Cold', detail: 'Cold' }),
    });
    runner.nextToken();
    await expect(pendingExp).rejects.toBeInstanceOf(CancelledError);
  });

  it('covers all 27 live chapters in Daily Spark without leaking target numbers in prompts', () => {
    const sparkChapters = new Set(DAILY_SPARKS.map((s) => s.chapterId));
    expect(sparkChapters.size).toBe(27);
    for (const spark of DAILY_SPARKS) {
      const targetToken = `${spark.targetValue}${spark.unit}`;
      expect(spark.title.includes(targetToken), `Spark title leaks target: ${spark.id}`).toBe(false);
      expect(spark.mystery.includes(targetToken), `Spark mystery leaks target: ${spark.id}`).toBe(false);
    }
  });

  it('parses canonical GEO static paths, episode slugs, and normalizes serialized bases', () => {
    expect(parseRoute('https://visual-stem-atlas.org/chapters/crispr-cas9/')).toEqual({
      mode: 'episode',
      chapterId: 'crispr-cas9',
      episodeIndex: 0,
    });
    expect(parseRoute('https://visual-stem-atlas.org/chapters/crispr-cas9/repair/')).toEqual({
      mode: 'episode',
      chapterId: 'crispr-cas9',
      episodeIndex: 3,
    });
    expect(parseRoute('https://visual-stem-atlas.org/#/chapter/orbitals-chirality/ep/receptor-lock')).toEqual({
      mode: 'episode',
      chapterId: 'orbitals-chirality',
      episodeIndex: 3,
    });
    expect(parseRoute('https://visual-stem-atlas.org/glossary/')).toEqual({
      mode: 'reference',
      view: 'glossary',
    });
    expect(parseRoute('https://visual-stem-atlas.org/spark/')).toEqual({
      mode: 'spark',
    });
    expect(parseRoute('https://visual-stem-atlas.org/#/debug-ai')).toEqual({
      mode: 'debug-ai',
    });
    expect(parseRoute('https://visual-stem-atlas.org/?sandbox=1&model=chemical-equilibrium')).toEqual({
      mode: 'sandbox',
      chapterId: 'chemical-equilibrium',
    });
    expect(parseRoute('https://visual-stem-atlas.org/#/sandbox/calculus-gradient')).toEqual({
      mode: 'sandbox',
      chapterId: 'calculus-gradient',
    });
    expect(serializeRoute({ mode: 'sandbox', chapterId: 'chemical-equilibrium' })).toBe(
      '/?sandbox=1&model=chemical-equilibrium',
    );
    expect(serializeRoute({ mode: 'episode', chapterId: 'pcr-amplification', episodeIndex: 1 }, '/chapters/crispr-cas9/')).toBe(
      '/?model=pcr-amplification&ep=2',
    );
  });

  it('validates all 27 Debug-the-AI cases across all 27 chapters and persists solved counts', () => {
    expect(DEBUG_AI_CASES).toHaveLength(27);
    const liveIds = new Set(CHAPTER_CATALOG.map((c) => c.id));
    const subjects = new Set(DEBUG_AI_CASES.map((c) => c.subject));
    const chaptersCovered = new Set(DEBUG_AI_CASES.map((c) => c.chapterId));
    expect(subjects.size).toBe(8);
    expect(chaptersCovered.size).toBe(27);

    const ids = new Set<string>();
    for (const item of DEBUG_AI_CASES) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(liveIds.has(item.chapterId), `Invalid chapterId in Debug AI: ${item.chapterId}`).toBe(true);
      expect(item.options.some((o) => o.key === item.answerKey), `Missing answerKey in ${item.id}`).toBe(true);
      expect(item.aiClaim.length).toBeGreaterThan(20);
    }

    const tracker = new ProgressTracker();
    expect(tracker.getDebugAiSolvedCount()).toBe(0);
    tracker.recordDebugAiSolved(DEBUG_AI_CASES[0].id);
    const reloaded = new ProgressTracker();
    expect(reloaded.isDebugAiSolved(DEBUG_AI_CASES[0].id)).toBe(true);
    expect(reloaded.getDebugAiSolvedCount()).toBe(1);
  });

  it('validates 7 cross-subject pathways, routeManifest parity, and seeded option shuffling', () => {
    const liveIds = new Set(CHAPTER_CATALOG.map((c) => c.id));
    expect(CROSS_SUBJECT_PATHWAYS).toHaveLength(7);
    for (const pw of CROSS_SUBJECT_PATHWAYS) {
      expect(pw.steps.length).toBeGreaterThanOrEqual(3);
      for (const st of pw.steps) {
        expect(liveIds.has(st.chapterId), `Invalid pathway chapterId: ${st.chapterId}`).toBe(true);
      }
    }

    // routeManifest parity with CHAPTER_CATALOG & CHAPTER_GUIDES (prevents middleware 404 drift)
    expect(Object.keys(CHAPTER_EPISODE_MANIFEST)).toHaveLength(CHAPTER_CATALOG.length);
    for (const ch of CHAPTER_CATALOG) {
      expect(VALID_STATIC_PATHS.has(`/chapters/${ch.id}`), `Missing static route for ${ch.id}`).toBe(true);
      expect(VALID_API_PATHS.has(`/api/chapters/${ch.id}.json`), `Missing API route for ${ch.id}`).toBe(true);
      const manifestEps = CHAPTER_EPISODE_MANIFEST[ch.id] ?? [];
      const guideEps = CHAPTER_GUIDES[ch.id].episodes.map((e) => e.episodeId);
      expect(manifestEps).toEqual(guideEps);
    }
    expect(VALID_STATIC_PATHS.has('/docs')).toBe(true);
    expect(VALID_STATIC_PATHS.has('/privacy')).toBe(true);
    expect(VALID_STATIC_PATHS.has('/contact')).toBe(true);
    expect(VALID_STATIC_PATHS.has('/debug-ai')).toBe(true);
    expect(VALID_STATIC_PATHS.has('/tools')).toBe(true);
    expect(VALID_STATIC_PATHS.has('/diagnostic')).toBe(true);
    expect(parseRoute('https://visual-stem-atlas.org/diagnostic/')).toEqual({
      mode: 'reference',
      view: 'diagnostic',
    });
    expect(parseRoute('https://visual-stem-atlas.org/#/tools?tool=volcano')).toEqual({
      mode: 'reference',
      view: 'tools',
    });

    // Different variantSeeds deterministically produce distinct orderings
    const opts = [
      { key: 'A', label: 'A' },
      { key: 'B', label: 'B' },
      { key: 'C', label: 'C' },
      { key: 'D', label: 'D' },
    ];
    const order1 = shuffleOptions(opts, 'ch/ep/transfer/1/P1-A').map((o) => o.key).join('');
    const order2 = shuffleOptions(opts, 'ch/ep/transfer/1/P2-B').map((o) => o.key).join('');
    expect(order1).toBe(shuffleOptions(opts, 'ch/ep/transfer/1/P1-A').map((o) => o.key).join(''));
    expect(order1).not.toBe(order2);
  });
});

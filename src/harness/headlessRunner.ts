import { shuffleOptions } from '../core/shuffle';
import * as THREE from 'three';
import { disposeObject3D } from '../kit/stageStudio';
import type {
  ChapterEpisode,
  ChoiceOption,
  DirectorHelpers,
  ExperimentSpec,
  ExperimentZoneResult,
  QuizQuestion,
  TransferChallengeSpec,
} from '../chapters/types';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import {
  ALL_GLOSSARY_TERMS,
  ALL_LEARNING_OBJECTIVES,
  CHAPTER_GUIDES,
} from '../registry/curriculumIndex';
import { EPISODE_EQUATIONS, type EpisodeFormulaSpec } from '../registry/equations';
import { EPISODE_HOOKS, type RealWorldHook } from '../registry/hooks';
import {
  CHAPTER_CATALOG,
  CROSS_SUBJECT_PATHWAYS,
  SUBJECT_MAP,
} from '../registry/subjects';
import type { SliderSpec } from '../kit/controls';
import {
  buildEmbedDeepLink,
  buildGuidedDeepLink,
  buildSandboxDeepLink,
  sanitizeGoalText,
} from './deepLinks';

export const DEFAULT_ORIGIN = 'https://visual-stem-atlas.vercel.app';

export const PEDAGOGICAL_DISCLAIMER =
  'First-principles pedagogical simulation for conceptual intuition; not calibrated for clinical, diagnostic, or wet-lab production sizing.';

export interface CapturedPredict {
  prompt: string;
  options: ChoiceOption[];
  expectedKey: string;
  revealRight: string;
  revealTwist: string;
}

export interface HeadlessLabSpec {
  scope: 'pedagogical_simulation';
  disclaimer: string;
  chapterId: string;
  chapterTitle: string;
  subject: string;
  subjectName: string;
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  episodeSubtitle: string;
  playlistTitle: string;
  experimentTitle?: string;
  instruction?: string;
  requireFailureExploration: boolean;
  commitLabel?: string;
  sliders: SliderSpec[];
  evaluate?: (values: Record<string, number>) => ExperimentZoneResult;
  captions: string[];
  labels: Array<{ id: string; text: string }>;
  predicts: CapturedPredict[];
  transferChallenges: TransferChallengeSpec[];
  quizzes: Array<{ questions: QuizQuestion[]; closingFact: string }>;
  equation: EpisodeFormulaSpec | null;
  hook: RealWorldHook | null;
  objectives: string[];
  terms: string[];
  misconceptions: Array<{ myth: string; fact: string }>;
  simplifications: string[];
}

export interface HeadlessStepResult {
  scope: 'pedagogical_simulation';
  disclaimer: string;
  chapterId: string;
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  resolvedParams: Record<string, number>;
  clampedParams: Array<{ id: string; requested: number; applied: number; min: number; max: number }>;
  unknownParams: string[];
  sliders: Array<{
    id: string;
    label: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    unit?: string;
  }>;
  evaluation: ExperimentZoneResult | null;
  equation: EpisodeFormulaSpec | null;
  simplifications: string[];
  deepLinks: {
    sandboxUrl: string;
    embedUrl: string;
    guidedUrl: string;
  };
}

export interface AtlasSearchResult {
  query: string;
  total: number;
  chapters: Array<{
    id: string;
    title: string;
    subject: string;
    level: string;
    subtitle: string;
    episodeCount: number;
    score: number;
  }>;
  labs: Array<{
    chapterId: string;
    chapterTitle: string;
    episodeId: string;
    episodeNumber: number;
    subject: string;
    formula?: string;
    hookHeadline?: string;
    objectives: string[];
    score: number;
  }>;
  glossary: Array<{
    term: string;
    def: string;
    subject: string;
    chapterId: string;
    chapterTitle: string;
    score: number;
  }>;
  debugAiCases: Array<{
    id: string;
    title: string;
    subject: string;
    chapterId: string;
    trapType: string;
    equation: string;
    score: number;
  }>;
  pathways: Array<{
    id: string;
    title: string;
    summary: string;
    chapterIds: string[];
    score: number;
  }>;
}

const labCache = new Map<string, HeadlessLabSpec>();
const inFlightLabs = new Map<string, Promise<HeadlessLabSpec>>();
const mountedActorsCache = new Map<string, Record<string, unknown>>();
const inFlightActors = new Map<string, Promise<Record<string, unknown>>>();

async function mountChapterActorsHeadless(
  chapterId: string,
  mod: Awaited<ReturnType<NonNullable<(typeof CHAPTER_CATALOG)[number]['load']>>>,
): Promise<Record<string, unknown>> {
  const cached = mountedActorsCache.get(chapterId);
  if (cached) return cached;
  const pending = inFlightActors.get(chapterId);
  if (pending) return pending;

  const task = (async () => {
    let actors: Record<string, unknown>;
    const dummyScene = new THREE.Scene();
    let mountedDispose: (() => void) | undefined;
    try {
      const dummyRenderer = createHeadlessActorProxy() as unknown as THREE.WebGLRenderer;
      const mounted = mod.mount(dummyScene, dummyRenderer);
      actors = (mounted.actors ?? {}) as Record<string, unknown>;
      mountedDispose = mounted.dispose;
    } catch {
      actors = createHeadlessActorProxy();
    } finally {
      try {
        disposeObject3D(dummyScene);
      } catch {
        // Safe cleanup for headless dummy scene
      }
      void mountedDispose;
    }
    mountedActorsCache.set(chapterId, actors);
    return actors;
  })();

  inFlightActors.set(chapterId, task);
  try {
    return await task;
  } finally {
    inFlightActors.delete(chapterId);
  }
}

/**
 * Recursive callable Proxy that safely absorbs Three.js actor calls in pure Node.js
 * without touching WebGL, Canvas2D, or DOM APIs.
 */
export function createHeadlessActorProxy(): Record<string, unknown> {
  const defaultBounds = () => [
    new THREE.Vector3(-1, -1, -1),
    new THREE.Vector3(1, 1, 1),
  ];

  const handler: ProxyHandler<(...args: unknown[]) => unknown> = {
    get(_target, prop) {
      if (prop === 'then') return undefined; // Never masquerade as a Promise
      if (prop === Symbol.iterator) return () => [][Symbol.iterator]();
      if (prop === Symbol.toPrimitive) return () => 0;
      if (prop === 'toString') return () => '[HeadlessActor]';
      if (prop === 'valueOf') return () => 0;
      if (prop === 'getBounds') return defaultBounds;
      if (prop === 'position' || prop === 'rotation' || prop === 'scale') {
        return new THREE.Vector3();
      }
      return proxy;
    },
    apply() {
      return proxy;
    },
    construct() {
      return proxy as object;
    },
  };

  const proxy: unknown = new Proxy(() => {}, handler);
  return proxy as Record<string, unknown>;
}

function resolveChapterAndEpisode(
  chapterId: string,
  episodeIdOrIndex?: string | number,
): { entry: (typeof CHAPTER_CATALOG)[number]; index: number; episodeId: string } {
  const entry = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.status === 'live');
  if (!entry) {
    throw new Error(`Unknown live chapter "${chapterId}". Use atlas_search to list valid chapter IDs.`);
  }

  const guide = CHAPTER_GUIDES[chapterId];
  const epList = guide?.episodes ?? [];

  if (episodeIdOrIndex === undefined || episodeIdOrIndex === null || episodeIdOrIndex === '') {
    return { entry, index: 0, episodeId: epList[0]?.episodeId ?? '1' };
  }

  if (typeof episodeIdOrIndex === 'number' && Number.isFinite(episodeIdOrIndex)) {
    const idx =
      episodeIdOrIndex >= 1
        ? Math.min(Math.max(0, Math.floor(episodeIdOrIndex) - 1), Math.max(0, epList.length - 1))
        : 0;
    return { entry, index: idx, episodeId: epList[idx]?.episodeId ?? String(idx + 1) };
  }

  const token = String(episodeIdOrIndex).trim().toLowerCase();
  const byId = epList.findIndex((e) => e.episodeId.toLowerCase() === token);
  if (byId >= 0) {
    return { entry, index: byId, episodeId: epList[byId].episodeId };
  }

  const asNum = Number(token);
  if (Number.isFinite(asNum) && asNum >= 1) {
    const idx = Math.min(Math.max(0, Math.floor(asNum) - 1), Math.max(0, epList.length - 1));
    return { entry, index: idx, episodeId: epList[idx]?.episodeId ?? String(idx + 1) };
  }

  throw new Error(
    `Unknown episode "${episodeIdOrIndex}" in chapter "${chapterId}". Valid episodes: ${epList.map((e) => e.episodeId).join(', ')}.`,
  );
}

/**
 * Inspects any live chapter/episode headlessly in pure Node.js without WebGL/DOM.
 * Extracts sliders, deterministic evaluate() function, captions, predicts, transfer
 * challenges, quizzes, equations, objectives, misconceptions, and simplifications.
 */
export async function inspectEpisodeHeadless(
  chapterId: string,
  episodeIdOrIndex?: string | number,
): Promise<HeadlessLabSpec> {
  const { entry, index } = resolveChapterAndEpisode(chapterId, episodeIdOrIndex);
  if (!entry.load) {
    throw new Error(`Chapter "${chapterId}" does not have a loader.`);
  }
  const mod = await entry.load();
  const ep: ChapterEpisode<any> | undefined = mod.episodes[index] ?? mod.episodes[0];
  if (!ep) {
    throw new Error(`No episode at index ${index} in chapter "${chapterId}".`);
  }

  const cacheKey = `${chapterId}/${ep.id}`;
  const cached = labCache.get(cacheKey);
  if (cached) return cached;

  const pending = inFlightLabs.get(cacheKey);
  if (pending) return pending;

  const task = (async (): Promise<HeadlessLabSpec> => {
    const captions: string[] = [];
  const labels: Array<{ id: string; text: string }> = [];
  const predicts: CapturedPredict[] = [];
  const transferChallenges: TransferChallengeSpec[] = [];
  const quizzes: Array<{ questions: QuizQuestion[]; closingFact: string }> = [];
  let capturedExperiment: ExperimentSpec | null = null;
  let fallbackSliders: SliderSpec[] = [];
  let fallbackInstruction: string | undefined;

  const silentAudio = createHeadlessActorProxy() as any;

  const helpers: DirectorHelpers = {
    audio: silentAudio,
    V3: (x, y, z) => new THREE.Vector3(x, y, z),
    caption: async (text) => {
      captions.push(text);
    },
    wait: async () => {},
    shot: () => {},
    hint: () => {},
    choose: async (options) => options[0]?.key ?? '',
    predict: async (prompt, options, expectedKey, revealRight, revealTwist) => {
      const shown = shuffleOptions(options, `${chapterId}/${ep.id}/predict/${prompt}/`);
      predicts.push({ prompt, options: shown, expectedKey, revealRight, revealTwist });
      return true;
    },
    waitForKey: async (expected) => expected,
    runQuiz: async (questions, closingFact) => {
      quizzes.push({
        questions: questions.map((q) => ({ ...q, options: shuffleOptions(q.options, `${chapterId}/${ep.id}/q/${q.prompt}`) })),
        closingFact,
      });
    },
    experiment: async (spec) => {
      capturedExperiment = spec;
      const defaults: Record<string, number> = {};
      for (const s of spec.sliders) defaults[s.id] = s.value;
      return { finalValues: defaults, failureStatesTested: [] };
    },
    transferChallenge: async (spec) => {
      transferChallenges.push({
        ...spec,
        options: shuffleOptions(spec.options, `${chapterId}/${ep.id}/transfer/${spec.prompt}`),
      });
      return { firstTry: true };
    },
    offerNext: () => {},
    showSliders: (specs) => {
      if (fallbackSliders.length === 0) fallbackSliders = specs;
    },
    hideSliders: () => {},
    sandboxSliders: (specs, hintText) => {
      if (fallbackSliders.length === 0) {
        fallbackSliders = specs;
        fallbackInstruction = hintText;
      }
    },
    showGraph: () => {},
    hideGraph: () => {},
    showLabels: (specs) => {
      for (const l of specs) {
        const text = typeof l.text === 'function' ? l.text() : l.text;
        labels.push({ id: l.id, text });
      }
    },
    hideLabels: () => {},
  };

  const actors = await mountChapterActorsHeadless(chapterId, mod);

  const actorProxy = createHeadlessActorProxy();
  const ctx = new Proxy(helpers as unknown as Record<string, unknown>, {
    get(target, prop, receiver) {
      if (prop in target) return Reflect.get(target, prop, receiver);
      if (prop === 'then') return undefined;
      if (actors && prop in actors) return actors[prop as string];
      return (actorProxy as Record<string | symbol, unknown>)[prop];
    },
  }) as unknown as DirectorHelpers & Record<string, unknown>;

  await ep.run(ctx);

  const guide = CHAPTER_GUIDES[chapterId];
  const epGuide = guide?.episodes.find((e) => e.episodeId === ep.id);
  const expSpec = capturedExperiment as ExperimentSpec | null;
  const sliders = expSpec?.sliders ?? fallbackSliders;

  const spec: HeadlessLabSpec = {
    scope: 'pedagogical_simulation',
    disclaimer: PEDAGOGICAL_DISCLAIMER,
    chapterId,
    chapterTitle: entry.title,
    subject: entry.subject,
    subjectName: SUBJECT_MAP[entry.subject]?.name ?? entry.subject,
    episodeId: ep.id,
    episodeNumber: ep.number,
    episodeTitle: ep.title,
    episodeSubtitle: ep.subtitle,
    playlistTitle: ep.playlistTitle,
    experimentTitle: expSpec?.title,
    instruction: expSpec?.instruction ?? fallbackInstruction,
    requireFailureExploration: Boolean(expSpec?.requireFailureExploration),
    commitLabel: expSpec?.commitLabel,
    sliders,
    evaluate: expSpec?.evaluate,
    captions,
    labels,
    predicts,
    transferChallenges,
    quizzes,
    equation: EPISODE_EQUATIONS[cacheKey] ?? null,
    hook: EPISODE_HOOKS[cacheKey] ?? null,
    objectives: epGuide?.objectives ?? [],
    terms: epGuide?.terms ?? [],
    misconceptions: guide?.misconceptions ?? [],
    simplifications: guide?.simplifications ?? [],
  };

  labCache.set(cacheKey, spec);
  return spec;
  })();

  inFlightLabs.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightLabs.delete(cacheKey);
  }
}

/**
 * Evaluates a lab's deterministic teaching model with clamped slider parameters
 * and returns exact pass/fail diagnostics plus parameterized 3D deep-links.
 */
export async function stepEpisodeHeadless(
  chapterId: string,
  episodeIdOrIndex: string | number | undefined,
  inputParams: Record<string, number> = {},
  origin = DEFAULT_ORIGIN,
  goal?: string,
): Promise<HeadlessStepResult> {
  const spec = await inspectEpisodeHeadless(chapterId, episodeIdOrIndex);
  const validIds = new Set(spec.sliders.map((s) => s.id));
  const resolvedParams: Record<string, number> = {};
  const clampedParams: HeadlessStepResult['clampedParams'] = [];
  const unknownParams: string[] = [];

  for (const s of spec.sliders) {
    const raw = inputParams[s.id];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      const clamped = Math.max(s.min, Math.min(s.max, raw));
      resolvedParams[s.id] = clamped;
      if (clamped !== raw) {
        clampedParams.push({ id: s.id, requested: raw, applied: clamped, min: s.min, max: s.max });
      }
    } else {
      resolvedParams[s.id] = s.value;
    }
  }

  for (const k of Object.keys(inputParams)) {
    if (!validIds.has(k)) unknownParams.push(k);
  }

  // Pure evaluators depend solely on resolvedParams — avoid mutating shared cached actors
  // during concurrent requests. Fall back to invoking onChange only when no pure evaluator exists.
  if (!spec.evaluate) {
    for (const s of spec.sliders) {
      try {
        s.onChange(resolvedParams[s.id]);
      } catch {
        // Ignore visual-only side effects in headless mode
      }
    }
  }

  const rawEval = spec.evaluate ? spec.evaluate({ ...resolvedParams }) : null;
  const evaluation = rawEval ? { ...rawEval } : null;

  const cleanGoal = sanitizeGoalText(goal);

  return {
    scope: 'pedagogical_simulation',
    disclaimer: PEDAGOGICAL_DISCLAIMER,
    chapterId: spec.chapterId,
    episodeId: spec.episodeId,
    episodeNumber: spec.episodeNumber,
    episodeTitle: spec.episodeTitle,
    resolvedParams,
    clampedParams,
    unknownParams,
    sliders: spec.sliders.map(({ id, label, min, max, step, value, unit }) => ({
      id,
      label,
      min,
      max,
      step,
      defaultValue: value,
      ...(unit ? { unit } : {}),
    })),
    evaluation,
    equation: spec.equation,
    simplifications: spec.simplifications,
    deepLinks: {
      sandboxUrl: buildSandboxDeepLink(origin, spec.chapterId, spec.episodeId, resolvedParams, cleanGoal),
      embedUrl: buildEmbedDeepLink(origin, spec.chapterId, spec.episodeId, resolvedParams, cleanGoal),
      guidedUrl: buildGuidedDeepLink(origin, spec.chapterId, spec.episodeNumber),
    },
  };
}

function scoreMatch(tokens: string[], fields: Array<{ text: string; weight: number }>): number {
  let score = 0;
  for (const tok of tokens) {
    for (const f of fields) {
      const lower = f.text.toLowerCase();
      if (lower.includes(tok)) {
        score += f.weight;
        if (lower.startsWith(tok)) score += f.weight * 0.4;
      }
    }
  }
  return score;
}

/**
 * Token-scored search across all 27 courses, 110 labs, 177 glossary terms,
 * 27 Debug-the-AI traps, and cross-subject learning pathways.
 */
export function searchAtlas(query: string, subject?: string, limit = 10): AtlasSearchResult {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9α-ωμ⁺⁻]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const subjFilter = subject?.trim().toLowerCase() || undefined;
  const maxItems = Math.max(1, Math.min(30, Math.floor(limit) || 10));

  const chapters = CHAPTER_CATALOG.filter((c) => c.status === 'live')
    .filter((c) => !subjFilter || c.subject.toLowerCase() === subjFilter)
    .map((c) => {
      const s =
        tokens.length === 0
          ? 1
          : scoreMatch(tokens, [
              { text: c.title, weight: 5 },
              { text: c.id, weight: 4 },
              { text: c.subtitle, weight: 2 },
              { text: c.tags.join(' '), weight: 2 },
              { text: c.subject, weight: 1.5 },
            ]);
      return {
        id: c.id,
        title: c.title,
        subject: c.subject,
        level: c.level,
        subtitle: c.subtitle,
        episodeCount: c.episodeCount,
        score: s,
      };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  const labs = ALL_LEARNING_OBJECTIVES.filter(
    (o) => !subjFilter || o.subject.toLowerCase() === subjFilter,
  )
    .map((o) => {
      const key = `${o.chapterId}/${o.episodeId}`;
      const eq = EPISODE_EQUATIONS[key];
      const hook = EPISODE_HOOKS[key];
      const s =
        tokens.length === 0
          ? 1
          : scoreMatch(tokens, [
              { text: o.episodeId, weight: 4.5 },
              { text: o.chapterTitle, weight: 2.5 },
              { text: hook?.headline ?? '', weight: 3 },
              { text: eq?.formula ?? '', weight: 2 },
              { text: o.objectives.join(' '), weight: 2 },
              { text: o.terms.join(' '), weight: 3 },
            ]);
      return {
        chapterId: o.chapterId,
        chapterTitle: o.chapterTitle,
        episodeId: o.episodeId,
        episodeNumber: o.episodeNumber,
        subject: o.subject,
        formula: eq?.formula,
        hookHeadline: hook?.headline,
        objectives: o.objectives,
        score: s,
      };
    })
    .filter((l) => l.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  const glossary = ALL_GLOSSARY_TERMS.filter(
    (g) => !subjFilter || g.subject.toLowerCase() === subjFilter,
  )
    .map((g) => {
      const s =
        tokens.length === 0
          ? 1
          : scoreMatch(tokens, [
              { text: g.term, weight: 5 },
              { text: g.def, weight: 2 },
              { text: g.chapterTitle, weight: 1.5 },
            ]);
      return {
        term: g.term,
        def: g.def,
        subject: g.subject,
        chapterId: g.chapterId,
        chapterTitle: g.chapterTitle,
        score: s,
      };
    })
    .filter((g) => g.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  const debugAiCases = DEBUG_AI_CASES.filter(
    (d) => !subjFilter || d.subject.toLowerCase() === subjFilter,
  )
    .map((d) => {
      const s =
        tokens.length === 0
          ? 1
          : scoreMatch(tokens, [
              { text: d.title, weight: 5 },
              { text: d.trapType, weight: 3 },
              { text: d.studentPrompt, weight: 2 },
              { text: d.aiClaim, weight: 1.5 },
              { text: d.chapterId, weight: 2.5 },
            ]);
      return {
        id: d.id,
        title: d.title,
        subject: d.subject,
        chapterId: d.chapterId,
        trapType: d.trapType,
        equation: d.equation,
        score: s,
      };
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  const pathways = CROSS_SUBJECT_PATHWAYS.map((p) => {
    const chapterIds = p.steps.map((st) => st.chapterId);
    const s =
      tokens.length === 0
        ? 1
        : scoreMatch(tokens, [
            { text: p.title, weight: 5 },
            { text: p.summary, weight: 2.5 },
            { text: chapterIds.join(' '), weight: 2 },
            { text: p.steps.map((st) => st.note).join(' '), weight: 2 },
          ]);
    return {
      id: p.id,
      title: p.title,
      summary: p.summary,
      chapterIds,
      score: s,
    };
  })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  return {
    query,
    total: chapters.length + labs.length + glossary.length + debugAiCases.length + pathways.length,
    chapters,
    labs,
    glossary,
    debugAiCases,
    pathways,
  };
}

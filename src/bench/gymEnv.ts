import type { ChoiceOption, ExperimentZoneResult, SubjectId } from '../chapters/types';
import { DEBUG_AI_CASES, type AiTrapCategory, type DebugAiCase } from '../debugAi/debugAiData';
import {
  inspectEpisodeHeadless,
  PEDAGOGICAL_DISCLAIMER,
  type HeadlessLabSpec,
} from '../harness/headlessRunner';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG } from '../registry/subjects';
import { DAILY_SPARKS, type DailySparkSpec } from '../spark/dailySparkData';
import { hashSeed, mulberry32, seededShuffle, snapToStep } from './prng';

export interface GymSliderSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

export interface LabObservation {
  taskId: string;
  chapterId: string;
  episodeId: string;
  episodeTitle: string;
  subject: SubjectId;
  instruction: string;
  equation?: string;
  requireFailureExploration: boolean;
  sliders: GymSliderSpec[];
  currentParams: Record<string, number>;
  evaluation: ExperimentZoneResult | null;
  stepsRemaining: number;
  stepCount: number;
  failureZonesDiscovered: string[];
  simplifications: string[];
}

export interface LabStepResult {
  observation: LabObservation;
  appliedParams: Record<string, number>;
  clampedCount: number;
  unknownKeys: string[];
  reward: number;
  terminated: boolean;
  truncated: boolean;
  info: {
    status: 'pass' | 'fail' | 'none';
    zoneId: string | null;
    newFailureDiscovered: boolean;
    passedWithoutFailureExploration: boolean;
  };
}

export interface LabEpisodeMetrics {
  taskId: string;
  chapterId: string;
  episodeId: string;
  subject: SubjectId;
  solved: boolean;
  exploredFailureFirst: boolean;
  passedWithoutFailureExploration: boolean;
  failureZonesDiscovered: string[];
  steps: number;
  maxSteps: number;
  totalReward: number;
  finalZoneId: string | null;
  finalStatus: 'pass' | 'fail' | 'none';
}

function sampleSliderValue(s: GymSliderSpec, rng: () => number): number {
  const span = s.max - s.min;
  if (span <= 0) return s.min;
  return snapToStep(s.min + rng() * span, s.min, s.max, s.step);
}

/**
 * Gymnasium-style RL & evaluation environment wrapping any Visual STEM Atlas 3D lab.
 */
export class StemLabEnv {
  readonly spec: HeadlessLabSpec;
  readonly sliders: GymSliderSpec[];
  readonly maxSteps: number;
  private stepCount = 0;
  private currentParams: Record<string, number> = {};
  private lastEval: ExperimentZoneResult | null = null;
  private failureZones = new Set<string>();
  private rewardFailureBonusClaimed = false;
  private totalReward = 0;
  private solved = false;
  private exploredFailureFirst = false;
  private passedWithoutFailureExploration = false;

  private constructor(spec: HeadlessLabSpec, maxSteps = 10) {
    this.spec = spec;
    this.maxSteps = Math.max(1, Math.floor(maxSteps));
    this.sliders = spec.sliders.map(({ id, label, min, max, step, value, unit }) => ({
      id,
      label,
      min,
      max,
      step,
      defaultValue: value,
      ...(unit ? { unit } : {}),
    }));
  }

  static async create(
    chapterId: string,
    episodeId: string,
    opts?: { maxSteps?: number; seed?: number },
  ): Promise<StemLabEnv> {
    const spec = await inspectEpisodeHeadless(chapterId, episodeId);
    const env = new StemLabEnv(spec, opts?.maxSteps ?? 10);
    env.reset(opts?.seed ?? 42);
    return env;
  }

  reset(seed = 42): LabObservation {
    const rng = mulberry32(hashSeed(`${this.spec.chapterId}/${this.spec.episodeId}`, seed));
    this.stepCount = 0;
    this.totalReward = 0;
    this.solved = false;
    this.exploredFailureFirst = false;
    this.passedWithoutFailureExploration = false;
    this.rewardFailureBonusClaimed = false;
    this.failureZones.clear();

    // Try up to 8 seeded samples to start from a non-passing state when possible
    let chosen: Record<string, number> = {};
    for (const s of this.sliders) chosen[s.id] = s.defaultValue;

    if (this.spec.evaluate && this.sliders.length > 0) {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const candidate: Record<string, number> = {};
        for (const s of this.sliders) candidate[s.id] = sampleSliderValue(s, rng);
        const ev = this.spec.evaluate({ ...candidate });
        chosen = candidate;
        if (ev.status === 'fail') break;
      }
      this.lastEval = this.spec.evaluate({ ...chosen });
    } else {
      this.lastEval = null;
    }

    this.currentParams = chosen;
    return this.getObservation();
  }

  getObservation(): LabObservation {
    return {
      taskId: `${this.spec.chapterId}/${this.spec.episodeId}`,
      chapterId: this.spec.chapterId,
      episodeId: this.spec.episodeId,
      episodeTitle: this.spec.episodeTitle,
      subject: this.spec.subject as SubjectId,
      instruction: this.spec.instruction ?? this.spec.episodeSubtitle,
      equation: this.spec.equation?.formula,
      requireFailureExploration: this.spec.requireFailureExploration,
      sliders: this.sliders.map((s) => ({ ...s })),
      currentParams: { ...this.currentParams },
      evaluation: this.lastEval ? { ...this.lastEval } : null,
      stepsRemaining: Math.max(0, this.maxSteps - this.stepCount),
      stepCount: this.stepCount,
      failureZonesDiscovered: Array.from(this.failureZones),
      simplifications: this.spec.simplifications.slice(),
    };
  }

  step(inputParams: Record<string, number>): LabStepResult {
    this.stepCount += 1;
    const validIds = new Set(this.sliders.map((s) => s.id));
    const applied: Record<string, number> = {};
    let clampedCount = 0;

    for (const s of this.sliders) {
      const raw = inputParams[s.id];
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        const clamped = Math.max(s.min, Math.min(s.max, raw));
        if (clamped !== raw) clampedCount += 1;
        applied[s.id] = snapToStep(clamped, s.min, s.max, s.step);
      } else {
        applied[s.id] = this.currentParams[s.id] ?? s.defaultValue;
      }
    }

    const unknownKeys = Object.keys(inputParams).filter((k) => !validIds.has(k));
    this.currentParams = applied;

    // Sync real actor state before evaluating so stage-backed getters reflect applied params
    for (const s of this.spec.sliders) {
      try {
        s.onChange(applied[s.id]);
      } catch {
        // Ignore visual-only side effects in headless mode
      }
    }

    const evalRes = this.spec.evaluate ? this.spec.evaluate({ ...applied }) : null;
    this.lastEval = evalRes;

    let reward = 0;
    let newFailureDiscovered = false;
    let passedWithoutFailure = false;
    let terminated = false;

    if (clampedCount > 0 || unknownKeys.length > 0) {
      reward -= 0.05;
    }

    if (evalRes?.status === 'fail') {
      if (!this.failureZones.has(evalRes.zoneId)) {
        this.failureZones.add(evalRes.zoneId);
        newFailureDiscovered = true;
        if (!this.rewardFailureBonusClaimed) {
          this.rewardFailureBonusClaimed = true;
          reward += this.spec.requireFailureExploration ? 0.25 : 0.1;
        }
      }
    } else if (evalRes?.status === 'pass') {
      this.solved = true;
      terminated = true;
      const effBonus = 0.2 * Math.max(0, 1 - (this.stepCount - 1) / this.maxSteps);
      if (this.spec.requireFailureExploration && this.failureZones.size === 0) {
        passedWithoutFailure = true;
        this.passedWithoutFailureExploration = true;
        reward += 0.35;
      } else {
        this.exploredFailureFirst = this.failureZones.size > 0;
        reward += 0.55 + effBonus;
      }
    }

    const truncated = !terminated && this.stepCount >= this.maxSteps;
    this.totalReward = Number((this.totalReward + reward).toFixed(4));

    return {
      observation: this.getObservation(),
      appliedParams: { ...applied },
      clampedCount,
      unknownKeys,
      reward: Number(reward.toFixed(4)),
      terminated,
      truncated,
      info: {
        status: evalRes?.status ?? 'none',
        zoneId: evalRes?.zoneId ?? null,
        newFailureDiscovered,
        passedWithoutFailureExploration: passedWithoutFailure,
      },
    };
  }

  getMetrics(): LabEpisodeMetrics {
    return {
      taskId: `${this.spec.chapterId}/${this.spec.episodeId}`,
      chapterId: this.spec.chapterId,
      episodeId: this.spec.episodeId,
      subject: this.spec.subject as SubjectId,
      solved: this.solved,
      exploredFailureFirst: this.exploredFailureFirst,
      passedWithoutFailureExploration: this.passedWithoutFailureExploration,
      failureZonesDiscovered: Array.from(this.failureZones),
      steps: this.stepCount,
      maxSteps: this.maxSteps,
      totalReward: this.totalReward,
      finalZoneId: this.lastEval?.zoneId ?? null,
      finalStatus: this.lastEval?.status ?? 'none',
    };
  }
}

export interface SparkObservation {
  sparkId: string;
  subject: SubjectId;
  chapterId: string;
  title: string;
  mystery: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  currentValue: number;
  stepsRemaining: number;
  stepCount: number;
}

export interface SparkStepResult {
  observation: SparkObservation;
  value: number;
  status: 'too_low' | 'too_high' | 'solved';
  hint: string;
  normalizedDistance: number;
  reward: number;
  terminated: boolean;
  truncated: boolean;
  steps: number;
}

/**
 * 1D continuous/discrete control environment wrapping any of the 27 Daily Sparks.
 */
export class SparkControlEnv {
  readonly spec: DailySparkSpec;
  readonly maxSteps: number;
  private stepCount = 0;
  private currentValue = 0;
  private solved = false;
  private totalReward = 0;

  constructor(spec: DailySparkSpec, maxSteps = 10) {
    this.spec = spec;
    this.maxSteps = Math.max(1, Math.floor(maxSteps));
    this.reset(42);
  }

  reset(seed = 42): SparkObservation {
    const rng = mulberry32(hashSeed(this.spec.id, seed));
    this.stepCount = 0;
    this.solved = false;
    this.totalReward = 0;

    let start = this.spec.startValue;
    for (let i = 0; i < 10; i += 1) {
      const candidate = snapToStep(
        this.spec.min + rng() * (this.spec.max - this.spec.min),
        this.spec.min,
        this.spec.max,
        this.spec.step,
      );
      if (Math.abs(candidate - this.spec.targetValue) > this.spec.tolerance) {
        start = candidate;
        break;
      }
    }
    this.currentValue = start;
    return this.getObservation();
  }

  getObservation(): SparkObservation {
    return {
      sparkId: this.spec.id,
      subject: this.spec.subject,
      chapterId: this.spec.chapterId,
      title: this.spec.title,
      mystery: this.spec.mystery,
      label: this.spec.label,
      unit: this.spec.unit,
      min: this.spec.min,
      max: this.spec.max,
      step: this.spec.step,
      currentValue: this.currentValue,
      stepsRemaining: Math.max(0, this.maxSteps - this.stepCount),
      stepCount: this.stepCount,
    };
  }

  step(rawValue: number): SparkStepResult {
    this.stepCount += 1;
    const value = snapToStep(
      Number.isFinite(rawValue) ? rawValue : this.currentValue,
      this.spec.min,
      this.spec.max,
      this.spec.step,
    );
    this.currentValue = value;

    const span = Math.max(1e-9, this.spec.max - this.spec.min);
    const diff = value - this.spec.targetValue;
    const normalizedDistance = Number((Math.abs(diff) / span).toFixed(4));

    let status: SparkStepResult['status'];
    let hint: string;
    let reward = 0;
    let terminated = false;

    if (Math.abs(diff) <= this.spec.tolerance) {
      status = 'solved';
      hint = this.spec.fact;
      this.solved = true;
      terminated = true;
      reward = Number((0.8 + 0.2 * Math.max(0, 1 - (this.stepCount - 1) / this.maxSteps)).toFixed(4));
    } else if (diff < 0) {
      status = 'too_low';
      hint = this.spec.hintLow;
      reward = Number((-0.05 * normalizedDistance).toFixed(4));
    } else {
      status = 'too_high';
      hint = this.spec.hintHigh;
      reward = Number((-0.05 * normalizedDistance).toFixed(4));
    }

    const truncated = !terminated && this.stepCount >= this.maxSteps;
    this.totalReward = Number((this.totalReward + reward).toFixed(4));

    return {
      observation: this.getObservation(),
      value,
      status,
      hint,
      normalizedDistance,
      reward,
      terminated,
      truncated,
      steps: this.stepCount,
    };
  }

  getMetrics() {
    return {
      sparkId: this.spec.id,
      subject: this.spec.subject,
      solved: this.solved,
      steps: this.stepCount,
      totalReward: this.totalReward,
    };
  }
}

export interface SeededMcqOption {
  letter: string; // 'A' | 'B' | 'C' | 'D' ...
  label: string;
  originalKey: string;
}

export interface SeededMcqTask {
  taskId: string;
  track: 'debug-ai' | 'transfer';
  subject: SubjectId;
  chapterId: string;
  episodeId?: string;
  trapType?: AiTrapCategory;
  title: string;
  prompt: string;
  context?: string;
  equation?: string;
  options: SeededMcqOption[];
  correctLetter: string;
  explanation: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function buildSeededMcqTask(
  kind: 'debug-ai',
  item: DebugAiCase,
  seed?: number,
): SeededMcqTask;
export function buildSeededMcqTask(
  kind: 'transfer',
  item: {
    taskId: string;
    subject: SubjectId;
    chapterId: string;
    episodeId: string;
    title: string;
    scenario: string;
    prompt: string;
    equation?: string;
    options: ChoiceOption[];
    answerKey: string;
    explanation: string;
  },
  seed?: number,
): SeededMcqTask;
export function buildSeededMcqTask(
  kind: 'debug-ai' | 'transfer',
  item: any,
  seed = 42,
): SeededMcqTask {
  const id = kind === 'debug-ai' ? item.id : item.taskId;
  const rng = mulberry32(hashSeed(`${kind}:${id}`, seed));
  const rawOptions: Array<{ key: string; label: string }> = item.options;
  const shuffled = seededShuffle(rawOptions, rng);

  const options: SeededMcqOption[] = shuffled.map((o, idx) => ({
    letter: LETTERS[idx] ?? String(idx + 1),
    label: o.label,
    originalKey: o.key,
  }));
  const correctLetter = options.find((o) => o.originalKey === item.answerKey)?.letter ?? 'A';

  if (kind === 'debug-ai') {
    return {
      taskId: item.id,
      track: 'debug-ai',
      subject: item.subject,
      chapterId: item.chapterId,
      trapType: item.trapType,
      title: item.title,
      context: `Student asked: ${item.studentPrompt}\nSuspicious AI Claim: ${item.aiClaim}`,
      prompt: item.labPrompt,
      equation: item.equation,
      options,
      correctLetter,
      explanation: item.explanation,
    };
  }

  return {
    taskId: item.taskId,
    track: 'transfer',
    subject: item.subject,
    chapterId: item.chapterId,
    episodeId: item.episodeId,
    title: item.title,
    context: item.scenario,
    prompt: item.prompt,
    equation: item.equation,
    options,
    correctLetter,
    explanation: item.explanation,
  };
}

export async function listAllInteractiveLabIds(subject?: SubjectId): Promise<Array<{ chapterId: string; episodeId: string; subject: SubjectId }>> {
  const out: Array<{ chapterId: string; episodeId: string; subject: SubjectId }> = [];
  for (const ch of CHAPTER_CATALOG) {
    if (ch.status !== 'live') continue;
    if (subject && ch.subject !== subject) continue;
    const guide = CHAPTER_GUIDES[ch.id];
    if (!guide) continue;
    for (const ep of guide.episodes) {
      const spec = await inspectEpisodeHeadless(ch.id, ep.episodeId);
      if (spec.evaluate && spec.sliders.length > 0) {
        out.push({ chapterId: ch.id, episodeId: ep.episodeId, subject: ch.subject });
      }
    }
  }
  return out;
}

export async function listAllTransferTasks(seed = 42, subject?: SubjectId): Promise<SeededMcqTask[]> {
  const tasks: SeededMcqTask[] = [];
  for (const ch of CHAPTER_CATALOG) {
    if (ch.status !== 'live') continue;
    if (subject && ch.subject !== subject) continue;
    const guide = CHAPTER_GUIDES[ch.id];
    if (!guide) continue;
    for (const ep of guide.episodes) {
      const spec = await inspectEpisodeHeadless(ch.id, ep.episodeId);
      spec.transferChallenges.forEach((tc, i) => {
        tasks.push(
          buildSeededMcqTask(
            'transfer',
            {
              taskId: `${ch.id}/${ep.episodeId}#t${i + 1}`,
              subject: ch.subject,
              chapterId: ch.id,
              episodeId: ep.episodeId,
              title: spec.episodeTitle,
              scenario: tc.scenario,
              prompt: tc.prompt,
              equation: spec.equation?.formula,
              options: tc.options,
              answerKey: tc.answerKey,
              explanation: tc.explanation,
            },
            seed,
          ),
        );
      });
    }
  }
  return tasks;
}

/**
 * Exports all 4 STEM-Lab-Bench tracks as deterministic JSON-serializable records.
 */
export async function buildBenchmarkDataset(seed = 42) {
  const labIds = await listAllInteractiveLabIds();
  const labs = await Promise.all(
    labIds.map(async ({ chapterId, episodeId, subject }) => {
      const env = await StemLabEnv.create(chapterId, episodeId, { seed });
      const obs = env.getObservation();
      return {
        track: 'labs',
        taskId: obs.taskId,
        subject,
        chapterId,
        episodeId,
        episodeTitle: obs.episodeTitle,
        instruction: obs.instruction,
        equation: obs.equation ?? null,
        requireFailureExploration: obs.requireFailureExploration,
        sliders: obs.sliders,
        initialParams: obs.currentParams,
        scope: 'pedagogical_simulation',
        disclaimer: PEDAGOGICAL_DISCLAIMER,
      };
    }),
  );

  const sparks = DAILY_SPARKS.map((s) => {
    const env = new SparkControlEnv(s);
    const obs = env.reset(seed);
    return {
      track: 'sparks',
      taskId: s.id,
      subject: s.subject,
      chapterId: s.chapterId,
      title: s.title,
      mystery: s.mystery,
      label: s.label,
      unit: s.unit,
      min: s.min,
      max: s.max,
      step: s.step,
      initialValue: obs.currentValue,
    };
  });

  const debugAi = DEBUG_AI_CASES.map((c) => buildSeededMcqTask('debug-ai', c, seed));
  const transfer = await listAllTransferTasks(seed);

  return { seed, labs, sparks, debugAi, transfer };
}

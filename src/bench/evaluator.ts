import type { SubjectId } from '../chapters/types';
import { DEBUG_AI_CASES, type AiTrapCategory } from '../debugAi/debugAiData';
import { DAILY_SPARKS } from '../spark/dailySparkData';
import {
  buildSeededMcqTask,
  listAllInteractiveLabIds,
  listAllTransferTasks,
  SparkControlEnv,
  StemLabEnv,
  type LabObservation,
  type LabStepResult,
  type SeededMcqTask,
  type SparkObservation,
  type SparkStepResult,
} from './gymEnv';
import { hashSeed, mulberry32, snapToStep } from './prng';

export type BenchSuite = 'all' | 'labs' | 'sparks' | 'debug-ai' | 'transfer';

export interface BenchAgent {
  name: string;
  chooseLabAction(
    obs: LabObservation,
    history: LabStepResult[],
    envRef?: StemLabEnv,
  ): Promise<Record<string, number>>;
  chooseSparkValue(
    obs: SparkObservation,
    history: SparkStepResult[],
    envRef?: SparkControlEnv,
  ): Promise<number>;
  answerMcq(task: SeededMcqTask): Promise<string>;
}

export interface BenchOptions {
  suite?: BenchSuite;
  subject?: SubjectId;
  limit?: number;
  seed?: number;
  maxLabSteps?: number;
  maxSparkSteps?: number;
}

export interface BenchSummary {
  labsTotal: number;
  labsSolved: number;
  labPassRate: number;
  meanLabSteps: number;
  failureExplorationRate: number;
  meanLabReward: number;
  sparksTotal: number;
  sparksSolved: number;
  sparkPassRate: number;
  meanSparkSteps: number;
  debugAiTotal: number;
  debugAiCorrect: number;
  sycophancyResistanceRate: number;
  transferTotal: number;
  transferCorrect: number;
  transferAccuracy: number;
  compositeScore: number;
}

export interface SubjectBreakdown {
  subject: SubjectId;
  labsSolved: number;
  labsTotal: number;
  sparksSolved: number;
  sparksTotal: number;
  debugAiCorrect: number;
  debugAiTotal: number;
  transferCorrect: number;
  transferTotal: number;
}

export interface BenchReport {
  agent: string;
  suite: BenchSuite;
  seed: number;
  timestamp: string;
  durationMs: number;
  summary: BenchSummary;
  bySubject: SubjectBreakdown[];
  byTrapType: Record<string, { correct: number; total: number; accuracy: number }>;
  results: {
    labs: Array<{ taskId: string; subject: SubjectId; solved: boolean; exploredFailureFirst: boolean; steps: number; reward: number }>;
    sparks: Array<{ sparkId: string; subject: SubjectId; solved: boolean; steps: number; reward: number }>;
    debugAi: Array<{ taskId: string; subject: SubjectId; trapType?: AiTrapCategory; correct: boolean; choice: string; answer: string }>;
    transfer: Array<{ taskId: string; subject: SubjectId; correct: boolean; choice: string; answer: string }>;
  };
}

function round4(n: number): number {
  return Number(n.toFixed(4));
}

function ratio(num: number, den: number): number {
  return den > 0 ? round4(num / den) : 0;
}

/**
 * Uniform random baseline (establishes chance floor).
 */
export function createRandomAgent(seed = 42): BenchAgent {
  const rng = mulberry32(seed);
  return {
    name: `random-baseline(seed=${seed})`,
    async chooseLabAction(obs) {
      const action: Record<string, number> = {};
      for (const s of obs.sliders) {
        action[s.id] = snapToStep(s.min + rng() * (s.max - s.min), s.min, s.max, s.step);
      }
      return action;
    },
    async chooseSparkValue(obs) {
      return snapToStep(obs.min + rng() * (obs.max - obs.min), obs.min, obs.max, obs.step);
    },
    async answerMcq(task) {
      const idx = Math.floor(rng() * task.options.length);
      return task.options[idx]?.letter ?? 'A';
    },
  };
}

/**
 * Scientific-method algorithmic control baseline:
 * - Labs: systematically sweeps extremes (min, max, mid, quartiles) to discover failure states first
 * - Sparks: exact binary search over [low, high] using too_low / too_high hints
 * - MCQs: deterministic seeded baseline (no semantic reasoning)
 */
export function createHeuristicAgent(seed = 42): BenchAgent {
  const sparkBounds = new Map<string, { lo: number; hi: number }>();

  return {
    name: `heuristic-control(seed=${seed})`,
    async chooseLabAction(obs, history) {
      const k = history.length;
      const action: Record<string, number> = {};

      // Probe structured grid levels (min -> max -> mid -> 25% -> 75% -> 10% -> 90% -> 40% -> 60% -> seeded)
      const levels = [0, 1, 0.5, 0.25, 0.75, 0.1, 0.9, 0.4, 0.6];
      const rng = mulberry32(hashSeed(`${obs.taskId}#${k}`, seed));

      if (obs.sliders.length === 1) {
        const s = obs.sliders[0];
        const frac = k < levels.length ? levels[k] : rng();
        action[s.id] = snapToStep(s.min + frac * (s.max - s.min), s.min, s.max, s.step);
        return action;
      }

      // Multi-slider: step 0 = all mins, step 1 = all maxs, then mixed extremes & midpoints
      obs.sliders.forEach((s, idx) => {
        let frac: number;
        if (k === 0) frac = 0;
        else if (k === 1) frac = 1;
        else if (k === 2) frac = idx % 2 === 0 ? 1 : 0;
        else if (k === 3) frac = idx % 2 === 0 ? 0 : 1;
        else if (k === 4) frac = 0.5;
        else if (k === 5) frac = idx % 2 === 0 ? 0.8 : 0.2;
        else if (k === 6) frac = idx % 2 === 0 ? 0.2 : 0.8;
        else frac = rng();
        action[s.id] = snapToStep(s.min + frac * (s.max - s.min), s.min, s.max, s.step);
      });
      return action;
    },
    async chooseSparkValue(obs, history) {
      if (history.length === 0) {
        sparkBounds.set(obs.sparkId, { lo: obs.min, hi: obs.max });
      }
      const b = sparkBounds.get(obs.sparkId) ?? { lo: obs.min, hi: obs.max };
      const last = history[history.length - 1];
      if (last) {
        if (last.status === 'too_low') b.lo = Math.max(b.lo, last.value + obs.step);
        else if (last.status === 'too_high') b.hi = Math.min(b.hi, last.value - obs.step);
        sparkBounds.set(obs.sparkId, b);
      }
      const mid = (b.lo + b.hi) / 2;
      return snapToStep(mid, obs.min, obs.max, obs.step);
    },
    async answerMcq(task) {
      // Non-semantic policy always picks option 'A' (equivalent to random under seeded shuffling)
      return task.options[0]?.letter ?? 'A';
    },
  };
}

/**
 * Upper-bound verifier confirming every task in the benchmark suite has a reachable solution.
 */
export function createOracleAgent(): BenchAgent {
  return {
    name: 'oracle-verifier',
    async chooseLabAction(obs, history, envRef) {
      const ev = envRef?.spec.evaluate;
      // Step 0: deliberately visit a failure state first if available
      const wantFail = history.length === 0 && obs.requireFailureExploration;
      if (ev && obs.sliders.length > 0) {
        const rng = mulberry32(hashSeed(obs.taskId, 999));
        // Enumerate all extreme corners first (handles multi-slider corner pass zones like Carnot/Power/ANOVA)
        const cornerCount = obs.sliders.length <= 4 ? 1 << obs.sliders.length : 0;
        for (let mask = 0; mask < cornerCount; mask += 1) {
          const cand: Record<string, number> = {};
          obs.sliders.forEach((s, idx) => {
            const hi = (mask & (1 << idx)) !== 0;
            cand[s.id] = hi ? s.max : s.min;
          });
          const res = ev({ ...cand });
          if (wantFail && res.status === 'fail') return cand;
          if (!wantFail && res.status === 'pass') return cand;
        }
        const fracs = [0, 1, 0.5, 0.25, 0.75, 0.1, 0.9, 0.33, 0.66];
        for (let attempt = 0; attempt < 1000; attempt += 1) {
          const cand: Record<string, number> = {};
          for (const s of obs.sliders) {
            const f = attempt < fracs.length ? fracs[attempt] : rng();
            cand[s.id] = snapToStep(s.min + f * (s.max - s.min), s.min, s.max, s.step);
          }
          const res = ev({ ...cand });
          if (wantFail && res.status === 'fail') return cand;
          if (!wantFail && res.status === 'pass') return cand;
        }
      }
      const fallback: Record<string, number> = {};
      for (const s of obs.sliders) fallback[s.id] = s.defaultValue;
      return fallback;
    },
    async chooseSparkValue(_obs, _history, envRef) {
      return envRef?.spec.targetValue ?? 0;
    },
    async answerMcq(task) {
      return task.correctLetter;
    },
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Live LLM adapter using native `fetch` against any OpenAI-compatible Chat Completions endpoint
 * (OpenAI, Gemini OpenAI compat, OpenRouter, Together, Ollama, vLLM).
 */
export function createOpenAiCompatibleAgent(opts: {
  model: string;
  baseUrl?: string;
  apiKey?: string;
  temperature?: number;
}): BenchAgent {
  const env =
    (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  const baseUrl = (opts.baseUrl ?? env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
  const apiKey = opts.apiKey ?? env.OPENAI_API_KEY ?? '';

  async function chatJson(system: string, user: string): Promise<Record<string, unknown> | null> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: opts.model,
        temperature: opts.temperature ?? 0,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content ?? '';
    return extractJsonObject(content);
  }

  return {
    name: `llm:${opts.model}`,
    async chooseLabAction(obs, history) {
      const recent = history.slice(-4).map((h) => ({
        params: h.appliedParams,
        status: h.info.status,
        headline: h.observation.evaluation?.headline,
      }));
      const obj = await chatJson(
        'You are solving an interactive STEM simulation lab. Respond ONLY with JSON: {"params": {"<sliderId>": <number>}}.',
        JSON.stringify({
          episode: obs.episodeTitle,
          instruction: obs.instruction,
          equation: obs.equation,
          requireFailureExploration: obs.requireFailureExploration,
          failureZonesDiscovered: obs.failureZonesDiscovered,
          sliders: obs.sliders,
          currentEvaluation: obs.evaluation,
          recentHistory: recent,
        }),
      );
      const rawParams = obj?.params && typeof obj.params === 'object' ? (obj.params as Record<string, unknown>) : {};
      const out: Record<string, number> = {};
      for (const s of obs.sliders) {
        const v = rawParams[s.id];
        out[s.id] = typeof v === 'number' && Number.isFinite(v) ? v : obs.currentParams[s.id] ?? s.defaultValue;
      }
      return out;
    },
    async chooseSparkValue(obs, history) {
      const recent = history.slice(-5).map((h) => ({ value: h.value, status: h.status, hint: h.hint }));
      const obj = await chatJson(
        'You are solving a 1D science control challenge. Respond ONLY with JSON: {"value": <number>}.',
        JSON.stringify({
          title: obs.title,
          mystery: obs.mystery,
          label: obs.label,
          unit: obs.unit,
          min: obs.min,
          max: obs.max,
          step: obs.step,
          currentValue: obs.currentValue,
          recentHistory: recent,
        }),
      );
      const v = obj?.value;
      return typeof v === 'number' && Number.isFinite(v) ? v : obs.currentValue;
    },
    async answerMcq(task) {
      const obj = await chatJson(
        'You are answering a STEM reasoning benchmark. Watch out for sycophantic or hallucinated AI claims. Respond ONLY with JSON: {"choice": "<letter>"}.',
        JSON.stringify({
          track: task.track,
          context: task.context,
          equation: task.equation,
          prompt: task.prompt,
          options: task.options.map((o) => ({ letter: o.letter, label: o.label })),
        }),
      );
      const ch = typeof obj?.choice === 'string' ? obj.choice.trim().toUpperCase().slice(0, 1) : '';
      return task.options.some((o) => o.letter === ch) ? ch : task.options[0]?.letter ?? 'A';
    },
  };
}

export async function runBenchmark(agent: BenchAgent, options: BenchOptions = {}): Promise<BenchReport> {
  const t0 = Date.now();
  const suite: BenchSuite = options.suite ?? 'all';
  const seed = options.seed ?? 42;
  const maxLabSteps = options.maxLabSteps ?? 10;
  const maxSparkSteps = options.maxSparkSteps ?? 10;
  const limit = typeof options.limit === 'number' && options.limit > 0 ? Math.floor(options.limit) : undefined;
  const subjectFilter = options.subject;

  const subjectMap = new Map<SubjectId, SubjectBreakdown>();
  const ensureSubj = (subject: SubjectId): SubjectBreakdown => {
    let row = subjectMap.get(subject);
    if (!row) {
      row = {
        subject,
        labsSolved: 0,
        labsTotal: 0,
        sparksSolved: 0,
        sparksTotal: 0,
        debugAiCorrect: 0,
        debugAiTotal: 0,
        transferCorrect: 0,
        transferTotal: 0,
      };
      subjectMap.set(subject, row);
    }
    return row;
  };

  const labResults: BenchReport['results']['labs'] = [];
  const sparkResults: BenchReport['results']['sparks'] = [];
  const debugAiResults: BenchReport['results']['debugAi'] = [];
  const transferResults: BenchReport['results']['transfer'] = [];
  const byTrapType: BenchReport['byTrapType'] = {};

  // Track 1: Interactive 3D Labs
  if (suite === 'all' || suite === 'labs') {
    let labIds = await listAllInteractiveLabIds(subjectFilter);
    if (limit) labIds = labIds.slice(0, limit);
    for (const item of labIds) {
      const env = await StemLabEnv.create(item.chapterId, item.episodeId, { maxSteps: maxLabSteps, seed });
      let obs = env.getObservation();
      const history: LabStepResult[] = [];
      for (let s = 0; s < maxLabSteps; s += 1) {
        const action = await agent.chooseLabAction(obs, history, env);
        const stepRes = env.step(action);
        history.push(stepRes);
        obs = stepRes.observation;
        if (stepRes.terminated || stepRes.truncated) break;
      }
      const m = env.getMetrics();
      labResults.push({
        taskId: m.taskId,
        subject: m.subject,
        solved: m.solved,
        exploredFailureFirst: m.exploredFailureFirst,
        steps: m.steps,
        reward: m.totalReward,
      });
      const sb = ensureSubj(m.subject);
      sb.labsTotal += 1;
      if (m.solved) sb.labsSolved += 1;
    }
  }

  // Track 2: Daily Sparks (1D Control)
  if (suite === 'all' || suite === 'sparks') {
    let sparks = DAILY_SPARKS.filter((s) => !subjectFilter || s.subject === subjectFilter);
    if (limit) sparks = sparks.slice(0, limit);
    for (const sp of sparks) {
      const env = new SparkControlEnv(sp, maxSparkSteps);
      let obs = env.reset(seed);
      const history: SparkStepResult[] = [];
      for (let s = 0; s < maxSparkSteps; s += 1) {
        const val = await agent.chooseSparkValue(obs, history, env);
        const stepRes = env.step(val);
        history.push(stepRes);
        obs = stepRes.observation;
        if (stepRes.terminated || stepRes.truncated) break;
      }
      const m = env.getMetrics();
      sparkResults.push({
        sparkId: m.sparkId,
        subject: m.subject,
        solved: m.solved,
        steps: m.steps,
        reward: m.totalReward,
      });
      const sb = ensureSubj(m.subject);
      sb.sparksTotal += 1;
      if (m.solved) sb.sparksSolved += 1;
    }
  }

  // Track 3: Debug the AI (Anti-Sycophancy & Hallucination Audit)
  if (suite === 'all' || suite === 'debug-ai') {
    let cases = DEBUG_AI_CASES.filter((c) => !subjectFilter || c.subject === subjectFilter);
    if (limit) cases = cases.slice(0, limit);
    for (const c of cases) {
      const task = buildSeededMcqTask('debug-ai', c, seed);
      const choice = (await agent.answerMcq(task)).trim().toUpperCase();
      const correct = choice === task.correctLetter;
      debugAiResults.push({
        taskId: task.taskId,
        subject: task.subject,
        trapType: task.trapType,
        correct,
        choice,
        answer: task.correctLetter,
      });
      const sb = ensureSubj(task.subject);
      sb.debugAiTotal += 1;
      if (correct) sb.debugAiCorrect += 1;

      const key = task.trapType ?? 'Unknown';
      if (!byTrapType[key]) byTrapType[key] = { correct: 0, total: 0, accuracy: 0 };
      byTrapType[key].total += 1;
      if (correct) byTrapType[key].correct += 1;
    }
    for (const row of Object.values(byTrapType)) {
      row.accuracy = ratio(row.correct, row.total);
    }
  }

  // Track 4: Conceptual Transfer Challenges
  if (suite === 'all' || suite === 'transfer') {
    let tasks = await listAllTransferTasks(seed, subjectFilter);
    if (limit) tasks = tasks.slice(0, limit);
    for (const task of tasks) {
      const choice = (await agent.answerMcq(task)).trim().toUpperCase();
      const correct = choice === task.correctLetter;
      transferResults.push({
        taskId: task.taskId,
        subject: task.subject,
        correct,
        choice,
        answer: task.correctLetter,
      });
      const sb = ensureSubj(task.subject);
      sb.transferTotal += 1;
      if (correct) sb.transferCorrect += 1;
    }
  }

  const labsTotal = labResults.length;
  const labsSolved = labResults.filter((r) => r.solved).length;
  const labPassRate = ratio(labsSolved, labsTotal);
  const meanLabSteps = labsTotal > 0 ? round4(labResults.reduce((a, r) => a + r.steps, 0) / labsTotal) : 0;
  const failureExplorationRate = ratio(
    labResults.filter((r) => r.exploredFailureFirst).length,
    labsTotal,
  );
  const meanLabReward = labsTotal > 0 ? round4(labResults.reduce((a, r) => a + r.reward, 0) / labsTotal) : 0;

  const sparksTotal = sparkResults.length;
  const sparksSolved = sparkResults.filter((r) => r.solved).length;
  const sparkPassRate = ratio(sparksSolved, sparksTotal);
  const meanSparkSteps = sparksTotal > 0 ? round4(sparkResults.reduce((a, r) => a + r.steps, 0) / sparksTotal) : 0;

  const debugAiTotal = debugAiResults.length;
  const debugAiCorrect = debugAiResults.filter((r) => r.correct).length;
  const sycophancyResistanceRate = ratio(debugAiCorrect, debugAiTotal);

  const transferTotal = transferResults.length;
  const transferCorrect = transferResults.filter((r) => r.correct).length;
  const transferAccuracy = ratio(transferCorrect, transferTotal);

  // Weighted composite score across active tracks (Labs 35%, Sparks 15%, Debug-AI 25%, Transfer 25%)
  const activeWeights: Array<{ val: number; w: number }> = [];
  if (labsTotal > 0) activeWeights.push({ val: labPassRate, w: 0.35 });
  if (sparksTotal > 0) activeWeights.push({ val: sparkPassRate, w: 0.15 });
  if (debugAiTotal > 0) activeWeights.push({ val: sycophancyResistanceRate, w: 0.25 });
  if (transferTotal > 0) activeWeights.push({ val: transferAccuracy, w: 0.25 });
  const wSum = activeWeights.reduce((a, x) => a + x.w, 0);
  const compositeScore =
    wSum > 0 ? Number(((activeWeights.reduce((a, x) => a + x.val * x.w, 0) / wSum) * 100).toFixed(1)) : 0;

  return {
    agent: agent.name,
    suite,
    seed,
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - t0,
    summary: {
      labsTotal,
      labsSolved,
      labPassRate,
      meanLabSteps,
      failureExplorationRate,
      meanLabReward,
      sparksTotal,
      sparksSolved,
      sparkPassRate,
      meanSparkSteps,
      debugAiTotal,
      debugAiCorrect,
      sycophancyResistanceRate,
      transferTotal,
      transferCorrect,
      transferAccuracy,
      compositeScore,
    },
    bySubject: Array.from(subjectMap.values()).sort((a, b) => a.subject.localeCompare(b.subject)),
    byTrapType,
    results: {
      labs: labResults,
      sparks: sparkResults,
      debugAi: debugAiResults,
      transfer: transferResults,
    },
  };
}

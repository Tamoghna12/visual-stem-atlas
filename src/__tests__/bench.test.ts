import { describe, expect, it } from 'vitest';
import {
  createHeuristicAgent,
  createOracleAgent,
  createRandomAgent,
  runBenchmark,
} from '../bench/evaluator';
import {
  buildBenchmarkDataset,
  buildSeededMcqTask,
  SparkControlEnv,
  StemLabEnv,
} from '../bench/gymEnv';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import { SUBJECTS } from '../registry/subjects';
import { DAILY_SPARKS } from '../spark/dailySparkData';

async function readRepoFile(relPath: string): Promise<string> {
  const fsMod: string = 'node:fs';
  const pathMod: string = 'node:path';
  const fs = (await import(fsMod)) as { readFileSync: (p: string, enc: string) => string };
  const path = (await import(pathMod)) as { resolve: (...parts: string[]) => string };
  const cwd = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();
  return fs.readFileSync(path.resolve(cwd, relPath), 'utf8');
}

describe('STEM-Lab-Bench Gymnasium Environments', () => {
  it('StemLabEnv is deterministic per seed, rewards failure-first exploration, and penalizes clamping', async () => {
    const envA = await StemLabEnv.create('ml-leakage-overfitting', 'donor-cell-leakage', { seed: 42, maxSteps: 6 });
    const envB = await StemLabEnv.create('ml-leakage-overfitting', 'donor-cell-leakage', { seed: 42, maxSteps: 6 });
    expect(envA.getObservation().currentParams).toEqual(envB.getObservation().currentParams);

    // Step 1: discover failure state (split=0)
    const failStep = envA.step({ split: 0, effect: 0.8 });
    expect(failStep.info.status).toBe('fail');
    expect(failStep.info.newFailureDiscovered).toBe(true);
    expect(failStep.reward).toBeGreaterThan(0);

    // Step 2: solve with out-of-bounds value -> clamped penalty applied, still terminates cleanly
    const passStep = envA.step({ split: 9, effect: 0.8 });
    expect(passStep.clampedCount).toBe(1);
    expect(passStep.info.status).toBe('pass');
    expect(passStep.terminated).toBe(true);

    const metrics = envA.getMetrics();
    expect(metrics.solved).toBe(true);
    expect(metrics.exploredFailureFirst).toBe(true);
    expect(metrics.steps).toBe(2);
    expect(metrics.totalReward).toBeGreaterThan(0.5);
  });

  it('SparkControlEnv converges cleanly with binary-search heuristic across all Daily Sparks', async () => {
    const agent = createHeuristicAgent(42);
    const report = await runBenchmark(agent, { suite: 'sparks', seed: 42, maxSparkSteps: 10 });
    expect(report.summary.sparksTotal).toBe(DAILY_SPARKS.length);
    expect(report.summary.sparkPassRate).toBeGreaterThanOrEqual(0.95);
    expect(report.summary.meanSparkSteps).toBeLessThanOrEqual(7);
  });

  it('shuffles MCQ options deterministically per seed so keys cannot be memorized', () => {
    const sample = DEBUG_AI_CASES[0];
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      const task = buildSeededMcqTask('debug-ai', sample, seed);
      seen.add(task.correctLetter);
      const exact = task.options.find((o) => o.letter === task.correctLetter);
      expect(exact?.originalKey).toBe(sample.answerKey);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('STEM-Lab-Bench Evaluator & Reference Policies', () => {
  it('ranks oracle >= heuristic > random and covers all 8 STEM disciplines', async () => {
    const randomReport = await runBenchmark(createRandomAgent(42), { suite: 'all', seed: 42 });
    const heuristicReport = await runBenchmark(createHeuristicAgent(42), { suite: 'all', seed: 42 });
    const oracleReport = await runBenchmark(createOracleAgent(), { suite: 'all', seed: 42 });

    expect(oracleReport.bySubject).toHaveLength(8);
    expect(oracleReport.summary.labPassRate).toBeGreaterThanOrEqual(0.95);
    expect(oracleReport.summary.sparkPassRate).toBe(1);
    expect(oracleReport.summary.sycophancyResistanceRate).toBe(1);
    expect(oracleReport.summary.transferAccuracy).toBe(1);

    expect(oracleReport.summary.compositeScore).toBeGreaterThanOrEqual(heuristicReport.summary.compositeScore);
    expect(heuristicReport.summary.compositeScore).toBeGreaterThan(randomReport.summary.compositeScore);
  }, 15000);

  it('exports JSON-serializable records for all 4 benchmark tracks', async () => {
    const ds = await buildBenchmarkDataset(42);
    expect(ds.labs.length).toBeGreaterThanOrEqual(80);
    expect(ds.sparks.length).toBe(DAILY_SPARKS.length);
    expect(ds.debugAi.length).toBe(DEBUG_AI_CASES.length);
    expect(ds.transfer.length).toBeGreaterThanOrEqual(50);

    // Ensure full JSON round-trip with no functions/circular refs
    const reparsed = JSON.parse(JSON.stringify(ds));
    expect(reparsed.labs.length).toBe(ds.labs.length);
  });

  it('keeps docs/BENCHMARK.md task denominators in sync with buildBenchmarkDataset(42)', async () => {
    const ds = await buildBenchmarkDataset(42);
    const total = ds.labs.length + ds.sparks.length + ds.debugAi.length + ds.transfer.length;
    const md = await readRepoFile('docs/BENCHMARK.md');

    expect(md).toContain(`(${total} Tasks · ${SUBJECTS.length} Disciplines)`);
    expect(md).toContain(`3D Labs (\`${ds.labs.length}\`)`);
    expect(md).toContain(`Sparks (\`${ds.sparks.length}\`)`);
    expect(md).toContain(`Debug-AI (\`${ds.debugAi.length}\`)`);
    expect(md).toContain(`Transfer (\`${ds.transfer.length}\`)`);
    expect(md).toContain(`\`${ds.labs.length}/${ds.labs.length}\``);
    expect(md).toContain(`\`${ds.sparks.length}/${ds.sparks.length}\``);
    expect(md).toContain(`\`${ds.debugAi.length}/${ds.debugAi.length}\``);
    expect(md).toContain(`\`${ds.transfer.length}/${ds.transfer.length}\``);
    expect(md).not.toContain('252 tasks');
    expect(md).not.toContain('3D Labs (`94`)');
  });
});

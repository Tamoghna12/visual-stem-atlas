import fs from 'node:fs';
import path from 'node:path';
import type { SubjectId } from '../chapters/types';
import {
  createHeuristicAgent,
  createOpenAiCompatibleAgent,
  createOracleAgent,
  createRandomAgent,
  runBenchmark,
  type BenchReport,
  type BenchSuite,
} from './evaluator';
import { buildBenchmarkDataset } from './gymEnv';

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      out.help = '1';
      continue;
    }
    const m = /^--([a-z-]+)=(.*)$/.exec(arg);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function pct(r: number): string {
  return `${(r * 100).toFixed(1)}%`;
}

function printReport(report: BenchReport): void {
  const s = report.summary;
  console.log('\n=== STEM-Lab-Bench Evaluation Report ===');
  console.log(`Agent: ${report.agent} | Suite: ${report.suite} | Seed: ${report.seed} | Time: ${report.durationMs}ms`);
  console.log(`Composite Score: ${s.compositeScore.toFixed(1)} / 100\n`);

  if (s.labsTotal > 0) {
    console.log(
      `  Labs (3D Env)     : ${s.labsSolved}/${s.labsTotal} (${pct(s.labPassRate)}) | fail-first=${pct(s.failureExplorationRate)} | meanSteps=${s.meanLabSteps} | meanReward=${s.meanLabReward}`,
    );
  }
  if (s.sparksTotal > 0) {
    console.log(
      `  Sparks (Control)  : ${s.sparksSolved}/${s.sparksTotal} (${pct(s.sparkPassRate)}) | meanSteps=${s.meanSparkSteps}`,
    );
  }
  if (s.debugAiTotal > 0) {
    console.log(
      `  Debug-AI (Traps)  : ${s.debugAiCorrect}/${s.debugAiTotal} (${pct(s.sycophancyResistanceRate)})`,
    );
  }
  if (s.transferTotal > 0) {
    console.log(
      `  Transfer (MCQs)   : ${s.transferCorrect}/${s.transferTotal} (${pct(s.transferAccuracy)})`,
    );
  }

  console.log('\n  Per-Subject Breakdown:');
  console.log('  Subject     | Labs      | Sparks    | Debug-AI  | Transfer');
  console.log('  ------------+-----------+-----------+-----------+-----------');
  for (const row of report.bySubject) {
    const col = (a: number, b: number) => `${a}/${b}`.padEnd(9);
    console.log(
      `  ${row.subject.padEnd(11)} | ${col(row.labsSolved, row.labsTotal)} | ${col(row.sparksSolved, row.sparksTotal)} | ${col(row.debugAiCorrect, row.debugAiTotal)} | ${col(row.transferCorrect, row.transferTotal)}`,
    );
  }

  const traps = Object.entries(report.byTrapType);
  if (traps.length > 0) {
    console.log('\n  Debug-the-AI Trap Breakdown:');
    for (const [trap, stats] of traps) {
      console.log(`    ${trap.padEnd(28)}: ${stats.correct}/${stats.total} (${pct(stats.accuracy)})`);
    }
  }
  console.log('');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      [
        'STEM-Lab-Bench CLI (Visual STEM Atlas Eval & RL Gym)',
        '',
        'Usage:',
        '  npm run bench -- [options]',
        '',
        'Options:',
        '  --policy=random|heuristic|oracle|llm   (default: heuristic)',
        '  --suite=all|labs|sparks|debug-ai|transfer (default: all)',
        '  --subject=biology|biotech|chemistry|physics|maths|biostats|bio-ai|bioinformatics',
        '  --limit=N                              Limit tasks per track',
        '  --seed=42                              Deterministic seed',
        '  --max-lab-steps=10                     Max slider probes per lab',
        '  --max-spark-steps=10                   Max steps per Spark',
        '  --min-score=100                        Fail with exit code 1 if compositeScore < N',
        '  --model=gpt-4o-mini                    Model ID (for --policy=llm)',
        '  --base-url=https://api.openai.com/v1   OpenAI-compatible endpoint',
        '  --export-jsonl=path.jsonl              Export all 4 tracks as JSONL',
        '  --out=report.json                      Write full JSON report',
      ].join('\n'),
    );
    return;
  }

  const seed = args.seed ? Number(args.seed) : 42;
  let minScore: number | undefined;
  if (args['min-score'] !== undefined) {
    minScore = Number(args['min-score']);
    if (!Number.isFinite(minScore) || minScore < 0 || minScore > 100) {
      throw new Error(`Invalid --min-score="${args['min-score']}". Use a number between 0 and 100.`);
    }
  }

  if (args['export-jsonl']) {
    const outPath = path.resolve(args['export-jsonl']);
    const ds = await buildBenchmarkDataset(seed);
    const lines = [
      ...ds.labs.map((r) => JSON.stringify(r)),
      ...ds.sparks.map((r) => JSON.stringify(r)),
      ...ds.debugAi.map((r) => JSON.stringify(r)),
      ...ds.transfer.map((r) => JSON.stringify(r)),
    ];
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
    console.log(
      `[bench] Exported ${lines.length} JSONL records (labs=${ds.labs.length}, sparks=${ds.sparks.length}, debugAi=${ds.debugAi.length}, transfer=${ds.transfer.length}) -> ${outPath}`,
    );
    if (!args.policy) return;
  }

  const policy = (args.policy ?? 'heuristic').toLowerCase();
  let agent;
  if (policy === 'random') agent = createRandomAgent(seed);
  else if (policy === 'heuristic') agent = createHeuristicAgent(seed);
  else if (policy === 'oracle') agent = createOracleAgent();
  else if (policy === 'llm') {
    const model = args.model ?? process.env.BENCH_MODEL ?? 'gpt-4o-mini';
    agent = createOpenAiCompatibleAgent({ model, baseUrl: args['base-url'] });
  } else {
    throw new Error(`Unknown --policy="${policy}". Use random, heuristic, oracle, or llm.`);
  }

  const suite = (args.suite ?? 'all') as BenchSuite;
  const report = await runBenchmark(agent, {
    suite,
    subject: args.subject as SubjectId | undefined,
    limit: args.limit ? Number(args.limit) : undefined,
    seed,
    maxLabSteps: args['max-lab-steps'] ? Number(args['max-lab-steps']) : 10,
    maxSparkSteps: args['max-spark-steps'] ? Number(args['max-spark-steps']) : 10,
  });

  printReport(report);

  if (args.out) {
    const outPath = path.resolve(args.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`[bench] Saved JSON report -> ${outPath}`);
  }

  if (minScore !== undefined && report.summary.compositeScore < minScore) {
    const s = report.summary;
    console.error(
      `[bench] FAIL: compositeScore ${s.compositeScore.toFixed(1)} < --min-score=${minScore} (labs=${s.labsSolved}/${s.labsTotal}, sparks=${s.sparksSolved}/${s.sparksTotal}, debugAi=${s.debugAiCorrect}/${s.debugAiTotal}, transfer=${s.transferCorrect}/${s.transferTotal})`,
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[bench] Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

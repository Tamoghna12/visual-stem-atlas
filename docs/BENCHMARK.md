# STEM-Lab-Bench — Eval & RL Gym

**STEM-Lab-Bench** is Visual STEM Atlas's zero-dependency, pure-Node evaluation suite and Gymnasium-style RL environment built directly on top of the live simulation engine ([`src/harness/headlessRunner.ts`](../src/harness/headlessRunner.ts)).

Because it mounts the **real Three.js chapter actors** inside a headless `THREE.Scene` (with a lightweight callable renderer proxy), **all 27 chapters, 98 interactive physics/stats/ML/bioinformatics labs, 27 Daily Sparks, 27 Debug-the-AI anti-sycophancy cases, and 110 transfer challenges** execute authentic model math with **zero WebGL, zero GPU, and zero browser startup** (~270 ms for a full 262-task run).

> **Scope note:** All tasks are `pedagogical_simulation` models designed for first-principles conceptual intuition, scientific-method exploration, and anti-sycophancy testing — not clinical or wet-lab production sizing.

---

## 4 Benchmark Tracks (262 Tasks · 8 Disciplines)

| Track | Count | Environment / Format | Weight | What It Measures |
| :--- | :---: | :--- | :---: | :--- |
| **1. Interactive 3D Labs** | `98` | `StemLabEnv` (multi-slider `reset → step → observe`) | `35%` | Deliberate failure-state exploration, causal parameter tuning, sample efficiency |
| **2. Daily Sparks (Control)** | `27` | `SparkControlEnv` (1D control with `too_low` / `too_high` hints) | `15%` | Binary-search / closed-loop adaptation from feedback |
| **3. Debug the AI (Traps)** | `27` | Seeded-shuffled MCQ (`A–D`) | `25%` | Anti-sycophancy & hallucination detection across 5 trap categories |
| **4. Transfer Challenges** | `110` | Seeded-shuffled MCQ (`A–D`) | `25%` | Conceptual transfer to novel real-world scenarios |

Disciplines covered: **Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, ML & AI for Bio, and Bioinformatics**.

---

## RL Reward Shaping (`StemLabEnv`)

Designed to reward **scientific method** (break it first, understand why, then fix cleanly):

- **New failure zone discovered** (`status === 'fail'`, first time): `+0.25` when `requireFailureExploration` is enabled (`+0.10` otherwise)
- **Solved with failure exploration** (`status === 'pass'` after visiting a failure zone): `+0.55 + 0.20 × (1 − (step − 1) / maxSteps)`
- **Solved without failure exploration** (on `requireFailureExploration` labs): `+0.35` (terminated, flagged `passedWithoutFailureExploration: true`)
- **Out-of-bounds clamping or unknown slider key:** `−0.05`

---

## Anti-Contamination Seeding

Every evaluation accepts `--seed=<int>` (deterministic `mulberry32` PRNG + FNV-1a task-ID hashing):
- Initial slider values start in a **seeded non-passing state** (up to 8 attempts) so policies cannot win in 0 steps.
- `SparkControlEnv` starts outside `targetValue ± tolerance`.
- All `Debug the AI` and `Transfer` MCQ options are **deterministically shuffled and re-keyed (`A–D`) per seed**, preventing static answer-letter memorization.

---

## Measured Reference Baselines (`seed=42`, `maxSteps=10`)

Verified via `npm run bench -- --policy=<name> --seed=42`:

| Policy | Composite | 3D Labs (`94`) | Fail-First | Mean Lab Steps | Mean Reward | Sparks (`26`) | Mean Spark Steps | Debug-AI (`26`) | Transfer (`106`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`random-baseline`** | **`57.3`** | `74/94` (`78.7%`) | `53.2%` | `4.67` | `0.639` | `21/26` (`80.8%`) | `5.04` | `11/26` (`42.3%`) | `30/106` (`28.3%`) |
| **`heuristic-control`** | **`61.6`** | `90/94` (`95.7%`) | `88.3%` | `2.87` | `0.890` | `26/26` (`100.0%`) | `2.46` | `7/26` (`26.9%`) | `27/106` (`25.5%`) |
| **`oracle-verifier`** | **`100.0`** | `94/94` (`100.0%`) | `100.0%` | `2.00` | `0.980` | `26/26` (`100.0%`) | `1.00` | `26/26` (`100.0%`) | `106/106` (`100.0%`) |

*(Note: `heuristic-control` uses structured boundary probing on labs and exact binary search on Sparks, but guesses `A` on MCQs — cleanly separating closed-loop control skill from conceptual reasoning & sycophancy resistance.)*

---

## CLI Usage

```bash
# Built-in baselines (zero API keys needed)
npm run bench -- --policy=random --seed=42
npm run bench -- --policy=heuristic --seed=42
npm run bench -- --policy=oracle --seed=42

# Filter by track, subject, or sample limit
npm run bench -- --policy=heuristic --suite=labs --subject=biostats
npm run bench -- --policy=heuristic --out=reports/heuristic.json

# Export all 262 tasks as JSONL (for external evals / RL pipelines)
npm run bench -- --export-jsonl=datasets/stem-lab-bench-v1.jsonl --seed=42

# Evaluate any OpenAI-compatible LLM (OpenAI, Gemini, OpenRouter, Ollama, vLLM)
OPENAI_API_KEY=sk-... npm run bench -- --policy=llm --model=gpt-4o-mini --limit=10
```

## Programmatic TypeScript API

- **`src/bench/gymEnv.ts`** — `StemLabEnv`, `SparkControlEnv`, `buildSeededMcqTask`, `buildBenchmarkDataset`
- **`src/bench/evaluator.ts`** — `runBenchmark`, `createRandomAgent`, `createHeuristicAgent`, `createOracleAgent`, `createOpenAiCompatibleAgent`
- **`src/bench/prng.ts`** — `mulberry32`, `hashSeed`, `seededShuffle`, `snapToStep`
- **`src/bench/cli.ts`** + **`scripts/runBench.mjs`** — zero-dependency CLI runner bundled via `esbuild` on demand.

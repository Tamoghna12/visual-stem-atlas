# Visual STEM Atlas (`stem·3d`)

An interactive **3D STEM learning atlas & AI-agent lab harness** covering **27 chapters, 110 hands-on 3D labs, 177 glossary terms, and 27 anti-sycophancy Debug-the-AI cases** across **8 disciplines**: **Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, ML & AI for Bio, and Bioinformatics** — built with Three.js, TypeScript, Vite, and Vercel Functions.

- **Live Site:** [https://visual-stem-atlas.vercel.app](https://visual-stem-atlas.vercel.app)
- **Remote MCP Server (Zero Auth):** `https://visual-stem-atlas.vercel.app/api/mcp` ([Discovery JSON](https://visual-stem-atlas.vercel.app/api/mcp))
- **5-Min Adaptive Diagnostic:** [https://visual-stem-atlas.vercel.app/diagnostic/](https://visual-stem-atlas.vercel.app/diagnostic/)
- **Educator Studio & Authoring Kit:** [https://visual-stem-atlas.vercel.app/teach/](https://visual-stem-atlas.vercel.app/teach/)
- **Lab Calculators (100% Local CSV):** [https://visual-stem-atlas.vercel.app/tools/](https://visual-stem-atlas.vercel.app/tools/)
- **Debug the AI Tutor:** [https://visual-stem-atlas.vercel.app/debug-ai/](https://visual-stem-atlas.vercel.app/debug-ai/)
- **Developer & AI Agent API Docs:** [https://visual-stem-atlas.vercel.app/docs/](https://visual-stem-atlas.vercel.app/docs/)
- **OpenAPI 3.1 Spec:** [`/openapi.json`](https://visual-stem-atlas.vercel.app/openapi.json) · **LLM Discovery Index:** [`/llms.txt`](https://visual-stem-atlas.vercel.app/llms.txt)
- **AI Agent Guide:** [`AGENTS.md`](AGENTS.md) · **Agent Skill:** [`skills/visual-stem-atlas/SKILL.md`](skills/visual-stem-atlas/SKILL.md)

---

## Why This Exists (Learning & Grounding in the Age of AI Agents)

Text-based AI agents solve homework effortlessly while silently eroding spatial intuition, productive failure, and statistical rigor — and routinely hallucinate thermodynamics, p-values, or biological ML validation. Every episode in **Visual STEM Atlas** uses a deterministic 3D simulation engine for both **students** and **AI agents**:

1. **Predict** — Commit to a hypothesis before the simulation runs (zero penalty for guessing).
2. **Failure-First 3D Experiment** — Manipulate live 3D variables and break the system first (leak patient donors across train/test, inflate AUROC on 1% prevalence, p-hack underpowered mice, overheat Haber-Bosch) before locking in the working solution.
3. **Transfer Challenge** — Apply the mechanism to a brand-new real-world scenario with targeted `whyWrong` explanations.
4. **Stateless Classroom Proof Card** — Teachers generate zero-login `?assign=v1.*` focus links (with optional **Variant Seed**) and check Proof Cards locally using **formative integrity checksums** (deters casual edits; not cryptographic proctoring) alongside the student's **Causal Explain-Back**.
5. **Debug the AI (27/27 Cases)** — Expose realistic AI sycophancy traps, spatial-blindness errors, data-leakage mirages, and law hallucinations using live 3D evidence — one dedicated challenge per chapter.
6. **Parameterized 3D Formula Sandbox (`?sandbox=1&model=<ch>&ep=<ep>&params=k:v&goal=...`)** — Jump straight into any chapter's exact episode, pre-configured slider state, and contextual `&goal=` banner from an AI chat to sanity-check homework or inspect a failure mode.
7. **Zero-Auth Remote MCP Server + Inline MCP App UI (`/api/mcp`)** — AI agents (Claude, Cursor, Antigravity, ChatGPT, custom agents) can search all 110 labs, run deterministic pedagogical simulations headlessly, render an interactive SEP-1865 MCP App inline (`ui://visual-stem-atlas/lab.html`), open privacy-safe local calculators, and hand learners parameterized 3D links.
8. **6 Client-Side BYO-Data Exact Calculators (`#/tools`)** — Paste or upload your own CSV/AGP for **Power & Sample Size**, **Volcano / BH-FDR**, **Kaplan–Meier + Log-Rank**, **ROC / PR / Calibration**, **Donor Leakage & Batch Audit**, and **SAM Flags, BED & N50/AGP** (`scope: "exact_calculator"` — *your data never leaves your browser*), with publication SVG export and LaTeX summaries.
9. **Portable Learning Passport & Formative SVG Certificates** — Zero-login cross-device progress sync (`p1.*` tokens & JSON export/import) plus `CERT-XXXXXX` formative integrity checksum SVG mastery certificates.
10. **Adaptive 5-Min Diagnostic (`#/diagnostic`)** — Calibrated 32-item 1PL check across all 8 disciplines with confidence calibration to detect overconfident blindspots and prescribe exact 3D Sandbox (`&goal=`) labs & calculators.
11. **Educator Studio & Custom Lab Authoring Kit (`#/teach`)** — 7 curated Course Packs, local Batch Proof Card Grader with RFC-4180 CSV export, and a zero-`eval()` Custom Lab Authoring Kit with live SVG response curves and TypeScript PR boilerplate.

---

## Connect Your AI Agent (Remote MCP Server)

Visual STEM Atlas exposes a stateless Streamable HTTP **MCP Server** (`JSON-RPC 2.0`, protocol `2025-03-26`, zero API key required):

**Claude Desktop / Cursor / Antigravity / Windsurf (`mcpServers`):**

```json
{
  "mcpServers": {
    "visual-stem-atlas": {
      "url": "https://visual-stem-atlas.vercel.app/api/mcp"
    }
  }
}
```

**VS Code / GitHub Copilot (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "visual-stem-atlas": {
      "type": "http",
      "url": "https://visual-stem-atlas.vercel.app/api/mcp"
    }
  }
}
```

**Install the Agent Skill:**

```bash
npx skills add Tamoghna12/visual-stem-atlas
```

See [`AGENTS.md`](AGENTS.md) for the full intent-to-tool decision matrix, guardrails, and contributor invariants.

### MCP Tools (9)

| Tool | Purpose |
| :--- | :--- |
| `atlas_search` | Search all 27 courses, 110 labs, 177 glossary terms, 27 Debug-the-AI traps, and cross-subject pathways |
| `atlas_get_lab` | Inspect sliders, bounds, governing equations, objectives, misconceptions, and model simplifications (`includeAnswers` defaults to `false` for Socratic tutoring) |
| `atlas_step_lab` | Run a lab's deterministic pedagogical model at custom slider values and return `{ evaluation, deepLinks }` (supports optional `goal` & inline MCP App `structuredContent`) |
| `atlas_get_debug_ai_case` | Fetch one or more anti-sycophancy / AI hallucination traps |
| `atlas_get_pathway` | Retrieve curated first-principles cross-subject learning pathways |
| `atlas_build_embed` | Build ready-to-share parameterized 3D Sandbox/Embed URLs and `<iframe>` snippets (supports optional `goal` & inline MCP App UI) |
| `atlas_open_calculator` | Open one of 6 privacy-safe client-side BYO-Data exact calculators (`#/tools?tool=<id>`, `scope: "exact_calculator"`) — raw user files are never uploaded |
| `atlas_diagnose_gaps` | Run the adaptive 5-min STEM & Bio-AI diagnostic (starter questions or scored prescription report with blindspots & `&goal=` links) |
| `atlas_create_assignment` | Generate a zero-login Classroom Focus Mode `?assign=v1.*` link + LMS Markdown rubric for any chapter |

**Quick `curl` tests:**

```bash
# 1. Step a 3D lab in failure mode with a contextual &goal= handoff banner
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"atlas_step_lab","arguments":{"chapterId":"ml-leakage-overfitting","episodeId":"donor-cell-leakage","params":{"split":0,"effect":0.8},"goal":"Watch donor memorization collapse on unseen patients"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp

# 2. Fetch starter questions for the 5-min PhD Bio-AI diagnostic
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"atlas_diagnose_gaps","arguments":{"track":"phd-bio-ai"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp

# 3. Generate a zero-login Classroom Focus Mode assignment link + LMS rubric
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"atlas_create_assignment","arguments":{"chapterId":"ml-leakage-overfitting","episodes":[1,2],"variantSeed":"BIO-26"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

Also exposes 5 MCP Resources (`atlas://catalog`, `atlas://glossary`, `atlas://pathways`, `atlas://debug-ai`, and SEP-1865 MCP App `ui://visual-stem-atlas/lab.html`), 1 Resource Template (`atlas://chapter/{chapterId}`), and 2 Prompts (`teach_first_principles`, `audit_misconception_trap`).

---

## Curriculum Matrix (8 Disciplines · 27 Live Chapters · 110 3D Labs)

| Discipline | Tier 1 · Foundations | Tier 2 · Mechanisms | Tier 3 · Frontiers | Tier 4 · Systems |
| :--- | :--- | :--- | :--- | :--- |
| **Mathematics** | Vectors & Linear Transforms | Eigenvalues & Eigenvectors | Fourier Transforms & Signal Waves | Calculus, Integrals & Gradient Descent |
| **Physics** | Waves, Superposition & Light | Quantum Wave-Particle Duality | Electromagnetic Induction & Fields | Thermodynamics, Heat Engines & Entropy |
| **Chemistry** | Chemical Bonding & Polarity | Enzyme Catalysis & Transition States | Molecular Orbitals & Chirality | Chemical Equilibrium & Le Chatelier |
| **Biology** | From DNA to Protein (6 eps) | Action Potentials & Neurons | Epigenetics & Gene Circuits | ATP Synthase & Cellular Respiration |
| **Biotechnology** | PCR & DNA Amplification | CRISPR-Cas9 Gene Editing | mRNA Vaccines & Lipid Nanoparticles | DNA Sequencing & Gel Electrophoresis |
| **Biostatistics** | Sampling, P-Values & Power | Linear Models, ANOVA & Mixed Effects | Multiple Testing, FDR, PCA & Bayes | Survival, Logistic GLMs & Causal DAGs |
| **ML & AI for Bio** | Splits, Leakage & Overfitting | Metrics, Imbalance & Calibration | *(Wave 3 planned)* | *(Wave 4 planned)* |
| **Bioinformatics** | Bioinformatics Fundamentals | *(Variant Calling planned)* | *(RNA-Seq planned)* | *(Assembly QC planned)* |

### Cross-Subject Learning Pathways (7 Pathways)

| # | Pathway | Courses | Focus |
| :--- | :--- | :---: | :--- |
| **1** | **How Modern AI Actually Learns** | 4 | Vectors, eigenvalues, Fourier transforms & 3D gradient descent |
| **2** | **From DNA Code to Genetic Medicine** | 5 | Central dogma, PCR, CRISPR-Cas9, DNA sequencing & mRNA LNPs |
| **3** | **Thermodynamics & Bioenergetics of Life** | 6 | Polarity, entropy, equilibrium, enzymes, ATP synthase & neurons |
| **4** | **Waves, Fields & Quantum Matter** | 4 | Wave interference, EM induction, quantum duality & chirality |
| **5** | **Synthetic Biology & Neural Circuits** | 3 | Central dogma, epigenetic switches/clocks & action potentials |
| **6** | **Quantitative Life Sciences PhD Toolkit** | 10 | Central dogma & PCR → all 4 Biostatistics courses → both ML & AI for Bio courses → eigenvalues & gradient descent |
| **7** | **Genomics & Bioinformatics Pipeline Mastery** | 5 | Central dogma → DNA sequencing → Bioinformatics Fundamentals → FDR/PCA → ML leakage & calibration |

*(Counts at a glance: **8** disciplines · **27** live chapters · **110** interactive 3D labs · **177** glossary terms · **27** Daily Sparks · **27** Debug-the-AI cases · **7** pathways.)*

---

## Public API & Discovery Endpoints

100% public, read-only, CORS-enabled (`Access-Control-Allow-Origin: *`), zero API keys required.

| Endpoint | Format | Description |
| :--- | :--- | :--- |
| `/api/mcp` | Streamable HTTP MCP | Live stateless MCP JSON-RPC 2.0 server (`GET` returns discovery JSON, `POST` runs tools/resources/prompts) |
| `/openapi.json` | OpenAPI 3.1 JSON | Self-describing schema for all public JSON endpoints and `/api/mcp` |
| `/.well-known/api-catalog` | Linkset JSON | RFC 9727 discovery catalog linking OpenAPI, docs, `llms.txt` & `/api/mcp` |
| `/api/catalog.json` | JSON | All 8 subjects, 27 chapters, cross-subject pathways, deep-link URLs |
| `/api/glossary.json` | JSON | All 177 plain-English STEM glossary definitions with chapter links |
| `/api/chapters/{id}.json` | JSON | Episode objectives, equations, misconceptions & simplifications |
| `/llms.txt` & `/llms-full.txt` | Markdown | Agent guidance, MCP quickstart, deep-link protocol & full curriculum compendium |
| `/` (`Accept: text/markdown`) | Markdown | Content-negotiated agent index with `Vary: Accept` |

### Parameterized Deep-Link Templates
- Parameterized 3D Formula Sandbox: `/?sandbox=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}`
- Parameterized Iframe Embed: `/?embed=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}`
- Guided Episode: `/?model={chapterId}&ep={1..N}` or `/chapters/{chapterId}/{episodeId}/`
- BYO-Data Exact Calculators (100% local CSV/AGP): `/#/tools?tool={power|volcano|km|auroc|leakage|bioinfo}`
- Adaptive 5-Min Diagnostic: `/#/diagnostic?track={full-stem|phd-bio-ai|subject}` or `/#/diagnostic?report=d1.{payload}`
- Educator Studio & Custom Lab Authoring: `/#/teach?tab={assign|grader|author|guides}` or `/#/teach?tab=author&lab=c1.{payload}`
- Debug the AI Lab: `/debug-ai/` or `/#/debug-ai?case={caseId}`
- Daily 60-Second 3D Spark: `/spark/`
- Classroom Focus Mode: `/?assign=v1.{base64urlPayload}`
- Portable Learning Passport Sync: `/?passport=p1.{base64urlPayload}`

---

## Local Development

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # Run Vitest suite (platform integrity + all 110 labs headlessly + MCP + STEM-Lab-Bench + security/parity)
npm run build      # Build app + 151 static GEO pages + OpenAPI 3.1 + bundled api/mcp.js
```

## STEM-Lab-Bench (Eval & RL Gym)

Evaluate LLMs, agents, or RL policies across **262 deterministic headless tasks** (`98` interactive 3D labs, `27` Daily Sparks control tasks, `27` Debug-the-AI anti-sycophancy traps, `110` transfer challenges) — full methodology & measured baselines in [`docs/BENCHMARK.md`](docs/BENCHMARK.md):

```bash
npm run bench -- --policy=heuristic --seed=42
npm run bench -- --export-jsonl=datasets/stem-lab-bench.jsonl
OPENAI_API_KEY=sk-... npm run bench -- --policy=llm --model=gpt-4o-mini
```

Measured reference baselines (`seed=42`, 262 tasks): `random-baseline` **55.1 / 100** · `heuristic-control` **61.5 / 100** (`96.9%` labs, `100.0%` sparks) · `oracle-verifier` **100.0 / 100** (`262/262` verified solvable).

---

## Architecture

- **`AGENTS.md` / `CLAUDE.md` / `.github/copilot-instructions.md` / `skills/visual-stem-atlas/SKILL.md`** — Canonical instructions, decision matrices, and contributor invariants for AI agents.
- **`src/chapters/<subject>/<chapterId>/`** — Modular 3D stage (`stage.ts`), interactive episodes (`episodes.ts`), curriculum metadata (`curriculum.ts`), and chapter registration (`index.ts`).
- **`src/harness/`** — Zero-DOM headless simulation engine (`headlessRunner.ts`), compact URL parameter codec (`deepLinks.ts`), transport-agnostic MCP JSON-RPC 2.0 server (`mcpServer.ts`), SEP-1865 MCP App (`mcpAppClient.ts`), and Vercel Fetch entry (`mcpEntry.ts`).
- **`api/mcp.js`** — Self-contained ESM Vercel Node.js Function bundled via `scripts/buildMcpFunction.mjs` (`esbuild`).
- **`src/calculators/` & `src/diagnostic/`** — Pure zero-DOM exact statistical & bioinformatics calculators (`statsEngine.ts`, `svgCharts.ts`) and 32-item 1PL adaptive diagnostic (`diagnosticEngine.ts`).
- **`src/registry/`** — Single source of truth for subjects, chapters, tiers, equations, hooks, pathways, curriculum index, and dependency-free `routeManifest.ts`.
- **`src/core/`** — `CameraRig`, `SheetRunner` (Autoplay Off by default), `DirectorHelpers`, `AssignmentSession`, `ProgressTracker`, `passport.ts`, `educatorKit.ts`, `authorKit.ts` (zero-`eval()` formula parser), `SpacedReview`, `Router`, and `sandboxProbe`.
- **`src/ui/` & `src/debugAi/` & `src/spark/` & `src/map/`** — Study Platform homepage, Guided Tour, 3D Knowledge Map (`#/map`), Multi-Mode Formula Sandbox (`?sandbox=1`), Debug-the-AI (`#/debug-ai`), Daily Spark (`#/spark`), `calculatorsView.ts`, `diagnosticView.ts`, `educatorStudio.ts`, and `passportModal.ts`.
- **`scripts/geoPlugin.ts`** — Vite build plugin generating pre-rendered static HTML, `Schema.org` JSON-LD, OpenAPI 3.1, static JSON APIs, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and `robots.txt`.
- **`middleware.ts`** — Vercel Routing Middleware providing real HTTP `404` responses (RFC 9457 `application/problem+json` for `/api/*`, Markdown for agents, HTML for browsers) and `Accept: text/markdown` negotiation with `Vary: Accept`.

## Audience, License & Privacy

Co-equal support for **Foundational STEM learners & educators** (high school, AP, IB, intro college) and **Graduate / PhD Bio-AI & Bioinformatics researchers**, plus AI-agent and evaluation teams. All `v2.6.0`–`v3.0.0` chapters, 3D labs, calculators, diagnostics, Educator Studio tools, standard `?embed=1`, and `/api/mcp` are 100% free and zero-login. Zero tracking cookies, zero accounts, zero backend database — learner progress lives locally in `localStorage`, classroom assignments are encoded statelessly inside the URL, and `STEM-XXXXXX` / `CERT-XXXXXX` codes are formative integrity checksums (deters casual edits; not cryptographic proctoring).

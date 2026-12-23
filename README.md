# Visual STEM Atlas (`stem·3d`)

An interactive, 100% client-side **3D STEM learning atlas** covering **20 chapters and 82 hands-on labs** across **Mathematics, Physics, Chemistry, Biology, and Biotechnology** — built with Three.js, TypeScript, and Vite.

- **Live Site:** [https://visual-stem-atlas.vercel.app](https://visual-stem-atlas.vercel.app)
- **Debug the AI Tutor:** [https://visual-stem-atlas.vercel.app/debug-ai/](https://visual-stem-atlas.vercel.app/debug-ai/)
- **Developer & AI Agent API Docs:** [https://visual-stem-atlas.vercel.app/docs/](https://visual-stem-atlas.vercel.app/docs/)
- **OpenAPI 3.1 Spec:** [`/openapi.json`](https://visual-stem-atlas.vercel.app/openapi.json) · **LLM Discovery Index:** [`/llms.txt`](https://visual-stem-atlas.vercel.app/llms.txt)

---

## Why This Exists (Learning in the Age of AI Agents)

Text-based AI agents solve homework effortlessly while silently eroding spatial intuition, productive failure, and verified mastery. Every episode in **Visual STEM Atlas** uses a deterministic 3D physics/biology engine to enforce active learning:

1. **Predict** — Commit to a hypothesis before the simulation runs (zero penalty for guessing).
2. **Failure-First 3D Experiment** — Manipulate live 3D variables and break the system first (overheat the agarose gel, freeze the Haber-Bosch reactor, explode gradient descent) before locking in the working solution.
3. **Transfer Challenge** — Apply the mechanism to a brand-new real-world scenario (4 shuffled options with specific `whyWrong` explanations).
4. **Stateless Classroom Proof Card** — Teachers generate zero-login `?assign=v1.*` focus links (with optional **Variant Seed**) and verify tamper-evident checksum Proof Cards containing the student's **1–2 sentence Causal Explain-Back**.
5. **Debug the AI (20/20 Cases)** — Expose realistic AI sycophancy traps, spatial-blindness errors, and law hallucinations using live 3D evidence — one dedicated challenge per chapter.
6. **3D Formula Sandbox (`?sandbox=1&model=<id>`)** — Jump straight into any chapter's interactive 3D modes, multi-slider controls, and governing equations to sanity-check homework or AI outputs.

---

## Curriculum Matrix (5 Disciplines × 4 Mastery Tiers = 20 Chapters · 82 Labs)

| Discipline | Tier 1 · Foundations | Tier 2 · Mechanisms | Tier 3 · Frontiers | Tier 4 · Systems |
| :--- | :--- | :--- | :--- | :--- |
| **Mathematics** | Vectors & Linear Transforms | Eigenvalues & Eigenvectors | Fourier Transforms & Signal Waves | Calculus, Integrals & Gradient Descent |
| **Physics** | Waves, Superposition & Light | Quantum Wave-Particle Duality | Electromagnetic Induction & Fields | Thermodynamics, Heat Engines & Entropy |
| **Chemistry** | Chemical Bonding & Polarity | Enzyme Catalysis & Transition States | Molecular Orbitals & Chirality | Chemical Equilibrium & Le Chatelier |
| **Biology** | From DNA to Protein (6 eps) | Action Potentials & Neurons | Epigenetics & Gene Circuits | ATP Synthase & Cellular Respiration |
| **Biotechnology** | PCR & DNA Amplification | CRISPR-Cas9 Gene Editing | mRNA Vaccines & Lipid Nanoparticles | DNA Sequencing & Gel Electrophoresis |

---

## Public API & AI-Agent Endpoints

100% public, read-only, CORS-enabled (`Access-Control-Allow-Origin: *`), zero API keys required.

| Endpoint | Format | Description |
| :--- | :--- | :--- |
| `/openapi.json` | OpenAPI 3.1 JSON | Self-describing schema for all public endpoints |
| `/.well-known/api-catalog` | Linkset JSON | Discovery catalog linking OpenAPI, docs & `llms.txt` |
| `/api/catalog.json` | JSON | All 5 subjects, 20 chapters, 5 pathways, deep-link URLs |
| `/api/glossary.json` | JSON | Complete plain-English STEM glossary with chapter links |
| `/api/chapters/{id}.json` | JSON | Episode objectives, equations, misconceptions & simplifications |
| `/llms.txt` & `/llms-full.txt` | Markdown | Agent guidance, deep-link protocol & full curriculum compendium |
| `/` (`Accept: text/markdown`) | Markdown | Content-negotiated agent index with `Vary: Accept` |

### Deep-Link Templates
- Guided Episode: `/?model={chapterId}&ep={1..N}` or `/chapters/{chapterId}/{episodeId}/`
- Multi-Mode 3D Formula Sandbox: `/?sandbox=1&model={chapterId}`
- Debug the AI Lab: `/debug-ai/` or `/#/debug-ai?case={caseId}`
- Daily 60-Second 3D Spark: `/spark/`
- Clean Iframe Embed: `/?embed=1&model={chapterId}`
- Classroom Focus Mode: `/?assign=v1.{base64urlPayload}`

---

## Local Development

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # Run Vitest suite (platform integrity, routes, Proof Cards, Debug-the-AI)
npm run build      # Build app + generate 114+ static GEO pages, OpenAPI 3.1 & JSON APIs
```

---

## Architecture

- **`src/chapters/<subject>/<chapterId>/`** — Modular 3D stage (`stage.ts`), interactive episodes (`episodes.ts`), curriculum metadata (`curriculum.ts`), and chapter registration (`index.ts`).
- **`src/registry/`** — Single source of truth for subjects, chapters, tiers, equations, hooks, pathways, curriculum index, and dependency-free `routeManifest.ts`.
- **`src/core/`** — `CameraRig` (with dynamic bottom-dock clearance), `SheetRunner`, `DirectorHelpers`, `AssignmentSession` (with `variantSeed` & `explainBack` checksums), `ProgressTracker`, `SpacedReview`, `Router`.
- **`src/ui/` & `src/debugAi/` & `src/spark/` & `src/map/`** — Study Platform homepage, 3D Knowledge Map (`#/map`), Multi-Mode Formula Sandbox (`?sandbox=1`), Debug-the-AI (`#/debug-ai`), Daily Spark (`#/spark`).
- **`scripts/geoPlugin.ts`** — Vite build plugin generating pre-rendered static HTML, `Schema.org` JSON-LD, OpenAPI 3.1, static JSON APIs, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and `robots.txt`.
- **`middleware.ts`** — Vercel Routing Middleware providing real HTTP `404` responses (JSON `application/problem+json` for `/api/*`, Markdown for agents, HTML for browsers) and `Accept: text/markdown` negotiation with `Vary: Accept`.

## License & Privacy

100% free, zero tracking cookies, zero accounts, zero backend storage. Learner progress lives locally in `localStorage` and classroom assignments are encoded statelessly inside the URL.

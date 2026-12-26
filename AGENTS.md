# Visual STEM Atlas — AI Agent Guide (`AGENTS.md`)

This is the canonical guide for **AI tutoring agents**, **MCP clients**, and **coding/contributing agents** working with **Visual STEM Atlas (`stem·3d`)**.

- **Live App:** https://visual-stem-atlas.vercel.app
- **Remote MCP Server (Zero Auth):** `https://visual-stem-atlas.vercel.app/api/mcp` (`GET` discovery JSON · `POST` Streamable HTTP JSON-RPC 2.0, protocol `2025-03-26`)
- **OpenAPI 3.1 Spec:** https://visual-stem-atlas.vercel.app/openapi.json
- **LLM Discovery Index:** https://visual-stem-atlas.vercel.app/llms.txt · Full compendium: https://visual-stem-atlas.vercel.app/llms-full.txt
- **Catalog & Glossary JSON:** `/api/catalog.json` · `/api/glossary.json` · `/api/chapters/{chapterId}.json`
- **RFC 9727 API Catalog:** `/.well-known/api-catalog`
- **Markdown Content Negotiation:** Send `Accept: text/markdown` to `/` (returns Markdown with `Vary: Accept`)
- **Installable Agent Skill:** [`skills/visual-stem-atlas/SKILL.md`](skills/visual-stem-atlas/SKILL.md)

**Scope Summary:** 8 disciplines (*Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, ML & AI for Bio, Bioinformatics*) · 27 live chapters · 110 interactive 3D labs · 177 glossary terms · 27 anti-sycophancy Debug-the-AI cases · 7 cross-subject pathways · 6 client-side BYO-Data exact calculators · 32-item adaptive diagnostic · Educator Studio & zero-`eval()` authoring kit · 262-task headless benchmark (`STEM-Lab-Bench`).

---

## Quick-Connect for AI Clients

### Claude Desktop / Cursor / Antigravity / Windsurf (`mcpServers`)
```json
{
  "mcpServers": {
    "visual-stem-atlas": {
      "url": "https://visual-stem-atlas.vercel.app/api/mcp"
    }
  }
}
```

### VS Code / GitHub Copilot (`.vscode/mcp.json`)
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

### Agent Skill
```bash
npx skills add Tamoghna12/visual-stem-atlas
```
Or copy [`skills/visual-stem-atlas/SKILL.md`](skills/visual-stem-atlas/SKILL.md) into your agent's skills directory.

### Quick `curl` Examples (JSON-RPC 2.0)

**Initialize & inspect instructions:**
```bash
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

**List all 9 tools:**
```bash
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

**Run a failure-state simulation with `&goal=` handoff:**
```bash
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"atlas_step_lab","arguments":{"chapterId":"ml-leakage-overfitting","episodeId":"donor-cell-leakage","params":{"split":0,"effect":0.8},"goal":"Watch donor memorization collapse on unseen patients"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

**Start a 5-min PhD Bio-AI diagnostic:**
```bash
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"atlas_diagnose_gaps","arguments":{"track":"phd-bio-ai"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

**Create a zero-login classroom assignment:**
```bash
curl -sS -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"atlas_create_assignment","arguments":{"chapterId":"ml-leakage-overfitting","episodes":[1,2],"variantSeed":"BIO-26"}}}' \
  https://visual-stem-atlas.vercel.app/api/mcp
```

---

## Intent → Tool / Route Decision Matrix

| User Intent | Primary MCP Tool(s) | Interactive URL | Scope / Note |
| :--- | :--- | :--- | :--- |
| Learn or visualize a STEM concept | `atlas_search` → `atlas_get_lab` (`includeAnswers: false`) → `atlas_step_lab` (fail first, then pass, with `goal`) | `deepLinks.sandboxUrl` | `pedagogical_simulation` |
| Analyze real user CSV / AGP / wet-lab / bio-AI stats | `atlas_open_calculator` (`power`, `volcano`, `km`, `auroc`, `leakage`, `bioinfo`) | `/#/tools?tool=<id>` | `exact_calculator` — **NEVER upload raw CSV/AGP** |
| Place learner / detect blindspots in 5 min | `atlas_diagnose_gaps` (starter mode → scored mode) | `/#/diagnostic?track=<track>` | 1PL + confidence calibration |
| Audit AI misconception or sycophancy | `atlas_get_debug_ai_case` (`includeAnswer: false`) | `/debug-ai/` | 27 traps (1 per chapter) |
| Assign zero-login classroom homework | `atlas_create_assignment` | `?assign=v1.*` & `/#/teach?tab=grader` | Formative-checksum `STEM-XXXXXX` Proof Cards (not cryptographic proctoring) |
| Author a custom interactive lab | *(browser studio)* | `/#/teach?tab=author` | Zero-`eval()` parser, `c1.*` links, TS boilerplate |
| Build a structured multi-course curriculum | `atlas_get_pathway` | `/subjects/` | 7 curated pathways |
| Embed a live 3D simulation in LMS/docs | `atlas_build_embed` (with optional `params` & `goal`) | `?embed=1&model=...` | Returns ready-to-paste `<iframe>` |
| Sync progress across devices / get certificate | *(client-side passport)* | `/?passport=p1.*` | Non-destructive union merge + `CERT-XXXXXX` SVG |

---

## Complete MCP Capability Reference (v2.6.0)

### 9 Read-Only Tools (`readOnlyHint: true`, `idempotentHint: true`, `openWorldHint: false`)

| Tool | Inputs (required in **bold**) | Defaults & Notes |
| :--- | :--- | :--- |
| `atlas_search` | **`query`**, `subject?`, `limit?` | `limit` `1..30` (default `8`). Searches chapters, labs, glossary, Debug-the-AI, pathways. |
| `atlas_get_lab` | **`chapterId`**, **`episodeId`**, `includeAnswers?` | `includeAnswers` defaults to `false` (Socratic tutoring). Returns sliders, bounds, equations, objectives, misconceptions, `simplifications`. |
| `atlas_step_lab` | **`chapterId`**, **`episodeId`**, `params?`, `goal?` | Evaluates deterministic lab model (clamps out-of-range params). Returns `{ evaluation, deepLinks }` + SEP-1865 `structuredContent` (`ui://visual-stem-atlas/lab.html`). |
| `atlas_get_debug_ai_case` | `caseId?`, `chapterId?`, `subject?`, `includeAnswer?` | `includeAnswer` defaults to `false`. Returns student prompt, suspicious AI claim, options, equation, and `sandboxUrl`. |
| `atlas_get_pathway` | `query?`, `subject?` | Returns ordered cross-subject learning pathways with chapter deep-links. |
| `atlas_build_embed` | **`chapterId`**, `episodeId?`, `params?`, `goal?`, `width?`, `height?` | Defaults `width: "100%"`, `height: "480"`. Returns `sandboxUrl`, `embedUrl`, `guidedUrl`, `iframeHtml` + SEP-1865 MCP App UI. |
| `atlas_open_calculator` | **`tool`** (`power` \| `volcano` \| `km` \| `auroc` \| `leakage` \| `bioinfo`), `goal?` | Returns privacy-safe `#/tools?tool=<id>` URL, required CSV/AGP columns, exact statistical/bioinformatics methods, and related 3D lab URL. |
| `atlas_diagnose_gaps` | `track?`, `answers?`, `includeAnswers?` | `track` defaults to `"full-stem"`. Without `answers`: returns starter questions (`answerKey` hidden). With `answers`: returns scores, `blindspotsCount`, `&goal=` prescriptions, calculator links, `markdownPlan`, and `d1.*` report URL. |
| `atlas_create_assignment` | **`chapterId`**, `episodes?`, `title?`, `variantSeed?` | Encodes stateless `?assign=v1.*` focus-mode URL, `assignmentId`, `estimatedMinutes`, `graderUrl` (`/#/teach?tab=grader`), and `lmsMarkdown` rubric. |

### 5 MCP Resources, 1 Template & 2 Prompts
- **Resources:**
  - `atlas://catalog` (`application/json`) — 8 disciplines, 27 live chapters, counts, deep-link templates
  - `atlas://glossary` (`application/json`) — 177 plain-English definitions
  - `atlas://pathways` (`application/json`) — 7 ordered cross-subject pathways
  - `atlas://debug-ai` (`application/json`) — 27 anti-sycophancy cases
  - `ui://visual-stem-atlas/lab.html` (`text/html;profile=mcp-app`) — Self-contained **SEP-1865 MCP App Inline UI** referenced by `_meta.ui.resourceUri` on `atlas_step_lab` and `atlas_build_embed`
- **Resource Template:** `atlas://chapter/{chapterId}` (`application/json`)
- **Prompts:**
  - `teach_first_principles` (`topic`) — Failure-first 3D tutoring workflow
  - `audit_misconception_trap` (`subject`) — Debug-the-AI drill without spoiling the answer

---

## Complete Deep-Link & Stateless Token Protocol

| Surface | URL Pattern |
| :--- | :--- |
| Parameterized 3D Sandbox | `/?sandbox=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}` |
| Parameterized Iframe Embed | `/?embed=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}` |
| Guided 3D Episode | `/?model={chapterId}&ep={1..N}` or `/chapters/{chapterId}/{episodeId}/` |
| BYO-Data Exact Calculator | `/#/tools?tool={power\|volcano\|km\|auroc\|leakage\|bioinfo}` (static SEO: `/tools/`) |
| Adaptive 5-Min Diagnostic | `/#/diagnostic?track={track}` or `/#/diagnostic?report=d1.{base64url}` (static SEO: `/diagnostic/`) |
| Educator Studio | `/#/teach?tab={assign\|grader\|author\|guides}` (static SEO: `/teach/`) |
| Custom Lab Share Link | `/#/teach?tab=author&lab=c1.{base64url}` |
| Classroom Focus Assignment | `/?assign=v1.{base64url}` |
| Portable Learning Passport | `/?passport=p1.{base64url}` |
| Debug the AI Tutor | `/debug-ai/` or `/#/debug-ai` |
| Daily 60s 3D Spark | `/spark/` or `/#/spark` |

---

## Strict Guardrails for Tutoring & Research Agents

1. **Separate intuition from exact computation:** The 110 3D labs are `scope: "pedagogical_simulation"`. Never cite simulated curves for clinical decisions, publication p-values, or wet-lab sizing — route real datasets to the 6 local calculators (`scope: "exact_calculator"`).
2. **Never upload raw user CSVs or PHI through MCP:** Only pass the calculator ID and optional conceptual `goal` to `atlas_open_calculator`. Tell the user explicitly: *"Your CSV never leaves your browser."*
3. **Preserve Socratic learning:** Keep `includeAnswers: false` (`atlas_get_lab`, `atlas_diagnose_gaps`) and `includeAnswer: false` (`atlas_get_debug_ai_case`) unless the user explicitly asks for the answer key.
4. **Failure-first pedagogy:** When stepping a lab with `atlas_step_lab`, show a **failure state** first, then the **passing fix**, cite `simplifications`, and give the learner both `deepLinks.sandboxUrl` links.

### Positioning, Free-Forever Core & Checksum Integrity
- **Dual-track audience (`VARIANT-01`):** Co-equal support for (1) **Foundational STEM** (high school, AP, IB, intro college, wiped Chromebooks) and (2) **Graduate / PhD Bio-AI & Bioinformatics** researchers, plus AI-agent / `STEM-Lab-Bench` consumers.
- **Free-forever core (`VARIANT-02`):** All v2.6.0–v3.0.0 chapters, 3D labs, 6 exact calculators, 32-item diagnostic, Educator Studio tools, standard `?embed=1`, and zero-auth `/api/mcp` remain 100% free and zero-login.
- **Formative integrity checksums (`VARIANT-03`):** `STEM-XXXXXX` Proof Cards and `CERT-XXXXXX` certificates use public-salt FNV-1a checksums that deter casual text edits — they are **not** cryptographic anti-cheat or proctoring.

---

## Repository Guide for Coding Agents

### Essential Commands
```bash
npm install                               # Install deps
npm run dev                               # Local Vite dev server
npm run typecheck                         # Strict TypeScript check (tsc --noEmit)
npm test                                  # Vitest suite (platform, 110 headless labs, MCP, bench, Waves 1-4, security & parity)
npm run build                             # Vite build + 151 static GEO pages + OpenAPI + api/mcp.js
npm run bench -- --policy=heuristic --seed=42   # STEM-Lab-Bench eval (262 tasks)
```

### Architecture Map
| Path | Responsibility |
| :--- | :--- |
| `src/chapters/<subject>/<chapterId>/` | 27 modular 3D chapters (`stage.ts`, `episodes.ts`, `curriculum.ts`, `index.ts`) |
| `src/harness/` | Zero-DOM headless runner (`headlessRunner.ts`), deep-link codec (`deepLinks.ts`), MCP server (`mcpServer.ts`), SEP-1865 MCP App (`mcpAppClient.ts` → `mcpAppHtml.generated.ts`), Vercel entry (`mcpEntry.ts`) |
| `api/mcp.js` | Self-contained ESM Vercel Node function bundled via `scripts/buildMcpFunction.mjs` (`esbuild`) |
| `src/bench/` + `scripts/runBench.mjs` | `STEM-Lab-Bench` 262-task eval & RL gym (`gymEnv.ts`, `evaluator.ts`, `prng.ts`, `cli.ts`) — see [`docs/BENCHMARK.md`](docs/BENCHMARK.md) |
| `src/calculators/` | Pure zero-DOM exact stats & bioinformatics engine (`statsEngine.ts`) + standalone SVG charts (`svgCharts.ts`) |
| `src/diagnostic/` | Pure zero-DOM 32-item 1PL adaptive diagnostic (`diagnosticEngine.ts`) |
| `src/core/` | `runner.ts`, `director.ts`, `cameraRig.ts`, `router.ts`, `progress.ts`, `passport.ts`, `assignment.ts`, `educatorKit.ts`, `authorKit.ts`, `spacedReview.ts`, `sandboxProbe.ts` |
| `src/registry/` | Single source of truth: `subjects.ts`, `courseTiers.ts`, `curriculumIndex.ts`, `equations.ts`, `hooks.ts`, `routeManifest.ts` |
| `src/ui/` | Study portal (`landing.ts`), `hud.ts`, `sandboxView.ts`, `embedView.ts`, `passportModal.ts`, `calculatorsView.ts`, `diagnosticView.ts`, `educatorStudio.ts`, `tour.ts` |
| `scripts/geoPlugin.ts` | Generates 151 static HTML pages, JSON-LD, `/openapi.json`, `/.well-known/api-catalog`, `/api/*.json`, `/llms.txt`, `/llms-full.txt`, `sitemap.xml`, `robots.txt` |
| `middleware.ts` | Vercel Routing Middleware (real HTTP `404`s, RFC 9457 Problem JSON on `/api/*`, `Accept: text/markdown` negotiation) |

### Critical Invariants (Do Not Break)
1. **Route parity:** Whenever adding/removing a static route or chapter episode, keep `src/registry/routeManifest.ts` and `middleware.ts` (`STATIC_PAGE_PATHS` and `CHAPTER_EPISODE_MANIFEST`) strictly identical.
2. **Zero-DOM server/test modules:** Keep `src/harness/`, `src/diagnostic/diagnosticEngine.ts`, `src/calculators/statsEngine.ts`, `src/core/assignment.ts`, `src/core/educatorKit.ts`, and `src/core/authorKit.ts` free of top-level `window`/`document` usage so `api/mcp.js` and Vitest run cleanly in pure Node.
3. **No `@types/node` in `tsconfig.json`:** `src/bench/cli.ts` is excluded. Do not add Node-only imports to browser `src/` modules.
4. **Zero `eval()` / `new Function()`:** All custom lab formula parsing uses the recursive-descent parser `evaluateSafeFormula` in `src/core/authorKit.ts`.
5. **Rebuild MCP bundle on harness/engine edits:** Always run `npm run build` after modifying `src/harness/*`, `src/diagnostic/*`, `src/core/assignment.ts`, or `src/core/educatorKit.ts` so `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts` stay synced.
6. **Autoplay Off by default:** `SheetRunner.autoplay` defaults to `false` so students advance manually unless they opt in.

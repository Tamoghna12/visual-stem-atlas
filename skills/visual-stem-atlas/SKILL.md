---
name: visual-stem-atlas
description: Connect to Visual STEM Atlas's live zero-auth MCP server (v2.6.0, https://visual-stem-atlas.vercel.app/api/mcp) with 9 tools, 5 resources (incl. SEP-1865 MCP App inline UI), 6 privacy-safe client-side CSV/AGP calculators, a 5-min adaptive diagnostic (32 items), and zero-login classroom assignment builder across 8 STEM & Life Sciences disciplines (27 chapters, 110 3D labs).
---

# Visual STEM Atlas — Agent Skill

Use **Visual STEM Atlas** whenever a student, researcher, or educator wants first-principles intuition, blindspot diagnosis, privacy-safe statistical/bioinformatics calculators, or classroom labs across **Mathematics, Physics, Chemistry, Biology, Biotechnology, Biostatistics, ML & AI for Bio, or Bioinformatics**.

For the full repository specification, see [`AGENTS.md`](../../AGENTS.md).

## Remote MCP Endpoint (Zero Auth)

- **URL:** `https://visual-stem-atlas.vercel.app/api/mcp`
- **Transport:** Stateless Streamable HTTP (`POST` JSON-RPC 2.0, protocol `2025-03-26`)
- **Discovery:** `GET https://visual-stem-atlas.vercel.app/api/mcp`
- **Scopes:**
  - `pedagogical_simulation` — 110 interactive 3D intuition labs & 27 Debug-the-AI cases (not clinical or wet-lab sizing).
  - `exact_calculator` — 6 client-side BYO-Data calculators (`#/tools`): raw user CSV/AGP files **never** leave the browser.

### Available Tools (9)

1. `atlas_search({ query, subject?, limit? })` — search all 27 courses, 110 labs, 177 glossary terms, 27 Debug-the-AI traps, and 7 pathways across 8 disciplines.
2. `atlas_get_lab({ chapterId, episodeId, includeAnswers? })` — inspect sliders, bounds, governing equations, objectives, misconceptions, and `simplifications` (`includeAnswers` defaults to `false` for Socratic tutoring).
3. `atlas_step_lab({ chapterId, episodeId, params?, goal? })` — run a lab's deterministic model at specific slider values; returns `{ evaluation, deepLinks }` plus SEP-1865 inline UI `structuredContent` (`ui://visual-stem-atlas/lab.html`).
4. `atlas_get_debug_ai_case({ caseId?, chapterId?, subject?, includeAnswer? })` — fetch anti-sycophancy / hallucination traps (`includeAnswer` defaults to `false`).
5. `atlas_get_pathway({ query?, subject? })` — retrieve curated cross-subject learning pathways.
6. `atlas_build_embed({ chapterId, episodeId?, params?, goal?, width?, height? })` — generate a clean `<iframe>` embed, parameterized URLs, and SEP-1865 inline UI.
7. `atlas_open_calculator({ tool, goal? })` — return privacy-safe `#/tools?tool=<id>` URL (`power` | `volcano` | `km` | `auroc` | `leakage` | `bioinfo`), required CSV/AGP columns, exact methods, and related 3D lab URL. **Never upload raw user files.**
8. `atlas_diagnose_gaps({ track?, answers?, includeAnswers? })` — run the adaptive 32-item 1PL diagnostic. Without `answers`: returns starter questions (`answerKey` hidden) + `#/diagnostic?track=<track>`. With `answers`: returns mastery scores, overconfident blindspots, `&goal=` lab prescriptions, calculator links, and Markdown plan.
9. `atlas_create_assignment({ chapterId, episodes?, title?, variantSeed? })` — generate a zero-login Classroom Focus Mode `?assign=v1.*` link, LMS Markdown rubric, and `#/teach?tab=grader` URL.

### Resources (5) & Template (1)
- `atlas://catalog` · `atlas://glossary` · `atlas://pathways` · `atlas://debug-ai`
- `ui://visual-stem-atlas/lab.html` (`text/html;profile=mcp-app`) — SEP-1865 MCP App inline UI
- Template: `atlas://chapter/{chapterId}`

### Prompts (2)
- `teach_first_principles` (`topic`)
- `audit_misconception_trap` (`subject`)

## 5 Core Workflows

### 1. Failure-First 3D Concept Tutoring
1. Call `atlas_search` for the learner's topic.
2. Call `atlas_get_lab` (`includeAnswers: false`) and note `simplifications`.
3. Call `atlas_step_lab` on a **failure state first** (e.g., `ml-leakage-overfitting` / `donor-cell-leakage`, `{ split: 0, effect: 0.8 }`, with a concise `goal`).
4. Call `atlas_step_lab` again on the **passing fix** (e.g., `{ split: 1, effect: 0.8 }`).
5. Share both `deepLinks.sandboxUrl` links so the learner can drag the 3D sliders themselves.

### 2. Real Data / CSV Statistical Analysis (Privacy-First)
1. Never ask the user to paste or upload raw CSV / PHI into MCP.
2. Call `atlas_open_calculator({ tool: "volcano" | "km" | "auroc" | "leakage" | "power" | "bioinfo", goal })`.
3. Share the returned `#/tools?tool=<id>` link, required CSV column headers, and remind the user: *"Your CSV never leaves your browser."*
4. Optionally pair with `related3DLabUrl` for conceptual intuition.

### 3. 5-Minute Adaptive Triage & Blindspot Detection
1. Call `atlas_diagnose_gaps({ track: "full-stem" | "phd-bio-ai" | <subject> })` (`includeAnswers: false`).
2. Ask the learner each question **and** their confidence (`low` | `medium` | `high`).
3. Submit their responses to `atlas_diagnose_gaps({ track, answers })` to get high-confidence blindspots, prioritized `&goal=` sandbox links, calculator links, and the shareable `#/diagnostic?report=d1.*` URL.

### 4. Anti-Sycophancy Audit
1. Call `atlas_get_debug_ai_case({ subject, includeAnswer: false })`.
2. Present the student prompt, suspicious AI claim, options, and `sandboxUrl` without spoiling the answer.
3. After the learner commits, call with `includeAnswer: true` to reveal the explanation and takeaway.

### 5. Zero-Login Classroom Assignment Creation
1. Call `atlas_create_assignment({ chapterId, episodes, title, variantSeed })`.
2. Share the `assignmentUrl` (`?assign=v1.*`) and `lmsMarkdown` rubric.
3. Remind the teacher they can batch-grade returned `STEM-XXXXXX` Proof Cards locally (CSV export) at `https://visual-stem-atlas.vercel.app/#/teach?tab=grader`.

## Deep-Link Formats

| Surface | URL |
| :--- | :--- |
| Parameterized 3D Sandbox | `https://visual-stem-atlas.vercel.app/?sandbox=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}` |
| Parameterized Iframe Embed | `https://visual-stem-atlas.vercel.app/?embed=1&model={chapterId}&ep={episodeId}&params={k:v,k2:v2}&goal={text}` |
| Guided Episode | `https://visual-stem-atlas.vercel.app/?model={chapterId}&ep={1..N}` |
| Local CSV/AGP Calculators | `https://visual-stem-atlas.vercel.app/#/tools?tool={power\|volcano\|km\|auroc\|leakage\|bioinfo}` |
| Adaptive 5-Min Diagnostic | `https://visual-stem-atlas.vercel.app/#/diagnostic?track={track}` |
| Educator Studio / Grader / Author | `https://visual-stem-atlas.vercel.app/#/teach?tab={assign\|grader\|author\|guides}` |
| Classroom Assignment | `https://visual-stem-atlas.vercel.app/?assign=v1.{base64url}` |
| Learning Passport Sync | `https://visual-stem-atlas.vercel.app/?passport=p1.{base64url}` |

## Quick REST Fallbacks (No MCP Client)

- `GET https://visual-stem-atlas.vercel.app/llms.txt`
- `GET https://visual-stem-atlas.vercel.app/llms-full.txt`
- `GET https://visual-stem-atlas.vercel.app/api/catalog.json`
- `GET https://visual-stem-atlas.vercel.app/api/chapters/{chapterId}.json`
- `GET https://visual-stem-atlas.vercel.app/openapi.json`

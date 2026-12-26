# Onboarding Summary — Visual STEM Atlas (`stem·3d`)

**Onboarded:** 2026-12-26  
**Repository:** `d:\science_visulization` (branch `main`, v2.6.0)  
**Planning Status:** Complete — Codebase mapped (`.planning/codebase/`), top `CONCERNS.md` fixes shipped & verified (`64/64` tests, `tsc --noEmit`, 151-page + `api/mcp.js` build), and `/gsd-ingest-docs` completed (`PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md` bootstrapped).

---

## 1. Codebase Map (`.planning/codebase/`)

All 7 evidence-backed codebase documents were generated directly from live source files:

| Document | Lines | Scope |
| :--- | :---: | :--- |
| `.planning/codebase/STACK.md` | 95 | TypeScript 5.9, Three.js 0.175, Vite 6.4, Vitest 4.1, `@vercel/functions`, `@modelcontextprotocol/ext-apps`, `esbuild` bundling, Node >= 22 |
| `.planning/codebase/INTEGRATIONS.md` | 145 | Zero-auth Streamable HTTP MCP `/api/mcp` (9 tools, 5 resources, SEP-1865 inline UI), OpenAPI 3.1, RFC 9727, `llms.txt`, `middleware.ts`, stateless tokens (`v1.*`, `p1.*`, `d1.*`, `c1.*`), LLM benchmark CLI |
| `.planning/codebase/ARCHITECTURE.md` | 314 | 5 execution surfaces over 1 zero-DOM core, triple-mode episode lifecycle (`SheetRunner`, `probeEpisodeLab`, `HeadlessRunner`), state persistence, invariants |
| `.planning/codebase/STRUCTURE.md` | 349 | Full directory tree across all 8 subject folders (27 chapters), `src/core/`, `src/registry/`, `src/harness/`, `src/bench/`, `src/calculators/`, `src/diagnostic/`, `src/ui/`, `scripts/`, `docs/`, and untracked root folders |
| `.planning/codebase/CONVENTIONS.md` | 227 | Strict TS without `@types/node`, chapter 4-file contract, zero-DOM purity, zero-`eval()` formula parser, clinical daylight CSS system, pedagogical loop (`Autoplay Off`) |
| `.planning/codebase/TESTING.md` | 197 | 8 Vitest suites (64 tests) + 262-task `STEM-Lab-Bench` + `scipy` differential validation; coverage blind spots |
| `.planning/codebase/CONCERNS.md` | 232 | Audited security, bug, drift, testing, performance, and repo-hygiene findings (top critical/high issues fixed on 2026-12-26) |

---

## 2. Hardening Fixes Shipped During Onboarding (2026-12-26)

- **Security & Sanitization:** Centralized `src/core/html.ts` (`escapeHtml` escaping `& < > " '`) across all 11 UI/view modules + `mcpAppClient.ts`; hardened `validateCustomLabSpec()` in `src/core/authorKit.ts`; sanitized `width`/`height` in MCP `atlas_build_embed`; neutralized CSV formula injection in `exportBatchGradebookCsv()`; added `Content-Security-Policy` in `vercel.json`.
- **Bugs & Perf:** Fixed HUD Tier-4 (`systems`) switcher & new-discipline labels in `src/ui/hud.ts`; fixed unescaped `<` XML in `renderCustomLabCurveSvg()`; added texture & shadow-map disposal in `src/kit/stageStudio.ts`; eliminated per-frame `Vector3` allocations in `src/map/constellationStage.ts`.
- **Version, Count & Origin Parity + Tests:** Unified `APP_VERSION = '2.6.0'` (`routeManifest.ts`, `package.json`, `mcpServer.ts`, `mcpAppClient.ts`, `main.ts`, `geoPlugin.ts`); aligned `.vercel.app` fallback origin and dynamic counts across `geoPlugin.ts`, `index.html`, `middleware.ts`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `SKILL.md`, and `docs/BENCHMARK.md`; tightened `.gitignore`; added `src/__tests__/securityAndParity.test.ts` (including automated `middleware.ts` ↔ `routeManifest.ts` parity check).

---

## 3. Document Ingest & Planning Bootstrap (`.planning/`)

All 7 existing docs (`AGENTS.md`, `PRODUCT.md`, `docs/SPEC.md`, `docs/MASTERCLASS_BLUEPRINT.md`, `docs/SCIENTIFIC_AUDIT.md`, `docs/BENCHMARK.md`, `docs/designs/student-first-learning-engine.md`) were classified (`.planning/ingest/classifications/`), synthesized (`.planning/ingest/SYNTHESIS.md`), and cross-checked against live v2.6.0 code in `.planning/INGEST-CONFLICTS.md` (**0 cycles**, **7 auto-resolved**, **6 competing variants**, **4 blockers — all resolved with Option A**).

| Planning Artifact | Lines | Purpose |
| :--- | :---: | :--- |
| `.planning/PROJECT.md` | 102 | Canonical v2.6.0 project definition, locked invariants, and resolved blocker decisions |
| `.planning/REQUIREMENTS.md` | 133 | 19 active requirements (`REQ-*`) with 100% phase mapping + `VARIANT-01`–`VARIANT-06` traceability |
| `.planning/ROADMAP.md` | 88 | 5-phase roadmap (`v2.7.0` Phases 1–3 Hardening/Audit/Legacy Migration; `v3.0.0` Phases 4–5 Planned Bio-AI & Bioinformatics Chapters) |
| `.planning/STATE.md` | 62 | Active project state and decision log |
| `.planning/INGEST-CONFLICTS.md` | 156 | Full conflict report with recorded user resolutions |

---

## 4. Recommended Next Commands

1. **Review & commit** the v2.6.0 security/drift fixes and `.planning/` artifacts.
2. **Start Phase 1** (CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage) via `/gsd-discuss-phase 1` or `/gsd-plan-phase 1`.

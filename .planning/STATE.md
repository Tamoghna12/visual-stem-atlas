# Project State

## Project Reference

See: [.planning/PROJECT.md](.planning/PROJECT.md) (bootstrapped 2026-12-26)

**Core value:** Make complex scientific mechanisms spatially tangible through failure-first 3D experimentation while keeping real-data computation exact, local, and zero-friction.  
**Current baseline:** `v2.6.0` (live codebase onboarded, hardened, and verified 2026-12-26)  
**Active milestone:** `v2.7.0` — Engineering Hardening, Scientific Audit Parity & Legacy Lab Completion (Phases 1–3), followed by `v3.0.0` — Complete 4-Tier Bio-AI & Bioinformatics Matrix (Phases 4–5)  
**Current focus:** Phase 2 — Chapter 27 + `bioinfo` Scientific Audit & 262-Task Benchmark Re-Baseline (ready to discuss/plan)

## Current Position

Phase: 2 of 5 (Chapter 27 + `bioinfo` Scientific Audit & 262-Task Benchmark Re-Baseline)  
Plan: 0 of 3 in current phase (3 plans ready)  
Status: Phase 2 planned (`02-01`..`02-03-PLAN.md`) — ready for `/gsd-execute-phase 2`
Last activity: 2026-12-26 — Completed `/gsd-plan-phase 2` (`02-RESEARCH.md` + 3 wave-structured `PLAN.md` files; found real AGP v2.1 `U` vs `N` inversion & `Q50` `errorPct` bugs)

Progress: [██░░░░░░░░] 20% (1/5 roadmap phases complete)

## Verification Snapshot (Phase 1 Complete — 2026-12-26)

- **TypeScript (`npm run typecheck`):** PASS (0 errors across browser `tsconfig.json` `types: []` and Node `tsconfig.node.json` `types: ["node"]`)
- **Unit, Node & DOM Tests (`npm test`):** PASS (87/87 Vitest tests across 13 test files, including `middleware.test.ts`, `geoPlugin.test.ts`, `uiControllers.dom.test.ts`, `mcpAppClient.dom.test.ts`, and `tokenFuzz.test.ts`)
- **Production Build (`npm run build`):** PASS (Vite SPA + 151 static GEO pages + 29 JSON APIs + `/openapi.json` + `/llms*.txt` + `api/mcp.js` + zero-Zod `mcpAppHtml.generated.ts` at 7,972 B / 4,275 B JS raw / 2,391 B gz)
- **Benchmark Gate (`npm run bench -- --policy=oracle --seed=42 --min-score=100`):** PASS (`100.0 / 100` across 262 tasks: 98 labs, 27 sparks, 27 Debug-AI, 110 transfer)
- **Bundle Freshness (`git diff --exit-code api/mcp.js src/harness/mcpAppHtml.generated.ts`):** PASS (exit `0`)
- **Live Catalog Counts:** 8 disciplines · 4 mastery tiers · 27 live chapters (+5 planned) · 110 episodes (98 `c.experiment()`, 12 legacy) · 177 glossary terms · 27 Debug-AI · 27 Daily Sparks · 7 pathways · 7 educator packs · 6 exact calculators · 32 diagnostic items · 262 `STEM-Lab-Bench` tasks

## Performance Metrics

**Velocity:**
- Total roadmap phases completed: 1 / 5
- Total plans completed: 4 (Phase 1: `01-01`..`01-04`)
- v2.6.0 baseline hardening completed prior to GSD Phase 1 execution

## Accumulated Context

### Binding Decisions (2026-12-26)

- **BLOCKER-01 → Option A:** Locked live Frosted Clinical Daylight / Lab-Paper palette (`#ebf2f5` / `#fffdf8` / `#0f202e` / `#0e7490`, Plus Jakarta Sans + Instrument Serif + JetBrains Mono) as canonical; superseded `PRODUCT.md` dark aesthetic and `docs/SPEC.md` desk art direction.
- **BLOCKER-02 → Option A:** Locked live Editorial Study Portal on `/` and `#/home` with `#rail`, keeping the 3D/2D Knowledge Map at `#/map` (superseded `SFLE-03`).
- **BLOCKER-03 → Option A:** Formalized Zero-Database / Stateless Architecture — 100% client-side learning, exact calculators, progress, and Proof Cards (zero accounts, zero DB, zero CSV/PHI upload), with stateless read-only `/api/mcp` and `middleware.ts` locked as first-class AI/GEO infrastructure.
- **BLOCKER-04 → Option A:** Locked live `src/core/assignment.ts` schema (`STEM3D_V1_FORMATIVE_SALT_2026` + optional `seed:` and `exp:` fields) as canonical Proof Card checksum spec (superseded `SFLE-05`).
- **v2.6.0 Security & Parity Hardening (Completed 2026-12-26):** Shipped `src/core/html.ts` 5-char `escapeHtml`, `validateCustomLabSpec` hardening, `atlas_build_embed` sanitization, CSV formula neutralization, CSP in `vercel.json`, HUD Tier-4 switcher fix, SVG XML `<` fix, Three.js texture/shadow-map disposal & `ConstellationStage` zero-alloc loop, unified `APP_VERSION = '2.6.0'`, `.org` → `.vercel.app` origin fix, dynamic counts, doc sync, tightened `.gitignore`, and `securityAndParity.test.ts`.
- **Variant Policy Mapping:** `VARIANT-01`..`VARIANT-06` are tracked in `.planning/REQUIREMENTS.md` (`VARIANT-06` in Phase 1 `REQ-ENG-05`; `VARIANT-01`..`03` in Phase 2 `REQ-AUD-03`; `VARIANT-04` in Phase 3 `REQ-LAB-01`; `VARIANT-05` resolved via Phases 1–3 Hardening/Audit/Legacy before Phases 4–5 Planned Chapters).

### Pending Todos

- Run `/gsd-execute-phase 2` to execute Waves 1–2 (`02-01` bioinformatics audit & fixes → parallel `02-02` benchmark re-baseline + `02-03` copy/banners/comment cleanup).

### Blockers / Concerns

- **Active Blockers:** None (all 4 ingest blockers resolved by user on 2026-12-26).
- **Watch Items (Scoped to Upcoming Phases):**
  - ~~`@modelcontextprotocol/ext-apps` bundles Zod v4 (`new Function()`) into `mcpAppHtml.generated.ts` (239 KB)~~ → **RESOLVED in Phase 1 (`01-01`, `REQ-ENG-05`)**: replaced with zero-Zod SEP-1865 bridge (7,972 B HTML / 4,275 B JS raw / 2,391 B gz, zero `new Function`/`eval(`).
  - Chapter 27 (`bioinformatics-fundamentals`) and `bioinfo` calculator lack external-tool differential verification → addressed in Phase 2 (`REQ-AUD-01`).
  - 12 legacy episodes lack `c.experiment()` failure zones, and `?passport=p1.*` URLs approach ~4.7 KB at 110 episodes → addressed in Phase 3 (`REQ-LAB-01`, `REQ-LAB-02`).

## Session Continuity

Last session: 2026-12-26  
Stopped at: Completed `/gsd-ingest-docs` full `.planning/` bootstrap (`PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`).  
Resume file: None — start next session with `/gsd-discuss-phase 1` or `/gsd-plan-phase 1`.

# Project State

## Project Reference

See: [.planning/PROJECT.md](.planning/PROJECT.md) (bootstrapped 2026-12-26)

**Core value:** Make complex scientific mechanisms spatially tangible through failure-first 3D experimentation while keeping real-data computation exact, local, and zero-friction.  
**Current baseline:** `v2.6.0` (live codebase onboarded, hardened, and verified 2026-12-26)  
**Active milestone:** `v2.7.0` — Engineering Hardening, Scientific Audit Parity & Legacy Lab Completion (Phases 1–3), followed by `v3.0.0` — Complete 4-Tier Bio-AI & Bioinformatics Matrix (Phases 4–5)  
**Current focus:** Phase 1 — CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage (ready to discuss/plan)

## Current Position

Phase: 1 of 5 (CI Pipeline, Node Typecheck & Middleware/GEO/DOM Test Coverage)  
Plan: 0 of 4 in current phase (4 plans verified)  
Status: Phase 1 planned & verified (`01-01`..`01-04-PLAN.md`, `gsd-plan-checker` PASS) — ready for `/gsd-execute-phase 1`
Last activity: 2026-12-26 — Completed `/gsd-plan-phase 1` (`01-RESEARCH.md`, 4 wave-structured `PLAN.md` files, checker verification PASS)

Progress: [░░░░░░░░░░] 0% (0/5 roadmap phases executed; v2.6.0 baseline shipped & verified)

## Verification Snapshot (v2.6.0 Baseline — 2026-12-26)

- **TypeScript (`npm run typecheck`):** PASS (0 errors across browser `src/`)
- **Unit & Integration Tests (`npm test`):** PASS (64/64 Vitest tests across 8 test files, including `src/__tests__/securityAndParity.test.ts`)
- **Production Build (`npm run build`):** PASS (Vite SPA + 151 static GEO pages + `/openapi.json` + `/llms*.txt` + rebuilt `api/mcp.js` and `src/harness/mcpAppHtml.generated.ts`)
- **Live Catalog Counts:** 8 disciplines · 4 mastery tiers · 27 live chapters (+5 planned) · 110 episodes (98 `c.experiment()`, 12 legacy) · 177 glossary terms · 27 Debug-AI · 27 Daily Sparks · 7 pathways · 7 educator packs · 6 exact calculators · 32 diagnostic items · 262 `STEM-Lab-Bench` tasks

## Performance Metrics

**Velocity:**
- Total roadmap phases completed: 0 / 5
- Total plans completed: 0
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

- Run `/gsd-execute-phase 1` to execute Waves 1–3 (`01-01` foundation → parallel `01-02` + `01-03` tests → `01-04` CI pipeline).

### Blockers / Concerns

- **Active Blockers:** None (all 4 ingest blockers resolved by user on 2026-12-26).
- **Watch Items (Scoped to Upcoming Phases):**
  - `@modelcontextprotocol/ext-apps` bundles Zod v4 (`new Function()`) into `mcpAppHtml.generated.ts` (239 KB) → addressed in Phase 1 (`REQ-ENG-05`).
  - Chapter 27 (`bioinformatics-fundamentals`) and `bioinfo` calculator lack external-tool differential verification → addressed in Phase 2 (`REQ-AUD-01`).
  - 12 legacy episodes lack `c.experiment()` failure zones, and `?passport=p1.*` URLs approach ~4.7 KB at 110 episodes → addressed in Phase 3 (`REQ-LAB-01`, `REQ-LAB-02`).

## Session Continuity

Last session: 2026-12-26  
Stopped at: Completed `/gsd-ingest-docs` full `.planning/` bootstrap (`PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`).  
Resume file: None — start next session with `/gsd-discuss-phase 1` or `/gsd-plan-phase 1`.

# Phase 3 Verification: Legacy 12-Episode `c.experiment()` Migration & Runtime Scalability Hardening

**Phase:** 3 of 5 (`v2.7.0` complete)  
**Verified:** 2026-12-26  
**Requirements:** `REQ-LAB-01`, `REQ-LAB-02`, `REQ-LAB-03`, `REQ-LAB-04`, `REQ-LAB-05`

## 1. Plans Executed

| Plan | Wave | Commit | Summary | Status |
| :--- | :---: | :--- | :--- | :---: |
| `03-01-PLAN.md` | 1 | `8208282` | Migrated all 12 legacy episodes across 8 chapters onto deterministic `c.experiment()` failure-zone evaluators (110/110 parity), tightened `harness.test.ts` (`evaluatedLabs === 110`), refreshed `docs/BENCHMARK.md` 274-task `seed=42` baselines (`random: 53.2`, `heuristic: 61.3`, `oracle: 100.0`). | ✅ Verified |
| `03-02-PLAN.md` | 2 | `91afce0` | Compact canonical-manifest bitmask encoding (`v: 2` under `p1.*`, append-only manifest, `<250 B` URL at 100% completion, backward-compatible `v: 1` decode, `xe`/`xd` unknown-key overflow) + round-trip/size/fuzz tests. | ✅ Verified |
| `03-03-PLAN.md` | 2 | `873bf68` | `>10 MB` CSV upload guard + `200 ms` Volcano textarea debounce (`calculatorsView.ts`), deterministic `ns` SVG downsampling above `3,000` rows (`svgCharts.ts`) keeping exact BH-FDR over all rows + 50,000-row Vitest test. | ✅ Verified |
| `03-04-PLAN.md` | 2 | `e0869f6` | In-flight promise deduplication, pure-evaluator actor isolation, dummy `THREE.Scene` disposal (`headlessRunner.ts`), 24-way concurrent isolation test (`harness.test.ts`), and `minify: true` for `api/mcp.js` (−30,714 lines, `958.6 KB`). | ✅ Verified |
| `03-05-PLAN.md` | 3 | *(committed with 03-05)* | Discriminated `activeMode` state machine in `src/main.ts` (replacing 5 parallel booleans), `src/ui/educatorStudio.ts` split into 4 tab modules under `src/ui/educator/`, lazy route CSS split into `src/styles/{calculators,diagnostic,educatorStudio,map}.css` (`index.css` 142.66 → 114.47 kB). | ✅ Verified |

## 2. Automated Verification Gates

- **`npm run typecheck`:** PASS (`tsc --noEmit` + `tsc -p tsconfig.node.json --noEmit`, 0 errors; browser `tsconfig.json` stays `"types": []`).
- **`npm test`:** PASS (**13/13** files, **91/91** tests in 2.59 s).
  - `harness.test.ts`: 11/11 (`evaluatedLabs === 110`, 24-way concurrent isolation test passed).
  - `bench.test.ts`: 6/6 (`docs/BENCHMARK.md` 274-task denominator sync passed).
  - `wave1.test.ts`: 5/5 (100%-complete `v: 2` passport URL strictly `<250` bytes, `v: 1` backward compat, `xe`/`xd` overflow).
  - `tokenFuzz.test.ts`: 3/3 (adversarial `v: 1` and `v: 2` payloads handled safely).
  - `calculators.test.ts`: 8/8 (50,000-row Volcano CSV exact BH-FDR + `2,030` plotted circles).
- **`npm run build`:** PASS (151 static GEO pages, 29 JSON APIs, `llms*.txt`, `sitemap.xml`, `mcpAppHtml.generated.ts` 7.8 KB, `api/mcp.js` 958.6 KB minified).
  - Lazy CSS chunks emitted: `calculators-Bp87Jx6O.css` (2.79 kB), `educatorStudio-Bdh42nk0.css` (5.55 kB), `diagnostic-BYXwI0r1.css` (6.71 kB), `map-DVIdINr1.css` (13.15 kB).
  - Core first-paint `index-D6fGD1GY.css`: **114.47 kB** (21.23 kB gz; down from 142.66 kB / 25.62 kB gz).
- **`npm run bench -- --policy=oracle --seed=42 --min-score=100`:** PASS (`100.0 / 100` across **274/274 tasks**: 110 labs, 27 sparks, 27 Debug-AI, 110 transfer in 402 ms).

## 3. Requirement Traceability

- `REQ-LAB-01`: Complete (`VARIANT-04` closed — 110/110 live episodes)
- `REQ-LAB-02`: Complete (`<250 B` `v: 2` bitmask passport URL + `v: 1` compat)
- `REQ-LAB-03`: Complete (`>10 MB` guard, `200 ms` debounce, `>3k` `ns` SVG downsampling)
- `REQ-LAB-04`: Complete (in-flight dedup, pure-evaluator isolation, dummy scene disposal, minified `api/mcp.js`)
- `REQ-LAB-05`: Complete (discriminated `activeMode`, 4-module `educator/` split, 4 lazy route CSS chunks)

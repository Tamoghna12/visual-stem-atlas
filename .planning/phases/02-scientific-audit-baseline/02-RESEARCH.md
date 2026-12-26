# Phase 2 Research — Chapter 27 + `bioinfo` Scientific Audit, 262-Task Benchmark & Copy Alignment

**Researched:** 2026-12-26  
**Confidence:** HIGH (every file, formula, and copy string read directly from live source)  
**Requirements:** `REQ-AUD-01`, `REQ-AUD-02`, `REQ-AUD-03`, `REQ-AUD-04`

---

## 1. Area 4 Scientific & Specification Audit Findings (`REQ-AUD-01`)

Verified line-by-line against **SAM/BAM v1.6**, **NCBI AGP v2.1**, **BED 0-based half-open spec**, **`assembly-stats` N50/L50/N90/NG50**, and **Lander–Waterman** (`1 − e^(−d)`):

### Real Bugs Found (Fix in `02-01`)
1. **AGP v2.1 Gap Type Inversion (`src/chapters/bioinformatics/bioinformatics-fundamentals/episodes.ts:456,460`):**
   - Current text states `Type U indicates a gap of known length` / `In AGP v2, type U encodes a gap with known length (gap_length = 100)`.
   - **Spec truth (NCBI AGP v2.0/v2.1):** **`U` = gap of *UNKNOWN* length** (conventionally encoded as `gap_length = 100` bp), whereas **`N` = gap of *KNOWN* (specified) length** (`gap_length >= 1`). Fix both `whyWrong` and `explanation` (plus ep4 transfer option label/fact if needed so the question accurately describes `U` as unknown-length default 100 bp!).
2. **`errorPct` Formatting Threshold Off by 10× at `Q50` (`src/chapters/bioinformatics/bioinformatics-fundamentals/stage.ts:21-25`):**
   - Current code checks `errorProb >= 0.0001 ? ... : '<0.0001%'`.
   - Since `errorProb` is a fraction (`0.0001` = `0.01%`), at `Q50` (`errorProb = 1e-5 = 0.001%`), it falls into the else branch and falsely displays `'<0.0001%'` (which is only reached at `Q60`, `1e-6`).
   - **Fix:** Change threshold to `errorProb >= 0.00001` (or `>= 1e-5`, printing `0.001%` at `Q50` and `0.0001%` or `<0.001%` accurately at `Q60`). Better: `errorProb >= 1e-6 ? `${(errorProb * 100).toFixed(4).replace(/\.?0+$/, '')}%` : '<0.0001%'` so `Q30`→`0.1%`, `Q40`→`0.01%`, `Q50`→`0.001%`, `Q60`→`0.0001%`.
3. **AGP v2.1 `U` Gap Length Rule Missing (`src/calculators/statsEngine.ts:1384-1391`):**
   - In `analyzeBioinfoAssembly()`, `U` rows check `gapLen !== objLen` but do not check the NCBI AGP v2.1 requirement that type `U` gaps use `gap_length = 100`.
   - **Fix:** Flag an `agpErrors` warning/error when `compType === 'U' && gapLen !== 100`, and also check valid `orientation` (`+`, `-`, `?`, `0`, `na`) when column 9 (`cols[8]`) is present on non-gap rows. Do **not** reject single-row example snippets starting at `objBeg > 1`.
4. **SAM `MAPQ = 255` & Hi-C `samtools view -P -L` Nuance (`src/calculators/statsEngine.ts`, `episodes.ts`, `debugAiData.ts`):**
   - In SAMv1.6, **`MAPQ = 255` means mapping quality unavailable/missing**, not `10^(-25.5)`. Document in `docs/SCIENTIFIC_AUDIT.md` and consider noting/returning `NaN` or clamping note? Wait: `computeMapqErrorProb(mapq: number): number` returns `number`, so keep existing valid-range math for `0..60` (and add a JSDoc/audit note that `255` is reserved as unavailable in SAMv1.6). Check whether `computeMapqErrorProb(255)` returning `NaN` breaks anything — no caller passes 255, and `Math.pow(10, -25.5)` is misleading for 255. Let's return `NaN` only if `Math.round(mapq) === 255` and assert it in `calculators.test.ts`!
   - In `episodes.ts` ep2 & `debugAiData.ts` `ai-hic-region-filter`: note that in `samtools 1.13+`, `-P` (`--pairs`) makes `-L regions.bed` pair-aware (`samtools view -b -f 2 -P -L regions.bed`), clarifying why running `-L` alone before pair checks drops distant Hi-C mates.

### Verified Correct (Codify Reference Vectors in `src/__tests__/calculators.test.ts`)
- **`decodeSamFlag` (`statsEngine.ts:1255-1267`):** Bitmask `0x1..0x800` matches SAMv1.6 Table (`0`, `4`, `16`, `99`, `147`, `83`, `163`, `256`, `1024`, `2048`, `4095`).
- **`computeMapqErrorProb`:** `Q0 → 1`, `Q10 → 0.1`, `Q20 → 0.01`, `Q30 → 0.001`, `Q40 → 0.0001`, `Q60 → 1e-6`.
- **`convertSamToBed`:** `[1, 1] → [0, 1) (1 bp)`, `[1001, 2000] → [1000, 2000) (1000 bp)`, rejects `0` and `start > end`.
- **`analyzeBioinfoAssembly`:** `N50`/`L50`/`N90`/`L90`/`NG50` verified exact against `SAMPLE_BIOINFO_AGP` (`totalBp = 1,195,000`, `N50 = 290,000`, `L50 = 2`, `N90 = 95,000`, `L90 = 5`, `NG50(1.5M) = 190,000`). Note explicitly in `SCIENTIFIC_AUDIT.md` that these are *contig* metrics (excluding `N`/`U` gap bases).
- **CIGAR `50M5I45M` (ep1):** Query length = `50 + 5 + 45 = 100 bp`, reference span = `50 + 45 = 95 bp` — exact.
- **Lander–Waterman `1 - e^(-d)` (ep3):** At `d=10×` → `99.995%` (`99.9955%`, rounded `100%` to 2 decimals); at `d=5×` → `99.33%` (`0.99326...`). Exact!

---

## 2. `STEM-Lab-Bench` Re-Baseline Target (`REQ-AUD-02`)

- `docs/BENCHMARK.md` lines `44-50` still list pre-Bioinformatics **252-task** denominators (`94` labs, `26` sparks, `26` Debug-AI, `106` transfer) contradicting lines `5, 11-18` (`262` tasks: `98`, `27`, `27`, `110`, `8` disciplines).
- Run `npm run bench -- --policy=random --seed=42`, `--policy=heuristic --seed=42`, and `--policy=oracle --seed=42` directly in Phase 2 (`02-02`) and update the table with freshly measured outputs.
- Add an automated test in `src/__tests__/bench.test.ts` reading `docs/BENCHMARK.md` and asserting its headline/table counts match `buildBenchmarkDataset(42)` (`total`, `labs`, `sparks`, `debugAi`, `transfer`, and `8` disciplines).

---

## 3. Exact Copy Audit Inventory (`REQ-AUD-03`, `VARIANT-01`–`03`)

All live occurrences of `"tamper-evident"` / `"verifiable"` found via `Select-String`:
1. `src/ui/educatorStudio.ts:134` — `"batch-grade tamper-evident Proof Cards locally"` → replace with `"batch-grade Proof Cards locally using formative integrity checksums (deters casual edits; not cryptographic proctoring)"`.
2. `src/ui/landing.ts:360` — `"Verify tamper-evident STEM-XXXXXX Proof Cards"` → replace with `"Verify formative integrity checksums on STEM-XXXXXX Proof Cards"`.
3. `src/ui/passportModal.ts:18,112` — doc comment & `<small>Certificate Checksum</small>` → clarify `"Formative Integrity Checksum (not cryptographic proctoring)"`.
4. `src/core/passport.ts:226,256` — SVG subtitle (`VERIFIABLE MASTERY RECORD` → `FORMATIVE MASTERY RECORD`, `VERIFICATION CHECKSUM` → `FORMATIVE CHECKSUM`).
5. `scripts/geoPlugin.ts:545,1173` — replace `"tamper-evident Proof Cards"` with `"formative integrity checksum Proof Cards"`.
6. `README.md:24,29` — replace `"tamper-evident checksum Proof Cards"` / `"checksum-verified"` and add crisp dual-persona + free-forever boundary note.
7. `AGENTS.md:96` — replace `"Tamper-evident"` with `"Formative-checksum"` and add dual-persona + free-forever core note.
8. `PRODUCT.md` (currently untracked!) — commit with non-destructive Supersession Banner citing `BLOCKER-01`–`BLOCKER-04` Option A and `VARIANT-01`–`VARIANT-03`, plus replace `"tamper-evident"` on line `44`.

*(Do NOT rename the `'TAMPERED'` status badge/CSV string in `src/ui/educatorStudio.ts:456` or `src/core/educatorKit.ts` — `educatorStudio.test.ts:116` explicitly asserts `expect(csv).toContain('TAMPERED')`.)*

---

## 4. Historical Docs & Stale Source Comments (`REQ-AUD-04`)

### Historical Docs (Add Non-Destructive Supersession Banners)
- `PRODUCT.md` (stage & commit)
- `docs/SPEC.md` (v0 desk art direction superseded by `BLOCKER-01` Option A)
- `docs/MASTERCLASS_BLUEPRINT.md` (Phases A–D shipped, 3→4 tiers, 5→8 disciplines)
- `docs/designs/student-first-learning-engine.md` (`SFLE-01` zero-servers → `BLOCKER-03` Option A; `SFLE-03` `/`→Atlas → `BLOCKER-02` Option A; `SFLE-05` `STEM3D_V1_SALT` → `BLOCKER-04` Option A; historical 15/62 snapshot)

### Source Comments to Clean Up
- `src/core/router.ts:50-54` — doc-comment claiming `/ or #/home -> AtlasRoute`
- `src/registry/courseTiers.ts:53-55` — JSDoc claiming 3-tier / 5 disciplines
- `src/map/constellationData.ts:64,87,120,171` — comments claiming 5 disciplines, 15 clusters, 62 stars (keep exported `CONSTELLATION_CLUSTERS` symbol intact)
- `src/map/constellationStage.ts:57-61,143` — comments claiming 15 clusters / 5×3
- `src/debugAi/debugAiData.ts:34-36` — comment claiming `20 realistic cases` / `5 STEM disciplines`
- `src/spark/dailySparkData.ts:24-26` — comment claiming `15 interactive challenges` / `5 subjects & 3 tiers`
- `src/harness/headlessRunner.ts:473-475` — comment claiming `26 courses, 106 labs, 165 glossary terms, 26 Debug-the-AI traps`
- `src/bench/gymEnv.ts:302` — comment claiming `26 Daily Sparks`
- `scripts/generateOgImage.mjs:176-184` — update stale `'20 CHAPTERS · 82 3D LABS'` / `'MATHS · PHYSICS · CHEM · BIO · BIOTECH'` metadata strings (note: do NOT overwrite `public/og-image.png` unless verified visually; just update the text label or add a clear note/comment, or check if `FONT` supports `8`/`2`/`7`/`1`/`0` — yes it does!).

---

*Phase 2 research complete: 2026-12-26*

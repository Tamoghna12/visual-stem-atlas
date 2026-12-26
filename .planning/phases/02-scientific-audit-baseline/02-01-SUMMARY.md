# Phase 2 Plan 01 Summary — Chapter 27 & `bioinfo` Scientific Audit

**Completed:** 2026-12-26  
**Wave:** 1  
**Requirements:** `REQ-AUD-01`

## Delivered Fixes & Verification

1. **`src/chapters/bioinformatics/bioinformatics-fundamentals/episodes.ts`:**
   - Fixed AGP v2.1 gap-type inversion in Episode 4 (`agp-bed-coordinates`): `U` = gap of *unknown* length (conventionally `gap_length = 100` bp), `N` = gap of *known/specified* length, `W` = WGS contig.
   - Qualified pair-aware region extraction (`samtools view -b -f 2 -P -L`, `samtools 1.13+`) in Episode 2 (`hic-pair-filtering`).
2. **`src/chapters/bioinformatics/bioinformatics-fundamentals/stage.ts`:**
   - Fixed `computeSamMapqMetrics()` `errorPct` formatting threshold (`>= 1e-6`), eliminating the 10× formatting bug at `Q50` (`0.001%` instead of `'<0.0001%'`).
3. **`src/debugAi/debugAiData.ts`:**
   - Updated `ai-hic-region-filter` takeaway to note pair-aware filtering (`samtools view -P -L` in `samtools 1.13+`).
4. **`src/calculators/statsEngine.ts`:**
   - `computeMapqErrorProb(255)` returns `NaN` for SAMv1.6's reserved missing-quality sentinel `255`.
   - `analyzeBioinfoAssembly()` flags type `U` gaps with `gap_length != 100` and invalid column-9 orientation values (`+`, `-`, `?`, `0`, `na`) while keeping partial snippet support (`objBeg > 1`).
5. **`src/__tests__/calculators.test.ts`:**
   - Codified canonical reference vectors for SAMv1.6 flags (`0`, `4`, `16`, `83`, `99`, `147`, `163`, `256`, `1024`, `2048`, `4095`), Phred MAPQ (`0/10/20/30/40/60/255`), `computeSamMapqMetrics` (`Q30/40/50/60`), BED boundaries, AGP v2.1 (`N`, invalid `U`, invalid orientation, non-contiguous jump, partial snippet).
6. **`docs/SCIENTIFIC_AUDIT.md`:**
   - Added **Area 4 — Bioinformatics (`bioinformatics-fundamentals` & `bioinfo` Calculator #6)** covering all 27/27 live chapters and 6/6 exact calculators, and updated reproducible verification commands.

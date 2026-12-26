# Visual STEM Atlas — Comprehensive 4-Area Scientific & Numerical Audit

**Date:** 2026-12-26 *(Areas 1–3 audited 2026-12-25; Area 4 audited 2026-12-26)*  
**Scope:**
1. **Area 1 — Exact Statistical Calculators:** `src/calculators/statsEngine.ts` (Calculators 1–5) benchmarked differentially against `scipy 1.18.1` and `scikit-learn 1.9.0`.
2. **Area 2 — Biology, Biotechnology & Chemistry:** All 12 chapters + cross-cutting entries in `src/registry/equations.ts`, `src/debugAi/debugAiData.ts`, `src/diagnostic/diagnosticEngine.ts`, and `src/spark/dailySparkData.ts`, cross-checked against primary databases (`Ensembl ENST00000335295`, `RCSB PDB 2XND`).
3. **Area 3 — Physics, Mathematics, Biostatistics & ML for Bio:** All 14 chapters + `stage.ts` `evaluate()` math + cross-cutting entries in `debugAiData.ts`, `diagnosticEngine.ts`, and `dailySparkData.ts`.
4. **Area 4 — Bioinformatics (`bioinformatics-fundamentals` & `bioinfo` Calculator #6):** All 4 episodes of Chapter 27 (`27/27` live chapters), cross-cutting entries, and all `bioinfo` calculator functions (`6/6` exact calculators) verified against **SAM/BAM v1.6**, **NCBI AGP v2.1**, **BED 0-based half-open spec**, **`assembly-stats`**, and **Lander–Waterman** coverage (`1 − e^(−d)`).

---

## Area 1 — Exact Statistical Calculators (`statsEngine.ts`)

| Function / Metric | Before Audit (vs. `scipy 1.18.1` / `sklearn 1.9.0`) | Fix Applied | After Audit |
| :--- | :--- | :--- | :--- |
| `chiSquarePValue(chi2, df)` | Wilson–Hilferty cube-root drift: **7–13%** at `p ≈ 10⁻³` | Exact regularized upper incomplete gamma `Q(df/2, chi2/2)` (`logGamma` + series/Lentz CF) | **Max abs err `7.08e-16`** |
| 2-sample *t*-test power (`n=3..64`) | Normal+inflation drift: **−2.0% to −6.7%** | Exact non-central *t* (`nonCentralTCdf` AS 243 parity-split Poisson series + `studentTQuantile`) | **Max err `4.04e-05` (`reqN80` 100% exact)** |
| Gelman–Carlin Type S error (`n=3..10`) | Off **~2–3×** at `n=3–5` (z-approx) | Exact non-central *t* tail ratio `pNeg / (pPos + pNeg)` | **4-decimal exact match** |
| 1-way ANOVA power (`k=3..5`) | Normal approx drift: **+5.5% to +8.3%** (`reqN80` off by up to 3) | Exact non-central *F* (`nonCentralFCdf` + `fQuantile`) | **Max err `4.43e-05` (`reqN80` 100% exact)** |
| BH-FDR `q`-values | Exact | None needed | **Max abs err `0.00e+00`** |
| Classifier AUROC / AUPRC / Brier | Exact (untied & tied) | None needed | **Exact `0.0000` diff** |
| Kaplan–Meier & Log-Rank $\chi^2$ | Exact | Improved tail `p` via exact `gammaQ` | **Exact (`p = 7.08e-05`)** |
| Donor-Split Leakage `N_eff` | Equal-cluster `m̄` (under-penalizes skewed donor counts) | Exact Kish unequal-cluster `m_eff = Σmᵢ² / N` | **Exact (`2.5` for `[10,1,1]`, `ICC=0.5`)** |

---

## Area 2 — Biology, Biotechnology & Chemistry (Primary DB Cross-Checked)

| Severity | Finding | Fix Applied |
| :--- | :--- | :--- |
| **CRITICAL** | `chemical-equilibrium`: ¹⁵N falsely called radioactive | Changed to heavy stable-isotope ¹⁵N (tracked by mass spectrometry) & isotopic tracing |
| **CRITICAL** | `epigenetics` & `equations.ts`: `Ac⁺` / `Acetyl⁻` charge inversion | Fixed to `Lys⁺ + Ac` / `Lys–NH₃⁺ + Acetyl (neutral) ⇒ Neutral Amide` |
| **CRITICAL** | `central-dogma`: canonical `5′-CAU-3′` tRNA<sup>Met</sup> anticodon penalized as a wrong decoy | Explicitly labeled antiparallel `3′→5′` anticodons and replaced `'CAU'` decoy with `'UAG'` |
| **CRITICAL** | `action-potentials`: `E_Na` misstated as `+35–40 mV` | Corrected to `E_Na ≈ +55 to +65 mV` (peak cut short at `+35–40 mV` by Na⁺ inactivation & K⁺ efflux) |
| **CRITICAL** | `dna-sequencing`, `equations.ts`, `debugAiData.ts`, `dailySparkData.ts`: `v_mig ∝ 1/log₁₀(bp)` | Fixed to linear semi-log calibration `d = a − b·log₁₀(bp)` |
| **MODERATE** | `central-dogma` & `equations.ts`: `GAA→GUA` vs human *HBB* `GAG→GUG` (verified via **Ensembl `ENST00000335295`**: codon 7 `GAG`) | Updated sequence & labels to `GAG → GUG` (`codon 6 of mature β-globin, HGVS p.Glu7Val`) |
| **MODERATE** | `atp-synthase`: yeast c₁₀ called "human-scale" (verified via **RCSB PDB `2XND`**: bovine/mammalian c₈-ring) | Qualified yeast `c₁₀` vs. mammalian/human `c₈` (`PDB 2XND`), fixed `|Δp|` sign & `10 H⁺ (NADH) / 6 H⁺ (FADH₂)`, cellular `~50 kJ/mol` (`ΔG°′ = +30.5 kJ/mol`), `~37°C` |
| **MODERATE** | `dna-sequencing`, `pcr-amplification`, `crispr-cas9`, `mrna-vaccines`, `enzyme-catalysis`, `orbitals-chirality` | Fixed `(PO₄⁻)` → phosphodiester `(−PO₂⁻−)`, scaled Sanger demo ratio note, Taq `~35–100 nt/s`, Casgevy *BCL11A* erythroid enhancer, glucokinase cooperativity (`S₀.₅ ≈ 8–10 mM`, `n_H ≈ 1.7`), non-superimposable enantiomer definition |

---

## Area 3 — Physics, Mathematics, Biostatistics & ML for Bio

| Severity | Finding | Fix Applied |
| :--- | :--- | :--- |
| **CRITICAL** | `survival-causal-bio`: Unadjusted collider called *"Unblocked Correctly"* | Fixed to `'Collider Left Blocked (Z Unadjusted · Unbiased!)'` |
| **CRITICAL** | `survival-causal-bio`: Mediator conflated with backdoor collider bias | Distinguished collider bias (spurious non-causal path) from mediator overadjustment (blocks causal front-door path); added permutation-test contrast note |
| **CRITICAL** | `calculus-gradient` & `debugAiData.ts`: `α > 1.8` labeled *"Exploding Divergence"* while loss drops | Called `setLearningRate(alpha)` before `getFinalGdLoss()`; exact `α ≥ 2.0` divergence + separate `1.5 < α < 2.0` damped-overshooting zone |
| **CRITICAL** | `ml-metrics-calibration/stage.ts`: Threshold optimizer uncalibrated vs. Bayes `τ* = C_FP / (C_FP + C_FN)` | Mapped `τ` to exact calibrated binormal posterior cutoff so `τ* = 1/(1+c_FN)` (`0.50` at `1×`, `0.091` at `10×`, `0.077` at `12×`) |
| **CRITICAL** | `ml-metrics-calibration/stage.ts`: AUROC/AUPRC cutoff `d/2 − 0.22` gave `TPR = 58.7%`, not `85%` | Fixed to exact `d/2 − 1.036` (`Φ⁻¹(0.15)` → `TPR = 85.0%`, `PPV = 19.5%` at 2% prevalence) |
| **CRITICAL** | `high-dim-fdr-pca/stage.ts`: PCA variance `50 + 41 cos²` summed to **141%** | Fixed to `9 + 82 cos²` (`λ₁=91%`, `λ₂=9%`, sum `100%`, coordinate axes `50%`) |
| **CRITICAL** | `thermodynamics-entropy`: *"entropy conservation (ΔS ≥ 0)"* | Fixed to *"the Second Law of Thermodynamics (ΔS_universe ≥ 0, non-decrease of entropy)"*; fixed heat pump *"delivers"* & slider state persistence |
| **MODERATE** | `high-dim-fdr-pca`, `waves-optics`, `quantum-duality`, `em-induction`, `eigenvalues`, `fourier-transforms`, `vectors-transforms`, `linear-models-design`, `sampling-pvalues`, `debugAiData.ts`, `diagnosticEngine.ts`, `dailySparkData.ts` | Scaled multi-test tile wall (`activeTiles * alpha`), BH-FDR step-up notation, constant wave speed `v = ω/k` & Snell ray sign, quantum wavepacket constant `0.14` & `κ`, continuous-time `e^(λt)` stability note, Fourier filter pass window `55–63%`, Gram matrix `det(XᵀX)=0`, correlated 5-group FWER `~29%`, two-sided `p = P(|T|≥|t||H₀)`, mouse-count wording (`4 Mice`, `500 cells each`), exact Spark targets (`90°`, `1050±150 K`) |

---

## Area 4 — Bioinformatics (`bioinformatics-fundamentals` & `bioinfo` Calculator #6)

Audited **2026-12-26** against **SAM/BAM v1.6**, **NCBI AGP v2.1**, **BED 0-based half-open spec**, **`assembly-stats`**, and **Lander–Waterman** (`1 − e^(−d)`). Reference test vectors codified in `src/__tests__/calculators.test.ts` (zero external binary dependencies).

| Severity | Component / Check | Finding | Fix Applied / Verification |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | `bioinformatics-fundamentals/episodes.ts` (Ep 4) | AGP type `U` falsely described as a gap of *known* length | Fixed `VALID-GAP`, `whyWrong`, and `explanation`: **`U` = unknown-length gap** (conventionally `gap_length = 100` bp), **`N` = known/specified-length gap**, `W` = WGS contig |
| **MODERATE** | `bioinformatics-fundamentals/stage.ts` (`computeSamMapqMetrics`) | `errorProb >= 0.0001` threshold printed `'<0.0001%'` at `Q50` (actual `0.001%`, off by 10×) | Fixed formatting threshold to `errorProb >= 1e-6` so `Q30` = `0.1%`, `Q40` = `0.01%`, `Q50` = `0.001%`, `Q60` = `0.0001%` |
| **MODERATE** | `statsEngine.ts` (`computeMapqErrorProb`) | SAMv1.6 missing-quality sentinel `MAPQ = 255` evaluated as `10^(-25.5)` | Returns `NaN` for `Math.round(q) === 255`; verified `Q0/Q10/Q20/Q30/Q40/Q60/255` |
| **MODERATE** | `statsEngine.ts` (`analyzeBioinfoAssembly`) | Missing AGP v2.1 `U == 100` bp rule & column-9 orientation validation | Added `compType === 'U' && gapLen !== 100` check and `['+','-','?','0','na']` orientation check while preserving partial snippets starting at `objBeg > 1` |
| **MINOR** | `episodes.ts` (Ep 2) & `debugAiData.ts` (`ai-hic-region-filter`) | Clarify pair-aware region extraction semantics | Qualified `samtools view -P -L` (`samtools 1.13+`) alongside proper-pair filtering (`-f 2`) |
| **VERIFIED** | `decodeSamFlag`, `convertSamToBed`, `N50`/`L50`/`N90`/`L90`/`NG50`, CIGAR `50M5I45M`, Lander–Waterman | Bitmasks `0..4095`, `[1,1]→[0,1)` & `[1001,2000]→[1000,2000)`, contig-only `N50`/`L50`/`N90`/`L90`/`NG50`, `100` read / `95` ref bp, `1 − e^(−d)` | Codified in `src/__tests__/calculators.test.ts` (**exact match**; note: `analyzeBioinfoAssembly` reports *contig* metrics excluding `N`/`U` gap bases) |

---

## Reproducible Verification Commands

```bash
npm run typecheck                                        # 0 errors (browser + tsconfig.node.json)
npm test                                                 # 13/13 test files, 87+ tests (incl. scipy & bioinfo specs)
npm run bench -- --policy=oracle --seed=42 --min-score=100  # 100.0 / 100 (262/262 tasks)
npm run build                                            # 151 static GEO pages + 29 JSON APIs + bundled api/mcp.js
```

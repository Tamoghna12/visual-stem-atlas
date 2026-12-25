import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { SamplingPValuesStage } from './stage';

export interface SamplingPValuesActors {
  stage: SamplingPValuesStage;
}

const ep1: ChapterEpisode<SamplingPValuesActors> = {
  id: 'clt-sampling',
  number: 1,
  playlistId: 'foundations',
  playlistTitle: '01 · Sampling & Uncertainty',
  title: 'Sampling Distributions & the CLT',
  subtitle: 'Watch skewed single-cell biology converge into a Gaussian bell curve of sample means as n grows',
  artCode: 'SE = σ / √n',
  async run(c) {
    c.stage.setMode('clt');
    c.stage.setSampleN(2);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.12, 0.24, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'clt1', text: 'Raw Single-Cell Expression (Skewed)', pos: c.V3(-0.6, 0.85, -0.35), color: '#64748b' },
      { id: 'clt2', text: 'Distribution of Sample Means (x̄)', pos: c.V3(0.15, 0.65, 0.25), color: '#8b5cf6' },
    ]);

    await c.caption('Real biological data—like mRNA counts per cell or cytokine levels—is almost never a neat bell curve. Yet sample means ARE. Why?', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If you average n = 25 cells per mouse from a heavily right-skewed population, what shape does the distribution of sample means take?',
      [
        { key: 'BELL', label: 'A tight, symmetric bell curve (Gaussian) centered on the true mean', color: '#10b981' },
        { key: 'SKEWED', label: 'It stays just as right-skewed as the raw individual cells', color: '#64748b' },
      ],
      'BELL',
      'Exactly right! Extreme outliers cancel out when averaged, so sample means converge to a normal bell curve with width σ/√n.',
      'Individual cells stay skewed, but averages do not! By the Central Limit Theorem, the distribution of sample means becomes symmetric and narrower by 1/√n.',
    );

    await c.experiment({
      title: 'Drive the Sampling Distribution to Gaussian Convergence',
      instruction: 'First inspect n = 2–4 (amber, noisy & skewed sample means), then increase sample size past n ≥ 20 until the foreground distribution snaps emerald and tight!',
      requireFailureExploration: true,
      commitLabel: 'Lock Converged Sample Size',
      sliders: [
        {
          id: 'n',
          label: 'Sample Size (n)',
          min: 2,
          max: 40,
          step: 1,
          value: 2,
          unit: ' cells',
          onChange: (v) => c.stage.setSampleN(v),
        },
      ],
      evaluate: ({ n }) => {
        const se = (1 / Math.sqrt(n)).toFixed(2);
        if (n < 8) {
          return {
            status: 'fail',
            zoneId: 'tiny-n-skew',
            headline: `Tiny Sample (n = ${n}) — Wide, Skewed Sampling Noise (SE = ${se}σ)`,
            detail: 'At n < 8, a single high-expressing outlier cell drags the sample mean way to the right. Increase n to watch averaging tame the skew!',
          };
        }
        if (n < 20) {
          return {
            status: 'fail',
            zoneId: 'moderate-n',
            headline: `Converging (n = ${n}, SE = ${se}σ) — Almost Symmetric`,
            detail: 'The skew is fading and the peak is sharpening. Push n ≥ 20 to achieve a clean Gaussian sampling distribution.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'clt-converged',
          headline: `CLT Converged (n = ${n}, SE = ${se}σ)!`,
          detail: 'Even though the gray background population is heavily skewed, the emerald sampling distribution of means is now tight and Gaussian—this is why parametric inference works!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A lab wants to cut the standard error of their assay mean in HALF (from SE = 2.0 units down to SE = 1.0 unit). Currently they run n = 9 biological replicates.',
      prompt: 'How many biological replicates must they run to halve the standard error?',
      options: [
        { key: '36', label: 'n = 36 replicates (4× as many, because SE scales with 1/√n)', color: '#10b981' },
        {
          key: '18',
          label: 'n = 18 replicates (2× as many cuts error in half)',
          color: '#f59e0b',
          whyWrong: 'Doubling n only reduces SE by 1/√2 ≈ 0.71 (a 29% reduction), not 50%!',
        },
        {
          key: '81',
          label: 'n = 81 replicates (square the sample size)',
          color: '#64748b',
          whyWrong: 'n = 81 increases sample size by 9×, which cuts SE by √9 = 3× (down to 0.67).',
        },
      ],
      answerKey: '36',
      explanation: 'Because SE = σ / √n, halving uncertainty always requires quadrupling the sample size (√4 = 2)!',
      closingFact: 'Diminishing returns in √n is why reducing measurement noise (σ) often beats blindly adding more mice.',
    });
    c.offerNext('Next: p-Values & the Trap of P-Hacking →');
  },
};

const ep2: ChapterEpisode<SamplingPValuesActors> = {
  id: 'pvalues-phacking',
  number: 2,
  playlistId: 'foundations',
  playlistTitle: '01 · Sampling & Uncertainty',
  title: 'p-Values & the Trap of P-Hacking',
  subtitle: 'See a p-value as tail area under the null—and watch optional stopping inflate false positives',
  artCode: 'p = P(|T| ≥ |t| | H₀)',
  async run(c) {
    c.stage.setMode('pvalue');
    c.stage.setPValueParams(1.2, 10);

    c.shot({ target: c.V3(0.2, 0.05, 0), dir: c.V3(0.08, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'pv1', text: 'Null Mountain (H₀: No Effect)', pos: c.V3(-0.35, 0.92, 0), color: '#64748b' },
      { id: 'pv2', text: 'False-Positive Rate', pos: c.V3(1.52, 0.95, 0), color: '#ef4444' },
    ]);

    await c.caption('A p-value assumes the drug does NOTHING (H₀). It asks: how often would pure chance alone land this far out in the tails?', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: You test a placebo against a placebo (zero real effect). If you peek at the p-value after every new mouse (10 peeks) and stop the moment p < 0.05, what is your true false-positive rate?',
      [
        { key: 'INFLATED', label: 'Nearly 20% — 4× higher than the nominal 5% threshold!', color: '#ef4444' },
        { key: 'FIVE', label: 'Still exactly 5% because each test used α = 0.05', color: '#64748b' },
      ],
      'INFLATED',
      'Dead right! Every peek gives random noise another lottery ticket to cross p < 0.05—turning a 5% error rate into ~20%!',
      'Each individual peek has a 5% chance, so peeking 10 times compounds the false-positive risk to nearly 20%!',
    );

    await c.experiment({
      title: 'Expose Optional Stopping, Then Lock a Valid Pre-Registered Test',
      instruction: 'First notice the tall red False-Positive tower when peeking 10+ times. Then set Peeks = 1 (pre-specified analysis) and slide |z| ≥ 2.0 so the two-sided tail area drops below p < 0.05!',
      requireFailureExploration: true,
      commitLabel: 'Lock Pre-Registered Result',
      sliders: [
        {
          id: 'peeks',
          label: 'Sequential Peeks',
          min: 1,
          max: 15,
          step: 1,
          value: 10,
          unit: ' peeks',
          onChange: (v) => c.stage.setPValueParams(c.stage.getObsZ(), v),
        },
        {
          id: 'obsZ',
          label: 'Observed |z|',
          min: 0.2,
          max: 3.4,
          step: 0.1,
          value: 1.2,
          unit: ' σ',
          onChange: (v) => c.stage.setPValueParams(v, c.stage.getPeeks()),
        },
      ],
      evaluate: ({ peeks, obsZ }) => {
        c.stage.setPValueParams(obsZ, peeks);
        const fpr = Math.round(c.stage.getInflatedFpr(peeks) * 100);
        const p = c.stage.getTwoSidedP(obsZ);
        if (peeks > 1) {
          return {
            status: 'fail',
            zoneId: 'optional-stopping',
            headline: `P-Hacking Alert (${peeks} Peeks → ~${fpr}% False-Positive Rate!)`,
            detail: 'Peeking repeatedly as data arrives invalidates p < 0.05. Pre-specify a single planned analysis (Peeks = 1) to hold Type I error at 5%.',
          };
        }
        if (obsZ < 1.96) {
          return {
            status: 'fail',
            zoneId: 'null-plausible',
            headline: `Not Extreme Enough (|z| = ${obsZ.toFixed(1)}, p = ${p.toFixed(3)})`,
            detail: 'With Peeks = 1, your false-positive rate is properly controlled at 5% (emerald tower). Now slide |z| ≥ 1.96 to enter the p < 0.05 tail!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'valid-rejection',
          headline: `Valid Pre-Registered Result (|z| = ${obsZ.toFixed(1)}, p = ${p.toFixed(4)}, FPR = 5%)!`,
          detail: 'Only when the analysis plan is fixed in advance does a p-value accurately calibrate your long-run false-positive rate.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A colleague reports p = 0.03 for a brand-new candidate compound and writes in the manuscript: "Therefore, there is a 97% probability that our compound has a real biological effect."',
      prompt: 'What is wrong with that sentence?',
      options: [
        {
          key: 'INVERSE',
          label: 'It confuses P(data | H₀) with P(H₀ | data)—a p-value never gives the probability a hypothesis is true',
          color: '#10b981',
        },
        {
          key: 'THRESHOLD',
          label: 'Nothing is wrong—1 − 0.03 = 0.97 means 97% certainty',
          color: '#ef4444',
          whyWrong: '1 − p is NOT the probability of the alternative hypothesis! That classic error is called the inverse-probability fallacy.',
        },
        {
          key: 'ONE-SIDED',
          label: 'They only forgot to divide 0.03 by 2',
          color: '#64748b',
          whyWrong: 'Even with a one-sided test, p is still conditioned on H₀ being true, never on the data.',
        },
      ],
      answerKey: 'INVERSE',
      explanation: 'p = 0.03 only tells you how surprising the data would be IF the drug did nothing. Computing P(drug works | data) requires Bayes’ theorem and a prior!',
      closingFact: 'The ASA Statement on p-Values explicitly warns that p-values do NOT measure the probability that a studied hypothesis is true.',
    });
    c.offerNext('Next: SD vs. SEM & Confidence Intervals →');
  },
};

const ep3: ChapterEpisode<SamplingPValuesActors> = {
  id: 'sd-sem-ci',
  number: 3,
  playlistId: 'foundations',
  playlistTitle: '01 · Sampling & Uncertainty',
  title: 'SD vs. SEM & Confidence Intervals',
  subtitle: 'Why SEM error bars shrink with sample size even when biological spread (SD) never changes',
  artCode: 'SEM = SD / √n',
  async run(c) {
    c.stage.setMode('sdsem');
    c.stage.setSdSemParams(6, 1.1);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.14, 0.22, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'sd1', text: 'Amber Cage = Biological SD (Spread of Individuals)', pos: c.V3(0, 0.78, 0), color: '#f59e0b' },
      { id: 'sd2', text: 'Violet Pillar = SEM (Precision of Mean)', pos: c.V3(0, -0.82, 0), color: '#8b5cf6' },
    ]);

    await c.caption('Open any biology paper and you will see tiny error bars. Ask immediately: are those SD (biological spread) or SEM (uncertainty of the mean)?', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Watch SEM Shrink While Biological SD Stays Fixed',
      instruction: 'First inspect small n ≤ 8 (wide violet SEM pillar). Then increase n ≥ 36 while keeping biological SD constant—watch the violet SEM pillar collapse while the amber SD cage stays unchanged!',
      requireFailureExploration: true,
      commitLabel: 'Confirm SD vs. SEM Distinction',
      sliders: [
        {
          id: 'n',
          label: 'Replicates (n)',
          min: 4,
          max: 64,
          step: 2,
          value: 6,
          unit: '',
          onChange: (v) => c.stage.setSdSemParams(v, c.stage.getBioSd()),
        },
        {
          id: 'bioSd',
          label: 'Biological SD',
          min: 0.6,
          max: 1.6,
          step: 0.1,
          value: 1.1,
          unit: ' σ',
          onChange: (v) => c.stage.setSdSemParams(c.stage.getSdSemN(), v),
        },
      ],
      evaluate: ({ n, bioSd }) => {
        c.stage.setSdSemParams(n, bioSd);
        const sem = bioSd / Math.sqrt(n);
        if (n <= 12) {
          return {
            status: 'fail',
            zoneId: 'small-n-sem',
            headline: `Small Sample (n = ${n}) — SEM = ${sem.toFixed(2)} vs. SD = ${bioSd.toFixed(1)}`,
            detail: 'At small n, SEM is still a noticeable fraction of SD. Crank n ≥ 36 to see how SEM makes noisy biology look artificially "tight"!',
          };
        }
        if (n < 36) {
          return {
            status: 'fail',
            zoneId: 'mid-n-sem',
            headline: `Growing Sample (n = ${n}) — SEM = ${sem.toFixed(2)}, SD still ${bioSd.toFixed(1)}`,
            detail: 'Keep increasing n ≥ 36 to observe the full contrast between biological spread and mean precision.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'sd-sem-separated',
          headline: `Crystal Clear (n = ${n}): SD = ${bioSd.toFixed(1)}, SEM = ${sem.toFixed(2)} (1/${Math.round(Math.sqrt(n))}×)!`,
          detail: 'The blue cells still span the full amber SD cage, yet the violet SEM bar shrank dramatically. Always plot individual data points + SD (or 95% CI) instead of hiding variance behind SEM!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A figure shows drug-treated cells with Mean = 100 ± 2 (SEM, n = 100 cells). A student concludes: "Almost all individual cells fell between 98 and 102."',
      prompt: 'What is the actual Standard Deviation (SD) of the individual cells?',
      options: [
        { key: '20', label: 'SD = 20 (since SD = SEM × √n = 2 × √100 = 20)', color: '#10b981' },
        {
          key: '2',
          label: 'SD = 2 (SEM and SD are interchangeable at n = 100)',
          color: '#ef4444',
          whyWrong: 'SEM is SD divided by √n. At n = 100, SEM is ten times smaller than the true biological SD!',
        },
        {
          key: '200',
          label: 'SD = 200 (multiply SEM by n)',
          color: '#64748b',
          whyWrong: 'You multiply by √n (10), not n (100).',
        },
      ],
      answerKey: '20',
      explanation: 'SD = SEM × √100 = 20! Individual cells actually ranged widely (~60 to 140), even though the tiny ±2 SEM bar made the data look laser-precise.',
      closingFact: 'Nature, Science, and Cell Press guidelines now discourage bar graphs with SEM in favor of dot/violin plots showing individual data points.',
    });
    c.offerNext('Next: Statistical Power & the Winner’s Curse →');
  },
};

const ep4: ChapterEpisode<SamplingPValuesActors> = {
  id: 'power-winners-curse',
  number: 4,
  playlistId: 'foundations',
  playlistTitle: '01 · Sampling & Uncertainty',
  title: 'Power, Effect Size & the Winner’s Curse',
  subtitle: 'Why underpowered n = 4 experiments miss real biology—and wildly exaggerate the hits they find',
  artCode: 'Power = 1 − β ≥ 0.80',
  async run(c) {
    c.stage.setMode('power');
    c.stage.setPowerParams(4, 0.7);

    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.08, 0.24, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'pw1', text: 'Amber = Missed Effect (β)', pos: c.V3(-0.7, 0.85, 0.25), color: '#f59e0b' },
      { id: 'pw2', text: 'Emerald = Power (1 − β)', pos: c.V3(0.95, 0.85, 0.25), color: '#10b981' },
    ]);

    await c.caption('Running a mouse study with n = 4 per group feels cheap—until you see what low statistical power does to scientific truth.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Escape the Winner’s Curse: Reach ≥ 80% Statistical Power',
      instruction: 'First inspect n = 4 per group at medium effect d = 0.7 (Power < 20% and Winner’s Curse inflation > 2×!). Then design a properly powered study with Power ≥ 80%!',
      requireFailureExploration: true,
      commitLabel: 'Approve Study Design',
      sliders: [
        {
          id: 'n',
          label: 'Mice / Group (n)',
          min: 3,
          max: 40,
          step: 1,
          value: 4,
          unit: '',
          onChange: (v) => c.stage.setPowerParams(v, c.stage.getEffectD()),
        },
        {
          id: 'd',
          label: 'True Effect (d)',
          min: 0.3,
          max: 1.5,
          step: 0.1,
          value: 0.7,
          unit: ' σ',
          onChange: (v) => c.stage.setPowerParams(c.stage.getPowerN(), v),
        },
      ],
      evaluate: ({ n, d }) => {
        c.stage.setPowerParams(n, d);
        const powerPct = Math.round(c.stage.getPower(n, d) * 100);
        const curse = c.stage.getWinnersCurseRatio(n, d);
        if (powerPct < 50) {
          return {
            status: 'fail',
            zoneId: 'underpowered-curse',
            headline: `Severely Underpowered (${powerPct}% Power · ${curse.toFixed(1)}× Winner’s Curse!)`,
            detail: `You miss ${100 - powerPct}% of real effects—and any lucky p < 0.05 hit inflates the true effect by ~${curse.toFixed(1)}×! Increase n per group.`,
          };
        }
        if (powerPct < 80) {
          return {
            status: 'fail',
            zoneId: 'moderate-power',
            headline: `Still Under 80% Target (${powerPct}% Power · ${curse.toFixed(2)}× inflation)`,
            detail: 'Push the emerald area past the red α = 0.05 wall until Statistical Power reaches at least 80%.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'well-powered',
          headline: `Well-Powered Design (${powerPct}% Power · ${curse.toFixed(2)}× bias, n = ${n}/group)!`,
          detail: 'At ≥ 80% power, true effects reliably clear the α = 0.05 wall without needing lucky noise—eliminating the Winner’s Curse!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A pilot study with n = 4 mice per group finds a dramatic 3.5-fold tumor shrinkage (p = 0.04). When a second lab repeats the experiment with n = 30 mice per group, the real effect is only 1.3-fold.',
      prompt: 'What is the most likely statistical explanation for the huge drop in effect size?',
      options: [
        {
          key: 'CURSE',
          label: 'The Winner’s Curse: at n = 4, only lucky noise-inflated runs could cross p < 0.05 in the first place',
          color: '#10b981',
        },
        {
          key: 'FRAUD',
          label: 'The first lab must have fabricated its data',
          color: '#f59e0b',
          whyWrong: 'No misconduct is needed—pure random sampling + filtering on p < 0.05 mathematically guarantees inflated estimates in underpowered studies!',
        },
        {
          key: 'LESS-ACCURATE',
          label: 'The n = 30 replication had too many mice, diluting the true effect',
          color: '#ef4444',
          whyWrong: 'Larger n increases precision and gives an unbiased estimate of the true effect; it never dilutes real biology.',
        },
      ],
      answerKey: 'CURSE',
      explanation: 'Conditioning on statistical significance (p < 0.05) in a low-power study acts like a high-pass filter for lucky noise—that is the Winner’s Curse!',
      closingFact: 'Ioannidis and Button et al. (Nature Reviews Neuroscience) showed that low statistical power is a primary driver of the biomedical replication crisis.',
    });
    c.offerNext('Chapter Complete · Explore More Subjects →');
  },
};

export const SAMPLING_PVALUES_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'foundations',
    code: '01',
    title: 'Sampling, Uncertainty & Power',
    color: '#8b5cf6',
    episodeIds: ['clt-sampling', 'pvalues-phacking', 'sd-sem-ci', 'power-winners-curse'],
  },
];

export const SAMPLING_PVALUES_EPISODES: Array<ChapterEpisode<SamplingPValuesActors>> = [ep1, ep2, ep3, ep4];

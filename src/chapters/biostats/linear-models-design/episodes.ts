import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { LinearModelsStage } from './stage';

export interface LinearModelsActors {
  stage: LinearModelsStage;
}

const ep1: ChapterEpisode<LinearModelsActors> = {
  id: 'linear-model-springs',
  number: 1,
  playlistId: 'design',
  playlistTitle: '01 · Linear Models & Experimental Design',
  title: 'Every Classical Test Is a Linear Model',
  subtitle: 'Minimize vertical squared residual springs to discover the ordinary least-squares fit (y = Xβ + ε)',
  artCode: 'y = Xβ + ε',
  async run(c) {
    c.stage.setMode('springs');
    c.stage.setSpringParams(0.0, -0.3);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.08, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'lm1', text: 'Vertical Springs = Residuals (yᵢ − ŷᵢ)', pos: c.V3(-0.3, 0.85, 0), color: '#8b5cf6' },
      { id: 'lm2', text: 'Total Energy (SSE)', pos: c.V3(1.56, 0.9, 0), color: '#ef4444' },
    ]);

    await c.caption('In R or Python, t-tests, ANOVA, and linear regression feel like different worlds. Geometrically, they are the exact same machine: minimizing squared vertical spring energy!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Why does Ordinary Least Squares minimize the SUM OF SQUARED residuals (yᵢ − ŷᵢ)² instead of simple residuals (yᵢ − ŷᵢ)?',
      [
        { key: 'CANCEL', label: 'Unsquared + and − residuals cancel to zero—and squaring penalizes big outliers smoothly', color: '#10b981' },
        { key: 'FAST', label: 'Because squaring gives the same line as absolute values but is quicker to compute', color: '#64748b' },
      ],
      'CANCEL',
      'Spot on! Squaring stops positive and negative errors from canceling, creates a smooth convex bowl with one unique minimum, and heavily penalizes large misses.',
      'Without squaring, +10 and −10 would cancel to 0 and pretend a terrible flat line is perfect! Squaring guarantees a unique minimum energy fit.',
    );

    await c.experiment({
      title: 'Minimize the Residual Spring Energy (SSE ≤ 0.42)',
      instruction: 'Every data point tugs on the line with a spring. Where does the line come to rest?',
      requireFailureExploration: true,
      commitLabel: 'Lock Least-Squares Fit',
      sliders: [
        {
          id: 'slope',
          label: 'Slope (β₁)',
          min: -0.4,
          max: 1.2,
          step: 0.05,
          value: 0.0,
          unit: '',
          onChange: (v) => c.stage.setSpringParams(v, c.stage.getIntercept()),
        },
        {
          id: 'intercept',
          label: 'Intercept (β₀)',
          min: -0.5,
          max: 0.5,
          step: 0.05,
          value: -0.3,
          unit: '',
          onChange: (v) => c.stage.setSpringParams(c.stage.getSlope(), v),
        },
      ],
      evaluate: ({ slope, intercept }) => {
        c.stage.setSpringParams(slope, intercept);
        const sse = c.stage.getSSE();
        if (sse > 1.8) {
          return {
            status: 'fail',
            zoneId: 'high-sse',
            headline: `Stretched Springs (SSE = ${sse.toFixed(2)}) — Huge Residual Error`,
            detail: 'Most data points sit far from your beam. Increase slope (β₁) toward ~0.55 and lift intercept (β₀) near ~0.15!',
          };
        }
        if (sse > 0.42) {
          return {
            status: 'fail',
            zoneId: 'near-ols',
            headline: `Getting Closer (SSE = ${sse.toFixed(2)}) — Fine-Tune β₁ and β₀`,
            detail: 'The amber springs are relaxing! Nudge slope and intercept slightly further until SSE drops ≤ 0.42 (emerald).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'ols-optimal',
          headline: `Optimal OLS Fit (β₁ = ${slope.toFixed(2)}, β₀ = ${intercept.toFixed(2)}, SSE = ${sse.toFixed(2)})!`,
          detail: 'You just found the minimum-energy plane! Plugging a binary 0/1 group column into this exact equation gives a two-sample t-test.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A student runs a two-sample t-test comparing Control vs. Drug mice and gets p = 0.012. Their advisor says: "Refit it as a linear model lm(outcome ~ treatment) where Control = 0 and Drug = 1."',
      prompt: 'What will the slope β₁ and its p-value equal in the linear model?',
      options: [
        {
          key: 'SAME',
          label: 'β₁ is exactly the difference between the two group means, and its p-value is the same, 0.012',
          color: '#10b981',
        },
        {
          key: 'DIFFERENT',
          label: 'The slope equals the difference in means, but its p-value is larger than the t-test’s',
          color: '#ef4444',
          whyWrong: 'It is identical to the equal-variance t-test.',
        },
        {
          key: 'DOUBLED',
          label: 'The slope is half the difference in means, with the same p-value',
          color: '#64748b',
          whyWrong: 'With 0/1 coding the slope is the whole difference.',
        },
      ],
      answerKey: 'SAME',
      explanation: 'Remember this superpower for your entire PhD: t-test, ANOVA, ANCOVA, and regression are ALL y = Xβ + ε with different columns in X!',
      closingFact: 'Lindeløv’s famous guide "Common statistical tests are linear models" simplifies dozens of textbook recipes into one unified framework.',
    });
    c.offerNext('Next: ANOVA & the F-Ratio →');
  },
};

const ep2: ChapterEpisode<LinearModelsActors> = {
  id: 'anova-f-ratio',
  number: 2,
  playlistId: 'design',
  playlistTitle: '01 · Linear Models & Experimental Design',
  title: 'ANOVA & Variance Partitioning',
  subtitle: 'See the F-ratio directly as between-group signal divided by within-group biological noise',
  artCode: 'F = MS_between / MS_within',
  async run(c) {
    c.stage.setMode('anova');
    c.stage.setAnovaParams(0.25, 0.7);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.1, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'an1', text: '3 Treatment Clouds (Control · Low · High)', pos: c.V3(-0.25, 0.9, 0), color: '#0ea5e9' },
      { id: 'an2', text: 'Signal / Noise (F-Ratio)', pos: c.V3(1.54, 0.9, 0), color: '#10b981' },
    ]);

    await c.caption('Comparing 3 or 5 doses by running every pairwise t-test multiplies your false-positive risk. ANOVA solves that with one signal-to-noise ratio: F = MS_between / MS_within.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Separate Signal From Noise Until F ≥ 6.0',
      instruction: 'When is a difference between groups more than noise? Push the F-ratio to at least 6.',
      requireFailureExploration: true,
      commitLabel: 'Confirm Clear Group Signal',
      sliders: [
        {
          id: 'groupDiff',
          label: 'Dose Separation',
          min: 0.1,
          max: 1.4,
          step: 0.05,
          value: 0.25,
          unit: '',
          onChange: (v) => c.stage.setAnovaParams(v, c.stage.getWithinNoise()),
        },
        {
          id: 'withinNoise',
          label: 'Within-Group Noise',
          min: 0.15,
          max: 0.85,
          step: 0.05,
          value: 0.7,
          unit: '',
          onChange: (v) => c.stage.setAnovaParams(c.stage.getGroupDiff(), v),
        },
      ],
      evaluate: ({ groupDiff, withinNoise }) => {
        c.stage.setAnovaParams(groupDiff, withinNoise);
        const f = c.stage.getFRatio();
        if (f < 3.2) {
          return {
            status: 'fail',
            zoneId: 'low-f-noise',
            headline: `Noise Dominates (F = ${f.toFixed(2)}) — Groups Overlap Heavily`,
            detail: 'Under the null hypothesis, F hovers near 1. Separate the treatment means or tighten biological noise to push F ≥ 6.0!',
          };
        }
        if (f < 6.0) {
          return {
            status: 'fail',
            zoneId: 'mid-f',
            headline: `Emerging Signal (F = ${f.toFixed(2)}) — Push Higher`,
            detail: 'Group pedestals are separating from random within-group scatter. Reach F ≥ 6.0 to lock a strong omnibus signal.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'strong-f',
          headline: `Strong Omnibus Signal (F = ${f.toFixed(2)} ≫ 1)!`,
          detail: 'Between-group variance now towers over within-group noise. Always follow a significant ANOVA with multiplicity-adjusted post-hoc tests (e.g., Tukey HSD)!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A PhD student compares 5 drug concentrations by running all 10 unadjusted pairwise t-tests at α = 0.05, even though the drug has ZERO real effect.',
      prompt: 'Why should they run an omnibus ANOVA + Tukey HSD instead of 10 separate t-tests?',
      options: [
        {
          key: 'FAMILYWISE',
          label: '10 unadjusted tests raise the chance of at least one false positive',
          color: '#10b981',
        },
        {
          key: 'NO-MEANS',
          label: 'Ten t-tests would be too strict and miss differences that are real',
          color: '#64748b',
          whyWrong: 'Unadjusted tests err in the liberal direction.',
        },
        {
          key: 'EXACT-5',
          label: '10 unadjusted tests still keep the overall false-positive rate at exactly 5%',
          color: '#ef4444',
          whyWrong: 'Each extra comparison adds another 5% lottery ticket for noise to look significant!',
        },
      ],
      answerKey: 'FAMILYWISE',
      explanation: 'ANOVA tests the global null once, and Tukey HSD adjusts all pairwise comparisons so your family-wise Type I error stays locked at 5%. That chance is about 29% for 5 groups, and about 40% (1 − 0.95¹⁰) for 10 independent tests.',
      closingFact: 'Fun check: F for two groups equals t² exactly—confirming again that ANOVA and t-tests share the same linear model core.',
    });
    c.offerNext('Next: Pseudoreplication & Mixed-Effects Models →');
  },
};

const ep3: ChapterEpisode<LinearModelsActors> = {
  id: 'pseudoreplication-mixed',
  number: 3,
  playlistId: 'design',
  playlistTitle: '01 · Linear Models & Experimental Design',
  title: 'Pseudoreplication & Mixed Models',
  subtitle: 'Why pooling 300 cells from 3 mice explodes false positives—and how a random intercept saves you',
  artCode: 'y = Xβ + Zb_mouse + ε',
  async run(c) {
    c.stage.setMode('mixed');
    c.stage.setMixedParams(0.55, 0);

    c.shot({ target: c.V3(0.05, 0.04, 0), dir: c.V3(0.14, 0.24, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'mx1', text: '6 Mice (10 Cells Clustered Inside Each)', pos: c.V3(-0.2, 0.88, 0), color: '#0ea5e9' },
      { id: 'mx2', text: 'False-Positive Rate', pos: c.V3(1.62, 0.92, 0), color: '#ef4444' },
    ]);

    await c.caption('This is the single most common hidden statistical error in biology PhDs: measuring 50 cells per mouse and treating every cell as an independent mouse!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: You measure 10 neurons from each of 3 Control and 3 Treated mice (60 neurons total). Because mice differ from each other (ICC = 0.55), what happens to your false-positive rate if you pool all 60 neurons in a regular t-test?',
      [
        { key: 'EXPLODES', label: 'It explodes past 30–40% false positives because cells in the same mouse are NOT independent!', color: '#ef4444' },
        { key: 'IMPROVES', label: 'It stays at 5%, because the t-test already allows for the number of mice', color: '#64748b' },
      ],
      'EXPLODES',
      'Exactly right! Pooling nested cells tricks the t-test into thinking you ran 60 independent mice instead of 6!',
      'More cells per mouse only tells you about THAT mouse—it does not eliminate mouse-to-mouse variation! Pooling them inflates false positives past 35%!',
    );

    await c.experiment({
      title: 'Fix Pseudoreplication With a Random Intercept per Mouse',
      instruction: 'Many cells from few mice can fool you. Can you get the false-positive rate back to 5%?',
      requireFailureExploration: true,
      commitLabel: 'Lock Hierarchical Model',
      sliders: [
        {
          id: 'icc',
          label: 'Mouse Variation (ICC)',
          min: 0.1,
          max: 0.8,
          step: 0.05,
          value: 0.55,
          unit: '',
          onChange: (v) => c.stage.setMixedParams(v, c.stage.getUseMixed()),
        },
        {
          id: 'useMixed',
          label: 'Random Intercept',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setMixedParams(c.stage.getIcc(), v),
        },
      ],
      evaluate: ({ icc, useMixed }) => {
        c.stage.setMixedParams(icc, useMixed);
        const fprPct = Math.round(c.stage.getEffectiveFpr() * 100);
        if (useMixed < 0.5) {
          return {
            status: 'fail',
            zoneId: 'pseudoreplication',
            headline: `Pseudoreplication Active (ICC = ${icc.toFixed(2)} → ~${fprPct}% False Positives!)`,
            detail: 'Naive pooling treats clustered cells inside the same mouse as independent draws. Toggle Random Intercept to 1 to model mouse-level shifts!',
          };
        }
        if (icc < 0.4) {
          return {
            status: 'fail',
            zoneId: 'low-icc-check',
            headline: `Mixed Model Active (FPR = 5%) — Test Higher ICC ≥ 0.40`,
            detail: 'Slide Mouse Variation (ICC) up to ≥ 0.40 to confirm the random intercept protects you even when mice differ strongly.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'mixed-corrected',
          headline: `Honest Hierarchical Inference (ICC = ${icc.toFixed(2)} · FPR = 5%)!`,
          detail: 'By giving each mouse its own baseline intercept (b_mouse), the emerald mixed-effects model accounts for clustering while keeping all 60 cell measurements!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A reviewer rejects a neuroscience paper that reported "p = 0.0001, n = 200 dendritic spines" collected from 2 Control mice and 2 Mutant mice.',
      prompt: 'What is the true biological replicate sample size (experimental unit) for testing the genotype effect?',
      options: [
        {
          key: 'N2',
          label: 'n = 2 per group, since genotype was assigned per mouse',
          color: '#10b981',
        },
        {
          key: 'N200',
          label: 'n = 200 spines per group because each spine was imaged separately',
          color: '#ef4444',
          whyWrong: 'Spines sharing the same neuron and mouse are nested subsamples (pseudoreplicates), not independent animals.',
        },
        {
          key: 'N100',
          label: 'n = 100 because you divide spines by 2 mice',
          color: '#64748b',
          whyWrong: '100 is the number of subsamples per mouse, not the number of biological replicates.',
        },
      ],
      answerKey: 'N2',
      explanation: 'Either average spines to one summary per mouse (superplot, n = 2) or fit a linear mixed-effects model (1 | mouse). Never pool raw nested measurements!',
      closingFact: 'Lazic (BMC Neuroscience) estimated that pseudoreplication affects over 20% of published animal and cell-biology studies.',
    });
    c.offerNext('Next: Batch Effects & Simpson’s Paradox →');
  },
};

const ep4: ChapterEpisode<LinearModelsActors> = {
  id: 'confounding-simpson',
  number: 4,
  playlistId: 'design',
  playlistTitle: '01 · Linear Models & Experimental Design',
  title: 'Batch Effects & Simpson’s Paradox',
  subtitle: 'Rotate into the hidden 3rd axis (Lab Batch) and watch a "harmful" drug flip into a lifesaver',
  artCode: 'y ~ dose + batch',
  async run(c) {
    c.stage.setMode('simpson');
    c.stage.setSimpsonParams(0.0, 0);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.24, 0.24, 0.94), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'sp1', text: 'Pooled Red Line: Looks Harmful (−)', pos: c.V3(0, 0.85, 0), color: '#ef4444' },
      { id: 'sp2', text: 'Within Each Batch: Actually Helps (+)', pos: c.V3(0, -0.82, 0.55), color: '#10b981' },
    ]);

    await c.caption('You run a drug across 3 separate experimental batches. When you pool all points together, higher dose looks WORSE! Is the drug toxic—or is the batch lying?', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Separate the Lab Batches & Reveal the True Positive Slope',
      instruction: 'A trend can reverse once you see the groups. Make that happen, then recover the true direction.',
      requireFailureExploration: true,
      commitLabel: 'Lock Batch-Adjusted Model',
      sliders: [
        {
          id: 'batchSep',
          label: 'Batch Separation (z)',
          min: 0,
          max: 1,
          step: 0.1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setSimpsonParams(v, c.stage.getAdjustBatch()),
        },
        {
          id: 'adjustBatch',
          label: 'Adjust for Batch',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setSimpsonParams(c.stage.getBatchSep(), v),
        },
      ],
      evaluate: ({ batchSep, adjustBatch }) => {
        c.stage.setSimpsonParams(batchSep, adjustBatch);
        const slope = c.stage.getApparentSlope();
        if (adjustBatch < 0.5) {
          return {
            status: 'fail',
            zoneId: 'pooled-paradox',
            headline: `Simpson’s Paradox (Pooled Slope = ${slope.toFixed(2)}, Looks Harmful!)`,
            detail: 'Ignoring the batch variable blends high-dose sickly batch 3 with low-dose healthy batch 1. Pull Batch Separation ≥ 0.7 and set Adjust for Batch = 1!',
          };
        }
        if (batchSep < 0.7) {
          return {
            status: 'fail',
            zoneId: 'collapsed-z',
            headline: `Adjusted Slope = +${slope.toFixed(2)}, Now Separate Batches Along z ≥ 0.7`,
            detail: 'Slide Batch Separation forward so all 3 parallel emerald within-batch trends are unmistakable in 3D space.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'paradox-resolved',
          headline: `Paradox Resolved! True Within-Batch Slope = +${slope.toFixed(2)} (Beneficial!)`,
          detail: 'Inside every single lab batch, higher dose IMPROVES recovery! Always record batch/cage/day—and include it as a covariate or blocking factor.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A student plans to process ALL Control samples on Monday (Batch 1) and ALL Drug-treated samples on Friday (Batch 2) to "save time at the bench."',
      prompt: 'Why is this experimental layout fatally flawed?',
      options: [
        {
          key: 'CONFOUNDED',
          label: 'Drug and day are fully confounded, so no model can separate them',
          color: '#10b981',
        },
        {
          key: 'FAST-OK',
          label: 'It is completely fine as long as they include "+ batch" in R afterward',
          color: '#ef4444',
          whyWrong: 'When every Control is Monday and every Drug is Friday, Treatment and Batch are collinear—even mixed models cannot untangle them!',
        },
        {
          key: 'SIZE-ONLY',
          label: 'It is acceptable if both days use the same reagents and the same operator',
          color: '#64748b',
          whyWrong: 'Other day effects remain, and nothing can separate them from treatment.',
        },
      ],
      answerKey: 'CONFOUNDED',
      explanation: 'Always block and randomize: put equal numbers of Control and Treated samples on BOTH Monday and Friday so batch drift cancels out cleanly!',
      closingFact: 'Fisher’s 1935 motto still rules wet-lab science: "Block what you can, randomize what you cannot."',
    });
    c.offerNext('Chapter Complete · Explore More Subjects →');
  },
};

export const LINEAR_MODELS_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'design',
    code: '02',
    title: 'Linear Models, ANOVA & Experimental Design',
    color: '#8b5cf6',
    episodeIds: ['linear-model-springs', 'anova-f-ratio', 'pseudoreplication-mixed', 'confounding-simpson'],
  },
];

export const LINEAR_MODELS_EPISODES: Array<ChapterEpisode<LinearModelsActors>> = [ep1, ep2, ep3, ep4];

import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { SurvivalCausalStage } from './stage';

export interface SurvivalCausalActors {
  stage: SurvivalCausalStage;
}

const ep1: ChapterEpisode<SurvivalCausalActors> = {
  id: 'kaplan-meier-censoring',
  number: 1,
  playlistId: 'realworld',
  playlistTitle: '01 · Survival, GLMs & Causality',
  title: 'Kaplan–Meier Survival & Censoring',
  subtitle: 'See why deleting right-censored mice crashes estimated survival—and how KM handles them cleanly',
  artCode: 'S(t) = ∏(1 − dᵢ/nᵢ)',
  async run(c) {
    c.stage.setMode('km');
    c.stage.setKmParams(0.4, 0);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.14, 0.22, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'km1', text: 'Amber Ticks = Right-Censored Mice', pos: c.V3(0, 0.86, 0.22), color: '#f59e0b' },
      { id: 'km2', text: 'Slate = Control · Front = Drug', pos: c.V3(-0.35, -0.82, -0.15), color: '#10b981' },
    ]);

    await c.caption('In cancer trials, some mice or patients leave early or survive past study end. They are right-censored—never simply "missing"!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Fix Right-Censoring Bias With Kaplan–Meier Risk Sets',
      instruction: 'First inspect Handle Censoring = 0 (naive deletion drops the drug curve crimson below true survival!). Then set Handle Censoring = 1 while Censor Rate ≥ 0.30 to restore the unbiased emerald KM curve!',
      requireFailureExploration: true,
      commitLabel: 'Lock Unbiased Survival Curve',
      sliders: [
        {
          id: 'censorRate',
          label: 'Censor Rate',
          min: 0.1,
          max: 0.6,
          step: 0.05,
          value: 0.4,
          unit: '',
          onChange: (v) => c.stage.setKmParams(v, c.stage.getHandleCensor()),
        },
        {
          id: 'handleCensor',
          label: 'Use KM Censoring',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setKmParams(c.stage.getCensorRate(), v),
        },
      ],
      evaluate: ({ censorRate, handleCensor }) => {
        c.stage.setKmParams(censorRate, handleCensor);
        const bias = c.stage.getMedianBias();
        if (handleCensor < 0.5) {
          return {
            status: 'fail',
            zoneId: 'naive-deletion',
            headline: `Biased Curve! Deleting Censored Mice Drops Survival (~−${bias}% bias)`,
            detail: 'Throwing away surviving censored subjects removes your healthiest animals! Toggle Use KM Censoring = 1.',
          };
        }
        if (censorRate < 0.3) {
          return {
            status: 'fail',
            zoneId: 'low-censor',
            headline: 'KM Active — Now Test Censor Rate ≥ 0.30',
            detail: 'Raise Censor Rate to see how KM retains censored ticks cleanly in the risk set even with heavy drop-out.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'km-unbiased',
          headline: `Unbiased Kaplan–Meier Curve (0% censoring bias at ${Math.round(censorRate * 100)}% censored)!`,
          detail: 'Each censored subject contributes information right up until the day they left, preserving honest median survival.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A 60-day mouse tumor study ends with 8 of 20 treated mice still alive. A student deletes those 8 mice from the survival spreadsheet so every remaining row has a death date.',
      prompt: 'How does this distort the reported median survival?',
      options: [
        { key: 'LOWER', label: 'It artificially lowers median survival by discarding the longest-surviving mice', color: '#10b981' },
        { key: 'HIGHER', label: 'It makes the drug look even better than it really is', color: '#ef4444', whyWrong: 'Deleting the 8 survivors leaves only the 12 mice that died early—making the drug look much worse!' },
        { key: 'SAME', label: 'It has zero effect on median survival', color: '#64748b', whyWrong: 'Right-censored survivors carry crucial information about staying alive past day 60.' },
      ],
      answerKey: 'LOWER',
      explanation: 'Always keep study-end survivors as right-censored observations in a Kaplan–Meier / log-rank survival analysis!',
      closingFact: 'Edward Kaplan and Paul Meier’s 1958 paper is the foundation of modern oncology and clinical trial reporting.',
    });
    c.offerNext('Next: Logistic Regression & GLMs →');
  },
};

const ep2: ChapterEpisode<SurvivalCausalActors> = {
  id: 'logistic-glm-curve',
  number: 2,
  playlistId: 'realworld',
  playlistTitle: '01 · Survival, GLMs & Causality',
  title: 'Logistic Regression & GLMs',
  subtitle: 'Why straight linear models break on binary 0/1 biology—and how the logit sigmoid fixes them',
  artCode: 'logit(p) = β₀ + β₁x',
  async run(c) {
    c.stage.setMode('logistic');
    c.stage.setLogisticParams(1.2, 0);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.06, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'lg1', text: 'y = 1 (Responder)', pos: c.V3(0.85, 0.78, 0), color: '#10b981' },
      { id: 'lg2', text: 'y = 0 (Non-Responder)', pos: c.V3(-0.85, -0.78, 0), color: '#64748b' },
    ]);

    await c.caption('Most clinical and wet-lab outcomes are binary (survived/died, responded/failed) or counts—not continuous bell curves. Watch what happens when you force a straight line onto 0/1 data!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Switch From Broken Linear Fit to a Logistic Sigmoid (β₁ ≥ 1.8)',
      instruction: 'First inspect Use Logit GLM = 0 (crimson straight line shoots below 0% and above 100% probability!). Then switch Use Logit GLM = 1 and tune slope β₁ ≥ 1.8 to hug the transition sharply!',
      requireFailureExploration: true,
      commitLabel: 'Lock Logistic GLM',
      sliders: [
        {
          id: 'useLogit',
          label: 'Use Logit GLM',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setLogisticParams(c.stage.getBeta1(), v),
        },
        {
          id: 'beta1',
          label: 'Logit Slope (β₁)',
          min: 0.5,
          max: 4.0,
          step: 0.1,
          value: 1.2,
          unit: '',
          onChange: (v) => c.stage.setLogisticParams(v, c.stage.getUseLogit()),
        },
      ],
      evaluate: ({ useLogit, beta1 }) => {
        c.stage.setLogisticParams(beta1, useLogit);
        if (useLogit < 0.5) {
          return {
            status: 'fail',
            zoneId: 'linear-overshoot',
            headline: 'Impossible Probabilities! Straight Line Exceeds [0%, 100%] Bounds',
            detail: 'At low and high doses, ordinary linear regression predicts negative or >100% response rates. Toggle Use Logit GLM = 1!',
          };
        }
        if (beta1 < 1.8) {
          return {
            status: 'fail',
            zoneId: 'too-flat-sigmoid',
            headline: `Sigmoid Too Shallow (β₁ = ${beta1.toFixed(1)})`,
            detail: 'Steepen the log-odds slope β₁ ≥ 1.8 to capture the sharp dose-response transition cleanly.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'valid-logit',
          headline: `Clean Logistic Sigmoid (β₁ = ${beta1.toFixed(1)} · strictly inside (0, 1))!`,
          detail: 'Modeling log-odds linearly and transforming through the sigmoid keeps every predicted probability valid forever.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A model predicts whether a patient develops sepsis (0 or 1) using age and lactate level.',
      prompt: 'Why does logistic regression guarantee valid probability predictions in (0, 1)?',
      options: [
        { key: 'SIGMOID', label: 'The logit/sigmoid link squashes any linear score (−∞, +∞) smoothly between 0 and 1', color: '#10b981' },
        { key: 'ROUNDING', label: 'It just deletes any patient whose predicted score is negative', color: '#64748b', whyWrong: 'Deleting points destroys valid estimation; the sigmoid transformation solves the domain naturally.' },
        { key: 'NORMAL', label: 'It converts binary 0/1 outcomes into a Gaussian bell curve', color: '#ef4444', whyWrong: 'Logistic regression assumes a Bernoulli/binomial likelihood, never Gaussian errors.' },
      ],
      answerKey: 'SIGMOID',
      explanation: 'GLMs generalize linear models cleanly: choose the right likelihood + link function (logit for binary, log for RNA-seq counts)!',
      closingFact: 'DESeq2 and edgeR are literally negative-binomial GLMs built on this exact same Generalized Linear Model idea.',
    });
    c.offerNext('Next: Bootstrap & Permutation Tests →');
  },
};

const ep3: ChapterEpisode<SurvivalCausalActors> = {
  id: 'bootstrap-permutation',
  number: 3,
  playlistId: 'realworld',
  playlistTitle: '01 · Survival, GLMs & Causality',
  title: 'Bootstrap & Permutation Tests',
  subtitle: 'Build exact empirical uncertainty from bimodal data with zero Gaussian bell-curve assumptions',
  artCode: 'B ≥ 1,000 resamples',
  async run(c) {
    c.stage.setMode('bootstrap');
    c.stage.setBootstrapParams(40);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.1, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'bt1', text: 'Bimodal Raw Data (Non-Normal!)', pos: c.V3(-0.2, 0.85, -0.35), color: '#64748b' },
      { id: 'bt2', text: 'Empirical Bootstrap Distribution', pos: c.V3(0.25, 0.65, 0.2), color: '#10b981' },
    ]);

    await c.caption('What if your biological data is bimodal, heavily skewed, or you want a confidence interval for a median or ratio? Resample your own data with replacement!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Stabilize the Empirical Bootstrap Distribution (B ≥ 500)',
      instruction: 'First inspect B = 40 resamples (jagged, unstable amber histogram). Increase resamples B past 500 until Monte Carlo jitter vanishes and the distribution snaps emerald!',
      requireFailureExploration: true,
      commitLabel: 'Lock Bootstrap CI',
      sliders: [
        {
          id: 'resamples',
          label: 'Resamples (B)',
          min: 20,
          max: 1000,
          step: 20,
          value: 40,
          unit: '',
          onChange: (v) => c.stage.setBootstrapParams(v),
        },
      ],
      evaluate: ({ resamples }) => {
        c.stage.setBootstrapParams(resamples);
        const stab = c.stage.getCiStability();
        if (resamples < 200) {
          return {
            status: 'fail',
            zoneId: 'noisy-boot',
            headline: `Jagged Monte Carlo Noise (B = ${resamples}, Stability ${stab}%)`,
            detail: 'With fewer than 200 resamples, your confidence interval edges jump around randomly. Increase B!',
          };
        }
        if (resamples < 500) {
          return {
            status: 'fail',
            zoneId: 'mid-boot',
            headline: `Almost Smooth (B = ${resamples}, Stability ${stab}%)`,
            detail: 'Push resamples B ≥ 500 (1,000–10,000 in R/Python) for reproducible empirical CI bounds.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'stable-boot',
          headline: `Stable Bootstrap Distribution (B = ${resamples}, Stability ${stab}%)!`,
          detail: 'Zero Gaussian assumptions required—you can bootstrap medians, hazard ratios, fold-changes, and even PCA loadings!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A student runs a bootstrap on n = 15 patient samples to get a 95% CI for the median biomarker level.',
      prompt: 'How is each individual bootstrap resample generated?',
      options: [
        { key: 'REPLACE', label: 'Draw n = 15 values WITH replacement from the observed sample (so some points repeat and others are omitted)', color: '#10b981' },
        { key: 'WITHOUT', label: 'Shuffle all 15 values without replacement', color: '#ef4444', whyWrong: 'Sampling all 15 without replacement gives the exact same median every single time—zero variation!' },
        { key: 'FAKE-NORMAL', label: 'Generate 15 brand-new numbers from a normal bell curve', color: '#64748b', whyWrong: 'That would be a parametric normal simulation, not a nonparametric bootstrap.' },
      ],
      answerKey: 'REPLACE',
      explanation: 'Sampling WITH replacement lets the empirical sample stand in for the unknown population—powering nonparametric CIs across modern biology!',
      closingFact: 'Bradley Efron named the bootstrap in 1979 after "pulling yourself up by your own bootstraps." (By contrast, a permutation test shuffles group labels WITHOUT replacement to build a null distribution under H₀.)',
    });
    c.offerNext('Next: Causal DAGs & Collider Bias →');
  },
};

const ep4: ChapterEpisode<SurvivalCausalActors> = {
  id: 'causal-dags-collider',
  number: 4,
  playlistId: 'realworld',
  playlistTitle: '01 · Survival, GLMs & Causality',
  title: 'Causal DAGs & Collider Bias',
  subtitle: 'When adjusting for a variable fixes bias (Confounder) vs. invents fake correlations (Collider)',
  artCode: 'X → Z ← Y  (do NOT adjust Z)',
  async run(c) {
    c.stage.setMode('dag');
    c.stage.setDagParams(1, 1);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'dg1', text: 'Z (3rd Variable / Ring = Conditioned)', pos: c.V3(0, 0.96, 0), color: '#8b5cf6' },
      { id: 'dg2', text: 'X (Exposure)', pos: c.V3(-1.15, -0.78, 0), color: '#0ea5e9' },
      { id: 'dg3', text: 'Y (Outcome)', pos: c.V3(1.15, -0.78, 0), color: '#10b981' },
    ]);

    await c.caption('Most students are taught: "always control for every extra variable you measured." Causal DAGs prove that rule is dangerously wrong!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Suppose both a Drug (X) AND severe Disease (Y) cause a patient to be Hospitalized (Z: X → Z ← Y). If you ONLY analyze hospitalized patients (conditioning on Z), what happens between X and Y?',
      [
        { key: 'FAKE-LINK', label: 'A fake negative correlation appears between X and Y—that is Collider Bias!', color: '#ef4444' },
        { key: 'CLEAN', label: 'It automatically removes all bias and gives the purest causal estimate', color: '#64748b' },
      ],
      'FAKE-LINK',
      'Nailed it! Conditioning on a common effect (collider Z) opens a spurious non-causal (collider) path between X and Y!',
      'Conditioning works for CONFOUNDERS (X ← Z → Y), NOT colliders (X → Z ← Y)! Restricting to Z invents a fake relationship between X and Y.',
    );

    await c.experiment({
      title: 'Close the Spurious Red Path Between X and Y',
      instruction: 'Start in the Collider Bias trap (DAG Type = 1 [Collider], Condition on Z = 1). Remove the conditioning ring (Condition on Z = 0) to shut down the pulsing red spurious link!',
      requireFailureExploration: true,
      commitLabel: 'Lock Unbiased Causal DAG',
      sliders: [
        {
          id: 'dagType',
          label: 'DAG (0=Conf, 1=Coll)',
          min: 0,
          max: 1,
          step: 1,
          value: 1,
          unit: '',
          onChange: (v) => c.stage.setDagParams(v, c.stage.getConditionZ()),
        },
        {
          id: 'conditionZ',
          label: 'Condition on Z',
          min: 0,
          max: 1,
          step: 1,
          value: 1,
          unit: '',
          onChange: (v) => c.stage.setDagParams(c.stage.getDagType(), v),
        },
      ],
      evaluate: ({ dagType, conditionZ }) => {
        c.stage.setDagParams(dagType, conditionZ);
        if (!c.stage.isCausalEstimateUnbiased()) {
          if (dagType === 1) {
            return {
              status: 'fail',
              zoneId: 'collider-bias',
              headline: 'Collider Bias Active (X → [Z] ← Y)! Spurious Red Path Open',
              detail: 'Conditioning on a collider Z invents a fake correlation between X and Y. Set Condition on Z = 0!',
            };
          }
          return {
            status: 'fail',
            zoneId: 'unadjusted-confounder',
            headline: 'Confounding Active (X ← Z → Y)! Backdoor Path Open',
            detail: 'For a common-cause confounder Z, you MUST adjust for Z to block the spurious path. Set Condition on Z = 1!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'unbiased-dag',
          headline: dagType === 1 ? 'Collider Left Blocked (Z Unadjusted · Unbiased!)' : 'Confounder Blocked Correctly (Z Adjusted · Unbiased!)',
          detail: 'Always draw the causal DAG before fitting your regression: adjust for confounders, NEVER for colliders!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A hospital database study finds that among admitted ICU patients, smokers appear to have LOWER rates of a rare genetic disease than non-smokers (even though smoking and the gene are completely independent in the general public).',
      prompt: 'What caused this paradoxical finding?',
      options: [
        { key: 'BERKSON', label: 'Collider bias (Berkson’s paradox): both smoking and the gene independently cause ICU admission, so restricting to ICU patients creates a fake negative link', color: '#10b981' },
        { key: 'PROTECT', label: 'Smoking biologically repairs the genetic mutation', color: '#ef4444', whyWrong: 'The negative link is purely a selection artifact from conditioning on hospitalization!' },
        { key: 'SAMPLE', label: 'The database simply forgot to run a t-test', color: '#64748b', whyWrong: 'Running a t-test inside a collider-conditioned sample still yields a highly significant fake p-value!' },
      ],
      answerKey: 'BERKSON',
      explanation: 'Drawing a 3-node DAG catches Berkson’s paradox and collider bias instantly—before you waste a PhD chasing a phantom effect!',
      closingFact: 'All 4 Biostatistics chapters are now complete—you have built first-principles statistical mastery for life sciences research!',
    });
    c.offerNext('Biostatistics Track Complete · Explore the 3D Map →');
  },
};

export const SURVIVAL_CAUSAL_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'realworld',
    code: '04',
    title: 'Survival Analysis, GLMs & Causal DAGs',
    color: '#8b5cf6',
    episodeIds: ['kaplan-meier-censoring', 'logistic-glm-curve', 'bootstrap-permutation', 'causal-dags-collider'],
  },
];

export const SURVIVAL_CAUSAL_EPISODES: Array<ChapterEpisode<SurvivalCausalActors>> = [ep1, ep2, ep3, ep4];

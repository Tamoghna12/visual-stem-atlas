import type { ChapterGuide } from '../../types';

export const LINEAR_MODELS_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students, wet-lab & dry-lab biologists, neuroscientists, and biomedical researchers',
  totalMinutes: 28,
  prerequisites: 'Completion of Sampling, Uncertainty & p-Values (or comfort with means, SD, and p-values).',
  standards: 'Graduate Biostatistics Core · NIH Rigor & Reproducibility · Hierarchical Experimental Design',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'linear-model-springs',
      minutes: 7,
      objectives: [
        'Visualize ordinary least-squares regression as minimizing total vertical squared residual spring energy (SSE).',
        'Recognize that t-tests, ANOVA, and linear regression are special cases of the single general linear model y = Xβ + ε.',
      ],
      terms: ['Linear Model (y = Xβ + ε)', 'Residual & Sum of Squared Errors (SSE)'],
    },
    {
      episodeId: 'anova-f-ratio',
      minutes: 7,
      objectives: [
        'Interpret the ANOVA F-ratio as the signal-to-noise ratio MS_between / MS_within across multiple treatment groups.',
        'Explain why running one omnibus ANOVA prevents the Type I error inflation caused by multiple unadjusted pairwise t-tests.',
      ],
      terms: ['ANOVA F-Ratio'],
    },
    {
      episodeId: 'pseudoreplication-mixed',
      minutes: 7,
      objectives: [
        'Identify pseudoreplication when many cells, slices, or neurons are measured from only a few biological replicates (mice/patients).',
        'Demonstrate how adding a random intercept per mouse in a mixed-effects model restores honest 5% false-positive control.',
      ],
      terms: ['Pseudoreplication', 'Mixed-Effects Model (Random Intercept)', 'Intraclass Correlation (ICC)'],
    },
    {
      episodeId: 'confounding-simpson',
      minutes: 7,
      objectives: [
        'Diagnose Simpson’s Paradox when an unmeasured batch, sex, or cage confounder reverses an apparent treatment effect.',
        'Prevent batch confounding proactively through blocking and balanced randomization across experimental runs.',
      ],
      terms: ['Simpson’s Paradox & Batch Confounding'],
    },
  ],
  glossary: [
    { term: 'Linear Model (y = Xβ + ε)', def: 'A single unifying mathematical framework encompassing t-tests, ANOVA, ANCOVA, and regression by predicting outcomes as linear combinations of predictors plus residual error.' },
    { term: 'Residual & Sum of Squared Errors (SSE)', def: 'Each residual is the vertical gap (yᵢ − ŷᵢ) between an observed data point and the fitted model; OLS chooses parameters that minimize Σ(yᵢ − ŷᵢ)².' },
    { term: 'ANOVA F-Ratio', def: 'Mean Square Between groups divided by Mean Square Within groups (MS_between / MS_within); values much larger than 1 signal real group differences beyond random noise.' },
    { term: 'Pseudoreplication', def: 'Treating non-independent technical or nested subsamples (such as 100 cells from the same mouse) as independent biological replicates, severely inflating false positives.' },
    { term: 'Mixed-Effects Model (Random Intercept)', def: 'A hierarchical regression (y = Xβ + Zb + ε) that explicitly models shared baseline shifts per mouse, cage, or batch so inference respects the true biological unit.' },
    { term: 'Intraclass Correlation (ICC)', def: 'The fraction of total variance explained by clustering (e.g., mouse-to-mouse or cage-to-cage differences). Higher ICC makes naive pooling dangerously anti-conservative.' },
    { term: 'Simpson’s Paradox & Batch Confounding', def: 'A statistical reversal where a trend appears inside every separate batch or subgroup yet disappears or flips direction when the batches are naively pooled together.' },
  ],
  classroomUse: [
    { when: 'Pre-experiment protocol review', what: 'Run Episode 3 (Pseudoreplication) before students power an electrophysiology, imaging, or single-cell sequencing study.' },
    { when: 'Omics & multi-batch QC', what: 'Use Episode 4 (Simpson’s Paradox) to motivate processing treated and control samples balanced across every sequencing run or Western blot gel.' },
  ],
  misconceptions: [
    { myth: 'If I patch-clamp 200 neurons from 2 control and 2 treated mice, my sample size is n = 200 per group.', fact: 'Cells from the same mouse share genetics, housing, and tissue prep. The true independent biological replicate unit is the mouse (n = 2), unless modeled hierarchically.' },
    { myth: 't-tests, ANOVA, and linear regression are completely unrelated recipes you memorize from a flowchart.', fact: 'They are all the exact same equation (y = Xβ + ε) fitted by minimizing squared residual distance—only the predictor columns X change.' },
  ],
  simplifications: [
    'Episode 1 fixes x-values across 16 deterministic dose-response points so SSE changes smoothly with slope and intercept.',
    'Episode 3 visualizes 6 host mice enclosing 10 cells each and uses a standard Kish design-effect approximation to map ICC to naive cell-pooled false-positive rate.',
    'Episode 4 separates 3 lab batches along the 3D z-axis so rotating or toggling batch adjustment instantly reveals the true positive within-batch slope.',
  ],
};

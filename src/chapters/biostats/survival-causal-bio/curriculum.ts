import type { ChapterGuide } from '../../types';

export const SURVIVAL_CAUSAL_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students, oncology & clinical researchers, immunologists, and epidemiologists',
  totalMinutes: 28,
  prerequisites: 'Completion of Linear Models, ANOVA & Experimental Design (or comfort with probability and regression).',
  standards: 'Graduate Biostatistics Core · Time-to-Event Analysis · GLMs, Resampling & Causal Inference',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'kaplan-meier-censoring',
      minutes: 7,
      objectives: [
        'Interpret stepped Kaplan–Meier survival curves and right-censoring tick marks accurately.',
        'Explain why deleting censored mice or patients biases median survival artificially downward.',
      ],
      terms: ['Kaplan–Meier Survival Curve', 'Right-Censoring', 'Hazard Ratio & Log-Rank Test'],
    },
    {
      episodeId: 'logistic-glm-curve',
      minutes: 7,
      objectives: [
        'Explain why ordinary linear regression fails on binary (0/1) biological outcomes by predicting impossible probabilities.',
        'Fit a logistic GLM sigmoid curve using the logit link function to keep predictions strictly inside (0, 1).',
      ],
      terms: ['Logistic Regression (GLM)', 'Odds Ratio & Logit Link'],
    },
    {
      episodeId: 'bootstrap-permutation',
      minutes: 7,
      objectives: [
        'Contrast parametric Gaussian assumptions against nonparametric bootstrap resampling with replacement.',
        'Observe how increasing bootstrap resamples from B = 20 to B ≥ 500 stabilizes confidence intervals on skewed or bimodal data.',
      ],
      terms: ['Bootstrap Resampling'],
    },
    {
      episodeId: 'causal-dags-collider',
      minutes: 7,
      objectives: [
        'Distinguish a Confounder (X ← Z → Y, MUST condition on Z) from a Collider (X → Z ← Y, must NOT condition on Z).',
        'Identify real-world collider bias (Berkson’s paradox) in hospitalized or selected clinical cohorts.',
      ],
      terms: ['Causal DAG & Collider Bias'],
    },
  ],
  glossary: [
    { term: 'Kaplan–Meier Survival Curve', def: 'Nonparametric step function S(t) = ∏(1 − dᵢ / nᵢ) estimating the fraction surviving past time t while properly incorporating censored subjects.' },
    { term: 'Right-Censoring', def: 'When a subject leaves a study, is lost to follow-up, or is still alive at study end—we know they survived at least until time t, so they must not be deleted.' },
    { term: 'Hazard Ratio & Log-Rank Test', def: 'Standard metrics comparing instantaneous event rates and full survival curves between treated and control cohorts.' },
    { term: 'Logistic Regression (GLM)', def: 'Generalized Linear Model predicting binary outcomes (responder vs. non-responder) by modeling log-odds linearly and transforming via the sigmoid curve.' },
    { term: 'Odds Ratio & Logit Link', def: 'logit(p) = ln(p / (1 − p)) maps probabilities in (0, 1) cleanly to (−∞, +∞) so linear predictors never output negative or >100% probabilities.' },
    { term: 'Bootstrap Resampling', def: 'Drawing B repeated samples WITH replacement from your own observed dataset to estimate standard errors and confidence intervals without assuming normality.' },
    { term: 'Causal DAG & Collider Bias', def: 'Directed Acyclic Graphs map causal arrows: adjusting for a confounder removes bias, whereas adjusting for a collider (shared effect) invents a fake association.' },
  ],
  classroomUse: [
    { when: 'Preclinical tumor / mouse survival', what: 'Run Episode 1 so students keep surviving mice as right-censored ticks instead of excluding them.' },
    { when: 'Clinical cohort & observational studies', what: 'Use Episode 4 (Causal DAGs) to cure the reflex of "throw every variable into the regression."' },
  ],
  misconceptions: [
    { myth: 'If a mouse is still alive when the study ends, just drop it from the survival analysis.', fact: 'Dropping alive (right-censored) subjects removes your best survivors and artificially crushes estimated median survival!' },
    { myth: 'Adjusting for more covariates in a regression always reduces bias.', fact: 'Adjusting for a collider (X → Z ← Y) opens a spurious non-causal path (collider bias), while adjusting for a mediator (X → M → Y) blocks part of the true causal effect (overadjustment bias)!' },
  ],
  simplifications: [
    'Episode 1 visualizes discrete cohort steps comparing naive deletion of censored mice against proper Kaplan–Meier risk-set updates.',
    'Episode 2 uses 20 binary dose-response points so out-of-bounds OLS overshoot vs. sigmoid fit is visually unmistakable.',
    'Episode 4 compares a classic Confounder fork (X ← Z → Y) against a Collider inverted fork (X → Z ← Y) with live spurious-path highlighting.',
  ],
};

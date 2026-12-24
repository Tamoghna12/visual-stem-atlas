import type { ChapterGuide } from '../../types';

export const SAMPLING_PVALUES_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students, biology undergraduates, biomedical researchers, and pre-med learners',
  totalMinutes: 28,
  prerequisites: 'Basic arithmetic, means, and familiarity with lab experiments (mice, cells, or assays).',
  standards: 'Graduate Biostatistics Core · NIH Rigor & Reproducibility · Experimental Design Foundations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'clt-sampling',
      minutes: 7,
      objectives: [
        'Distinguish a skewed biological population distribution from the sampling distribution of its sample mean.',
        'Predict how increasing sample size n narrows the sampling distribution by 1/√n and drives it toward Gaussian shape.',
      ],
      terms: ['sampling distribution', 'Central Limit Theorem (CLT)', 'standard error (σ/√n)'],
    },
    {
      episodeId: 'pvalues-phacking',
      minutes: 7,
      objectives: [
        'Define a p-value accurately as P(data at least this extreme | H₀ is true), not P(H₀ is true | data).',
        'Demonstrate how optional stopping (peeking after each new mouse/sample) inflates false-positive rates far above 5%.',
      ],
      terms: ['null hypothesis (H₀)', 'p-value', 'p-hacking / optional stopping'],
    },
    {
      episodeId: 'sd-sem-ci',
      minutes: 7,
      objectives: [
        'Contrast Standard Deviation (biological spread of individuals) against Standard Error of the Mean (precision of the estimated mean).',
        'Explain why increasing n shrinks SEM and 95% CI bars without reducing underlying biological variability.',
      ],
      terms: ['Standard Deviation (SD)', 'Standard Error of the Mean (SEM)', '95% Confidence Interval'],
    },
    {
      episodeId: 'power-winners-curse',
      minutes: 7,
      objectives: [
        'Visualize Type I error (α), Type II error (β), and Statistical Power (1 − β) as areas under overlapping null and alternative distributions.',
        'Explain why underpowered studies (e.g. n = 4) suffer from the Winner’s Curse—producing exaggerated, non-replicable effect sizes.',
      ],
      terms: ['statistical power (1 − β)', 'effect size (Cohen’s d)', 'Winner’s Curse'],
    },
  ],
  glossary: [
    { term: 'Sampling Distribution', def: 'The probability distribution of a statistic (such as the sample mean) obtained by repeating an experiment infinitely many times at sample size n.' },
    { term: 'Central Limit Theorem (CLT)', def: 'Fundamental theorem showing that sample means converge toward a normal distribution with width σ/√n as n grows, even when raw biological data is skewed.' },
    { term: 'p-Value', def: 'The probability of observing data at least as extreme as your experiment assuming the null hypothesis (no real effect) is true—never the probability that the null is true.' },
    { term: 'Optional Stopping (p-Hacking)', def: 'Repeatedly checking statistical significance as new samples arrive and stopping once p < 0.05, which dramatically inflates false positives.' },
    { term: 'Standard Error of the Mean (SEM)', def: 'SD / √n: measures how precisely you estimated the group mean, NOT how variable individual organisms or cells are.' },
    { term: 'Statistical Power (1 − β)', def: 'The probability of detecting a true biological effect of size d at significance threshold α; typically targeted at ≥ 80%.' },
    { term: 'Winner’s Curse', def: 'In underpowered studies, only experiments where random noise happens to push in the same direction cross p < 0.05, systematically inflating published effect sizes.' },
  ],
  classroomUse: [
    { when: 'First-year PhD bootcamp', what: 'Run Episode 2 (p-hacking) and Episode 4 (Winner’s Curse) before students design their first mouse or cell-culture experiment.' },
    { when: 'Journal club figure critique', what: 'Use Episode 3 to train students to immediately ask whether tiny error bars in a Nature/Cell figure are SD or SEM.' },
  ],
  misconceptions: [
    { myth: 'p = 0.03 means there is a 97% chance my treatment works (or only a 3% chance the null hypothesis is true).', fact: 'p = 0.03 is P(data | H₀), NOT P(H₀ | data). If the prior probability of a real effect is low, a p = 0.03 result can still be a false positive > 30% of the time.' },
    { myth: 'Adding more replicates reduces biological variation because the SEM error bars get smaller.', fact: 'Biological variation (SD) is a property of the organisms. Adding replicates only shrinks your uncertainty about the mean (SEM = SD / √n).' },
  ],
  simplifications: [
    'Episode 1 models skewed single-cell expression with a shifted exponential/gamma-like curve so CLT convergence from n = 2 to n = 30 is unmistakable.',
    'Episode 4 uses equal-variance two-sample z/t geometry with fixed α = 0.05 (two-sided) so Power and Winner’s Curse inflation respond instantaneously to n and Cohen’s d.',
  ],
};

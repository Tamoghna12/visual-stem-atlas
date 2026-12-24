import type { ChapterGuide } from '../../types';

export const HIGH_DIM_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students working with RNA-seq, proteomics, GWAS, imaging screens, or diagnostic assays',
  totalMinutes: 30,
  prerequisites: 'Completion of Sampling, Uncertainty & p-Values and familiarity with gene expression or high-throughput assays.',
  standards: 'Graduate Biostatistics Core · Omics Multiple Testing & Dimensionality Reduction · Diagnostic Inference',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'multiple-testing-wall',
      minutes: 7,
      objectives: [
        'Explain why running m independent null tests at p < 0.05 produces m × 0.05 expected false positives out of pure noise.',
        'Apply Bonferroni correction (α / m) to control Family-Wise Error Rate (FWER) in high-throughput screens.',
      ],
      terms: ['Family-Wise Error Rate (FWER)', 'Bonferroni Correction'],
    },
    {
      episodeId: 'fdr-volcano-plot',
      minutes: 8,
      objectives: [
        'Read a 3D Volcano plot (log₂ fold-change × −log₁₀ p × expression) and balance statistical significance with biological effect size.',
        'Contrast Bonferroni against Benjamini–Hochberg False Discovery Rate (FDR / q-value) for genomics discovery.',
      ],
      terms: ['False Discovery Rate (FDR / q-value)', 'Volcano Plot'],
    },
    {
      episodeId: 'pca-cloud-rotation',
      minutes: 8,
      objectives: [
        'Visualize PCA geometrically as rotating orthogonal axes to maximize captured variance across a cloud of cells.',
        'Explain why unscaled high-abundance genes hijack PC1 unless features are Z-score standardized first.',
      ],
      terms: ['Principal Component Analysis (PCA)', 'Z-Score Standardization'],
    },
    {
      episodeId: 'bayes-base-rate',
      minutes: 7,
      objectives: [
        'Compute Positive Predictive Value (PPV) intuitively from a 100-person population grid combining sensitivity, specificity, and prevalence.',
        'Avoid base-rate neglect when interpreting positive rare-disease or cancer biomarker screens.',
      ],
      terms: ['Bayes’ Theorem & Positive Predictive Value (PPV)'],
    },
  ],
  glossary: [
    { term: 'Family-Wise Error Rate (FWER)', def: 'The probability of making even a single false positive across an entire family of m simultaneous statistical tests.' },
    { term: 'Bonferroni Correction', def: 'Conservative multiple-testing rule dividing α by the number of tests (α_adj = α / m) to keep FWER ≤ α.' },
    { term: 'False Discovery Rate (FDR / q-value)', def: 'The expected proportion of false positives among the discoveries you call significant; widely used in RNA-seq and proteomics.' },
    { term: 'Volcano Plot', def: 'Diagnostic scatter plot mapping effect magnitude (log₂ fold-change) against significance (−log₁₀ p-value) to isolate robust hits.' },
    { term: 'Principal Component Analysis (PCA)', def: 'Linear dimensionality reduction that finds orthogonal directions (eigenvectors) capturing the greatest variance in high-dimensional data.' },
    { term: 'Z-Score Standardization', def: 'Centering each feature to mean 0 and dividing by its SD so high-count housekeeping genes do not dominate variance-based analyses like PCA.' },
    { term: 'Bayes’ Theorem & Positive Predictive Value (PPV)', def: 'The probability a positive test truly indicates disease (TP / (TP + FP)), which depends critically on prior prevalence—not just test accuracy.' },
  ],
  classroomUse: [
    { when: 'RNA-seq / DESeq2 onboarding', what: 'Start with Episode 1 & 2 before students ever open a volcano plot in R or Python.' },
    { when: 'Single-cell / proteomics QC', what: 'Use Episode 3 to make Z-scoring intuitive so students never cluster unscaled raw counts blindly.' },
  ],
  misconceptions: [
    { myth: 'If an RNA-seq screen tests 20,000 genes and finds 950 at p < 0.05, almost all 950 are real biology.', fact: 'Under a pure null (zero true differences), testing 20,000 genes at p < 0.05 generates ~1,000 false positives by chance alone!' },
    { myth: 'A 95%-accurate cancer test that comes back positive means a 95% chance the patient has cancer.', fact: 'At 1% population prevalence, false positives vastly outnumber true positives—PPV can be below 20%!' },
  ],
  simplifications: [
    'Episode 1 maps 100 3D gene tiles proportionally to m = 10..1000 simultaneous null tests so false-positive density is immediately countable.',
    'Episode 2 places 45 null and 15 true differentially expressed genes in a deterministic 3D volcano cloud so FDR and fold-change filters respond instantaneously.',
    'Episode 4 uses a fixed 95% test sensitivity on a 10×10 population grid to highlight the dramatic leverage of prevalence and specificity.',
  ],
};

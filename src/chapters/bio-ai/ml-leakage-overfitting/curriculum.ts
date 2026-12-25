import type { ChapterGuide } from '../../types';

export const ML_LEAKAGE_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students, computational biologists, bioinformatics learners, and biomedical ML practitioners',
  totalMinutes: 28,
  prerequisites: 'Basic familiarity with train/test splits, classification accuracy, and biological replicates (patients, mice, or proteins).',
  standards: 'DOME ML Reporting · NIH Biomedical AI Rigor · Reproducible Bio-ML Benchmarks',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'donor-cell-leakage',
      minutes: 7,
      objectives: [
        'Distinguish cell-level random splits from donor-grouped cross-validation in single-cell and pathology datasets.',
        'Explain how shared donor genetics and handling signatures inflate validation accuracy by 20–40%.',
      ],
      terms: ['Biological Data Leakage', 'Grouped Cross-Validation'],
    },
    {
      episodeId: 'sequence-homology-leakage',
      minutes: 7,
      objectives: [
        'Show why high sequence-identity cutoffs (≥70%) allow models to memorize close paralogs and orthologs.',
        'Apply sequence-identity clustering (≤30%) or scaffold splits to estimate true novel-family generalization.',
      ],
      terms: ['Sequence-Identity Clustering'],
    },
    {
      episodeId: 'p-greater-than-n-overfitting',
      minutes: 7,
      objectives: [
        'Predict why unregularized models achieve ~100% training separation on random noise when p >> n.',
        'Tune L1/L2 regularization (λ) to suppress noisy feature weights and recover unseen-patient accuracy.',
      ],
      terms: ['p >> n Regime', 'L1 / L2 Regularization'],
    },
    {
      episodeId: 'shortcut-batch-artifacts',
      minutes: 7,
      objectives: [
        'Recognize how microscope, scanner, or hospital batch correlations hijack a model’s decision boundary.',
        'Validate models on external cohorts where batch–label correlations shift to detect shortcut collapse.',
      ],
      terms: ['Shortcut Learning', 'External Validation'],
    },
  ],
  glossary: [
    {
      term: 'Biological Data Leakage',
      def: 'Information from the same biological entity (patient, mouse, biopsy, or close homolog) appearing in both training and test splits, producing falsely inflated validation metrics.',
    },
    {
      term: 'Grouped Cross-Validation',
      def: 'A splitting strategy that assigns all correlated observations (such as all cells from one donor or all patches from one slide) exclusively to either train or test.',
    },
    {
      term: 'Sequence-Identity Clustering',
      def: 'Grouping homologous proteins or DNA sequences above a threshold (e.g., 30% identity) prior to splitting so benchmarks test generalization to genuinely unseen families.',
    },
    {
      term: 'p >> n Regime',
      def: 'High-dimensional settings typical of omics (thousands of genes p, dozens of patients n) where flexible models can perfectly memorize pure noise without regularization.',
    },
    {
      term: 'L1 / L2 Regularization',
      def: 'Penalty terms (+λ‖w‖₁ or +λ‖w‖₂²) added to the training loss to shrink extreme feature weights, smooth decision boundaries, and combat overfitting.',
    },
    {
      term: 'Shortcut Learning',
      def: 'When a model exploits an easy spurious cue correlated with the label (such as scanner model, hospital site, or batch staining) rather than the underlying biological mechanism.',
    },
    {
      term: 'External Validation',
      def: 'Evaluating a frozen model on an independent cohort collected at a different site, device, or time period to prove performance survives real-world distribution shift.',
    },
  ],
  classroomUse: [
    {
      when: 'Before starting any PhD ML project',
      what: 'Run Episodes 1 and 2 as a 15-minute checklist before calling train_test_split on single-cell, pathology, or sequence data.',
    },
    {
      when: 'Journal club bio-AI critique',
      what: 'Use Episodes 3 and 4 to check whether a flashy paper performed feature selection inside nested CV and validated on an external hospital cohort.',
    },
  ],
  misconceptions: [
    {
      myth: 'Having 100,000 single cells or image patches guarantees we have plenty of data for random 80/20 splitting.',
      fact: 'If those 100,000 observations come from 8 patients, your effective biological sample size is 8—random splitting measures donor memorization, not disease prediction.',
    },
    {
      myth: 'Achieving 99% internal cross-validation accuracy proves a deep model discovered true biological biomarkers.',
      fact: 'High internal CV frequently reflects homology leakage, pre-CV feature selection, or microscope/site shortcut learning.',
    },
  ],
  simplifications: [
    'Mode 1 models donor batch separation deterministically across 6 donor shells (10 cells each) so flipping Cell vs. Donor split immediately reveals the mirage gap.',
    'Mode 3 uses a deformable 2D-in-3D sheet over n = 30 patients to make high-dimensional variance/wrinkling visually unmistakable as p rises and λ falls.',
  ],
};

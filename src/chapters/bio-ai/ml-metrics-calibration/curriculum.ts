import type { ChapterGuide } from '../../types';

export const ML_METRICS_GUIDE: ChapterGuide = {
  audience: 'Life sciences PhD students, computational biologists, clinical ML researchers, and biomedical data scientists',
  totalMinutes: 28,
  prerequisites: 'Completion of Wave 1 (train/test splits & leakage) and familiarity with false positives vs. false negatives.',
  standards: 'DOME ML Reporting · TRIPOD+AI Clinical Calibration · Data-Centric Bio-ML Rigor',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'auroc-vs-auprc',
      minutes: 7,
      objectives: [
        'Explain why AUROC stays invariant to class prevalence while Precision and AUPRC collapse on rare events.',
        'Select AUPRC and Precision@K when screening rare pathogenic variants, rare cell types, or drug hits.',
      ],
      terms: ['AUROC', 'AUPRC (Precision–Recall AUC)', 'Base-Rate Imbalance'],
    },
    {
      episodeId: 'asymmetric-threshold-cost',
      minutes: 7,
      objectives: [
        'Compute expected classification cost across varying decision thresholds τ and asymmetric FN:FP penalties.',
        'Contrast optimal thresholds for expensive CRISPR follow-ups (high τ) vs. safety-critical screening (low τ).',
      ],
      terms: ['Decision Threshold (τ)'],
    },
    {
      episodeId: 'softmax-calibration-temp',
      minutes: 7,
      objectives: [
        'Diagnose overconfident neural network probabilities using a reliability diagram and Expected Calibration Error (ECE).',
        'Apply monotonic temperature scaling on a validation split to restore honest probabilities without changing accuracy.',
      ],
      terms: ['Expected Calibration Error (ECE)', 'Temperature Scaling'],
    },
    {
      episodeId: 'label-noise-bayes-ceiling',
      minutes: 7,
      objectives: [
        'Predict the irreducible Bayes error ceiling (1 − η) imposed by symmetric wet-lab label noise.',
        'Explain why increasing model capacity above noisy labels memorizes errors and worsens unseen-data accuracy.',
      ],
      terms: ['Bayes Error Ceiling'],
    },
  ],
  glossary: [
    {
      term: 'AUROC',
      def: 'Area Under the Receiver Operating Characteristic curve (TPR vs. FPR). Measures ranking separation independently of class prevalence, so it can hide massive false-positive counts on rare events.',
    },
    {
      term: 'AUPRC (Precision–Recall AUC)',
      def: 'Area Under the Precision–Recall curve. Directly penalizes false positives relative to true hits, making it the gold-standard metric for imbalanced biological screens.',
    },
    {
      term: 'Base-Rate Imbalance',
      def: 'When positive examples (e.g., pathogenic variants or active compounds) make up a tiny fraction (0.1–5%) of the dataset, amplifying the impact of every false alarm.',
    },
    {
      term: 'Decision Threshold (τ)',
      def: 'The probability cutoff converting a continuous model score into a binary action (test vs. skip). Should match real-world error costs, not blindly default to 0.50.',
    },
    {
      term: 'Expected Calibration Error (ECE)',
      def: 'The weighted average gap between a model’s predicted confidence and its actual empirical accuracy across confidence bins (lower is more honest).',
    },
    {
      term: 'Temperature Scaling',
      def: 'A simple post-hoc calibration method dividing logits by a single scalar T fitted on validation data to align probabilities with truth while preserving rank order and accuracy.',
    },
    {
      term: 'Bayes Error Ceiling',
      def: 'The theoretical maximum accuracy achievable by any model under irreducible label noise η (1 − η for symmetric flips), beyond which extra model capacity only memorizes errors.',
    },
  ],
  classroomUse: [
    {
      when: 'Before selecting metrics for a thesis chapter or grant',
      what: 'Run Episode 1 (AUROC vs. AUPRC) and Episode 2 (asymmetric costs) so students tie their evaluation metric directly to wet-lab validation budget.',
    },
    {
      when: 'When model accuracy plateaus despite architecture tuning',
      what: 'Use Episode 4 (Bayes Ceiling) in lab meetings to shift focus from bigger networks to triplicate QC and label adjudication.',
    },
  ],
  misconceptions: [
    {
      myth: 'An AUROC of 0.96 means 96% of predicted hits will validate in the wet lab.',
      fact: 'AUROC does not account for prevalence. At 1% prevalence, an AUROC = 0.96 model can easily produce 4+ false alarms for every true hit.',
    },
    {
      myth: 'When a neural network outputs softmax = 0.99, there is a 99% chance the prediction is correct.',
      fact: 'Unregularized deep nets are notoriously overconfident. Only post-hoc calibration (e.g., temperature scaling) ties confidence to empirical accuracy.',
    },
  ],
  simplifications: [
    'Episode 1 uses a symmetric binormal score separation model (d′) so AUROC remains strictly invariant while AUPRC responds cleanly to prevalence.',
    'Episode 3 uses 8 representative logit buckets calibrated around T* = 1.8 to keep reliability diagrams intuitive and responsive to a single T slider.',
  ],
};

import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import {
  computeCalibrationMetrics,
  computeImbalanceMetrics,
  computeLabelNoiseMetrics,
  computeThresholdMetrics,
  type MlMetricsStage,
} from './stage';

export interface MlMetricsActors {
  stage: MlMetricsStage;
}

const ep1: ChapterEpisode<MlMetricsActors> = {
  id: 'auroc-vs-auprc',
  number: 1,
  playlistId: 'mechanisms',
  playlistTitle: '02 · Metrics, Imbalance & Calibration',
  title: 'Rare-Event Mirage (AUROC vs. AUPRC)',
  subtitle: 'Watch AUROC stay frozen near 0.96 while Precision and AUPRC collapse as disease prevalence drops to 1–2%',
  artCode: 'AUROC ≠ AUPRC',
  async run(c) {
    c.stage.setMode('auroc');
    c.stage.setPrevalence(40);
    c.stage.setSeparation(2.5);

    c.shot({ target: c.V3(0.25, -0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'au1', text: '100 Cohort Samples (Green=TP · Red=FP)', pos: c.V3(-0.8, 1.38, 0), color: '#64748b' },
      { id: 'au2', text: 'AUROC (Frozen)', pos: c.V3(2.05, 1.18, 0), color: '#0ea5e9' },
      { id: 'au3', text: 'AUPRC (Truth)', pos: c.V3(2.8, 1.18, 0), color: '#10b981' },
    ]);

    await c.caption('In genomics, variant calling, and rare disease screening, true positives are often only 0.5% to 2% of your dataset—yet papers still brag about AUROC = 0.96.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If you drop disease prevalence from 40% down to 2% without changing the classifier at all, what happens to AUROC and AUPRC?',
      [
        { key: 'DIVERGE', label: 'AUROC barely moves (~0.96), while AUPRC and Precision collapse dramatically', color: '#10b981' },
        { key: 'BOTH-HIGH', label: 'Both AUROC and AUPRC stay near 0.95 because the model itself did not change', color: '#ef4444' },
      ],
      'DIVERGE',
      'Spot on! AUROC weights false positives against the huge healthy majority, hiding a flood of red false alarms. AUPRC exposes it immediately.',
      'Because FPR divides by all 98 healthy negatives, 8 false alarms look tiny inside AUROC—even when they swamp 2 true hits and tank Precision to ~20%!',
    );

    await c.experiment({
      title: 'Expose the Rare-Event Mirage',
      instruction: 'Start at 40% prevalence (both towers tall), then slide Prevalence down to ≤ 5% so you witness AUROC stay sky-blue while the AUPRC tower drops crimson!',
      requireFailureExploration: true,
      commitLabel: 'Lock Rare-Event Diagnosis',
      sliders: [
        {
          id: 'prevalence',
          label: 'Disease Prevalence',
          min: 1,
          max: 50,
          step: 1,
          value: 40,
          unit: '%',
          onChange: (v) => c.stage.setPrevalence(v),
        },
        {
          id: 'separation',
          label: 'Model Separation (d′)',
          min: 1.6,
          max: 3.2,
          step: 0.1,
          value: 2.5,
          onChange: (v) => c.stage.setSeparation(v),
        },
      ],
      evaluate: ({ prevalence, separation }) => {
        const m = computeImbalanceMetrics(prevalence, separation);
        if (prevalence > 15) {
          return {
            status: 'fail',
            zoneId: 'balanced-cohort',
            headline: `Balanced Regime (${prevalence}%) — AUROC ${m.auroc} · AUPRC ${m.auprc} · PPV ${Math.round(m.ppv * 100)}%`,
            detail: 'At high prevalence both metrics look heroic. Slide Prevalence down toward 2% to stress-test rare-variant or rare-cell screening!',
          };
        }
        if (m.auprc >= 0.45 && prevalence > 5) {
          return {
            status: 'fail',
            zoneId: 'moderate-imbalance',
            headline: `Imbalance Building (${prevalence}%) — AUROC ${m.auroc} vs. AUPRC ${m.auprc}`,
            detail: 'Red false positives are starting to outnumber emerald hits. Push prevalence down to ≤ 5% to see the full mirage!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'rare-event-exposed',
          headline: `Mirage Exposed (${prevalence}%) — AUROC ${m.auroc} vs. AUPRC ${m.auprc} (PPV ${Math.round(m.ppv * 100)}%)`,
          detail: `Out of ${m.tpCount + m.fpCount} flagged positives, only ${m.tpCount} are real! Always report AUPRC and Precision@K on imbalanced biological screens.`,
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A rare-variant pathogenicity predictor evaluated on 10,000 benign variants and 50 pathogenic variants (0.5% prevalence) reports AUROC = 0.96.',
      prompt: 'Which evaluation metric tells a wet-lab biologist whether testing the top 50 predicted variants will actually pay off?',
      options: [
        { key: 'AUPRC', label: 'AUPRC and Precision@50 (fraction of top-ranked hits that are truly pathogenic)', color: '#10b981' },
        {
          key: 'ACC',
          label: 'Overall accuracy (predicting “benign” for every variant scores 99.5%)',
          color: '#ef4444',
          whyWrong: 'A dummy model that misses 100% of pathogenic variants scores 99.5% accuracy!',
        },
        {
          key: 'ROC',
          label: 'Raising the AUROC decimal places from 0.96 to 0.9600',
          color: '#f59e0b',
          whyWrong: 'Adding decimal places does not fix AUROC’s blindness to huge negative counts.',
        },
      ],
      answerKey: 'AUPRC',
      explanation: 'When positives are rare, false positives per true positive dominate wet-lab validation costs. AUPRC and Precision@K measure that directly.',
      closingFact: 'Note the link to Biostatistics Bayes’ rule: low prevalence crushes PPV even for high-specificity models.',
    });
    c.offerNext('Next: Thresholding & Asymmetric Lab Costs →');
  },
};

const ep2: ChapterEpisode<MlMetricsActors> = {
  id: 'asymmetric-threshold-cost',
  number: 2,
  playlistId: 'mechanisms',
  playlistTitle: '02 · Metrics, Imbalance & Calibration',
  title: 'Thresholding & Asymmetric Lab Costs',
  subtitle: 'Move the decision cutoff off 0.50 to minimize real-world cost when missed hits hurt 10× more than false alarms',
  artCode: 'min C_FN·FN + C_FP·FP',
  async run(c) {
    c.stage.setMode('threshold');
    c.stage.setThreshold(0.5);
    c.stage.setFnCostRatio(10);

    c.shot({ target: c.V3(0.0, -0.05, 0), dir: c.V3(0.12, 0.25, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'th1', text: 'Negatives (Slate) vs. Positives (Orange)', pos: c.V3(-0.3, 1.18, 0.2), color: '#ea580c' },
      { id: 'th2', text: 'Expected Cost Curve (Back)', pos: c.V3(-0.3, 1.12, -0.82), color: '#10b981' },
    ]);

    await c.caption('Every software library defaults to a classification threshold of 0.50—silently assuming a missed cancer diagnosis costs the exact same as one extra follow-up test.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If missing a true positive (False Negative) is 12× worse than a false alarm, which way must you slide the decision threshold τ?',
      [
        { key: 'LOWER', label: 'Lower τ well below 0.50 (to τ* = C_FP / (C_FP + C_FN) ≈ 0.08) to catch more true positives', color: '#10b981' },
        { key: 'HIGHER', label: 'Raise τ above 0.70 so every alarm is guaranteed to be right', color: '#ef4444' },
      ],
      'LOWER',
      'Exactly right! Lowering τ trades modest extra follow-up tests to slash costly missed diagnoses.',
      'A high threshold minimizes false alarms—perfect for an expensive $50,000 mouse follow-up, catastrophic for a lethal screening assay.',
    );

    await c.experiment({
      title: 'Minimize Expected Assay & Clinical Cost',
      instruction: 'Inspect the default τ = 0.50 cutoff (red cost bead) when Missed-Hit Cost = 10×. Then slide Decision Threshold τ downhill along the cost valley until the wall snaps emerald!',
      requireFailureExploration: true,
      commitLabel: 'Lock Cost-Optimal Threshold',
      sliders: [
        {
          id: 'threshold',
          label: 'Decision Threshold (τ)',
          min: 0.05,
          max: 0.95,
          step: 0.05,
          value: 0.5,
          onChange: (v) => c.stage.setThreshold(v),
        },
        {
          id: 'fnCost',
          label: 'Missed-Hit Cost Ratio',
          min: 1,
          max: 20,
          step: 1,
          value: 10,
          unit: '×',
          onChange: (v) => c.stage.setFnCostRatio(v),
        },
      ],
      evaluate: ({ threshold, fnCost }) => {
        const m = computeThresholdMetrics(threshold, fnCost);
        const nearOpt = m.expectedCost <= m.minCost * 1.12;
        if (!nearOpt) {
          return {
            status: 'fail',
            zoneId: 'suboptimal-cutoff',
            headline: `Costly Cutoff (τ = ${threshold.toFixed(2)}) — Cost ${m.expectedCost} vs. Min ${m.minCost}`,
            detail: `Recall = ${Math.round(m.tpr * 100)}%, FPR = ${Math.round(m.fpr * 100)}%. Slide τ toward ~${m.optimalThreshold.toFixed(2)} to drop down into the valley!`,
          };
        }
        return {
          status: 'pass',
          zoneId: 'optimal-cutoff',
          headline: `Optimal Threshold (τ = ${threshold.toFixed(2)}) — Recall ${Math.round(m.tpr * 100)}%, Cost ${m.expectedCost}`,
          detail: `At ${fnCost}× asymmetric cost, τ ≈ ${m.optimalThreshold.toFixed(2)} beats the blind 0.50 default by minimizing total expected wet-lab/clinical error!`,
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Your CRISPR validation budget allows testing only 20 candidate genes in primary human neurons ($2,000 per gene), while missing a single extra candidate from 10,000 hits carries little penalty.',
      prompt: 'How should you tune the decision threshold τ compared to a cancer-triage screen?',
      options: [
        { key: 'HIGH-TAU', label: 'Use a HIGH threshold τ (prioritize Precision over Recall so the 20 wet-lab slots hit real targets)', color: '#10b981' },
        {
          key: 'LOW-TAU',
          label: 'Use a very LOW threshold τ = 0.10 to maximize Recall regardless of false alarms',
          color: '#ef4444',
          whyWrong: 'A low threshold floods your 20 expensive slots with false positives.',
        },
        {
          key: 'KEEP-05',
          label: 'Always keep τ = 0.50 because it is the mathematically optimal universal cutoff',
          color: '#f59e0b',
          whyWrong: '0.50 is only optimal when false-positive and false-negative costs are strictly equal.',
        },
      ],
      answerKey: 'HIGH-TAU',
      explanation: 'Decision theory sets τ strictly from your assay cost ratio—high τ when wet-lab follow-ups are scarce, low τ when missed hits are dangerous.',
      closingFact: 'Separating ranking (scores) from decision-making (τ) lets one trained model serve both discovery and clinical triage.',
    });
    c.offerNext('Next: Overconfident Softmax & Calibration →');
  },
};

const ep3: ChapterEpisode<MlMetricsActors> = {
  id: 'softmax-calibration-temp',
  number: 3,
  playlistId: 'mechanisms',
  playlistTitle: '02 · Metrics, Imbalance & Calibration',
  title: 'Overconfident Softmax & Calibration',
  subtitle: 'Apply post-hoc temperature scaling to bring 98%-confident neural networks back down to honest probabilities',
  artCode: 'p̂ = softmax(z / T)',
  async run(c) {
    c.stage.setMode('calibration');
    c.stage.setTemperature(0.45);

    c.shot({ target: c.V3(0.0, -0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'ca1', text: 'Perfect Calibration (y = x)', pos: c.V3(1.15, 0.98, 0), color: '#10b981' },
      { id: 'ca2', text: 'Red = Overconfidence Gap', pos: c.V3(-0.75, 1.15, 0), color: '#ef4444' },
    ]);

    await c.caption('Modern deep neural networks routinely output p = 0.98 for predictions that are only right 76% of the time—making raw softmax scores dangerous for lab prioritization.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: When you divide model logits by a calibration temperature T > 1 (e.g., T = 1.8), what happens to the model’s top-1 classification accuracy?',
      [
        { key: 'SAME', label: 'Accuracy stays identical—temperature scaling only fixes probability honesty', color: '#10b981' },
        { key: 'DROPS', label: 'Accuracy crashes sharply because probabilities become less confident', color: '#ef4444' },
      ],
      'SAME',
      'Spot on! Dividing logits by a positive scalar T preserves the exact rank order of classes while snapping reliability bars onto the diagonal!',
      'Temperature scaling is strictly monotonic—it never flips the predicted winner, only repairs the dangerously inflated confidence scores.',
    );

    await c.experiment({
      title: 'Calibrate an Overconfident Neural Network',
      instruction: 'Observe the tall red overconfidence gaps at T = 0.45 (avg confidence way above accuracy). Slide Temperature T upward until all 8 bars snap emerald onto the diagonal (ECE ≤ 0.04)!',
      requireFailureExploration: true,
      commitLabel: 'Lock Calibrated Temperature',
      sliders: [
        {
          id: 'temperature',
          label: 'Softmax Temperature (T)',
          min: 0.3,
          max: 3.2,
          step: 0.1,
          value: 0.45,
          onChange: (v) => c.stage.setTemperature(v),
        },
      ],
      evaluate: ({ temperature }) => {
        const m = computeCalibrationMetrics(temperature);
        if (m.ece > 0.04 && temperature < 1.8) {
          return {
            status: 'fail',
            zoneId: 'overconfident',
            headline: `Overconfident! Avg Conf ${m.avgConfidence}% vs. Acc ${m.top1Acc}% (ECE = ${m.ece})`,
            detail: 'Red caps show the model promising far more certainty than it delivers. Increase T toward ~1.8 to soften logits cleanly!',
          };
        }
        if (m.ece > 0.04 && temperature >= 1.8) {
          return {
            status: 'fail',
            zoneId: 'underconfident',
            headline: `Underconfident! Avg Conf ${m.avgConfidence}% vs. Acc ${m.top1Acc}% (ECE = ${m.ece})`,
            detail: 'You softened logits too far—now amber gaps show the model doubting correct predictions. Ease T back near 1.8!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'well-calibrated',
          headline: `Well Calibrated (T = ${temperature.toFixed(1)}) — ECE = ${m.ece}, Acc still ${m.top1Acc}%!`,
          detail: 'Predicted 80% confidence now means ~80% empirical accuracy—ready for risk scoring, Bayesian fusion, and active learning!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A clinician wants to combine a pathology CNN’s predicted probability with a genetic risk score using Bayes’ rule, and notices the CNN outputs 0.99 or 0.01 on almost every slide.',
      prompt: 'What single lightweight step should you fit on a held-out validation set first?',
      options: [
        { key: 'TEMP', label: 'Fit a single scalar Temperature T (or Platt scaling) minimizing validation NLL before combining scores', color: '#10b981' },
        {
          key: 'ROUND',
          label: 'Threshold predictions into hard 0 or 1 labels so probability calibration is unnecessary',
          color: '#ef4444',
          whyWrong: 'Hard rounding destroys uncertainty information needed for Bayesian fusion.',
        },
        {
          key: 'TEST-T',
          label: 'Tune Temperature T directly on the final test set to report the lowest possible ECE',
          color: '#f59e0b',
          whyWrong: 'Tuning calibration on the test set leaks evaluation data—always fit T on a separate validation split.',
        },
      ],
      answerKey: 'TEMP',
      explanation: 'One-parameter temperature scaling is fast, monotonic, preserves accuracy/AUROC, and dramatically reduces Expected Calibration Error (ECE).',
      closingFact: 'Uncalibrated softmax scores also mislead uncertainty-based active learning loops during wet-lab plate design.',
    });
    c.offerNext('Next: Label Noise & The Bayes Error Ceiling →');
  },
};

const ep4: ChapterEpisode<MlMetricsActors> = {
  id: 'label-noise-bayes-ceiling',
  number: 4,
  playlistId: 'mechanisms',
  playlistTitle: '02 · Metrics, Imbalance & Calibration',
  title: 'Label Noise & The Bayes Error Ceiling',
  subtitle: 'See why a bigger neural net cannot beat noisy wet-lab labels—only cleaner assays raise the 1 − η ceiling',
  artCode: 'Acc_test ≤ 1 − η',
  async run(c) {
    c.stage.setMode('noise');
    c.stage.setLabelNoise(25);
    c.stage.setModelCapacity(9);

    c.shot({ target: c.V3(0.25, -0.05, 0), dir: c.V3(0.12, 0.25, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'ln1', text: 'Red Rings = Mislabeled Assay Dots', pos: c.V3(-0.75, 1.05, 0), color: '#ef4444' },
      { id: 'ln2', text: 'Bayes Ceiling (1 − η)', pos: c.V3(2.42, 0.92, 0), color: '#8b5cf6' },
    ]);

    await c.caption('In real biology, ground-truth labels carry assay noise: misannotated cell types, batch IC₅₀ variance, or 20% discordant clinical grading.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If 25% of your training and test labels are randomly flipped by wet-lab error, what is the highest observed test accuracy ANY infinitely smart model can achieve on those noisy labels?',
      [
        { key: '75', label: '75% (the Bayes Ceiling = 1 − η) — bigger models only memorize the wrong labels', color: '#10b981' },
        { key: '98', label: '98% — a deep transformer can infer past 25% label noise automatically', color: '#ef4444' },
      ],
      '75',
      'Exactly right! Irreducible label noise sets a hard ceiling (1 − η) that no architecture can break through—making high-capacity models actually perform worse.',
      'Chasing architectural tweaks when your assay labels are 25% noisy is wasted compute. Cleaning the ground truth raises the ceiling directly!',
    );

    await c.experiment({
      title: 'Beat Label-Noise Memorization',
      instruction: 'Watch Train Acc soar past the violet Bayes Ceiling while Test Acc sinks under 25% label noise and Capacity = 9. Then clean Label Noise ≤ 5% and tune Capacity to reach Test Acc ≥ 88%!',
      requireFailureExploration: true,
      commitLabel: 'Lock Data-Centric Fix',
      sliders: [
        {
          id: 'labelNoise',
          label: 'Wet-Lab Label Noise (η)',
          min: 0,
          max: 35,
          step: 5,
          value: 25,
          unit: '%',
          onChange: (v) => c.stage.setLabelNoise(v),
        },
        {
          id: 'capacity',
          label: 'Model Capacity',
          min: 1,
          max: 10,
          step: 1,
          value: 9,
          onChange: (v) => c.stage.setModelCapacity(v),
        },
      ],
      evaluate: ({ labelNoise, capacity }) => {
        const m = computeLabelNoiseMetrics(labelNoise, capacity);
        if (labelNoise > 10) {
          return {
            status: 'fail',
            zoneId: 'noisy-ceiling',
            headline: `Blocked by Ceiling (${m.bayesCeiling}%) — Train ${m.trainAcc}% vs. Test ${m.testAcc}%`,
            detail: 'A bigger model just memorizes the pulsing red mislabeled dots! Clean up assay QC so Label Noise drops ≤ 5%.',
          };
        }
        if (m.testAcc < 88) {
          return {
            status: 'fail',
            zoneId: 'capacity-mismatch',
            headline: `Clean Ceiling (${m.bayesCeiling}%) — Capacity ${capacity} gives Test ${m.testAcc}%`,
            detail: 'Now dial Model Capacity into the sweet spot (4–6) to stop underfitting or memorizing residual noise and clear Test ≥ 88%!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'data-centric-win',
          headline: `Data-Centric Win! Ceiling ${m.bayesCeiling}% · Train ${m.trainAcc}% · Test ${m.testAcc}%`,
          detail: 'Fixing assay labels raised the physical Bayes ceiling far more than swapping neural architectures ever could!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Your team’s drug-toxicity classifier plateaus at 74% test accuracy (while hitting 99% training accuracy) after trying ResNet, ViT, and XGBoost on labels graded by a single noisy assay replicate.',
      prompt: 'Which investment will give the largest real jump in unseen-compound accuracy?',
      options: [
        { key: 'QC', label: 'Run duplicate/triplicate assay QC and adjudicate discordant ground-truth labels to lower η', color: '#10b981' },
        {
          key: 'BIGGER-NET',
          label: 'Train a 10× larger foundation model for 100 more epochs until loss hits 0.000',
          color: '#ef4444',
          whyWrong: 'A larger model drives training accuracy to 100% by memorizing wrong labels, pushing test error even higher.',
        },
        {
          key: 'NO-STOP',
          label: 'Turn off validation monitoring and stop purely on training accuracy',
          color: '#f59e0b',
          whyWrong: 'Training accuracy hides memorization of corrupted ground-truth labels.',
        },
      ],
      answerKey: 'QC',
      explanation: 'Data-centric AI beats model-centric AI whenever assay noise dominates: reducing η directly lifts the Bayes ceiling for every model.',
      closingFact: 'Remember: a 1-hour assay QC check often beats a 1-month hyperparameter sweep.',
    });
    c.offerNext('Wave 2 Complete · Explore the 3D Knowledge Map →');
  },
};

export const ML_METRICS_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'mechanisms',
    code: '02',
    title: '02 · Metrics, Imbalance & Calibration',
    color: '#ea580c',
    episodeIds: [ep1.id, ep2.id, ep3.id, ep4.id],
  },
];

export const ML_METRICS_EPISODES: Array<ChapterEpisode<MlMetricsActors>> = [ep1, ep2, ep3, ep4];

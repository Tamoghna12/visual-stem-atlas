import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import {
  computeDonorLeakageMetrics,
  computeHomologyMetrics,
  computePggnMetrics,
  computeShortcutMetrics,
  type MlLeakageStage,
} from './stage';

export interface MlLeakageActors {
  stage: MlLeakageStage;
}

const ep1: ChapterEpisode<MlLeakageActors> = {
  id: 'donor-cell-leakage',
  number: 1,
  playlistId: 'foundations',
  playlistTitle: '01 · Splits, Leakage & Overfitting',
  title: 'Biological Data Leakage (Cells vs. Donors)',
  subtitle: 'Watch a 98% single-cell classifier collapse to ~61% when you stop leaking the same patient across train and test',
  artCode: 'Split(Donor)',
  async run(c) {
    c.stage.setMode('donor');
    c.stage.setDonorParams(0, 0.8);

    c.shot({ target: c.V3(0.25, -0.05, 0), dir: c.V3(0.1, 0.24, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'dl1', text: '6 Donors (10 Cells Each)', pos: c.V3(-0.85, 1.15, 0), color: '#0ea5e9' },
      { id: 'dl2', text: 'Validation Acc', pos: c.V3(2.35, 1.18, 0), color: '#ef4444' },
      { id: 'dl3', text: 'New-Donor Acc', pos: c.V3(3.0, 0.55, 0), color: '#10b981' },
    ]);

    await c.caption('In single-cell RNA-seq and imaging, splitting cells randomly puts siblings from the SAME mouse or patient into both training and testing.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If a random cell-level split reports 97% validation accuracy, what happens when you evaluate on a brand-new unseen patient?',
      [
        { key: 'COLLAPSE', label: 'Accuracy plunges toward ~60% because the model memorized donor signatures', color: '#10b981' },
        { key: 'HOLDS', label: 'Accuracy stays near 97% because there are thousands of individual cells', color: '#ef4444' },
      ],
      'COLLAPSE',
      'Spot on! Cells from one donor share genetics, age, and handling batch. Random splits let the model cheat by recognizing the donor ID.',
      'Even with 100,000 cells, if they come from only 6 donors, a random cell split leaks donor identity into the test set—collapsing real-world performance!',
    );

    await c.experiment({
      title: 'Eliminate Biological Data Leakage',
      instruction: 'First inspect the red cell-level split (0 = Random Cell Split) across high donor batch effects, then switch to 1 (Donor-Grouped Split) so entire donors stay together!',
      requireFailureExploration: true,
      commitLabel: 'Lock Honest Donor Split',
      sliders: [
        {
          id: 'split',
          label: 'Split Mode (0=Cell, 1=Donor)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setDonorSplit(v),
        },
        {
          id: 'effect',
          label: 'Donor Signature Strength',
          min: 0.1,
          max: 1.0,
          step: 0.1,
          value: 0.8,
          onChange: (v) => c.stage.setDonorEffect(v),
        },
      ],
      evaluate: ({ split, effect }) => {
        const m = computeDonorLeakageMetrics(split, effect);
        c.stage.setDonorParams(split, effect);
        if (split < 0.5) {
          return {
            status: 'fail',
            zoneId: 'cell-leakage',
            headline: `Leakage Active! Apparent ${m.valAcc}% vs. Real ${m.trueAcc}% (+${m.leakageGap}% Mirage)`,
            detail: 'Amber test cells sit right inside the same translucent donor shells as blue training cells. Flip Split Mode to 1 to group by donor!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'donor-grouped',
          headline: `Clean Donor-Grouped Split — Honest ${m.valAcc}% Accuracy!`,
          detail: 'Whole patients are now isolated in the emerald holdout set. Your validation bar now matches true clinical generalization with 0% leakage gap.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A lab trains a deep neural network on 40,000 pathology patches cropped from 12 biopsies (6 tumor, 6 benign) and splits patches 80/20 randomly, getting 99.1% test AUC.',
      prompt: 'What is the most urgent fix before trusting this classifier on new hospital patients?',
      options: [
        { key: 'GROUP', label: 'Use patient/biopsy-level grouped cross-validation so no biopsy appears in both train and test', color: '#10b981' },
        {
          key: 'LAYERS',
          label: 'Add deeper layers and dropout while keeping the same random patch split',
          color: '#f59e0b',
          whyWrong: 'More regularization on a leaked split still evaluates on crops from the exact same biopsies.',
        },
        {
          key: 'CROPS',
          label: 'Crop 200,000 smaller patches from the same 12 biopsies to quadruple n',
          color: '#ef4444',
          whyWrong: 'Chopping the same 12 biopsies into finer tiles creates pseudoreplication—not new patients.',
        },
      ],
      answerKey: 'GROUP',
      explanation: 'Always split on the independent biological unit (patient, mouse, biopsy, or experiment date), never on sub-sampled cells or image patches.',
      closingFact: 'Grouped CV is the ML twin of mixed-effects modeling in Biostatistics—both respect nested biological hierarchy.',
    });
    c.offerNext('Next: Sequence & Homology Leakage →');
  },
};

const ep2: ChapterEpisode<MlLeakageActors> = {
  id: 'sequence-homology-leakage',
  number: 2,
  playlistId: 'foundations',
  playlistTitle: '01 · Splits, Leakage & Overfitting',
  title: 'Sequence & Homology Leakage',
  subtitle: 'Lower sequence-identity clustering from 95% to 30% to stop protein models from memorizing close paralogs',
  artCode: 'SeqID ≤ 30%',
  async run(c) {
    c.stage.setMode('homology');
    c.stage.setHomologyCutoff(90);

    c.shot({ target: c.V3(0.25, 0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'hl1', text: '5 Protein Family Clusters', pos: c.V3(-0.75, 1.3, 0), color: '#ea580c' },
      { id: 'hl2', text: 'Reported Acc', pos: c.V3(2.45, 1.15, 0), color: '#ef4444' },
      { id: 'hl3', text: 'Novel Family Acc', pos: c.V3(3.08, 0.65, 0), color: '#10b981' },
    ]);

    await c.caption('In protein, DNA, and drug-discovery ML, random splits put near-identical paralogs and orthologs on opposite sides of the train/test divide.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: When you drop sequence-identity clustering from 90% down to 30% before splitting, what happens to your model’s test score?',
      [
        { key: 'DROPS', label: 'It drops sharply—revealing real performance on truly unseen protein families', color: '#10b981' },
        { key: 'RISES', label: 'It rises because stricter clustering removes noisy sequences', color: '#ef4444' },
      ],
      'DROPS',
      'Exactly right! At 90% identity, the model is mostly doing nearest-neighbor lookup of close homologs. At 30%, it must actually generalize.',
      'Strict homology clustering makes the benchmark harder, NOT easier—dropping apparent accuracy from ~94% down to the honest ~68% novel-family score.',
    );

    await c.experiment({
      title: 'Cluster by Sequence Identity Before Splitting',
      instruction: 'Observe the glowing red homology bridges at 90% identity, then slide the clustering cutoff down to ≤ 30–35% to isolate entire protein families cleanly!',
      requireFailureExploration: true,
      commitLabel: 'Lock Homology-Free Split',
      sliders: [
        {
          id: 'cutoff',
          label: 'Sequence-Identity Cutoff',
          min: 30,
          max: 95,
          step: 5,
          value: 90,
          unit: '%',
          onChange: (v) => c.stage.setHomologyCutoff(v),
        },
      ],
      evaluate: ({ cutoff }) => {
        const m = computeHomologyMetrics(cutoff);
        if (cutoff > 55) {
          return {
            status: 'fail',
            zoneId: 'high-homology-leak',
            headline: `Severe Homology Leak (${cutoff}% ID) — Apparent ${m.apparentAcc}% vs. Novel ${m.novelFamilyAcc}%`,
            detail: 'Red similarity links connect training and test proteins inside the exact same family clusters. Slide down toward 30%!',
          };
        }
        if (cutoff > 35) {
          return {
            status: 'fail',
            zoneId: 'partial-homology-leak',
            headline: `Moderate Leak (${cutoff}% ID) — Close Paralogs Still Cross Splits`,
            detail: 'Distant structural homologs can still leak function across train and test. Push down to ≤ 35% (gold-standard 30% clustering).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'clean-homology-split',
          headline: `Clean Family Split (${cutoff}% ID) — Honest ${m.apparentAcc}% Novel Accuracy!`,
          detail: 'Entire protein families are now held out together (emerald). This mirrors real discovery when screening uncharacterized sequences!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A small-molecule affinity model achieves R² = 0.89 using a random split of kinase inhibitors from ChEMBL.',
      prompt: 'Which benchmark split best tests whether the model generalizes to genuinely new chemical series?',
      options: [
        { key: 'SCAFFOLD', label: 'Bemis–Murcko scaffold split (holding out entire core chemical scaffolds)', color: '#10b981' },
        {
          key: 'SHUFFLE',
          label: 'Re-run 10-fold random cross-validation with a different random seed',
          color: '#f59e0b',
          whyWrong: 'Repeating random splits just re-leaks nearly identical structural analogs across every fold.',
        },
        {
          key: 'UPSAMPLE',
          label: 'Oversample the active compounds before splitting train and test',
          color: '#ef4444',
          whyWrong: 'Oversampling before splitting puts exact duplicate molecules into both train and test!',
        },
      ],
      answerKey: 'SCAFFOLD',
      explanation: 'Just like 30% sequence-identity clustering protects protein ML, scaffold splits (and temporal splits) prevent memorizing tiny analog tweaks in drug discovery.',
      closingFact: 'AlphaFold, ESM, and MMseqs2 benchmarks all rely on strict sequence/structure clustering so scores reflect true de novo prediction.',
    });
    c.offerNext('Next: The p >> n Overfitting Trap →');
  },
};

const ep3: ChapterEpisode<MlLeakageActors> = {
  id: 'p-greater-than-n-overfitting',
  number: 3,
  playlistId: 'foundations',
  playlistTitle: '01 · Splits, Leakage & Overfitting',
  title: 'The p >> n Overfitting Trap',
  subtitle: 'With 30 patients and thousands of genes, watch an unregularized model memorize pure noise—then tame it with L1/L2',
  artCode: 'p ≫ n · + λ‖w‖',
  async run(c) {
    c.stage.setMode('pggn');
    c.stage.setPggnParams(2000, 0);

    c.shot({ target: c.V3(0.25, 0.0, 0), dir: c.V3(0.14, 0.28, 0.95), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'pg1', text: 'n = 30 Patients · Decision Sheet', pos: c.V3(-0.55, 1.05, 0), color: '#ea580c' },
      { id: 'pg2', text: 'Train Acc', pos: c.V3(2.35, 1.18, 0), color: '#f59e0b' },
      { id: 'pg3', text: 'Test Acc', pos: c.V3(2.98, 0.45, 0), color: '#ef4444' },
    ]);

    await c.caption('Omics datasets flip classical statistics upside down: instead of 10,000 patients and 5 variables, you have n = 30 patients and p = 20,000 genes.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: With p = 2,000 random gene features and only n = 30 patients, what training accuracy can an unregularized linear model hit on pure noise?',
      [
        { key: '100', label: 'Near 100% training accuracy—it easily threads a wiggly boundary between every dot', color: '#10b981' },
        { key: '50', label: 'About 50% training accuracy because the genes contain no real signal', color: '#ef4444' },
      ],
      '100',
      'Yes! Whenever p ≥ n, a flexible hyperplane can separate random coin-flip labels perfectly on training data—while collapsing on new patients.',
      'Even pure random noise hits ~100% training separation when p >> n! High dimensions guarantee a spurious combination of genes fits your 30 patients.',
    );

    await c.experiment({
      title: 'Tame High-Dimensional Overfitting with Regularization',
      instruction: 'First inspect the wrinkled red overfitting sheet (high p, λ = 0). Then dial up L1/L2 Regularization (λ) or reduce candidate features until the surface turns emerald and Test Acc climbs ≥ 75%!',
      requireFailureExploration: true,
      commitLabel: 'Lock Regularized Model',
      sliders: [
        {
          id: 'features',
          label: 'Gene Features (p)',
          min: 10,
          max: 5000,
          step: 50,
          value: 2000,
          onChange: (v) => c.stage.setFeatures(v),
        },
        {
          id: 'lambda',
          label: 'Regularization (λ)',
          min: 0,
          max: 2.0,
          step: 0.1,
          value: 0,
          onChange: (v) => c.stage.setLambda(v),
        },
      ],
      evaluate: ({ features, lambda }) => {
        c.stage.setPggnParams(features, lambda);
        const m = computePggnMetrics(features, lambda);
        if (m.overfitGap > 18) {
          return {
            status: 'fail',
            zoneId: 'severe-overfit',
            headline: `Severe Overfit! Train ${m.trainAcc}% vs. Test ${m.testAcc}% (${m.overfitGap}% Gap)`,
            detail: 'The decision sheet is wrinkling wildly to memorize noise across all p features. Increase λ to flatten the weights!',
          };
        }
        if (m.testAcc < 75) {
          return {
            status: 'fail',
            zoneId: 'suboptimal-reg',
            headline: `Balanced-ish (Train ${m.trainAcc}%, Test ${m.testAcc}%) — Still Room to Improve`,
            detail: 'Watch the sweet spot: moderate λ (around 0.8–1.4) shrinks noisy genes without over-flattening real biological signal.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'regularized-fit',
          headline: `Clean Generalization! Train ${m.trainAcc}% · Test ${m.testAcc}%`,
          detail: 'L1/L2 regularization smoothed out spurious high-dimensional wrinkles—maximizing accuracy on unseen patients!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A student runs differential-expression feature selection on ALL 30 patients first (picking the top 20 genes), then runs 5-fold CV using those 20 genes and reports 96% accuracy.',
      prompt: 'Why is that 96% CV score fatally biased?',
      options: [
        { key: 'PEEK', label: 'Feature selection peeked at the test folds before CV—creating massive p >> n selection leakage', color: '#10b981' },
        {
          key: 'TOO-FEW',
          label: '20 genes is too small; they should have kept all 20,000 genes with λ = 0',
          color: '#f59e0b',
          whyWrong: 'Keeping 20,000 unregularized genes makes overfitting even worse, not better.',
        },
        {
          key: 'FOLDS',
          label: '5 folds is invalid; only 2-fold CV works for gene expression',
          color: '#ef4444',
          whyWrong: 'Any number of folds is compromised if feature selection happens outside the CV loop.',
        },
      ],
      answerKey: 'PEEK',
      explanation: 'Pre-selecting features on the whole dataset leaks label information into every test fold. Always put scaling, PCA, and feature selection strictly inside nested CV pipelines!',
      closingFact: 'Classic bio-ML blunder: running LASSO or t-test selection on the full cohort before splitting guarantees inflated accuracy even on Gaussian noise.',
    });
    c.offerNext('Next: Shortcut Learning & Batch Artifacts →');
  },
};

const ep4: ChapterEpisode<MlLeakageActors> = {
  id: 'shortcut-batch-artifacts',
  number: 4,
  playlistId: 'foundations',
  playlistTitle: '01 · Splits, Leakage & Overfitting',
  title: 'Shortcut Learning & Batch Artifacts',
  subtitle: 'Rotate the 3D decision plane off microscope/hospital shortcuts before deploying to a new site',
  artCode: 'P(y | Bio) vs P(y | Batch)',
  async run(c) {
    c.stage.setMode('shortcut');
    c.stage.setShortcutParams(0.85, 0);

    c.shot({ target: c.V3(0.25, 0.0, 0), dir: c.V3(0.22, 0.3, 0.93), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'sc1', text: 'Scanner A (Slate) vs. Scanner B (Gold)', pos: c.V3(-0.6, 1.05, 0), color: '#ea580c' },
      { id: 'sc2', text: 'Internal Acc', pos: c.V3(2.35, 1.12, 0), color: '#f59e0b' },
      { id: 'sc3', text: 'New Hospital', pos: c.V3(2.98, 1.12, 0), color: '#10b981' },
    ]);

    await c.caption('Neural networks are lazy optimizers: if disease samples mostly came from Hospital B’s microscope, the model learns to detect the microscope—not the disease.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If your model relies on a hospital/scanner artifact (internal accuracy 95%), what happens when you switch to a new hospital (Batch Shift = 1)?',
      [
        { key: 'FLIP', label: 'External accuracy crashes toward ~55% because the shortcut flipped or vanished', color: '#10b981' },
        { key: 'SAFE', label: 'It stays above 90% because deep nets ignore brightness and background noise', color: '#ef4444' },
      ],
      'FLIP',
      'Exactly right! Shortcuts are easier to learn than subtle biology, so models exploit them ruthlessly until an external test exposes the collapse.',
      'Deep nets NEVER automatically ignore batch noise—in fact, they prefer bright scanner tags over subtle cellular morphology unless trained across balanced batches.',
    );

    await c.experiment({
      title: 'Break the Batch Shortcut and Pass External Validation',
      instruction: 'First trigger Batch Shift = 1 while Batch Confounding is high to watch the red shortcut collapse. Then lower Batch Confounding ≤ 0.25 so the decision plane rotates 90° onto real biology!',
      requireFailureExploration: true,
      commitLabel: 'Verify External Generalization',
      sliders: [
        {
          id: 'confound',
          label: 'Batch–Label Confounding',
          min: 0,
          max: 1.0,
          step: 0.05,
          value: 0.85,
          onChange: (v) => c.stage.setBatchConfound(v),
        },
        {
          id: 'shift',
          label: 'Hospital Shift (0=Same, 1=New)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setBatchShift(v),
        },
      ],
      evaluate: ({ confound, shift }) => {
        c.stage.setShortcutParams(confound, shift);
        const m = computeShortcutMetrics(confound, shift);
        if (m.reliesOnShortcut && shift >= 0.5) {
          return {
            status: 'fail',
            zoneId: 'shortcut-collapsed',
            headline: `Shortcut Collapsed! Internal ${m.internalAcc}% → New Hospital ${m.externalAcc}%`,
            detail: 'When shifted to a new scanner, the horizontal red plane classifies the batch instead of the disease. Lower Batch–Label Confounding ≤ 0.25!',
          };
        }
        if (m.reliesOnShortcut) {
          return {
            status: 'fail',
            zoneId: 'shortcut-hidden',
            headline: `Hidden Shortcut (${m.internalAcc}% Internal) — Looks Great Until Deployed!`,
            detail: 'Try toggling Hospital Shift = 1 to stress-test the model, then lower confounding so the plane rotates onto true biology.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'bio-invariant',
          headline: `Biology-Aligned Model! Internal ${m.internalAcc}% · New Hospital ${m.externalAcc}%`,
          detail: 'The emerald plane now slices cleanly across healthy vs. diseased samples regardless of scanner—surviving external site shifts!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'During COVID-19, several chest X-ray classifiers hit >98% accuracy by secretly reading portable-scanner text markers and patient positioning rather than lung infiltrates.',
      prompt: 'Which validation protocol catches shortcut learning BEFORE a paper or clinical tool ships?',
      options: [
        { key: 'EXTERNAL', label: 'External validation on an independent hospital/scanner cohort where batch–label correlation differs', color: '#10b981' },
        {
          key: 'BIGGER',
          label: 'Train a larger vision transformer on the exact same hospital dataset',
          color: '#f59e0b',
          whyWrong: 'Larger models memorize spurious text markers and scanner borders even faster!',
        },
        {
          key: 'TRAIN-AUG',
          label: 'Check only that training loss reaches 0.0001 cleanly',
          color: '#ef4444',
          whyWrong: 'Zero training loss tells you nothing about whether the model used biology or a batch artifact.',
        },
      ],
      answerKey: 'EXTERNAL',
      explanation: 'External site testing (plus balanced batch design and negative controls) is the gold standard for catching shortcut learning in biomedical AI.',
      closingFact: 'Notice the direct link to Biostatistics: confounding in Simpson’s Paradox becomes shortcut learning in deep neural networks.',
    });
    c.offerNext('Wave 1 Complete · Explore the 3D Knowledge Map →');
  },
};

export const ML_LEAKAGE_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'foundations',
    code: '01',
    title: '01 · Splits, Leakage & Overfitting',
    color: '#ea580c',
    episodeIds: [ep1.id, ep2.id, ep3.id, ep4.id],
  },
];

export const ML_LEAKAGE_EPISODES: Array<ChapterEpisode<MlLeakageActors>> = [ep1, ep2, ep3, ep4];

import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { HighDimStage } from './stage';

export interface HighDimActors {
  stage: HighDimStage;
}

const ep1: ChapterEpisode<HighDimActors> = {
  id: 'multiple-testing-wall',
  number: 1,
  playlistId: 'omics',
  playlistTitle: '01 · High-Dimensional Biology & Bayes',
  title: 'The Multiple Testing Explosion',
  subtitle: 'Watch a wall of pure-noise null genes light up false positives at p < 0.05 until you correct α',
  artCode: 'α_Bonf = α / m',
  async run(c) {
    c.stage.setMode('multitest');
    c.stage.setMultiTestParams(500, 0.05);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'mt1', text: 'Null Gene Screen (Zero Real Biology)', pos: c.V3(-0.25, 0.92, 0), color: '#64748b' },
      { id: 'mt2', text: 'Expected False Positives', pos: c.V3(1.52, 0.92, 0), color: '#ef4444' },
    ]);

    await c.caption('In genomics, you never test just 1 gene—you test hundreds or 20,000 at once. At p < 0.05, watch what happens even when NOTHING in the experiment is real!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: You run an RNA-seq screen on 1,000 genes with zero true difference between Control and Drug. At unadjusted p < 0.05, how many red "significant hits" will pop up by pure noise?',
      [
        { key: 'FIFTY', label: 'About 50 false-positive genes (1,000 × 0.05)', color: '#ef4444' },
        { key: 'ZERO', label: 'About 5, because only 5 in 1,000 tests fall below p < 0.05 by chance', color: '#64748b' },
      ],
      'FIFTY',
      'Spot on! Every single gene gets its own 5% lottery ticket—so 1,000 null tests guarantee ~50 completely fake hits!',
      'At p < 0.05, 5% of all null genes cross the threshold purely by luck—that is 50 fake hits in a 1,000-gene screen!',
    );

    await c.experiment({
      title: 'Tame the False-Positive Explosion (Expected FP ≤ 1.5)',
      instruction: 'Test enough genes and chance will hand you hits. Keep at least 200 tests with no more than 1.5 expected false positives.',
      requireFailureExploration: true,
      commitLabel: 'Lock Corrected Threshold',
      sliders: [
        {
          id: 'numTests',
          label: 'Genes Tested (m)',
          min: 10,
          max: 1000,
          step: 10,
          value: 500,
          unit: '',
          onChange: (v) => c.stage.setMultiTestParams(v, c.stage.getAlpha()),
        },
        {
          id: 'alpha',
          label: 'Cutoff (α)',
          min: 0.001,
          max: 0.1,
          step: 0.001,
          value: 0.05,
          unit: '',
          onChange: (v) => c.stage.setMultiTestParams(c.stage.getNumTests(), v),
        },
      ],
      evaluate: ({ numTests, alpha }) => {
        c.stage.setMultiTestParams(numTests, alpha);
        const fp = c.stage.getExpectedFP();
        if (fp > 1.5) {
          return {
            status: 'fail',
            zoneId: 'fp-explosion',
            headline: `Multiple-Testing Explosion (${fp.toFixed(1)} Expected False Positives!)`,
            detail: `Testing ${numTests} genes at α = ${alpha.toFixed(3)} floods your hit list with noise. Lower α toward 0.001–0.002!`,
          };
        }
        if (numTests < 200) {
          return {
            status: 'fail',
            zoneId: 'too-few-tests',
            headline: `FP Low (${fp.toFixed(1)}), Now Scale Back Up to m ≥ 200 Genes`,
            detail: 'Keep the screen realistic at m ≥ 200 genes while holding expected false positives ≤ 1.5.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'fwer-controlled',
          headline: `False Positives Controlled (${fp.toFixed(2)} across ${numTests} genes)!`,
          detail: 'Dividing α by the number of tests (Bonferroni) shuts down the red noise wall—though in omics, Benjamini–Hochberg FDR is even smarter!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A student compares 20,000 genes in an RNA-seq dataset (Control vs. Control) using unadjusted p < 0.05.',
      prompt: 'Roughly how many false-positive genes will appear "statistically significant"?',
      options: [
        { key: '1000', label: 'About 1,000 genes (20,000 × 0.05)', color: '#10b981' },
        { key: '5', label: 'Only 5 genes because α = 5%', color: '#ef4444', whyWrong: '5% of 20,000 is 1,000—not 5!' },
        { key: '0', label: 'About 50 genes, since false positives do not keep rising with more tests', color: '#64748b', whyWrong: 'The expected number is tests × α.' },
      ],
      answerKey: '1000',
      explanation: '20,000 × 0.05 = 1,000 fake hits! That is why every omics paper MUST report FDR-adjusted q-values.',
      closingFact: 'Genome-wide association studies (GWAS) use α = 5 × 10⁻⁸ specifically to correct for ~1 million independent tests.',
    });
    c.offerNext('Next: FDR & 3D Volcano Plots →');
  },
};

const ep2: ChapterEpisode<HighDimActors> = {
  id: 'fdr-volcano-plot',
  number: 2,
  playlistId: 'omics',
  playlistTitle: '01 · High-Dimensional Biology & Bayes',
  title: 'FDR & 3D Volcano Plots',
  subtitle: 'Filter 60 genes by q-value and fold-change to isolate real hits without drowning in noise',
  artCode: 'q_(i) = min_{k≥i} min(1, p_(k)·m/k)',
  async run(c) {
    c.stage.setMode('volcano');
    c.stage.setVolcanoParams(0.22, 0.3);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.18, 0.2, 0.96), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'vp1', text: 'Horizontal Plane = FDR q-Value Cutoff', pos: c.V3(-0.2, 0.88, 0), color: '#8b5cf6' },
      { id: 'vp2', text: 'Vertical Walls = Min |log₂FC|', pos: c.V3(0.85, -0.82, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Bonferroni is so strict it often deletes real biology. Benjamini–Hochberg FDR controls the share of false discoveries among the hits you actually pursue!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Tune the Volcano Plot: Keep ≥ 10 True Hits & ≤ 12% False Discoveries',
      instruction: 'Can you draw the lines so that real hits dominate your list? Watch what each line removes.',
      requireFailureExploration: true,
      commitLabel: 'Approve DEG Hit List',
      sliders: [
        {
          id: 'qThresh',
          label: 'FDR Cutoff (q)',
          min: 0.005,
          max: 0.25,
          step: 0.005,
          value: 0.22,
          unit: '',
          onChange: (v) => c.stage.setVolcanoParams(v, c.stage.getFcMin()),
        },
        {
          id: 'fcMin',
          label: 'Min |log₂FC|',
          min: 0.2,
          max: 2.0,
          step: 0.1,
          value: 0.3,
          unit: '',
          onChange: (v) => c.stage.setVolcanoParams(c.stage.getQThresh(), v),
        },
      ],
      evaluate: ({ qThresh, fcMin }) => {
        c.stage.setVolcanoParams(qThresh, fcMin);
        const { truePos, falsePos, fdp } = c.stage.getVolcanoStats();
        const fdpPct = Math.round(fdp * 100);
        if (fdp > 0.12) {
          return {
            status: 'fail',
            zoneId: 'too-many-false-hits',
            headline: `Noisy Hit List (${truePos} real, ${falsePos} false → ${fdpPct}% FDP!)`,
            detail: 'Too many red false positives slipped past your plane. Tighten FDR q toward ~0.05 and raise |log₂FC| ≥ 0.8.',
          };
        }
        if (truePos < 10) {
          return {
            status: 'fail',
            zoneId: 'over-filtered',
            headline: `Too Strict (${truePos} true hits left — lost real biology!)`,
            detail: 'Relax |log₂FC| slightly (near 0.8–1.1) or q toward ~0.05 so you keep at least 10 emerald true DEGs.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'clean-volcano',
          headline: `Clean Volcano Selection (${truePos} true, ${falsePos} false · ${fdpPct}% FDP)!`,
          detail: 'You balanced discovery power against false-discovery control—ready for downstream validation by qPCR or Western blot!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Your DESeq2 pipeline reports 100 differentially expressed genes at Benjamini–Hochberg FDR q < 0.05.',
      prompt: 'What does "FDR q < 0.05" mean for that list of 100 genes?',
      options: [
        {
          key: 'SHARE',
          label: 'About 5 of those 100 genes are expected to be false positives',
          color: '#10b981',
        },
        {
          key: 'ZERO',
          label: 'Each of the 100 genes has exactly a 5% chance of being a false positive',
          color: '#64748b',
          whyWrong: 'FDR is an average over the list. Individual genes differ.',
        },
        {
          key: 'ALL-GENES',
          label: '5% of all 20,000 genes in the genome are false positives',
          color: '#ef4444',
          whyWrong: '5% of *all* genes is the unadjusted p-value rate; FDR is specifically a fraction of the *called hits*.',
        },
      ],
      answerKey: 'SHARE',
      explanation: 'Benjamini–Hochberg FDR focuses directly on what researchers care about: keeping the fraction of duds in your follow-up candidate list small!',
      closingFact: 'Yoav Benjamini and Yosef Hochberg’s 1995 FDR paper is one of the top-cited papers in the history of science.',
    });
    c.offerNext('Next: PCA as 3D Cloud Rotation →');
  },
};

const ep3: ChapterEpisode<HighDimActors> = {
  id: 'pca-cloud-rotation',
  number: 3,
  playlistId: 'omics',
  playlistTitle: '01 · High-Dimensional Biology & Bayes',
  title: 'PCA as 3D Cloud Rotation',
  subtitle: 'Rotate PC1 to capture maximum variance—and see why unscaled genes hijack unstandardized PCA',
  artCode: 'z = (x − μ) / σ',
  async run(c) {
    c.stage.setMode('pca');
    c.stage.setPcaParams(5, 0);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.08, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'pc1', text: 'Emerald Rod = PC1 (Max Variance Axis)', pos: c.V3(-0.3, 0.9, 0), color: '#10b981' },
      { id: 'pc2', text: 'Variance Explained', pos: c.V3(1.52, 0.9, 0), color: '#10b981' },
    ]);

    await c.caption('PCA looks scary in matrix notation—yet geometrically it is just rotating a camera angle around a cloud of cells until the spread looks as wide as possible!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Z-Score Standardize & Align PC1 With the True Biological Axis',
      instruction: 'Why does one loud gene hijack the first component? Capture at least 82% of the variance fairly.',
      requireFailureExploration: true,
      commitLabel: 'Lock Principal Component',
      sliders: [
        {
          id: 'zScore',
          label: 'Z-Score Scale',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          unit: '',
          onChange: (v) => c.stage.setPcaParams(c.stage.getAngleDeg(), v),
        },
        {
          id: 'angleDeg',
          label: 'PC1 Angle',
          min: 0,
          max: 90,
          step: 5,
          value: 5,
          unit: '°',
          onChange: (v) => c.stage.setPcaParams(v, c.stage.getZScore()),
        },
      ],
      evaluate: ({ zScore, angleDeg }) => {
        c.stage.setPcaParams(angleDeg, zScore);
        const varPct = c.stage.getVarianceExplained();
        if (zScore < 0.5) {
          return {
            status: 'fail',
            zoneId: 'unscaled-hijack',
            headline: `Unscaled Hijack! One High-Count Gene Flattens the Cloud (0/1 Z-Score)`,
            detail: 'Without Z-scoring, whichever gene has the biggest raw numbers monopolizes PC1 regardless of biology. Toggle Z-Score Scale = 1!',
          };
        }
        if (varPct < 82) {
          return {
            status: 'fail',
            zoneId: 'misaligned-pc1',
            headline: `PC1 Misaligned (${angleDeg}°, ${varPct}% variance)`,
            detail: 'Rotate PC1 Angle toward 45° so the emerald rod runs straight down the longest spine of the standardized cell cloud!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'pca-aligned',
          headline: `Optimal PC1 Found (${angleDeg}° · ${varPct}% variance explained)!`,
          detail: 'PC1 is literally the leading eigenvector of the covariance matrix—catching the main biological axis across cells!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A proteomics dataset measures Protein A in thousands (1000–5000 units) and Protein B in decimals (0.1–0.5 units). A student runs PCA on the raw unscaled table.',
      prompt: 'What will happen to PC1?',
      options: [
        {
          key: 'DOMINATED',
          label: 'PC1 will mostly track Protein A, just because its numbers are larger',
          color: '#10b981',
        },
        {
          key: 'INVARIANT',
          label: 'Nothing changes—PCA is automatically immune to measurement units',
          color: '#ef4444',
          whyWrong: 'PCA maximizes raw variance unless you standardize features to unit variance (correlation matrix / Z-scores) first!',
        },
        {
          key: 'CANCELS',
          label: 'Protein B will dominate PC1, because its relative variation is larger',
          color: '#64748b',
          whyWrong: 'PCA without scaling uses absolute variance.',
        },
      ],
      answerKey: 'DOMINATED',
      explanation: 'Always standardize (center & scale) heterogeneous measurements before PCA so every gene or assay contributes on equal footing!',
      closingFact: 'PCA links straight back to Mathematics: its axes are the eigenvectors of the covariance matrix ordered by eigenvalue.',
    });
    c.offerNext('Next: Bayesian Updating & Base-Rate Neglect →');
  },
};

const ep4: ChapterEpisode<HighDimActors> = {
  id: 'bayes-base-rate',
  number: 4,
  playlistId: 'omics',
  playlistTitle: '01 · High-Dimensional Biology & Bayes',
  title: 'Bayesian Updating & Base-Rate Neglect',
  subtitle: 'Why a 95%-accurate rare-disease test can still produce mostly false positives at 1% prevalence',
  artCode: 'PPV = TP / (TP + FP)',
  async run(c) {
    c.stage.setMode('bayes');
    c.stage.setBayesParams(0.01, 0.9);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'by1', text: 'Green = True Positive · Red = False Positive', pos: c.V3(-0.28, 0.92, 0), color: '#10b981' },
      { id: 'by2', text: 'PPV (Real if Positive)', pos: c.V3(1.52, 0.92, 0), color: '#ef4444' },
    ]);

    await c.caption('Accuracy sounds reassuring—until you test a rare condition. Watch the red false positives swamp the single emerald true positive in a 100-person screen!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: A cancer biomarker has 95% sensitivity and 90% specificity. You screen a general population where only 1% actually has the cancer. If someone tests positive, what is the chance they truly have cancer?',
      [
        { key: 'LOW', label: 'Under 15% — false positives outnumber true positives almost 10 to 1!', color: '#ef4444' },
        { key: 'HIGH', label: 'About 90–95% because the test is 90–95% accurate', color: '#64748b' },
      ],
      'LOW',
      'Brilliant! Out of 100 people, ~1 is truly sick (green) and ~10 healthy people falsely flag positive (red)—so PPV is only ~9%!',
      'Base-rate neglect strikes again! Even at 90% specificity, 10% of 99 healthy people = ~10 false positives vs. only 1 true positive!',
    );

    await c.experiment({
      title: 'Lift Positive Predictive Value (PPV ≥ 75%)',
      instruction: 'A positive test can still be probably wrong. Can you get the chance it is right up to 75%?',
      requireFailureExploration: true,
      commitLabel: 'Approve Screening Strategy',
      sliders: [
        {
          id: 'prevalence',
          label: 'Prevalence (Prior)',
          min: 0.01,
          max: 0.4,
          step: 0.01,
          value: 0.01,
          unit: '',
          onChange: (v) => c.stage.setBayesParams(v, c.stage.getSpecificity()),
        },
        {
          id: 'specificity',
          label: 'Specificity',
          min: 0.85,
          max: 0.99,
          step: 0.01,
          value: 0.9,
          unit: '',
          onChange: (v) => c.stage.setBayesParams(c.stage.getPrevalence(), v),
        },
      ],
      evaluate: ({ prevalence, specificity }) => {
        c.stage.setBayesParams(prevalence, specificity);
        const ppvPct = Math.round(c.stage.getPPV() * 100);
        if (ppvPct < 75) {
          return {
            status: 'fail',
            zoneId: 'low-ppv',
            headline: `Low PPV (${ppvPct}%) — Too Many Red False Positives`,
            detail: 'Either screen a higher-prevalence risk group or tighten assay specificity toward 0.97–0.99 to reach PPV ≥ 75%!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'high-ppv',
          headline: `Strong Clinical PPV (${ppvPct}% True Positives)!`,
          detail: 'By combining high prior prevalence with strong specificity, a positive test result now genuinely indicates high probability of disease!',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A rare-disease screening test has PPV = 10% in the general public. Doctors order a completely independent confirmatory test on everyone who tested positive.',
      prompt: 'Why does the second test dramatically jump PPV?',
      options: [
        {
          key: 'PRIOR',
          label: 'The first positive result had already raised the starting probability of disease to about 10%',
          color: '#10b981',
        },
        {
          key: 'DOUBLES-SENS',
          label: 'PPV roughly doubles to 18%, because two tests give twice the evidence',
          color: '#64748b',
          whyWrong: 'The second result multiplies the odds again, giving far more than double.',
        },
        {
          key: 'NO-CHANGE',
          label: 'PPV stays about the same, since the second test is no more accurate than the first',
          color: '#ef4444',
          whyWrong: 'The starting probability has changed.',
        },
      ],
      answerKey: 'PRIOR',
      explanation: 'Bayes’ theorem is a relay race: yesterday’s posterior becomes today’s prior—turning a 1% screen into a reliable two-step diagnostic! It started at 1%.',
      closingFact: 'Exact same math explains Ioannidis’s famous insight: testing unlikely hypotheses at p < 0.05 produces high false-discovery rates!',
    });
    c.offerNext('Chapter Complete · Next: Survival & Causal DAGs →');
  },
};

export const HIGH_DIM_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'omics',
    code: '03',
    title: 'Multiple Testing, FDR, PCA & Bayes',
    color: '#8b5cf6',
    episodeIds: ['multiple-testing-wall', 'fdr-volcano-plot', 'pca-cloud-rotation', 'bayes-base-rate'],
  },
];

export const HIGH_DIM_EPISODES: Array<ChapterEpisode<HighDimActors>> = [ep1, ep2, ep3, ep4];

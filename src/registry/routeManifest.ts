/**
 * Dependency-free route manifest shared between Vercel Routing Middleware (`middleware.ts`)
 * and unit tests (`src/__tests__/platform.test.ts`).
 *
 * Keeping this module free of Three.js/DOM imports keeps Edge/Node middleware tiny (<4 KB).
 */
export { APP_VERSION } from './version';

export const STATIC_PAGE_PATHS: readonly string[] = [
  '/',
  '/map',
  '/subjects',
  '/glossary',
  '/learn',
  '/teach',
  '/about',
  '/spark',
  '/debug-ai',
  '/tools',
  '/diagnostic',
  '/docs',
  '/privacy',
  '/contact',
];

export const CHAPTER_EPISODE_MANIFEST: Readonly<Record<string, readonly string[]>> = {
  'central-dogma': ['blueprint', 'transcription', 'splicing', 'codons', 'translation', 'folding'],
  'action-potentials': ['resting-battery', 'threshold-spike', 'repolarization', 'myelin-leap'],
  epigenetics: ['chromatin-switch', 'methylation', 'toggle-switch', 'repressilator'],
  'atp-synthase': ['electron-chain', 'proton-dam', 'rotary-turbine', 'uncouplers-heat'],
  'pcr-amplification': ['denaturation', 'annealing', 'extension', 'amplification'],
  'crispr-cas9': ['pam-scan', 'r-loop', 'cleavage', 'repair'],
  'mrna-vaccines': ['mrna-armor', 'lnp-shell', 'ph-escape', 'immune-memory'],
  'dna-sequencing': ['gel-sieving', 'band-sizing', 'sanger-ddntp', 'next-gen-illumina'],
  'bonding-orbitals': ['valence', 'ionic', 'covalent', 'polarity'],
  'enzyme-catalysis': ['energy-hill', 'induced-fit', 'michaelis', 'inhibition'],
  'orbitals-chirality': ['sigma-bonding', 'pi-overlap', 'enantiomers', 'receptor-lock'],
  'chemical-equilibrium': ['dynamic-rates', 'le-chatelier', 'reaction-quotient', 'haber-bosch'],
  'waves-optics': ['wave-types', 'wave-params', 'superposition', 'refraction'],
  'quantum-duality': ['double-slit', 'which-path', 'wavepacket', 'tunneling'],
  'em-induction': ['flux-loop', 'faraday-coil', 'lenz-law', 'em-wave'],
  'thermodynamics-entropy': ['microstate-entropy', 'pv-heat-engine', 'carnot-limit', 'heat-pump-cop'],
  'vectors-transforms': ['vectors', 'basis', 'matrices', 'determinant'],
  eigenvalues: ['span-lock', 'eigenvalue', 'powers', 'stability'],
  'fourier-transforms': ['winding-machine', 'harmonics', 'spectrum', 'filtering'],
  'calculus-gradient': ['derivative-tangent', 'riemann-integral', 'fundamental-theorem', 'gradient-descent'],
  'sampling-pvalues': ['clt-sampling', 'pvalues-phacking', 'sd-sem-ci', 'power-winners-curse'],
  'linear-models-design': ['linear-model-springs', 'anova-f-ratio', 'pseudoreplication-mixed', 'confounding-simpson'],
  'high-dim-fdr-pca': ['multiple-testing-wall', 'fdr-volcano-plot', 'pca-cloud-rotation', 'bayes-base-rate'],
  'survival-causal-bio': ['kaplan-meier-censoring', 'logistic-glm-curve', 'bootstrap-permutation', 'causal-dags-collider'],
  'ml-leakage-overfitting': ['donor-cell-leakage', 'sequence-homology-leakage', 'p-greater-than-n-overfitting', 'shortcut-batch-artifacts'],
  'ml-metrics-calibration': ['auroc-vs-auprc', 'asymmetric-threshold-cost', 'softmax-calibration-temp', 'label-noise-bayes-ceiling'],
  'bioinformatics-fundamentals': ['sam-flags-mapq', 'hic-pair-filtering', 'seq-tech-depth', 'agp-bed-coordinates'],
};

export const VALID_STATIC_PATHS: ReadonlySet<string> = new Set([
  ...STATIC_PAGE_PATHS,
  ...Object.entries(CHAPTER_EPISODE_MANIFEST).flatMap(([chId, eps]) => [
    `/chapters/${chId}`,
    ...eps.map((epId) => `/chapters/${chId}/${epId}`),
  ]),
]);

export const VALID_API_PATHS: ReadonlySet<string> = new Set([
  '/api/mcp',
  '/api/catalog.json',
  '/api/glossary.json',
  ...Object.keys(CHAPTER_EPISODE_MANIFEST).map((chId) => `/api/chapters/${chId}.json`),
]);

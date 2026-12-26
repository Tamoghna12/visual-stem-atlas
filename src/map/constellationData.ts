import type { SubjectId } from '../chapters/types';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';
import { COURSE_TIERS, MASTERCLASS_COURSES, type CourseTierId } from '../registry/courseTiers';
import { CHAPTER_HOOKS } from '../registry/hooks';
import { CHAPTER_CATALOG, SUBJECT_MAP } from '../registry/subjects';

export interface DisciplinePillar {
  subject: SubjectId;
  order: string;
  name: string;
  color: string;
  x: number;
}

export interface AtlasCluster {
  chapterId: string;
  subject: SubjectId;
  subjectName: string;
  tier: CourseTierId;
  tierBadge: string;
  tierLabel: string;
  title: string;
  hook: string;
  color: string;
  episodeCount: number;
  minutes: number;
  center: [number, number, number];
  ringRadius: number;
}

export interface ConstellationNode {
  id: string; // `${chapterId}/${episodeId}`
  subject: SubjectId;
  chapterId: string;
  tier: CourseTierId;
  episodeId: string;
  episodeIndex: number;
  episodeNumber: number;
  title: string;
  pos: [number, number, number];
}

export interface ConstellationEdge {
  id: string;
  from: string; // nodeId or chapterId
  to: string; // nodeId or chapterId
  fromChapterId: string;
  toChapterId: string;
  kind: 'sequence' | 'bridge';
  title?: string;
  explanation?: string;
}

export const DISCIPLINE_PILLARS: DisciplinePillar[] = [
  { subject: 'maths', order: '01', name: 'Mathematics', color: '#ef4444', x: -7.7 },
  { subject: 'physics', order: '02', name: 'Physics', color: '#6366f1', x: -5.5 },
  { subject: 'chemistry', order: '03', name: 'Chemistry', color: '#f59e0b', x: -3.3 },
  { subject: 'biology', order: '04', name: 'Biology', color: '#14b8a6', x: -1.1 },
  { subject: 'biotech', order: '05', name: 'Biotechnology', color: '#0ea5e9', x: 1.1 },
  { subject: 'bioinformatics', order: '06', name: 'Bioinformatics', color: '#059669', x: 3.3 },
  { subject: 'biostats', order: '07', name: 'Biostatistics', color: '#8b5cf6', x: 5.5 },
  { subject: 'bio-ai', order: '08', name: 'ML & AI for Bio', color: '#ea580c', x: 7.7 },
];

/** Backward-compatible alias for the 8 discipline columns */
export const CONSTELLATION_CLUSTERS = DISCIPLINE_PILLARS;

const PILLAR_X = new Map<SubjectId, number>(DISCIPLINE_PILLARS.map((p) => [p.subject, p.x]));
const TIER_Y: Record<CourseTierId, number> = {
  foundations: -1.45,
  mechanisms: 0.15,
  frontiers: 1.75,
  systems: 3.25,
};
const TIER_Z: Record<CourseTierId, number> = {
  foundations: 0.45,
  mechanisms: -0.25,
  frontiers: 0.35,
  systems: -0.15,
};

function formatEpisodeLabel(episodeId: string, num: number): string {
  const words = episodeId
    .split('-')
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
  return `Ep ${String(num).padStart(2, '0')} · ${words.join(' ')}`;
}

/** Data-driven 27 chapter clusters (8 disciplines × up to 4 tiers) */
export const ATLAS_CLUSTERS: AtlasCluster[] = MASTERCLASS_COURSES.flatMap((mc) => {
  const chId = mc.liveChapterId;
  if (!chId) return [];
  const cat = CHAPTER_CATALOG.find((c) => c.id === chId);
  if (!cat) return [];
  const subj = SUBJECT_MAP[cat.subject];
  const tierMeta = COURSE_TIERS.find((t) => t.id === mc.tier)!;
  const x = PILLAR_X.get(cat.subject) ?? 0;
  const zOffset = (DISCIPLINE_PILLARS.findIndex((p) => p.subject === cat.subject) % 2 === 0 ? 1 : -1) * 0.28;
  return [
    {
      chapterId: cat.id,
      subject: cat.subject,
      subjectName: subj.name,
      tier: mc.tier,
      tierBadge: tierMeta.badge,
      tierLabel: tierMeta.label,
      title: cat.title,
      hook: CHAPTER_HOOKS[cat.id]?.headline ?? mc.hook,
      color: subj.color,
      episodeCount: cat.episodeCount,
      minutes: cat.minutes,
      center: [x, TIER_Y[mc.tier], TIER_Z[mc.tier] + zOffset],
      ringRadius: cat.episodeCount >= 6 ? 1.15 : 0.98,
    },
  ];
});

const CLUSTER_BY_CHAPTER = new Map<string, AtlasCluster>(ATLAS_CLUSTERS.map((c) => [c.chapterId, c]));

/** Data-driven 110 orbital episode stars across all 27 live chapters */
export const CONSTELLATION_NODES: ConstellationNode[] = ATLAS_CLUSTERS.flatMap((cl) => {
  const guide = CHAPTER_GUIDES[cl.chapterId];
  if (!guide) return [];
  const count = guide.episodes.length;
  return guide.episodes.map((ep, idx) => {
    const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
    const r = cl.ringRadius;
    const px = cl.center[0] + Math.cos(angle) * r;
    const py = cl.center[1] + Math.sin(angle) * r * 0.62;
    const pz = cl.center[2] + Math.sin(angle) * 0.42;
    return {
      id: `${cl.chapterId}/${ep.episodeId}`,
      subject: cl.subject,
      chapterId: cl.chapterId,
      tier: cl.tier,
      episodeId: ep.episodeId,
      episodeIndex: idx,
      episodeNumber: idx + 1,
      title: formatEpisodeLabel(ep.episodeId, idx + 1),
      pos: [px, py, pz],
    };
  });
});

export const ATLAS_EPISODE_NODES = CONSTELLATION_NODES;

export function getClusterByChapterId(chapterId: string): AtlasCluster | undefined {
  return CLUSTER_BY_CHAPTER.get(chapterId);
}

export function getNodesForChapter(chapterId: string): ConstellationNode[] {
  return CONSTELLATION_NODES.filter((n) => n.chapterId === chapterId);
}

const SEQUENCE_EDGES: ConstellationEdge[] = ATLAS_CLUSTERS.flatMap((cl) => {
  const nodes = getNodesForChapter(cl.chapterId);
  const edges: ConstellationEdge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `seq-${cl.chapterId}-${i}`,
      from: nodes[i].id,
      to: nodes[i + 1].id,
      fromChapterId: cl.chapterId,
      toChapterId: cl.chapterId,
      kind: 'sequence',
    });
  }
  return edges;
});

/** Curated cross-subject causal bridges linking all 8 disciplines & 4 tiers */
const CAUSAL_BRIDGES: ConstellationEdge[] = [
  {
    id: 'bridge-vec-wave',
    from: 'vectors-transforms/vectors',
    to: 'waves-optics/wave-types',
    fromChapterId: 'vectors-transforms',
    toChapterId: 'waves-optics',
    kind: 'bridge',
    title: 'Components → Oscillation Axes',
    explanation: 'Decomposing displacement into perpendicular and parallel vector components separates transverse light waves from longitudinal sound waves.',
  },
  {
    id: 'bridge-mat-super',
    from: 'vectors-transforms/matrices',
    to: 'waves-optics/superposition',
    fromChapterId: 'vectors-transforms',
    toChapterId: 'waves-optics',
    kind: 'bridge',
    title: 'Linearity → Wave Superposition',
    explanation: 'Because linear systems obey addition, two waves crossing in space simply add together—powering noise cancellation and Fourier analysis.',
  },
  {
    id: 'bridge-eigen-quantum',
    from: 'eigenvalues/span-lock',
    to: 'quantum-duality/wavepacket',
    fromChapterId: 'eigenvalues',
    toChapterId: 'quantum-duality',
    kind: 'bridge',
    title: 'Eigenstates → Quantum Observables',
    explanation: 'Measured energies and momenta in quantum mechanics are eigenvalues of linear operators acting on wavefunctions.',
  },
  {
    id: 'bridge-fourier-em',
    from: 'fourier-transforms/spectrum',
    to: 'em-induction/em-wave',
    fromChapterId: 'fourier-transforms',
    toChapterId: 'em-induction',
    kind: 'bridge',
    title: 'Frequency Prism → EM Spectrum',
    explanation: 'Fourier transforms decompose complex radio, Wi-Fi, and optical electromagnetic waves into pure frequency channels.',
  },
  {
    id: 'bridge-wave-valence',
    from: 'waves-optics/wave-params',
    to: 'bonding-orbitals/valence',
    fromChapterId: 'waves-optics',
    toChapterId: 'bonding-orbitals',
    kind: 'bridge',
    title: 'Standing Waves → Electron Shells',
    explanation: 'Quantum mechanics treats electrons as standing probability waves; higher-energy wave patterns occupy outer valence shells.',
  },
  {
    id: 'bridge-quantum-orbitals',
    from: 'quantum-duality/double-slit',
    to: 'orbitals-chirality/sigma-bonding',
    fromChapterId: 'quantum-duality',
    toChapterId: 'orbitals-chirality',
    kind: 'bridge',
    title: 'Wave Interference → Molecular Orbitals',
    explanation: 'In-phase electron wave interference builds bonding σ clouds, while destructive interference creates antibonding σ* nodal planes.',
  },
  {
    id: 'bridge-atp-neuron',
    from: 'atp-synthase/rotary-turbine',
    to: 'action-potentials/resting-battery',
    fromChapterId: 'atp-synthase',
    toChapterId: 'action-potentials',
    kind: 'bridge',
    title: 'ATP Turbine → Neuron Na⁺/K⁺ Battery',
    explanation: 'Up to 40% of the ATP minted by mitochondrial F₀F₁ rotary motors in your brain goes directly to powering Na⁺/K⁺ pumps that keep neurons ready to fire.',
  },
  {
    id: 'bridge-pcr-seq',
    from: 'pcr-amplification/extension',
    to: 'dna-sequencing/gel-sieving',
    fromChapterId: 'pcr-amplification',
    toChapterId: 'dna-sequencing',
    kind: 'bridge',
    title: 'PCR Amplicons → Gel & Sequencing',
    explanation: 'After PCR amplifies a gene to billions of copies, agarose gel electrophoresis verifies the exact amplicon length and Sanger/Illumina sequencing reads every base.',
  },
  {
    id: 'bridge-enzyme-equil',
    from: 'enzyme-catalysis/energy-hill',
    to: 'chemical-equilibrium/reaction-quotient',
    fromChapterId: 'enzyme-catalysis',
    toChapterId: 'chemical-equilibrium',
    kind: 'bridge',
    title: 'Catalysts → Faster Approach, Same K',
    explanation: 'Lowering the activation energy hill speeds up forward and reverse reactions equally — reaching the Q = K Gibbs free-energy valley faster without changing final equilibrium yield.',
  },
  {
    id: 'bridge-thermo-equil',
    from: 'thermodynamics-entropy/carnot-limit',
    to: 'chemical-equilibrium/reaction-quotient',
    fromChapterId: 'thermodynamics-entropy',
    toChapterId: 'chemical-equilibrium',
    kind: 'bridge',
    title: 'Entropy & ΔG → Chemical Equilibrium',
    explanation: 'Maximizing total entropy (ΔS_universe ≥ 0) is mathematically identical to minimizing Gibbs Free Energy ΔG = ΔH − TΔS until Q = K.',
  },
  {
    id: 'bridge-grad-eigen',
    from: 'calculus-gradient/gradient-descent',
    to: 'eigenvalues/powers',
    fromChapterId: 'calculus-gradient',
    toChapterId: 'eigenvalues',
    kind: 'bridge',
    title: 'Curvature Eigenvalues → AI Stability',
    explanation: 'The largest eigenvalue of a loss surface’s curvature (Hessian) sets the exact speed limit on learning rate α before gradient descent explodes!',
  },
  {
    id: 'bridge-pol-dna',
    from: 'bonding-orbitals/polarity',
    to: 'central-dogma/blueprint',
    fromChapterId: 'bonding-orbitals',
    toChapterId: 'central-dogma',
    kind: 'bridge',
    title: 'Hydrogen Bonds → Unzippable Helix',
    explanation: 'Weak δ⁺/δ⁻ hydrogen bonds link A–T and C–G across the helix—strong enough to stay zipped, weak enough for cells to read.',
  },
  {
    id: 'bridge-enzyme-neuron',
    from: 'enzyme-catalysis/induced-fit',
    to: 'action-potentials/resting-battery',
    fromChapterId: 'enzyme-catalysis',
    toChapterId: 'action-potentials',
    kind: 'bridge',
    title: 'ATPase Catalysis → −70 mV Battery',
    explanation: 'Conformation-shifting ATPase enzymes pump 3 Na⁺ out and 2 K⁺ in to charge every resting neuron membrane.',
  },
  {
    id: 'bridge-dna-pcr',
    from: 'central-dogma/blueprint',
    to: 'pcr-amplification/denaturation',
    fromChapterId: 'central-dogma',
    toChapterId: 'pcr-amplification',
    kind: 'bridge',
    title: 'H-Bond Strength → 95°C Melting',
    explanation: 'PCR replaces cellular helicase with pure heat: 95°C snaps weak hydrogen bonds while covalent rails survive intact.',
  },
  {
    id: 'bridge-dna-crispr',
    from: 'central-dogma/transcription',
    to: 'crispr-cas9/r-loop',
    fromChapterId: 'central-dogma',
    toChapterId: 'crispr-cas9',
    kind: 'bridge',
    title: 'Base Pairing → Programmable Cas9',
    explanation: 'CRISPR redirects the same Cas9 enzyme to any genomic address using a 20-nucleotide guide RNA pairing inside an R-loop bubble.',
  },
  {
    id: 'bridge-epi-mrna',
    from: 'epigenetics/chromatin-switch',
    to: 'mrna-vaccines/mrna-armor',
    fromChapterId: 'epigenetics',
    toChapterId: 'mrna-vaccines',
    kind: 'bridge',
    title: 'Transient Messages → Safe Delivery',
    explanation: 'Delivering modified mRNA directly to cytoplasm bypasses nuclear chromatin completely, producing temporary antigens without altering DNA.',
  },
  {
    id: 'bridge-pcr-power',
    from: 'pcr-amplification/amplification',
    to: 'sampling-pvalues/power-winners-curse',
    fromChapterId: 'pcr-amplification',
    toChapterId: 'sampling-pvalues',
    kind: 'bridge',
    title: 'Assay Noise → Statistical Power',
    explanation: 'Even exponential PCR amplification cannot rescue an underpowered n = 4 study; biological variance sets the sample size needed to hit ≥80% power.',
  },
  {
    id: 'bridge-seq-clt',
    from: 'dna-sequencing/next-gen-illumina',
    to: 'sampling-pvalues/clt-sampling',
    fromChapterId: 'dna-sequencing',
    toChapterId: 'sampling-pvalues',
    kind: 'bridge',
    title: 'Read Counts → Sampling Uncertainty',
    explanation: 'Sequencing millions of skewed transcripts still produces sample means governed by SE = σ/√n across true biological replicates.',
  },
  {
    id: 'bridge-matrices-ols',
    from: 'vectors-transforms/matrices',
    to: 'linear-models-design/linear-model-springs',
    fromChapterId: 'vectors-transforms',
    toChapterId: 'linear-models-design',
    kind: 'bridge',
    title: 'Design Matrix X → Linear Regression',
    explanation: 'Ordinary least-squares regression projects observed outcomes orthogonally onto the column space of the design matrix X (y = Xβ + ε).',
  },
  {
    id: 'bridge-neurons-mixed',
    from: 'action-potentials/threshold-spike',
    to: 'linear-models-design/pseudoreplication-mixed',
    fromChapterId: 'action-potentials',
    toChapterId: 'linear-models-design',
    kind: 'bridge',
    title: 'Nested Neurons → Mixed-Effects Inference',
    explanation: 'Recording dozens of spikes or neurons per animal requires random intercepts per mouse so cell-level clustering does not inflate false positives.',
  },
  {
    id: 'bridge-eigen-pca',
    from: 'eigenvalues/span-lock',
    to: 'high-dim-fdr-pca/pca-cloud-rotation',
    fromChapterId: 'eigenvalues',
    toChapterId: 'high-dim-fdr-pca',
    kind: 'bridge',
    title: 'Eigenvectors → Principal Components',
    explanation: 'PCA’s PC1 and PC2 axes are literally the top eigenvectors of the Z-scored covariance matrix, capturing maximal biological variance.',
  },
  {
    id: 'bridge-grad-logit',
    from: 'calculus-gradient/gradient-descent',
    to: 'survival-causal-bio/logistic-glm-curve',
    fromChapterId: 'calculus-gradient',
    toChapterId: 'survival-causal-bio',
    kind: 'bridge',
    title: 'Gradient Descent → Logistic GLM Fitting',
    explanation: 'Maximum-likelihood logistic regression optimizes log-odds weights (β₀, β₁) by stepping downhill on negative log-likelihood via gradient updates.',
  },
  {
    id: 'bridge-mixed-donor-leak',
    from: 'linear-models-design/pseudoreplication-mixed',
    to: 'ml-leakage-overfitting/donor-cell-leakage',
    fromChapterId: 'linear-models-design',
    toChapterId: 'ml-leakage-overfitting',
    kind: 'bridge',
    title: 'Pseudoreplication → Biological Data Leakage',
    explanation: 'Treating nested cells from the same mouse as independent inflates p-values in statistics—and creates fake 98% accuracy when splitting cells randomly in ML.',
  },
  {
    id: 'bridge-simpson-shortcut',
    from: 'linear-models-design/confounding-simpson',
    to: 'ml-leakage-overfitting/shortcut-batch-artifacts',
    fromChapterId: 'linear-models-design',
    toChapterId: 'ml-leakage-overfitting',
    kind: 'bridge',
    title: 'Confounding → Shortcut Learning',
    explanation: 'When batch or hospital site correlates with disease label, linear regression suffers Simpson’s Paradox while deep neural networks latch onto scanner shortcuts.',
  },
  {
    id: 'bridge-bayes-auprc',
    from: 'high-dim-fdr-pca/bayes-base-rate',
    to: 'ml-metrics-calibration/auroc-vs-auprc',
    fromChapterId: 'high-dim-fdr-pca',
    toChapterId: 'ml-metrics-calibration',
    kind: 'bridge',
    title: 'Base-Rate Fallacy → Rare-Event AUPRC',
    explanation: 'Just as rare disease prevalence crushes PPV in Bayes’ rule, rare-variant imbalance causes AUPRC to collapse even when AUROC stays frozen near 0.96.',
  },
  {
    id: 'bridge-logit-calib',
    from: 'survival-causal-bio/logistic-glm-curve',
    to: 'ml-metrics-calibration/softmax-calibration-temp',
    fromChapterId: 'survival-causal-bio',
    toChapterId: 'ml-metrics-calibration',
    kind: 'bridge',
    title: 'Logistic Log-Odds → Softmax Calibration',
    explanation: 'Temperature scaling divides neural logits by T inside the same sigmoid/softmax link so predicted probabilities match true empirical hit rates.',
  },
  {
    id: 'bridge-illumina-sam',
    from: 'dna-sequencing/next-gen-illumina',
    to: 'bioinformatics-fundamentals/sam-flags-mapq',
    fromChapterId: 'dna-sequencing',
    toChapterId: 'bioinformatics-fundamentals',
    kind: 'bridge',
    title: 'Sequencing Reads → SAM/BAM Alignment Hygiene',
    explanation: 'Billions of Illumina and HiFi reads become useful only after mapping, checking bitwise flags, removing secondary alignments, and filtering MAPQ.',
  },
  {
    id: 'bridge-hifi-fdr',
    from: 'bioinformatics-fundamentals/seq-tech-depth',
    to: 'high-dim-fdr-pca/fdr-volcano-plot',
    fromChapterId: 'bioinformatics-fundamentals',
    toChapterId: 'high-dim-fdr-pca',
    kind: 'bridge',
    title: 'Clean Depth & Counts → High-Dim FDR Discovery',
    explanation: 'Accurate read depth and coordinate mapping feed directly into gene-count matrices where Benjamini–Hochberg FDR separates real signals from 20,000-test noise.',
  },
];

export const CONSTELLATION_EDGES: ConstellationEdge[] = [...SEQUENCE_EDGES, ...CAUSAL_BRIDGES];
export const ATLAS_CAUSAL_BRIDGES = CAUSAL_BRIDGES;

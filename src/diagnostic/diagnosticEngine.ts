import { balanceAnswerPositions } from '../core/shuffle';
import type { SubjectId } from '../chapters/types';
import type { CalculatorId } from '../calculators/statsEngine';
import { SUBJECTS, SUBJECT_MAP } from '../registry/subjects';

export type DiagnosticTrackId = 'full-stem' | 'phd-bio-ai' | SubjectId;
export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface DiagnosticOption {
  key: string;
  label: string;
  whyWrong?: string;
}

export interface DiagnosticItem {
  id: string;
  subject: SubjectId;
  tier: 1 | 2 | 3 | 4;
  difficulty: number;
  chapterId: string;
  episodeIndex: number;
  episodeId: string;
  conceptTag: string;
  misconceptionTag: string;
  relatedCalculatorId?: CalculatorId;
  prompt: string;
  equation?: string;
  options: DiagnosticOption[];
  answerKey: string;
  explanation: string;
}

export interface DiagnosticAnswer {
  itemId: string;
  chosenKey: string;
  confidence: ConfidenceLevel;
  correct: boolean;
  elapsedSec?: number;
}

export interface DiagnosticState {
  track: DiagnosticTrackId;
  maxQuestions: number;
  thetaBySubject: Partial<Record<SubjectId, number>>;
  globalTheta: number;
  answers: DiagnosticAnswer[];
}

export interface DiagnosticTrackMeta {
  id: DiagnosticTrackId;
  title: string;
  subtitle: string;
  subjects: SubjectId[];
  maxQuestions: number;
  estimatedMinutes: number;
}

export interface PrescriptionItem {
  priority: number;
  subject: SubjectId;
  chapterId: string;
  episodeIndex: number;
  episodeId: string;
  conceptTag: string;
  reason: string;
  overconfidentBlindspot: boolean;
  sandboxGoal: string;
  relatedCalculatorId?: CalculatorId;
}

export interface DiagnosticSubjectScore {
  subject: SubjectId;
  subjectName: string;
  color: string;
  answered: number;
  correct: number;
  scorePct: number;
  estimatedTier: number;
}

export interface DiagnosticReport {
  track: DiagnosticTrackId;
  generatedAt: string;
  totalAnswered: number;
  totalCorrect: number;
  accuracyPct: number;
  calibrationScore: number;
  blindspotsCount: number;
  subjectScores: DiagnosticSubjectScore[];
  prescriptions: PrescriptionItem[];
  markdownPlan: string;
  shareToken: string;
}

const DEFAULT_ORIGIN = 'https://visual-stem-atlas.vercel.app';

export const DIAGNOSTIC_TRACKS: DiagnosticTrackMeta[] = [
  {
    id: 'full-stem',
    title: 'Full STEM & Bio-AI',
    subtitle: 'Adaptive check across all 8 disciplines — maps your starting tier from first principles.',
    subjects: ['maths', 'physics', 'chemistry', 'biology', 'biotech', 'bioinformatics', 'biostats', 'bio-ai'],
    maxQuestions: 10,
    estimatedMinutes: 5,
  },
  {
    id: 'phd-bio-ai',
    title: 'Life Sciences PhD & Bio-AI Readiness',
    subtitle: 'Zeroes in on p-values, FDR, censoring, donor leakage, rare-event metrics, sequencing QC, and core biotech.',
    subjects: ['biostats', 'bio-ai', 'bioinformatics', 'biology', 'biotech'],
    maxQuestions: 8,
    estimatedMinutes: 4,
  },
  ...SUBJECTS.map((s) => ({
    id: s.id as DiagnosticTrackId,
    title: `${s.name} Quick-Check`,
    subtitle: s.tagline,
    subjects: [s.id],
    maxQuestions: 4,
    estimatedMinutes: 2,
  })),
];

const AUTHORED_ITEMS: DiagnosticItem[] = [
  // ---- MATHEMATICS (4) ----
  {
    id: 'diag-math-1',
    subject: 'maths',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'vectors-transforms',
    episodeIndex: 3,
    episodeId: 'determinant',
    conceptTag: 'Determinant & Area Scaling',
    misconceptionTag: 'Determinant is matrix sum',
    prompt: 'A 2×2 matrix transforms the unit square into a flat line segment. What is its determinant?',
    equation: 'det(A) = ad − bc',
    options: [
      { key: 'A', label: '0 — the 2D area collapsed into a 1D line, so the transform is not invertible.' },
      { key: 'B', label: '1 — the length of the line segment is unchanged.', whyWrong: 'Determinant measures signed AREA scaling, not length.' },
      { key: 'C', label: '−1 — flattening reflects the square across the origin.', whyWrong: 'A negative determinant flips orientation while keeping nonzero area.' },
    ],
    answerKey: 'A',
    explanation: 'The determinant measures the signed area factor of a linear map. When space squishes onto a line, area becomes 0 and information is permanently lost.',
  },
  {
    id: 'diag-math-2',
    subject: 'maths',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'eigenvalues',
    episodeIndex: 1,
    episodeId: 'eigenvalue',
    conceptTag: 'Eigenvalue Stretch Factor',
    misconceptionTag: 'Eigenvectors always rotate',
    prompt: 'When a linear transformation A acts on an eigenvector v with eigenvalue λ = 3, what happens to v?',
    equation: 'A v = λ v',
    options: [
      { key: 'A', label: 'It stays on the exact same line (span) and stretches to 3× its length.' },
      { key: 'B', label: 'It rotates 90° counterclockwise and scales by 3×.', whyWrong: 'Eigenvectors remain strictly on their own span line (or reverse if λ < 0).' },
      { key: 'C', label: 'It becomes a zero vector because λ > 1.', whyWrong: 'Only λ = 0 sends a nonzero eigenvector to zero.' },
    ],
    answerKey: 'A',
    explanation: 'Eigenvectors mark invariant directions under a matrix transformation; the eigenvalue λ tells you the pure stretch (or flip) factor along that line.',
  },
  {
    id: 'diag-math-3',
    subject: 'maths',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'fourier-transforms',
    episodeIndex: 2,
    episodeId: 'spectrum',
    conceptTag: 'Frequency Spectrum Peaks',
    misconceptionTag: 'Higher amplitude means higher frequency',
    prompt: 'In a Fourier spectrum of a noisy signal, what does a sharp tall spike at 5 Hz represent?',
    equation: 'X(f) = ∫ x(t) e^(−i 2π f t) dt',
    options: [
      { key: 'A', label: 'A strong repeating oscillation completing 5 cycles every second inside the signal.' },
      { key: 'B', label: 'The signal lasted for exactly 5 seconds total.', whyWrong: 'Frequency (Hz) is cycles per second, not total recording duration.' },
      { key: 'C', label: 'Noise concentrated exclusively at time t = 5 s.', whyWrong: 'A pure Fourier transform trades time location for frequency content.' },
    ],
    answerKey: 'A',
    explanation: 'The height of the Fourier spectrum at frequency f quantifies how strongly a sinusoid oscillating at f cycles/sec aligns with your original signal.',
  },
  {
    id: 'diag-math-4',
    subject: 'maths',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'calculus-gradient',
    episodeIndex: 3,
    episodeId: 'gradient-descent',
    conceptTag: 'Gradient Descent Overshoot',
    misconceptionTag: 'Larger learning rate always converges faster',
    prompt: 'During gradient descent on a convex bowl, your training loss bounces wildly upward instead of settling at the minimum. What is the most direct cause?',
    equation: 'θ_(t+1) = θ_t − α ∇L(θ_t)',
    options: [
      { key: 'A', label: 'The learning rate α is too large, causing each step to jump past the valley up the opposite wall.' },
      { key: 'B', label: 'The negative sign is missing from the gradient update rule.', whyWrong: 'Even with the right sign (−∇L), an oversized step α creates diverging oscillations.' },
      { key: 'C', label: 'The loss function must have zero curvature everywhere.', whyWrong: 'High curvature makes overshoot worse; zero curvature yields no gradient at all.' },
    ],
    answerKey: 'A',
    explanation: 'In a steep bowl, multiplying the gradient by an overly large learning rate α overshoots the minimum to a higher wall on the other side, causing oscillation or divergence.',
  },

  // ---- PHYSICS (4) ----
  {
    id: 'diag-phys-1',
    subject: 'physics',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'waves-optics',
    episodeIndex: 2,
    episodeId: 'superposition',
    conceptTag: 'Destructive Interference',
    misconceptionTag: 'Cancelled waves destroy energy permanently',
    prompt: 'Two identical sound waves meet 180° out of phase at a point, producing complete silence there. What happens to the waves afterward?',
    equation: 'y_total = y₁ + y₂   (Δφ = π ⇒ y_total = 0)',
    options: [
      { key: 'A', label: 'They pass right through each other unchanged; energy is redistributed to constructive regions.' },
      { key: 'B', label: 'They annihilate permanently and convert entirely into rest mass.', whyWrong: 'Linear waves obey superposition and continue traveling unaffected.' },
      { key: 'C', label: 'They bounce backward like colliding billiard balls.', whyWrong: 'Waves superpose rather than rebounding elastically off each other.' },
    ],
    answerKey: 'A',
    explanation: 'Interference is a local sum of amplitudes. Energy is never destroyed — it shifts from dark/quiet nodes into bright/loud antinodes, and each wave keeps propagating.',
  },
  {
    id: 'diag-phys-2',
    subject: 'physics',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'em-induction',
    episodeIndex: 2,
    episodeId: 'lenz-law',
    conceptTag: 'Lenz’s Law Opposition',
    misconceptionTag: 'Induced current copies the magnet’s field',
    prompt: 'You push the North pole of a bar magnet rapidly toward a closed copper loop. Which way does the loop’s induced magnetic field point?',
    equation: 'ε = −N · dΦ_B / dt',
    options: [
      { key: 'A', label: 'Back toward the approaching North pole, opposing the increase in magnetic flux.' },
      { key: 'B', label: 'Away from the magnet, pulling the magnet faster into the loop.', whyWrong: 'That would violate energy conservation by creating runaway kinetic energy for free.' },
      { key: 'C', label: 'Zero — copper is non-magnetic so it cannot carry an induced current.', whyWrong: 'Induction depends on electrical conductivity (moving charges), not ferromagnetism.' },
    ],
    answerKey: 'A',
    explanation: 'The minus sign in Faraday–Lenz law enforces conservation of energy: induced currents always generate a field that opposes the change in flux through the loop.',
  },
  {
    id: 'diag-phys-3',
    subject: 'physics',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'quantum-duality',
    episodeIndex: 1,
    episodeId: 'which-path',
    conceptTag: 'Which-Path Complementarity',
    misconceptionTag: 'Detectors physically block electrons',
    prompt: 'In a double-slit electron experiment, placing a reliable detector to record which slit each electron passes through causes what pattern on the screen?',
    equation: 'P(x) = |ψ₁|² + |ψ₂|²   (coherence lost)',
    options: [
      { key: 'A', label: 'The interference fringes vanish and collapse into a classical two-band sum.' },
      { key: 'B', label: 'The interference fringes become twice as sharp and bright.', whyWrong: 'Which-path information destroys phase coherence between the two alternatives.' },
      { key: 'C', label: 'All electrons stop reaching the screen entirely.', whyWrong: 'They still arrive as localized hits — just without interference bands.' },
    ],
    answerKey: 'A',
    explanation: 'Extracting which-path information entangles the electron with the detector, removing the cross-interference term and leaving a simple sum of two slit intensities.',
  },
  {
    id: 'diag-phys-4',
    subject: 'physics',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'thermodynamics-entropy',
    episodeIndex: 2,
    episodeId: 'carnot-limit',
    conceptTag: 'Carnot Efficiency Ceiling',
    misconceptionTag: 'Using Celsius in efficiency formulas',
    prompt: 'An ideal heat engine runs between a hot reservoir at 600 K and a cold sink at 300 K. What is the maximum possible thermal efficiency?',
    equation: 'η_max = 1 − T_cold / T_hot',
    options: [
      { key: 'A', label: '50% — even with zero friction, half the heat must be rejected to keep entropy non-decreasing.' },
      { key: 'B', label: '100% — a frictionless reversible engine converts all heat into work.', whyWrong: '100% efficiency would violate the Second Law unless T_cold = 0 K.' },
      { key: 'C', label: '33% — efficiency equals T_cold / (T_hot + T_cold).', whyWrong: 'The Carnot ceiling is 1 − T_cold/T_hot = 1 − 300/600 = 0.50.' },
    ],
    answerKey: 'A',
    explanation: 'The Carnot limit is set by absolute Kelvin temperatures, not mechanical friction. Dumping heat to T_cold is thermodynamically required to reset the cycle.',
  },

  // ---- CHEMISTRY (4) ----
  {
    id: 'diag-chem-1',
    subject: 'chemistry',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'bonding-orbitals',
    episodeIndex: 3,
    episodeId: 'polarity',
    conceptTag: 'Molecular Geometry & Polarity',
    misconceptionTag: 'Polar bonds always mean polar molecule',
    prompt: 'Both CO₂ and H₂O contain strongly polar covalent bonds, yet CO₂ is nonpolar while H₂O is strongly polar. Why?',
    equation: 'μ_net = Σ μ_bond   (vector sum)',
    options: [
      { key: 'A', label: 'CO₂ is linear so its two opposite bond dipoles cancel out; H₂O is bent so they add.' },
      { key: 'B', label: 'Carbon has higher electronegativity than oxygen.', whyWrong: 'Oxygen (3.44) is much more electronegative than carbon (2.55).' },
      { key: 'C', label: 'H₂O forms ionic bonds while CO₂ forms metallic bonds.', whyWrong: 'Both molecules contain polar covalent bonds.' },
    ],
    answerKey: 'A',
    explanation: 'Molecular polarity is the 3D vector sum of individual bond dipoles. Symmetry cancels opposite dipoles in linear CO₂, whereas bent H₂O keeps a large net dipole.',
  },
  {
    id: 'diag-chem-2',
    subject: 'chemistry',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'enzyme-catalysis',
    episodeIndex: 0,
    episodeId: 'energy-hill',
    conceptTag: 'Catalyst Kinetics vs Thermodynamics',
    misconceptionTag: 'Enzymes shift equilibrium yield',
    prompt: 'Adding 5× more enzyme catalyst to a reversible reaction that currently stops at 60% product will cause what final equilibrium yield?',
    equation: 'k = A·e^(−Eₐ/RT)   ·   ΔG_rxn unchanged',
    options: [
      { key: 'A', label: 'Still 60% — enzymes lower activation energy Eₐ to reach equilibrium faster without changing K_eq.' },
      { key: 'B', label: 'About 95% — extra enzyme pulls the reaction downhill.', whyWrong: 'Catalysts never alter ΔG or equilibrium constants.' },
      { key: 'C', label: 'Lower than 60% because enzyme binds all substrate permanently.', whyWrong: 'Enzymes release product and regenerate intact after each cycle.' },
    ],
    answerKey: 'A',
    explanation: 'Catalysts speed up both forward and reverse directions by the exact same factor. They lower the mountain pass height (Eₐ), never the valley elevations (ΔG).',
  },
  {
    id: 'diag-chem-3',
    subject: 'chemistry',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'orbitals-chirality',
    episodeIndex: 2,
    episodeId: 'enantiomers',
    conceptTag: 'Chirality & Enantiomers',
    misconceptionTag: 'Same formula implies identical biology',
    prompt: 'Two drug enantiomers have identical molecular formula, boiling point, and solubility in water — yet one heals and the other causes toxicity. Why?',
    equation: 'Non-superimposable mirror images (R vs S)',
    options: [
      { key: 'A', label: 'Target proteins are chiral 3D pockets, so mirror-image molecules make completely different contacts.' },
      { key: 'B', label: 'Enantiomers have different numbers of covalent bonds.', whyWrong: 'Enantiomers share identical atom connectivity and bond counts.' },
      { key: 'C', label: 'One enantiomer is always radioactive inside the body.', whyWrong: 'Chirality is purely geometric handedness, unrelated to nuclear decay.' },
    ],
    answerKey: 'A',
    explanation: 'Just like a left glove fails to fit a right hand, chiral protein receptors distinguish R and S mirror images because their active sites are asymmetric 3D environments.',
  },
  {
    id: 'diag-chem-4',
    subject: 'chemistry',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'chemical-equilibrium',
    episodeIndex: 3,
    episodeId: 'haber-bosch',
    conceptTag: 'Exothermic Equilibrium Trade-off',
    misconceptionTag: 'Hotter always gives more yield',
    prompt: 'Ammonia synthesis N₂ + 3H₂ ⇄ 2NH₃ is exothermic (ΔH = −92 kJ/mol). Raising reactor temperature from 450°C to 700°C causes:',
    equation: 'N₂ + 3H₂ ⇄ 2NH₃ + heat   (ΔH < 0)',
    options: [
      { key: 'A', label: 'Faster initial collision rate, but LOWER final ammonia equilibrium yield.' },
      { key: 'B', label: 'Both faster rate AND higher equilibrium ammonia yield.', whyWrong: 'Adding heat to an exothermic reaction drives equilibrium backward toward reactants.' },
      { key: 'C', label: 'Slower collision rate and higher equilibrium yield.', whyWrong: 'Higher temperature always increases kinetic rate while shifting exothermic K backward.' },
    ],
    answerKey: 'A',
    explanation: 'Industrial chemistry compromises around ~450°C with an iron catalyst and high pressure: hot enough for reasonable kinetics, cool enough to avoid crushing K_eq.',
  },

  // ---- BIOLOGY (4) ----
  {
    id: 'diag-bio-1',
    subject: 'biology',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'central-dogma',
    episodeIndex: 1,
    episodeId: 'transcription',
    conceptTag: 'Base Pairing in Transcription',
    misconceptionTag: 'Using T instead of U in mRNA',
    prompt: 'RNA polymerase reads a DNA template strand sequence 3′-TAC-GGA-5′. What mRNA sequence is synthesized?',
    equation: 'DNA template (3′→5′) → mRNA (5′→3′)',
    options: [
      { key: 'A', label: '5′-AUG-CCU-3′' },
      { key: 'B', label: '5′-ATG-CCT-3′', whyWrong: 'RNA uses uracil (U) rather than thymine (T).' },
      { key: 'C', label: '5′-UAC-GGA-3′', whyWrong: 'That copies the template letters instead of base-pairing complementarily.' },
    ],
    answerKey: 'A',
    explanation: 'RNA polymerase builds mRNA antiparallel (5′→3′), pairing A→U, T→A, C→G, and G→C, producing the start codon AUG followed by CCU.',
  },
  {
    id: 'diag-bio-2',
    subject: 'biology',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'action-potentials',
    episodeIndex: 1,
    episodeId: 'threshold-spike',
    conceptTag: 'All-or-None Threshold Spike',
    misconceptionTag: 'Stronger stimulus means taller spike',
    prompt: 'Once a neuron crosses its −55 mV threshold, how does it encode a MUCH stronger sensory stimulus?',
    equation: 'Na⁺ influx → +35 mV spike (fixed amplitude)',
    options: [
      { key: 'A', label: 'It fires identical-height action potentials at a HIGHER frequency (rate coding).' },
      { key: 'B', label: 'Each spike shoots up to +150 mV instead of +35 mV.', whyWrong: 'Action potential peak is bounded by E_Na (~+55 to +65 mV) and cut short near +35 mV by Na⁺ inactivation and K⁺ efflux.' },
      { key: 'C', label: 'The spike travels backward toward the dendrites.', whyWrong: 'Refractory Na⁺ channels enforce one-way propagation down the axon.' },
    ],
    answerKey: 'A',
    explanation: 'Voltage-gated Na⁺ channels trigger an all-or-none spike with constant amplitude. Stimulus intensity is encoded by how frequently spikes fire per second.',
  },
  {
    id: 'diag-bio-3',
    subject: 'biology',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'epigenetics',
    episodeIndex: 2,
    episodeId: 'toggle-switch',
    conceptTag: 'Bistable Cellular Memory',
    misconceptionTag: 'Memory requires permanent DNA mutation',
    prompt: 'How does a mutual-repression genetic toggle switch maintain two distinct cell fates long after a brief trigger signal disappears?',
    equation: 'dx/dt = α₁/(1 + yⁿ) − x   (bistability)',
    options: [
      { key: 'A', label: 'Positive feedback via double-negative repression locks the system into either high-X or high-Y stable attractors.' },
      { key: 'B', label: 'The cell permanently deletes the opposing gene from the genome.', whyWrong: 'Both genes remain intact; expression state is stored dynamically.' },
      { key: 'C', label: 'mRNA molecules never degrade inside living cells.', whyWrong: 'Cellular mRNA turns over rapidly; bistable feedback continuously refreshes the state.' },
    ],
    answerKey: 'A',
    explanation: 'When X represses Y and Y represses X cooperatively (Hill n > 1), a brief push flips the system into a self-reinforcing stable attractor.',
  },
  {
    id: 'diag-bio-4',
    subject: 'biology',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'atp-synthase',
    episodeIndex: 3,
    episodeId: 'uncouplers-heat',
    conceptTag: 'Proton Uncoupling & Thermogenesis',
    misconceptionTag: 'Uncouplers stop oxygen consumption',
    prompt: 'What happens in mitochondria when an uncoupler protein (like UCP1 in brown fat) lets protons leak straight across the inner membrane?',
    equation: 'ΔμH⁺ dissipated as heat (ATP drops, O₂ rises)',
    options: [
      { key: 'A', label: 'ATP synthesis drops sharply, while electron transport & O₂ consumption surge — releasing energy as heat.' },
      { key: 'B', label: 'Both ATP synthesis and O₂ consumption immediately drop to zero.', whyWrong: 'Without proton back-pressure, the electron transport chain actually speeds up.' },
      { key: 'C', label: 'ATP synthase reverses to pump oxygen into the nucleus.', whyWrong: 'O₂ is consumed at Complex IV to make water, not pumped into the nucleus.' },
    ],
    answerKey: 'A',
    explanation: 'Uncouplers short-circuit the proton dam. Removing the gradient removes resistance against the electron transport chain, burning fuel furiously straight into heat.',
  },

  // ---- BIOTECH (4) ----
  {
    id: 'diag-biotech-1',
    subject: 'biotech',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'pcr-amplification',
    episodeIndex: 3,
    episodeId: 'amplification',
    conceptTag: 'Exponential PCR Amplification',
    misconceptionTag: 'PCR grows linearly per cycle',
    prompt: 'Starting from 1 target DNA duplex at 100% PCR efficiency, roughly how many copies exist after 20 thermal cycles?',
    equation: 'N = N₀ · (1 + E)^n   (E = 1)',
    options: [
      { key: 'A', label: 'About 1 million (2²⁰ ≈ 1.05 × 10⁶).' },
      { key: 'B', label: 'About 40 copies (2 × 20).', whyWrong: 'Each cycle doubles the ENTIRE current pool, not just the original template.' },
      { key: 'C', label: 'About 400 copies (20²).', whyWrong: 'Growth is exponential (2ⁿ), not quadratic (n²).' },
    ],
    answerKey: 'A',
    explanation: 'Every PCR cycle doubles all existing target copies: 2¹⁰ ≈ 1,024, 2²⁰ ≈ 1,048,576, and 2³⁰ ≈ 1.07 billion copies.',
  },
  {
    id: 'diag-biotech-2',
    subject: 'biotech',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'crispr-cas9',
    episodeIndex: 0,
    episodeId: 'pam-scan',
    conceptTag: 'CRISPR PAM Recognition',
    misconceptionTag: 'Cas9 scans every base pair with gRNA first',
    prompt: 'How does SpCas9 locate a 20-nt target inside 3 billion base pairs without wasting time unzipping every site in the genome?',
    equation: '5′-NGG-3′ PAM check → R-loop unwinding',
    options: [
      { key: 'A', label: 'It first collides rapidly checking for the short NGG PAM motif, only unwinding DNA when PAM is present.' },
      { key: 'B', label: 'It fully melts the entire chromosome before guide RNA pairing begins.', whyWrong: 'Melting billions of base pairs would be impossibly slow.' },
      { key: 'C', label: 'Guide RNA covalently binds directly to ribosomes first.', whyWrong: 'Cas9–gRNA searches genomic double-stranded DNA in the nucleus.' },
    ],
    answerKey: 'A',
    explanation: 'PAM recognition acts as a fast molecular pre-filter so Cas9 rejects >90% of genomic sites in milliseconds before testing guide RNA complementarity.',
  },
  {
    id: 'diag-biotech-3',
    subject: 'biotech',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'mrna-vaccines',
    episodeIndex: 2,
    episodeId: 'ph-escape',
    conceptTag: 'Ionizable LNP Endosomal Escape',
    misconceptionTag: 'Permanently charged lipids are safest',
    prompt: 'Why do mRNA vaccines use ionizable lipids that stay nearly neutral in blood (pH 7.4) but turn positively charged inside endosomes (pH ~5.5)?',
    equation: 'pKₐ ≈ 6.4 ⇒ neutral at 7.4, cationic at 5.5',
    options: [
      { key: 'A', label: 'Neutrality cuts bloodstream toxicity, while endosomal protonation fuses membranes to release mRNA into the cytosol.' },
      { key: 'B', label: 'So the mRNA is destroyed by lysosomal acid before translation.', whyWrong: 'Escape exists specifically to rescue mRNA from lysosomal destruction.' },
      { key: 'C', label: 'To permanently insert the lipid into nuclear DNA.', whyWrong: 'mRNA stays in the cytosol and does not integrate into genomic DNA.' },
    ],
    answerKey: 'A',
    explanation: 'Designing lipid pKₐ around 6.4 gives safe stealth circulation at blood pH while triggering electrostatic membrane disruption inside acidic endosomes.',
  },
  {
    id: 'diag-biotech-4',
    subject: 'biotech',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'dna-sequencing',
    episodeIndex: 2,
    episodeId: 'sanger-ddntp',
    conceptTag: 'Sanger ddNTP Chain Termination',
    misconceptionTag: 'ddNTPs speed up polymerase extension',
    prompt: 'In Sanger sequencing, why does a fluorescent dideoxynucleotide (ddNTP) halt DNA synthesis at that exact base position?',
    equation: 'Missing 3′-OH ⇒ no phosphodiester bond',
    options: [
      { key: 'A', label: 'It lacks a 3′-OH group, preventing DNA polymerase from attaching the next incoming nucleotide.' },
      { key: 'B', label: 'It covalently glues the template strand to the gel capillary wall.', whyWrong: 'Termination is purely chemical — no 3′-OH nucleophile remains for chain elongation.' },
      { key: 'C', label: 'It destroys the polymerase enzyme on contact.', whyWrong: 'Polymerase simply cannot extend past a 3′-H terminus.' },
    ],
    answerKey: 'A',
    explanation: 'Spiking a small fraction of 3′-OH-lacking ddNTPs generates a nested ladder of fragments ending at every single base position, readable by size and color.',
  },

  // ---- BIOSTATISTICS (4) ----
  {
    id: 'diag-stat-1',
    subject: 'biostats',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'sampling-pvalues',
    episodeIndex: 3,
    episodeId: 'power-winners-curse',
    conceptTag: 'Statistical Power & Winner’s Curse',
    misconceptionTag: 'Underpowered p < 0.05 means huge true effect',
    relatedCalculatorId: 'power',
    prompt: 'A lab runs an underpowered mouse study (power = 20%) and celebrates a "statistically significant" hit at p = 0.03. What is most likely true about the reported effect size?',
    equation: 'E[|d̂| | p < 0.05, low power] >> |d_true|',
    options: [
      { key: 'A', label: 'It is severely inflated (Winner’s Curse) — only noisy lucky runs clear the p < 0.05 hurdle.' },
      { key: 'B', label: 'It is guaranteed to underestimate the true effect by at least 50%.', whyWrong: 'Conditioning on significance creates upward exaggeration bias.' },
      { key: 'C', label: 'Power only affects p-values, never the size of the estimated effect.', whyWrong: 'Filtering for p < 0.05 truncates small estimates out of the sample.' },
    ],
    answerKey: 'A',
    explanation: 'Low-powered studies have wide sampling noise. To clear p < 0.05, the observed effect must be dramatically larger than the true biology — classic Winner’s Curse.',
  },
  {
    id: 'diag-stat-2',
    subject: 'biostats',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'linear-models-design',
    episodeIndex: 2,
    episodeId: 'pseudoreplication-mixed',
    conceptTag: 'Pseudoreplication & Effective N',
    misconceptionTag: 'Treating 1,000 cells from 2 mice as n = 1,000',
    relatedCalculatorId: 'leakage',
    prompt: 'You sequence 500 cells each from 2 treated mice and 500 cells each from 2 control mice, then run a standard t-test with n = 1,000 per group. What goes wrong?',
    equation: 'N_eff = N / (1 + (m − 1) · ICC)',
    options: [
      { key: 'A', label: 'Pseudoreplication: cells share their mouse’s biology, inflating effective sample size and producing massive false positives.' },
      { key: 'B', label: 'It makes the test overly conservative with almost zero power.', whyWrong: 'Ignoring within-mouse correlation shrinks SE artificially and inflates false positives.' },
      { key: 'C', label: 'Nothing — every single cell is always an independent biological replicate.', whyWrong: 'Mouse is the experimental unit here; cells are nested sub-samples.' },
    ],
    answerKey: 'A',
    explanation: 'With only 4 mice total, treating 2,000 nested cells as independent drastically underestimates uncertainty. Use donor-level aggregation or mixed-effects models.',
  },
  {
    id: 'diag-stat-3',
    subject: 'biostats',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'high-dim-fdr-pca',
    episodeIndex: 1,
    episodeId: 'fdr-volcano-plot',
    conceptTag: 'Multiple Testing & BH-FDR',
    misconceptionTag: 'Unadjusted p < 0.05 across 20,000 genes',
    relatedCalculatorId: 'volcano',
    prompt: 'You test 20,000 genes in an RNA-seq experiment where NO gene is actually differentially expressed. Roughly how many genes will hit unadjusted p < 0.05 by pure chance?',
    equation: 'E[False Positives] = M · α = 20,000 × 0.05',
    options: [
      { key: 'A', label: 'About 1,000 false-positive genes.' },
      { key: 'B', label: 'Less than 1 gene total.', whyWrong: 'Each test carries a 5% false-positive chance independently under the null.' },
      { key: 'C', label: 'Exactly 50 genes.', whyWrong: '0.05 × 20,000 = 1,000 expected false positives.' },
    ],
    answerKey: 'A',
    explanation: 'Testing 20,000 hypotheses at α = 0.05 yields ~1,000 null hits. Controlling Benjamini–Hochberg FDR (q-values) keeps the expected fraction of false discoveries low.',
  },
  {
    id: 'diag-stat-4',
    subject: 'biostats',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'survival-causal-bio',
    episodeIndex: 0,
    episodeId: 'kaplan-meier-censoring',
    conceptTag: 'Right-Censoring in Kaplan–Meier',
    misconceptionTag: 'Dropping censored patients from survival analysis',
    relatedCalculatorId: 'km',
    prompt: 'In a clinical trial, 30% of patients leave the study alive before it ends (right-censored). How should Kaplan–Meier handle them?',
    equation: 'S(t) = ∏ (1 − dᵢ / nᵢ)',
    options: [
      { key: 'A', label: 'Keep them in the risk set nᵢ until their last follow-up time, then remove them without counting an event.' },
      { key: 'B', label: 'Drop them completely from day 0.', whyWrong: 'Dropping censored survivors biases survival downward and discards valid follow-up.' },
      { key: 'C', label: 'Count every censored patient as dead on their exit date.', whyWrong: 'That catastrophically underestimates true survival.' },
    ],
    answerKey: 'A',
    explanation: 'Right-censored observations carry real information ("alive at least until t_censor"). Retaining them in the denominator up to t_censor keeps S(t) unbiased under independent censoring.',
  },

  // ---- ML & AI FOR BIO (4) ----
  {
    id: 'diag-bioai-1',
    subject: 'bio-ai',
    tier: 1,
    difficulty: -1.2,
    chapterId: 'ml-leakage-overfitting',
    episodeIndex: 0,
    episodeId: 'donor-cell-leakage',
    conceptTag: 'Donor-Level Data Leakage',
    misconceptionTag: 'Random cell-level split evaluates generalization',
    relatedCalculatorId: 'leakage',
    prompt: 'A single-cell disease classifier gets 0.99 AUROC with a random 80/20 split of cells across 12 patients. When tested on a new hospital patient, AUROC collapses to 0.58. Why?',
    equation: 'Train ∩ Test donors ≠ ∅ ⇒ memorization',
    options: [
      { key: 'A', label: 'Same-donor cells appeared in both train and test, so the model memorized donor identity instead of disease biology.' },
      { key: 'B', label: 'The test set was too small at 20% instead of 25%.', whyWrong: 'Split percentage cannot fix overlapping donors across folds.' },
      { key: 'C', label: 'AUROC is only valid for linear regression models.', whyWrong: 'AUROC applies to binary classifiers regardless of architecture.' },
    ],
    answerKey: 'A',
    explanation: 'Donor-specific genetic and technical signatures leak directly across random cell splits. Always group-split by patient/donor so evaluation tests unseen individuals.',
  },
  {
    id: 'diag-bioai-2',
    subject: 'bio-ai',
    tier: 2,
    difficulty: -0.3,
    chapterId: 'ml-metrics-calibration',
    episodeIndex: 0,
    episodeId: 'auroc-vs-auprc',
    conceptTag: 'Rare-Event AUROC Mirage',
    misconceptionTag: 'AUROC 0.95 means high precision at 0.5% prevalence',
    relatedCalculatorId: 'auroc',
    prompt: 'A pathogenic variant occurs in 0.5% of candidates. A classifier reports AUROC = 0.95 (FPR = 5%, TPR = 90%). Roughly what is its precision (PPV) among flagged positives?',
    equation: 'PPV = (TPR·π) / (TPR·π + FPR·(1−π))',
    options: [
      { key: 'A', label: 'Around 8% — false positives from the massive negative class swamp true hits.' },
      { key: 'B', label: 'Around 95% — precision mirrors AUROC.', whyWrong: 'With 0.5% prevalence, a 5% false-positive rate yields ~11× more false alarms than true hits.' },
      { key: 'C', label: 'Around 90% — equal to sensitivity (TPR).', whyWrong: 'Sensitivity conditions on true positives; precision conditions on predicted positives.' },
    ],
    answerKey: 'A',
    explanation: 'At 0.5% prevalence, 5 true positives per 1,000 compete against ~50 false positives → PPV ≈ 4.5 / (4.5 + 49.75) ≈ 8.3%. Always inspect AUPRC & PPV on imbalanced bio data.',
  },
  {
    id: 'diag-bioai-3',
    subject: 'bio-ai',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'ml-leakage-overfitting',
    episodeIndex: 3,
    episodeId: 'shortcut-batch-artifacts',
    conceptTag: 'Batch-Label Shortcut Confounding',
    misconceptionTag: 'High validation accuracy proves biological signal',
    relatedCalculatorId: 'leakage',
    prompt: 'All tumor RNA-seq samples were processed on Flowcell A and all controls on Flowcell B. Your deep network achieves 98% accuracy on held-out plates. What should you suspect first?',
    equation: 'Batch ⊥ Label violated (Cramér’s V ≈ 1)',
    options: [
      { key: 'A', label: 'The network learned Flowcell A vs B batch artifacts as a shortcut instead of tumor biology.' },
      { key: 'B', label: 'The tumor signal must be exceptionally clean and ready for clinical trials.', whyWrong: 'Perfect batch–label confounding makes biological signal mathematically unidentifiable.' },
      { key: 'C', label: 'Overfitting disappears whenever accuracy exceeds 95%.', whyWrong: 'Confidently exploiting a spurious shortcut produces high apparent accuracy.' },
    ],
    answerKey: 'A',
    explanation: 'When batch perfectly predicts the label, even a simple linear model reads sequencing artifacts at near-100% accuracy. Always randomize plates/flowcells and audit Cramér’s V.',
  },
  {
    id: 'diag-bioai-4',
    subject: 'bio-ai',
    tier: 4,
    difficulty: 1.3,
    chapterId: 'ml-metrics-calibration',
    episodeIndex: 2,
    episodeId: 'softmax-calibration-temp',
    conceptTag: 'Probability Calibration & Temperature Scaling',
    misconceptionTag: 'High AUROC guarantees calibrated probabilities',
    relatedCalculatorId: 'auroc',
    prompt: 'A pathology deep network has great AUROC (0.94) but outputs 0.99 confidence on cases that are only right 72% of the time (high ECE). What fixes probability calibration without hurting ranking?',
    equation: 'p̂ = softmax(z / T)   (T > 1 softens logits)',
    options: [
      { key: 'A', label: 'Post-hoc temperature scaling (dividing logits by T > 1 fitted on a held-out calibration set).' },
      { key: 'B', label: 'Re-sorting the test set alphabetically before scoring.', whyWrong: 'Calibration depends on predicted probability magnitudes versus empirical frequencies.' },
      { key: 'C', label: 'Increasing model depth to force logits even closer to ±100.', whyWrong: 'Larger logits push softmax closer to 0/1 and worsen overconfidence.' },
    ],
    answerKey: 'A',
    explanation: 'Temperature scaling is a monotonic rescaling of logits: it preserves exact AUROC ranking while aligning predicted probabilities with real-world accuracy (cutting ECE & Brier).',
  },

  // ---- BIOINFORMATICS (4) ----
  {
    id: 'diag-bioinfo-1',
    subject: 'bioinformatics',
    tier: 1,
    difficulty: -1.1,
    chapterId: 'bioinformatics-fundamentals',
    episodeIndex: 0,
    episodeId: 'sam-flags-mapq',
    conceptTag: 'SAM Bitwise Flags & MAPQ',
    misconceptionTag: 'MAPQ = 0 means zero mismatches',
    relatedCalculatorId: 'bioinfo',
    prompt: 'A read in your BAM file has SAM flag 99 (0x63 = 1+2+32+64) and MAPQ = 20. Which interpretation is exact?',
    equation: 'MAPQ = −10·log₁₀ P(mapping is wrong)',
    options: [
      { key: 'A', label: 'Properly paired R1 (mate on reverse strand) with a 1% probability that the mapping position is wrong.' },
      { key: 'B', label: 'Unmapped R2 read with 20 mismatches against the reference.', whyWrong: 'Flag 99 contains 64 (R1) and 2 (proper pair), and MAPQ = 20 means P(wrong) = 10⁻² = 1%.' },
      { key: 'C', label: 'Secondary PCR duplicate with 20% alignment error.', whyWrong: 'Secondary is flag 256 and duplicate is flag 1024 — neither bit is set in 99.' },
    ],
    answerKey: 'A',
    explanation: 'Flag 99 = 1 (paired) + 2 (proper pair) + 32 (mate reverse) + 64 (first in pair/R1). MAPQ 20 corresponds to 10⁻²⁰/¹⁰ = 0.01 (1% error).',
  },
  {
    id: 'diag-bioinfo-2',
    subject: 'bioinformatics',
    tier: 2,
    difficulty: -0.2,
    chapterId: 'bioinformatics-fundamentals',
    episodeIndex: 3,
    episodeId: 'agp-bed-coordinates',
    conceptTag: '0-Based BED vs. 1-Based SAM/AGP',
    misconceptionTag: 'Subtracting 1 from both start and end when converting to BED',
    relatedCalculatorId: 'bioinfo',
    prompt: 'A genomic feature covers positions [1001, 2000] (1,000 bp) in a 1-based closed SAM/VCF/AGP file. What is the exact 0-based half-open BED interval?',
    equation: 'BED_start = SAM_start − 1   ·   BED_end = SAM_end',
    options: [
      { key: 'A', label: '1000  2000  (length = 2000 − 1000 = 1000 bp).' },
      { key: 'B', label: '1000  1999  (subtract 1 from both coordinates).', whyWrong: 'Half-open BED excludes the end coordinate, so [1000, 1999) is only 999 bp long!' },
      { key: 'C', label: '1001  2001  (add 1 to both coordinates).', whyWrong: 'Adding 1 shifts the interval downstream by 1 base instead of converting to 0-based.' },
    ],
    answerKey: 'A',
    explanation: 'Only the start index shifts down by 1 when converting from 1-based closed [start, end] to 0-based half-open [start−1, end).',
  },
  {
    id: 'diag-bioinfo-3',
    subject: 'bioinformatics',
    tier: 3,
    difficulty: 0.5,
    chapterId: 'bioinformatics-fundamentals',
    episodeIndex: 1,
    episodeId: 'hic-pair-filtering',
    conceptTag: 'Hi-C Paired-End Filtering Order',
    misconceptionTag: 'Region filters (-L) preserve distant read pairs',
    relatedCalculatorId: 'bioinfo',
    prompt: 'Why does `samtools view -b -L regions.bed hic.bam | bamtools filter -isPaired -isProperPair` often return an almost empty BAM on Hi-C data?',
    equation: 'samtools view -b -f 2 -L regions.bed input.bam',
    options: [
      { key: 'A', label: '`-L` checks each read alone; Hi-C mates map to distant scaffolds outside the BED region, breaking pairs before proper-pair filtering.' },
      { key: 'B', label: 'Hi-C libraries are single-end so `-isProperPair` is invalid.', whyWrong: 'Hi-C is paired-end specifically to capture 3D contacts between distant loci.' },
      { key: 'C', label: 'bamtools can only read uncompressed SAM, never BAM.', whyWrong: 'bamtools operates directly on BAM streams; the empty output comes from broken pairs.' },
    ],
    answerKey: 'A',
    explanation: 'Apply proper-pair filtering (`-f 2`) BEFORE region filtering (`-L`), and avoid overly aggressive MAPQ cutoffs (like Q60) on chimeric Hi-C contacts.',
  },
  {
    id: 'diag-bioinfo-4',
    subject: 'bioinformatics',
    tier: 4,
    difficulty: 1.2,
    chapterId: 'bioinformatics-fundamentals',
    episodeIndex: 2,
    episodeId: 'seq-tech-depth',
    conceptTag: 'PacBio HiFi vs. Illumina & N50',
    misconceptionTag: 'Higher short-read depth overcomes repeat length limits',
    relatedCalculatorId: 'bioinfo',
    prompt: 'Tripling Illumina 150 bp depth from 20× to 60× leaves assembly N50 stuck near 7 kb, while 35× PacBio HiFi (20 kb reads) reaches >200 kb N50. Why?',
    equation: 'N50 = shortest contig at 50% cumulative assembly   ·   L50 = count to reach N50',
    options: [
      { key: 'A', label: 'Read length, not just depth, bridges multi-kb repeats; HiFi reads span repeats at >99.9% accuracy.' },
      { key: 'B', label: 'Illumina has higher base coverage than Lander–Waterman predicts.', whyWrong: 'Both technologies reach >99.9% base coverage at 30×+, yet short reads shatter at identical repeats.' },
      { key: 'C', label: 'N50 measures per-base QV accuracy rather than contig length.', whyWrong: 'N50 measures contiguity; base accuracy is QV (e.g., Merqury).' },
    ],
    answerKey: 'A',
    explanation: 'Depth eliminates random dropouts, while long accurate HiFi reads resolve repetitive regions that cap short-read contig lengths.',
  },
];

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Items are authored answer-first. Reorder them, then letter the options by display position. */
const REORDERED = balanceAnswerPositions(AUTHORED_ITEMS).map((item) => {
  const shuffled = item.options;
  const letterFor = new Map(shuffled.map((o, i) => [o.key, LETTERS[i]]));
  return {
    item: {
      ...item,
      options: shuffled.map((o, i) => ({ ...o, key: LETTERS[i] })),
      answerKey: letterFor.get(item.answerKey)!,
    },
    letterFor,
  };
});

export const DIAGNOSTIC_ITEMS: DiagnosticItem[] = REORDERED.map((r) => r.item);

const BASE_WEIGHT_BY_CONF: Record<ConfidenceLevel, number> = {
  low: 0.75,
  medium: 1.0,
  high: 1.25,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 =
    typeof btoa === 'function'
      ? btoa(bin)
      : (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer!.from(
          bin,
          'binary',
        ).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const bin =
    typeof atob === 'function'
      ? atob(padded)
      : (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer!.from(
          padded,
          'base64',
        ).toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function getDiagnosticTrack(track: DiagnosticTrackId): DiagnosticTrackMeta {
  return DIAGNOSTIC_TRACKS.find((t) => t.id === track) ?? DIAGNOSTIC_TRACKS[0];
}

export function createDiagnosticSession(track: DiagnosticTrackId = 'full-stem'): DiagnosticState {
  const meta = getDiagnosticTrack(track);
  return {
    track: meta.id,
    maxQuestions: meta.maxQuestions,
    thetaBySubject: {},
    globalTheta: 0,
    answers: [],
  };
}

export function selectNextDiagnosticItem(state: DiagnosticState): DiagnosticItem | null {
  if (state.answers.length >= state.maxQuestions) return null;
  const meta = getDiagnosticTrack(state.track);
  const answeredIds = new Set(state.answers.map((a) => a.itemId));
  const pool = DIAGNOSTIC_ITEMS.filter(
    (item) => meta.subjects.includes(item.subject) && !answeredIds.has(item.id),
  );
  if (pool.length === 0) return null;

  const subjectCounts = new Map<SubjectId, number>();
  for (const s of meta.subjects) subjectCounts.set(s, 0);
  for (const a of state.answers) {
    const it = DIAGNOSTIC_ITEMS.find((x) => x.id === a.itemId);
    if (it) subjectCounts.set(it.subject, (subjectCounts.get(it.subject) ?? 0) + 1);
  }

  let minCount = Infinity;
  for (const item of pool) {
    const c = subjectCounts.get(item.subject) ?? 0;
    if (c < minCount) minCount = c;
  }

  const leastCovered = pool.filter((item) => (subjectCounts.get(item.subject) ?? 0) === minCount);
  leastCovered.sort((a, b) => {
    const thetaA = state.thetaBySubject[a.subject] ?? state.globalTheta;
    const thetaB = state.thetaBySubject[b.subject] ?? state.globalTheta;
    const distDiff = Math.abs(a.difficulty - thetaA) - Math.abs(b.difficulty - thetaB);
    if (Math.abs(distDiff) > 1e-6) return distDiff;
    return a.tier - b.tier;
  });

  return leastCovered[0] ?? null;
}

export function recordDiagnosticAnswer(
  state: DiagnosticState,
  itemId: string,
  chosenKey: string,
  confidence: ConfidenceLevel = 'medium',
  elapsedSec?: number,
): { nextState: DiagnosticState; item: DiagnosticItem; correct: boolean } {
  const item = DIAGNOSTIC_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    throw new Error(`Unknown diagnostic item "${itemId}".`);
  }
  const correct = chosenKey === item.answerKey;
  const weight = BASE_WEIGHT_BY_CONF[confidence] ?? 1.0;

  const prevSubjTheta = state.thetaBySubject[item.subject] ?? state.globalTheta;
  const pSubj = 1 / (1 + Math.exp(-(prevSubjTheta - item.difficulty)));
  const deltaSubj = 0.85 * weight * ((correct ? 1 : 0) - pSubj);

  const pGlob = 1 / (1 + Math.exp(-(state.globalTheta - item.difficulty)));
  const deltaGlob = 0.55 * weight * ((correct ? 1 : 0) - pGlob);

  const nextState: DiagnosticState = {
    ...state,
    globalTheta: clamp(state.globalTheta + deltaGlob, -2.2, 2.2),
    thetaBySubject: {
      ...state.thetaBySubject,
      [item.subject]: clamp(prevSubjTheta + deltaSubj, -2.2, 2.2),
    },
    answers: [
      ...state.answers,
      {
        itemId,
        chosenKey,
        confidence,
        correct,
        ...(typeof elapsedSec === 'number' && Number.isFinite(elapsedSec)
          ? { elapsedSec: Math.max(0, Math.round(elapsedSec)) }
          : {}),
      },
    ],
  };

  return { nextState, item, correct };
}

function thetaToTier(theta: number): number {
  if (theta < -0.7) return 1;
  if (theta < 0.15) return 2;
  if (theta < 0.95) return 3;
  return 4;
}

export function encodeDiagnosticReportToken(state: DiagnosticState): string {
  const compact = {
    v: 2,
    t: state.track,
    m: state.maxQuestions,
    a: state.answers.map((x) => [
      x.itemId,
      x.chosenKey,
      x.confidence === 'high' ? 'h' : x.confidence === 'low' ? 'l' : 'm',
    ]),
  };
  return `d2.${toBase64Url(JSON.stringify(compact))}`;
}

export function decodeDiagnosticReportToken(token: string): DiagnosticState | null {
  try {
    const trimmed = token.trim();
    const version = trimmed.startsWith('d2.') ? 2 : trimmed.startsWith('d1.') ? 1 : 0;
    if (!version) return null;
    const parsed = JSON.parse(fromBase64Url(trimmed.slice(3))) as {
      v?: number;
      t?: DiagnosticTrackId;
      a?: Array<[string, string, string]>;
    };
    if (parsed.v !== version || !parsed.t || !Array.isArray(parsed.a)) return null;
    let st = createDiagnosticSession(parsed.t);
    for (const row of parsed.a) {
      if (!Array.isArray(row) || row.length < 2) continue;
      const conf: ConfidenceLevel = row[2] === 'h' ? 'high' : row[2] === 'l' ? 'low' : 'medium';
      if (!DIAGNOSTIC_ITEMS.some((i) => i.id === row[0])) continue;
      // d1 links stored the authored letters, from before the options were reordered.
      const chosen =
        version === 1
          ? (REORDERED.find((r) => r.item.id === row[0])?.letterFor.get(String(row[1])) ?? String(row[1]))
          : String(row[1]);
      st = recordDiagnosticAnswer(st, row[0], chosen, conf).nextState;
    }
    return st.answers.length > 0 ? st : null;
  } catch {
    return null;
  }
}

export function buildDiagnosticReport(state: DiagnosticState, origin = DEFAULT_ORIGIN): DiagnosticReport {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const trackMeta = getDiagnosticTrack(state.track);
  const totalAnswered = state.answers.length;
  const totalCorrect = state.answers.filter((a) => a.correct).length;
  const accuracyPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  let blindspotsCount = 0;
  let calSum = 0;
  const confProb: Record<ConfidenceLevel, number> = { low: 0.4, medium: 0.7, high: 0.95 };
  for (const a of state.answers) {
    if (!a.correct && a.confidence === 'high') blindspotsCount += 1;
    const p = confProb[a.confidence];
    const y = a.correct ? 1 : 0;
    const brier = (p - y) * (p - y);
    calSum += 1 - brier;
  }
  const calibrationScore = totalAnswered > 0 ? Math.round((calSum / totalAnswered) * 100) : 100;

  const subjectScores: DiagnosticSubjectScore[] = trackMeta.subjects
    .map((subj) => {
      const meta = SUBJECT_MAP[subj];
      const ans = state.answers.filter((a) => {
        const it = DIAGNOSTIC_ITEMS.find((x) => x.id === a.itemId);
        return it?.subject === subj;
      });
      const correct = ans.filter((a) => a.correct).length;
      const theta = state.thetaBySubject[subj] ?? state.globalTheta;
      return {
        subject: subj,
        subjectName: meta?.name ?? subj,
        color: meta?.color ?? '#0e7490',
        answered: ans.length,
        correct,
        scorePct: ans.length > 0 ? Math.round((correct / ans.length) * 100) : 0,
        estimatedTier: thetaToTier(theta),
      };
    })
    .filter((s) => s.answered > 0);

  const scoredItems = state.answers
    .map((a) => ({ answer: a, item: DIAGNOSTIC_ITEMS.find((x) => x.id === a.itemId)! }))
    .filter((x) => Boolean(x.item));

  const ranked = scoredItems
    .filter((x) => !x.answer.correct || x.answer.confidence === 'low')
    .sort((a, b) => {
      const score = (x: typeof a) => {
        if (!x.answer.correct && x.answer.confidence === 'high') return 0;
        if (!x.answer.correct && x.answer.confidence === 'medium') return 1;
        if (!x.answer.correct) return 2;
        return 3;
      };
      const diff = score(a) - score(b);
      return diff !== 0 ? diff : a.item.tier - b.item.tier;
    });

  const prescriptions: PrescriptionItem[] = ranked.slice(0, 6).map((x, idx) => {
    const overconfident = !x.answer.correct && x.answer.confidence === 'high';
    const reason = overconfident
      ? `High-confidence blindspot: ${x.item.misconceptionTag}. Test the failure state directly in 3D.`
      : !x.answer.correct
        ? `Missed ${x.item.conceptTag} — rebuild intuition from first principles.`
        : `Correct with low confidence — lock in ${x.item.conceptTag} via hands-on verification.`;
    return {
      priority: idx + 1,
      subject: x.item.subject,
      chapterId: x.item.chapterId,
      episodeIndex: x.item.episodeIndex,
      episodeId: x.item.episodeId,
      conceptTag: x.item.conceptTag,
      reason,
      overconfidentBlindspot: overconfident,
      sandboxGoal: overconfident
        ? `Verify blindspot: ${x.item.conceptTag}`
        : `Practice ${x.item.conceptTag}`,
      ...(x.item.relatedCalculatorId ? { relatedCalculatorId: x.item.relatedCalculatorId } : {}),
    };
  });

  if (prescriptions.length === 0) {
    const stretch = DIAGNOSTIC_ITEMS.filter(
      (i) => trackMeta.subjects.includes(i.subject) && i.tier >= 3,
    ).slice(0, 2);
    stretch.forEach((it, idx) => {
      prescriptions.push({
        priority: idx + 1,
        subject: it.subject,
        chapterId: it.chapterId,
        episodeIndex: it.episodeIndex,
        episodeId: it.episodeId,
        conceptTag: it.conceptTag,
        reason: 'Strong mastery detected — explore this Frontier/Systems lab to push deeper.',
        overconfidentBlindspot: false,
        sandboxGoal: `Stretch lab: ${it.conceptTag}`,
        ...(it.relatedCalculatorId ? { relatedCalculatorId: it.relatedCalculatorId } : {}),
      });
    });
  }

  const shareToken = encodeDiagnosticReportToken(state);
  const mdLines = [
    `# Visual STEM Atlas — Diagnostic Study Plan (${trackMeta.title})`,
    `- **Score:** ${totalCorrect}/${totalAnswered} (${accuracyPct}%)`,
    `- **Calibration:** ${calibrationScore}%`,
    `- **Overconfident Blindspots:** ${blindspotsCount}`,
    '',
    '## Prioritized 3D Labs',
    ...prescriptions.map((p) => {
      const sbxUrl = `${cleanOrigin}/?sandbox=1&model=${encodeURIComponent(p.chapterId)}&ep=${encodeURIComponent(p.episodeId)}&goal=${encodeURIComponent(p.sandboxGoal)}`;
      const tag = p.overconfidentBlindspot ? '[BLINDSPOT] ' : '';
      const calcPart = p.relatedCalculatorId
        ? ` · [Calculator](${cleanOrigin}/#/tools?tool=${encodeURIComponent(p.relatedCalculatorId)})`
        : '';
      return `${p.priority}. ${tag}**${p.conceptTag}** (${SUBJECT_MAP[p.subject]?.name ?? p.subject}) — ${p.reason} [Open 3D Sandbox](${sbxUrl})${calcPart}`;
    }),
    '',
    `Share/Bookmark Profile: ${cleanOrigin}/#/diagnostic?report=${shareToken}`,
  ];

  return {
    track: state.track,
    generatedAt: new Date().toISOString(),
    totalAnswered,
    totalCorrect,
    accuracyPct,
    calibrationScore,
    blindspotsCount,
    subjectScores,
    prescriptions,
    markdownPlan: mdLines.join('\n'),
    shareToken,
  };
}

function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderDiagnosticProfileSvg(report: DiagnosticReport): string {
  const w = 760;
  const rows = report.subjectScores;
  const h = Math.max(260, 148 + rows.length * 42);
  const barX = 190;
  const barW = 470;
  const trackMeta = getDiagnosticTrack(report.track);

  const rowMarkup = rows
    .map((r, i) => {
      const y = 118 + i * 42;
      const fillW = Math.max(4, Math.round((r.scorePct / 100) * barW));
      return `
  <g>
    <text x="${barX - 12}" y="${y + 18}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#0f202e">${escXml(r.subjectName)}</text>
    <rect x="${barX}" y="${y + 4}" width="${barW}" height="18" rx="9" fill="#e2e8f0" />
    <rect x="${barX}" y="${y + 4}" width="${fillW}" height="18" rx="9" fill="${escXml(r.color)}" />
    <text x="${barX + barW + 14}" y="${y + 18}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#0f202e">${r.scorePct}% · T${r.estimatedTier}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Diagnostic mastery profile">
  <rect width="${w}" height="${h}" rx="16" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5" />
  <text x="28" y="38" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#7c3aed" letter-spacing="0.08em">VISUAL STEM ATLAS · ADAPTIVE DIAGNOSTIC PROFILE</text>
  <text x="28" y="68" font-family="Instrument Serif, Georgia, serif" font-size="28" fill="#0f202e">${escXml(trackMeta.title)}</text>
  <text x="${w - 28}" y="42" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#0f202e">Accuracy ${report.accuracyPct}% (${report.totalCorrect}/${report.totalAnswered})</text>
  <text x="${w - 28}" y="64" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="12" fill="${report.blindspotsCount > 0 ? '#dc2626' : '#059669'}">Calibration ${report.calibrationScore}% · Blindspots ${report.blindspotsCount}</text>
  <line x1="28" y1="88" x2="${w - 28}" y2="88" stroke="#e2e8f0" stroke-width="1.5" />
  ${rowMarkup}
  <text x="28" y="${h - 18}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#64748b">Generated 100% client-side · visual-stem-atlas.vercel.app/#/diagnostic</text>
</svg>`;
}

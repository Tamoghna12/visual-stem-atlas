import type { SubjectId } from '../chapters/types';

export type CourseTierId = 'foundations' | 'mechanisms' | 'frontiers' | 'systems';

export interface TierMeta {
  id: CourseTierId;
  label: string;
  badge: string;
  summary: string;
}

export const COURSE_TIERS: TierMeta[] = [
  {
    id: 'foundations',
    label: 'Foundations',
    badge: 'Tier 1',
    summary: 'Build physical and geometric intuition from scratch with interactive 3D models.',
  },
  {
    id: 'mechanisms',
    label: 'Mechanisms',
    badge: 'Tier 2',
    summary: 'Watch how core rules combine into living machines, reactions, and quantum behavior.',
  },
  {
    id: 'frontiers',
    label: 'Frontiers',
    badge: 'Tier 3',
    summary: 'Modern breakthroughs in medicine, signals, and molecular engineering.',
  },
  {
    id: 'systems',
    label: 'Systems',
    badge: 'Tier 4',
    summary: 'Whole-system bioenergetics, equilibrium, and real-world coupled machines.',
  },
];

export interface MasterclassCourseSpec {
  id: string;
  subject: SubjectId;
  tier: CourseTierId;
  title: string;
  status: 'live' | 'planned';
  liveChapterId?: string;
  prerequisiteChapterId?: string;
  minutes: number;
  hook: string;
  equationPreview: string;
  episodePreviews: Array<{ title: string; summary: string }>;
}

/**
 * Complete 4-tier Masterclass curriculum (Foundations -> Mechanisms -> Frontiers -> Systems)
 * across all 8 STEM & Life Sciences disciplines.
 */
export const MASTERCLASS_COURSES: MasterclassCourseSpec[] = [
  // Biology
  {
    id: 'bio-foundations',
    subject: 'biology',
    tier: 'foundations',
    title: 'From DNA to Protein',
    status: 'live',
    liveChapterId: 'central-dogma',
    minutes: 39,
    hook: 'How does a single microscopic cell read a 3-billion-letter code to build your heart and eyes?',
    equationPreview: 'DNA → mRNA → Protein',
    episodePreviews: [
      { title: 'The Master Blueprint', summary: 'Anti-parallel base pairing inside the double helix.' },
      { title: 'Opening the Vault', summary: 'Transcription bubbles and mRNA synthesis.' },
      { title: 'Shape Is the Job', summary: 'How amino acid sequence folds into 3D function.' },
    ],
  },
  {
    id: 'bio-mechanisms',
    subject: 'biology',
    tier: 'mechanisms',
    title: 'Action Potentials & Neurons',
    status: 'live',
    liveChapterId: 'action-potentials',
    prerequisiteChapterId: 'central-dogma',
    minutes: 28,
    hook: 'How does a thought race down a neuron at 100 m/s using nothing but salt ions?',
    equationPreview: 'E_ion = (RT/zF) ln([ion]_out / [ion]_in)',
    episodePreviews: [
      { title: 'The Resting Battery', summary: 'Na⁺/K⁺ pumps charge the membrane to −70 mV.' },
      { title: 'Threshold & All-or-None Spike', summary: 'Voltage-gated channels snap open in a chain reaction.' },
      { title: 'Myelin & Saltatory Leaps', summary: 'Why insulated axons jump nodes ten times faster.' },
    ],
  },
  {
    id: 'bio-frontiers',
    subject: 'biology',
    tier: 'frontiers',
    title: 'Epigenetics & Gene Circuits',
    status: 'live',
    liveChapterId: 'epigenetics',
    prerequisiteChapterId: 'central-dogma',
    minutes: 30,
    hook: 'If every cell has the exact same DNA, how does a skin cell never turn into a brain cell?',
    equationPreview: 'dP/dt = α / (1 + (R/K)ⁿ) − βP',
    episodePreviews: [
      { title: 'Dimmer Switches on DNA', summary: 'Histone acetylation and chromatin packing in 3D.' },
      { title: 'Feedback Toggle Switches', summary: 'How two repressors lock in cellular memory.' },
      { title: 'Synthetic Oscillators', summary: 'Building biological clocks inside living bacteria.' },
    ],
  },
  {
    id: 'bio-systems',
    subject: 'biology',
    tier: 'systems',
    title: 'ATP Synthase & Cellular Respiration',
    status: 'live',
    liveChapterId: 'atp-synthase',
    prerequisiteChapterId: 'enzyme-catalysis',
    minutes: 28,
    hook: 'How does a 10-nanometer molecular turbine spinning at 9,000 RPM power every heartbeat?',
    equationPreview: 'Δp = Δψ − 60·ΔpH  ⇒  3 ATP / 360°',
    episodePreviews: [
      { title: 'Electron Transport & O₂ Sink', summary: 'Electrons power H⁺ pumps only while O₂ clears Complex IV.' },
      { title: 'The F₀F₁ Rotary ATP Motor', summary: 'Proton torque spins the c-ring and γ-shaft to mint ATP.' },
      { title: 'Uncouplers & Brown Fat Heat', summary: 'How UCP1 leaks protons to warm newborns without shivering.' },
    ],
  },

  // Biotechnology
  {
    id: 'biotech-foundations',
    subject: 'biotech',
    tier: 'foundations',
    title: 'PCR & DNA Amplification',
    status: 'live',
    liveChapterId: 'pcr-amplification',
    minutes: 25,
    hook: 'How do labs find and copy a single virus molecule hidden in a drop of saliva?',
    equationPreview: 'N(n) = N₀ · 2ⁿ',
    episodePreviews: [
      { title: 'Denature at 95°C', summary: 'Thermal energy snaps hydrogen bonds apart.' },
      { title: 'Anneal Primers at 55°C', summary: 'Short DNA probes locate the exact target sequence.' },
      { title: 'Exponential Growth', summary: 'Why 30 cycles produce over a billion copies.' },
    ],
  },
  {
    id: 'biotech-mechanisms',
    subject: 'biotech',
    tier: 'mechanisms',
    title: 'CRISPR-Cas9 Gene Editing',
    status: 'live',
    liveChapterId: 'crispr-cas9',
    prerequisiteChapterId: 'pcr-amplification',
    minutes: 28,
    hook: 'How do bacteria store a molecular “most-wanted poster” and let us rewrite any gene?',
    equationPreview: 'sgRNA(20 nt) + PAM(5′-NGG-3′) → DSB',
    episodePreviews: [
      { title: 'PAM Scanning', summary: 'Cas9 searches millions of bases for a 3-letter tag.' },
      { title: 'R-Loop Unzipping', summary: 'Guide RNA checks complementarity base by base.' },
      { title: 'Cut & Repair Pathways', summary: 'Comparing NHEJ knockouts vs. HDR precise edits.' },
    ],
  },
  {
    id: 'biotech-frontiers',
    subject: 'biotech',
    tier: 'frontiers',
    title: 'mRNA Vaccines & Lipid Nanoparticles',
    status: 'live',
    liveChapterId: 'mrna-vaccines',
    prerequisiteChapterId: 'pcr-amplification',
    minutes: 28,
    hook: 'How do fragile mRNA strands slip past body defenses inside a fat bubble?',
    equationPreview: 'pH 7.4 → neutral · pH 5.5 → cationic',
    episodePreviews: [
      { title: 'Stabilizing the Message', summary: '5′ caps, pseudouridine, and poly-A tails.' },
      { title: 'pH-Responsive Lipid Shells', summary: 'Ionizable lipids release RNA inside endosomes.' },
      { title: 'Training Immune Memory', summary: 'How temporary spike proteins prime B & T cells.' },
    ],
  },
  {
    id: 'biotech-systems',
    subject: 'biotech',
    tier: 'systems',
    title: 'DNA Sequencing & Gel Electrophoresis',
    status: 'live',
    liveChapterId: 'dna-sequencing',
    prerequisiteChapterId: 'pcr-amplification',
    minutes: 28,
    hook: 'How did reading a human genome plummet from $3 billion to under $200?',
    equationPreview: 'd ∝ −log₁₀(bp)  ·  3′-H (ddNTP)',
    episodePreviews: [
      { title: 'Agarose Gel Sieving', summary: 'Pull negatively charged DNA by size without overheating.' },
      { title: 'Sanger Chain Termination', summary: 'Fluorescent ddNTPs spell out DNA 1 base at a time.' },
      { title: 'Next-Gen Sequencing (Illumina)', summary: 'Reversible terminators read billions of clusters in parallel.' },
    ],
  },

  // Chemistry
  {
    id: 'chem-foundations',
    subject: 'chemistry',
    tier: 'foundations',
    title: 'Chemical Bonding & Polarity',
    status: 'live',
    liveChapterId: 'bonding-orbitals',
    minutes: 26,
    hook: 'Why is water a liquid that dissolves salt while oil refuses to mix with it?',
    equationPreview: 'ΔEN = |χₐ − χᵦ| · μ = q · d',
    episodePreviews: [
      { title: 'Valence Sharing vs. Transfer', summary: 'Why atoms share or steal outer electrons.' },
      { title: 'Tug-of-War Polarity', summary: 'Oxygen pulls electron clouds into δ⁻/δ⁺ dipoles.' },
      { title: 'Bent 104.5° Geometry', summary: 'Lone pairs bend water into a polar magnet.' },
    ],
  },
  {
    id: 'chem-mechanisms',
    subject: 'chemistry',
    tier: 'mechanisms',
    title: 'Enzyme Catalysis & Transition States',
    status: 'live',
    liveChapterId: 'enzyme-catalysis',
    prerequisiteChapterId: 'bonding-orbitals',
    minutes: 28,
    hook: 'How do cellular enzymes speed up chemical reactions by a million-fold at body temperature?',
    equationPreview: 'v = V_max [S] / (K_m + [S])',
    episodePreviews: [
      { title: 'The Energy Hill', summary: 'Visualizing activation energy on a 3D reaction surface.' },
      { title: 'Induced Fit in 3D', summary: 'Active sites hug the transition state, not the substrate.' },
      { title: 'Competitive Inhibition', summary: 'How drugs block or slow metabolic bottlenecks.' },
    ],
  },
  {
    id: 'chem-frontiers',
    subject: 'chemistry',
    tier: 'frontiers',
    title: 'Molecular Orbitals & Chirality',
    status: 'live',
    liveChapterId: 'orbitals-chirality',
    prerequisiteChapterId: 'bonding-orbitals',
    minutes: 30,
    hook: 'Why can two mirror-image drug molecules smell like mint versus caraway—or heal versus harm?',
    equationPreview: 'ψ_MO = c₁φ₁ ± c₂φ₂',
    episodePreviews: [
      { title: 'Bonding vs. Antibonding', summary: 'Waves of electron probability interfering in 3D.' },
      { title: 'Mirror-Image Enantiomers', summary: 'Superimposability test with rotatable 3D hands.' },
      { title: 'Chiral Receptor Locks', summary: 'Why biology selects one handedness almost exclusively.' },
    ],
  },
  {
    id: 'chem-systems',
    subject: 'chemistry',
    tier: 'systems',
    title: 'Chemical Equilibrium & Le Chatelier’s Principle',
    status: 'live',
    liveChapterId: 'chemical-equilibrium',
    prerequisiteChapterId: 'enzyme-catalysis',
    minutes: 28,
    hook: 'How do chemical engineers balance temperature and pressure to feed half the planet with ammonia?',
    equationPreview: 'ΔG = RT ln(Q/K)  ·  N₂ + 3H₂ ⇄ 2NH₃',
    episodePreviews: [
      { title: 'Dynamic Equilibrium', summary: 'Equal forward and reverse rates — never frozen, not 50/50.' },
      { title: 'Le Chatelier’s Principle', summary: 'Compressing a piston shifts 4 gas moles into 2 moles of NH₃.' },
      { title: 'The Haber-Bosch Trade-off', summary: 'Balancing fast N≡N kinetics against exothermic yield.' },
    ],
  },

  // Physics
  {
    id: 'phys-foundations',
    subject: 'physics',
    tier: 'foundations',
    title: 'Waves, Superposition & Light',
    status: 'live',
    liveChapterId: 'waves-optics',
    minutes: 26,
    hook: 'How do noise-canceling headphones erase jet-engine roar using more sound?',
    equationPreview: 'y = A sin(kx − ωt + Δφ)',
    episodePreviews: [
      { title: 'Transverse Oscillations', summary: 'Particles bob in place while energy travels forward.' },
      { title: 'Phase & Interference', summary: 'Shifting Δφ by 180° turns two waves into silence.' },
      { title: 'Snell’s Law Bending', summary: 'Light slows and bends across glass boundaries.' },
    ],
  },
  {
    id: 'phys-mechanisms',
    subject: 'physics',
    tier: 'mechanisms',
    title: 'Quantum Wave-Particle Duality',
    status: 'live',
    liveChapterId: 'quantum-duality',
    prerequisiteChapterId: 'waves-optics',
    minutes: 30,
    hook: 'How can a single electron pass through two slits at once and build an interference pattern?',
    equationPreview: 'λ = h / p · P(x) = |ψ(x)|²',
    episodePreviews: [
      { title: 'The Double-Slit Paradox', summary: 'Particles arriving one by one still form wave bands.' },
      { title: 'Wavepackets & Uncertainty', summary: 'Narrowing position inevitably spreads momentum.' },
      { title: 'Quantum Tunneling', summary: 'Probability tails leaking straight through energy walls.' },
    ],
  },
  {
    id: 'phys-frontiers',
    subject: 'physics',
    tier: 'frontiers',
    title: 'Electromagnetic Induction & Fields',
    status: 'live',
    liveChapterId: 'em-induction',
    prerequisiteChapterId: 'waves-optics',
    minutes: 29,
    hook: 'How does moving a magnet inside a copper coil power entire cities without touching a wire?',
    equationPreview: 'ℰ = −N dΦ_B / dt',
    episodePreviews: [
      { title: 'Flux Through a Loop', summary: 'Tilting a coil changes the magnetic field lines caught.' },
      { title: 'Lenz’s Law Pushback', summary: 'Induced currents always oppose the motion that made them.' },
      { title: 'Self-Sustaining Light Waves', summary: 'Changing E creates B, and changing B creates E.' },
    ],
  },
  {
    id: 'phys-systems',
    subject: 'physics',
    tier: 'systems',
    title: 'Thermodynamics, Heat Engines & Entropy',
    status: 'live',
    liveChapterId: 'thermodynamics-entropy',
    prerequisiteChapterId: 'waves-optics',
    minutes: 28,
    hook: 'Why can no engine reach 100% efficiency—yet a heat pump delivers 400% heat per Watt?',
    equationPreview: 'S = k_B ln Ω  ·  η ≤ 1 − T_c/T_h',
    episodePreviews: [
      { title: 'Entropy & Arrow of Time', summary: 'Counting microstates explains why gas never un-mixes.' },
      { title: 'Carnot Efficiency Ceiling', summary: 'Why absolute Kelvin ratios cap every power plant.' },
      { title: 'Heat Pumps & Refrigerators', summary: 'Pumping thermal energy uphill at COP > 4.' },
    ],
  },

  // Mathematics
  {
    id: 'math-foundations',
    subject: 'maths',
    tier: 'foundations',
    title: 'Vectors & Linear Transforms',
    status: 'live',
    liveChapterId: 'vectors-transforms',
    minutes: 26,
    hook: 'What do 3D video game cameras, GPS satellites, and neural networks all do with one 2×2 grid?',
    equationPreview: 'M = [î  ĵ] · det(M) = ad − bc',
    episodePreviews: [
      { title: 'Basis Vectors î and ĵ', summary: 'Every vector is just a recipe of scaled basis steps.' },
      { title: 'Shears & Rotations', summary: 'Tracking where grid lines bend under a matrix.' },
      { title: 'Determinant as Area', summary: 'How much a transform stretches or flips space.' },
    ],
  },
  {
    id: 'math-mechanisms',
    subject: 'maths',
    tier: 'mechanisms',
    title: 'Eigenvalues & Eigenvectors',
    status: 'live',
    liveChapterId: 'eigenvalues',
    prerequisiteChapterId: 'vectors-transforms',
    minutes: 28,
    hook: 'When a matrix warps all of 3D space, which special arrows refuse to knock off their line?',
    equationPreview: 'Av = λv · det(A − λI) = 0',
    episodePreviews: [
      { title: 'Lines That Stay Put', summary: 'Spinning the dial to catch unrotated directions.' },
      { title: 'Finding λ Geometrically', summary: 'How stretching along eigen-axes simplifies powers Aⁿ.' },
      { title: 'Principal Axes & Stability', summary: 'Why spinning tennis rackets wobble on one axis.' },
    ],
  },
  {
    id: 'math-frontiers',
    subject: 'maths',
    tier: 'frontiers',
    title: 'Fourier Transforms & Signal Waves',
    status: 'live',
    liveChapterId: 'fourier-transforms',
    prerequisiteChapterId: 'vectors-transforms',
    minutes: 32,
    hook: 'How does your phone turn a messy chord of air vibrations back into exact sheet music?',
    equationPreview: 'F(ω) = ∫ f(t) e^(−iωt) dt',
    episodePreviews: [
      { title: 'Winding Signals on a Circle', summary: 'Center of mass spikes when winding matches frequency.' },
      { title: 'Decomposing Square Waves', summary: 'Stacking pure sine harmonics into sharp corners.' },
      { title: 'Compression & Noise Filtering', summary: 'Dropping tiny frequencies keeps audio crisp.' },
    ],
  },
  {
    id: 'math-systems',
    subject: 'maths',
    tier: 'systems',
    title: 'Calculus: Derivatives, Integrals & Gradient Descent',
    status: 'live',
    liveChapterId: 'calculus-gradient',
    prerequisiteChapterId: 'vectors-transforms',
    minutes: 28,
    hook: 'How do instantaneous slopes and 3D downhill steps train every modern AI neural network?',
    equationPreview: 'd/dx ∫ f(t)dt = f(x)  ·  θ ← θ − α∇L',
    episodePreviews: [
      { title: 'Instantaneous Slope & Derivatives', summary: 'Shrinking secant step h → 0 catches flat turning points.' },
      { title: 'Riemann Sums & Integrals', summary: 'Refining N slices converges to exact curved area.' },
      { title: '3D Loss & Gradient Descent', summary: 'Tuning learning rate α without exploding into chaos.' },
    ],
  },

  // Bioinformatics
  {
    id: 'bioinfo-foundations',
    subject: 'bioinformatics',
    tier: 'foundations',
    title: 'Bioinformatics Fundamentals',
    status: 'live',
    liveChapterId: 'bioinformatics-fundamentals',
    minutes: 28,
    hook: 'Why do silent off-by-one coordinate shifts, broken Hi-C mates, and MAPQ = 0 reads wreck genomic pipelines?',
    equationPreview: 'MAPQ = −10·log₁₀ P(err) · BED = SAM − 1',
    episodePreviews: [
      { title: 'SAM Bitwise Flags, CIGAR & MAPQ', summary: 'Decode flag 99/147 and strip secondary/multi-mapper noise.' },
      { title: 'Hi-C & Paired-End Filtering Order', summary: 'Run -f 2 BEFORE -L so distant chromatin mates stay intact.' },
      { title: 'Sequencing Tech, Coverage & N50', summary: 'See why 20 kb PacBio HiFi spans repeats that cap Illumina.' },
    ],
  },
  {
    id: 'bioinfo-mechanisms',
    subject: 'bioinformatics',
    tier: 'mechanisms',
    title: 'Variant Calling, VCFs & Filtering',
    status: 'planned',
    prerequisiteChapterId: 'bioinformatics-fundamentals',
    minutes: 28,
    hook: 'How do callers separate true heterozygous SNPs from sequencing artifacts and strand bias?',
    equationPreview: 'P(G | D) ∝ P(D | G) · P(G)  ·  QUAL / DP / MQ',
    episodePreviews: [
      { title: 'Pileups & Base Quality', summary: 'Weigh Phred base scores and read depth at candidate SNPs.' },
      { title: 'Indel Left-Alignment', summary: 'Normalize tandem repeat indels for reproducible VCF diffs.' },
      { title: 'Hard Filtering vs. VQSR', summary: 'Tune FS, SOR, and ReadPosRankSum without dropping real hits.' },
    ],
  },
  {
    id: 'bioinfo-frontiers',
    subject: 'bioinformatics',
    tier: 'frontiers',
    title: 'RNA-Seq Alignment, Splicing & Counts',
    status: 'planned',
    prerequisiteChapterId: 'bioinformatics-fundamentals',
    minutes: 30,
    hook: 'Why do spliced RNA reads need CIGAR N gaps instead of giant deletions?',
    equationPreview: 'TPM vs. FPKM  ·  STAR / Salmon',
    episodePreviews: [
      { title: 'Splice-Aware Alignment', summary: 'Track exon junctions cleanly across multi-kb introns.' },
      { title: 'Pseudoalignment Speed', summary: 'Map k-mers to equivalence classes without full base alignment.' },
      { title: 'Length & Library Normalization', summary: 'Why raw counts go to DESeq2 while TPM suits cross-gene plots.' },
    ],
  },
  {
    id: 'bioinfo-systems',
    subject: 'bioinformatics',
    tier: 'systems',
    title: 'Genome Assembly QC (BUSCO, Merqury & GenomeScope)',
    status: 'planned',
    prerequisiteChapterId: 'bioinformatics-fundamentals',
    minutes: 28,
    hook: 'How do you prove a brand-new de novo chromosome assembly is complete, phased, and error-free?',
    equationPreview: 'QV = −10·log₁₀ E_base  ·  k-mer Spectra',
    episodePreviews: [
      { title: 'GenomeScope k-mer Profiles', summary: 'Estimate genome size, heterozygosity, and ploidy from raw reads.' },
      { title: 'BUSCO Gene Completeness', summary: 'Check single-copy vs. duplicated orthologs for false duplications.' },
      { title: 'Merqury QV & Phasing', summary: 'Measure consensus accuracy and maternal/paternal haplotype switches.' },
    ],
  },

  // Biostatistics
  {
    id: 'biostats-foundations',
    subject: 'biostats',
    tier: 'foundations',
    title: 'Sampling, Uncertainty & p-Values',
    status: 'live',
    liveChapterId: 'sampling-pvalues',
    minutes: 28,
    hook: 'Why do underpowered n = 4 mouse studies produce dramatic p < 0.05 hits that fail to replicate?',
    equationPreview: 'SE = σ / √n  ·  Power = 1 − β',
    episodePreviews: [
      { title: 'Sampling Distributions & CLT', summary: 'Skewed single-cell counts converge to Gaussian means as n grows.' },
      { title: 'p-Values & p-Hacking', summary: 'Optional stopping turns nominal 5% false positives into ~20%.' },
      { title: 'SD vs. SEM & Power', summary: 'Separating biological spread from precision and escaping the Winner’s Curse.' },
    ],
  },
  {
    id: 'biostats-mechanisms',
    subject: 'biostats',
    tier: 'mechanisms',
    title: 'Linear Models, ANOVA & Experimental Design',
    status: 'live',
    liveChapterId: 'linear-models-design',
    prerequisiteChapterId: 'sampling-pvalues',
    minutes: 28,
    hook: 'How do t-tests, ANOVA, and regression unify into one 3D plane—and why does pseudoreplication ruin cell studies?',
    equationPreview: 'y = Xβ + Zb + ε  ·  F = MS_between / MS_within',
    episodePreviews: [
      { title: 'Everything Is a Linear Model', summary: 'Fit residual springs on a tilted 3D regression plane.' },
      { title: 'Pseudoreplication & Mixed Models', summary: 'Why pooling 150 cells from 3 mice inflates false positives past 40%.' },
      { title: 'Batch Effects & Simpson’s Paradox', summary: 'Rotating into a hidden confounder reverses the apparent drug effect.' },
    ],
  },
  {
    id: 'biostats-frontiers',
    subject: 'biostats',
    tier: 'frontiers',
    title: 'Multiple Testing, FDR, PCA & Bayes',
    status: 'live',
    liveChapterId: 'high-dim-fdr-pca',
    prerequisiteChapterId: 'sampling-pvalues',
    minutes: 30,
    hook: 'When RNA-seq tests 20,000 genes at p < 0.05, why are ~1,000 hits pure random noise?',
    equationPreview: 'q = p · (m / rank)  ·  P(H|D) ∝ P(D|H)P(H)',
    episodePreviews: [
      { title: 'The Multiple Testing Explosion', summary: 'Watch a 3D wall of 1,000 null genes light up false positives.' },
      { title: 'Benjamini–Hochberg FDR & Volcano Plots', summary: 'Balance discovery rate against missed biology.' },
      { title: 'PCA & Bayesian Updating', summary: 'Rotate high-dimensional cell clouds and beat base-rate neglect.' },
    ],
  },
  {
    id: 'biostats-systems',
    subject: 'biostats',
    tier: 'systems',
    title: 'Survival Analysis, GLMs & Causal DAGs',
    status: 'live',
    liveChapterId: 'survival-causal-bio',
    prerequisiteChapterId: 'sampling-pvalues',
    minutes: 28,
    hook: 'How do real-world biological studies handle censored survival curves, binary counts, and causal traps?',
    equationPreview: 'S(t) = ∏(1 − dᵢ/nᵢ)  ·  logit(p) = Xβ',
    episodePreviews: [
      { title: 'Kaplan–Meier & Right-Censoring', summary: 'See why dropping censored mice distorts median survival.' },
      { title: 'Logistic Regression & Bootstrap', summary: 'Fit S-curves to binary responders and resample non-normal data.' },
      { title: 'Causal DAGs & Collider Bias', summary: 'Discover when controlling for a variable invents a fake link.' },
    ],
  },

  // ML & AI for Biology
  {
    id: 'bio-ai-foundations',
    subject: 'bio-ai',
    tier: 'foundations',
    title: 'Splits, Leakage & The p ≫ n Curse',
    status: 'live',
    liveChapterId: 'ml-leakage-overfitting',
    minutes: 28,
    hook: 'Why do so many 98% accurate bio-ML papers collapse the moment they touch a new patient or protein family?',
    equationPreview: 'Split(Donor)  ·  SeqID ≤ 30%  ·  + λ‖w‖',
    episodePreviews: [
      { title: 'Donor & Homology Leakage', summary: 'Separate whole patients and protein families before training.' },
      { title: 'The p ≫ n Overfitting Trap', summary: 'Tame 20,000-gene noise memorization with L1/L2 regularization.' },
      { title: 'Batch Shortcut Learning', summary: 'Stop deep nets from classifying the microscope instead of disease.' },
    ],
  },
  {
    id: 'bio-ai-mechanisms',
    subject: 'bio-ai',
    tier: 'mechanisms',
    title: 'Metrics, Imbalance & Calibration',
    status: 'live',
    liveChapterId: 'ml-metrics-calibration',
    prerequisiteChapterId: 'ml-leakage-overfitting',
    minutes: 28,
    hook: 'Why does AUROC = 0.96 hide 90% false positives on rare pathogenic variants?',
    equationPreview: 'AUPRC  ·  ECE  ·  Bayes Ceiling',
    episodePreviews: [
      { title: 'Rare-Event Mirage', summary: 'Compare AUROC vs. AUPRC as disease prevalence drops to 0.5%.' },
      { title: 'Asymmetric Lab Costs', summary: 'Tune decision cutoffs for CRISPR hit-calling vs. clinical screens.' },
      { title: 'Calibration & Label Noise', summary: 'Fix overconfident softmax scores and noisy wet-lab ground truth.' },
    ],
  },
  {
    id: 'bio-ai-frontiers',
    subject: 'bio-ai',
    tier: 'frontiers',
    title: 'Embeddings, Manifolds & Interpretability',
    status: 'planned',
    prerequisiteChapterId: 'ml-leakage-overfitting',
    minutes: 30,
    hook: 'How much do UMAP plots warp real biological distances—and when do SHAP scores lie?',
    equationPreview: 'UMAP(n, d)  ·  ESM / scGPT  ·  SHAP ≠ Cause',
    episodePreviews: [
      { title: 'Why UMAP & t-SNE Lie', summary: 'Watch cluster sizes and fake trajectories warp without changing biology.' },
      { title: 'Foundation Model Latent Space', summary: 'Compare linear probes vs. fine-tuning on small wet-lab cohorts.' },
      { title: 'Over-Integration & SHAP Traps', summary: 'Keep real disease signal intact and avoid passenger attributions.' },
    ],
  },
  {
    id: 'bio-ai-systems',
    subject: 'bio-ai',
    tier: 'systems',
    title: 'Distribution Shift, Structure AI & Active Design',
    status: 'planned',
    prerequisiteChapterId: 'ml-leakage-overfitting',
    minutes: 28,
    hook: 'How do you deploy AI safely across new cell lines, AlphaFold complexes, and 96-well assay loops?',
    equationPreview: 'pLDDT vs. PAE  ·  UCB(x) = μ(x) + βσ(x)',
    episodePreviews: [
      { title: 'Out-of-Distribution Collapse', summary: 'Contrast silent point failures with ensemble uncertainty.' },
      { title: 'Reading Structure AI Critically', summary: 'Separate local pLDDT fold confidence from inter-domain PAE.' },
      { title: 'Active Learning & Eval Hygiene', summary: 'Design 96-well plates efficiently and stop benchmark gaming.' },
    ],
  },
];

export function getCoursesByTier(tier: CourseTierId | 'all'): MasterclassCourseSpec[] {
  if (tier === 'all') return MASTERCLASS_COURSES;
  return MASTERCLASS_COURSES.filter((c) => c.tier === tier);
}

export function getCoursesBySubject(subject: SubjectId): MasterclassCourseSpec[] {
  return MASTERCLASS_COURSES.filter((c) => c.subject === subject);
}

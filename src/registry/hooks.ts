export interface RealWorldHook {
  badge: string;
  headline: string;
  application: string;
}

/** Chapter-level curiosity hooks surfaced on Home & Course Catalog */
export const CHAPTER_HOOKS: Record<string, RealWorldHook> = {
  'central-dogma': {
    badge: 'mRNA Vaccines & Life',
    headline: 'How 4 Chemical Letters Build Every Living Creature',
    application: 'Powers mRNA vaccines, genetic medicine, and every cell in your body.',
  },
  'action-potentials': {
    badge: 'Tier 2 · Neuroscience',
    headline: 'How a Thought Races Down a Neuron at 100 m/s Using Salt Ions',
    application: 'Explains reflexes, pain signals, anesthesia, cardiac rhythm, and demyelination.',
  },
  'epigenetics': {
    badge: 'Tier 3 · Gene Memory',
    headline: 'How Identical DNA Builds Both Skin Cells and Neurons—Plus Living Clocks',
    application: 'Powers cellular reprogramming, epigenetic cancer therapy, and synthetic bio-circuits.',
  },
  'atp-synthase': {
    badge: 'Tier 4 · Bioenergetics',
    headline: 'Inside the 9,000 RPM Nanoscale Turbine That Powers Every Heartbeat',
    application: 'Explains why we breathe oxygen, cyanide poisoning, brown-fat warmth, and cellular energy.',
  },
  'pcr-amplification': {
    badge: 'Forensics & Diagnostics',
    headline: 'How Scientists Find 1 Virus Molecule in a Drop of Saliva',
    application: 'Used in viral PCR tests, crime-scene DNA profiling, and ancient DNA recovery.',
  },
  'crispr-cas9': {
    badge: 'Tier 2 · Gene Editing',
    headline: 'How Programmable Molecular Scissors Rewrite Living DNA',
    application: 'Powers FDA-approved sickle-cell therapies, disease modeling, and resilient crops.',
  },
  'mrna-vaccines': {
    badge: 'Tier 3 · Nanomedicine',
    headline: 'How Fragile mRNA Slips Past Blood Defenses Inside a Smart Fat Bubble',
    application: 'Powers rapid-response vaccines, personalized cancer therapies, and gene delivery.',
  },
  'dna-sequencing': {
    badge: 'Tier 4 · Genomics',
    headline: 'How Electrophoresis & Reversible Terminators Read 3 Billion DNA Letters',
    application: 'Drives clinical diagnostics, forensic DNA profiling, cancer genomics, and synthetic biology.',
  },
  'bonding-orbitals': {
    badge: 'Materials & Water',
    headline: 'Why Ice Floats—and Why Life Depends on a 104.5° Bend',
    application: 'Explains salt crystals, protein folding, soap vs. viruses, and liquid water.',
  },
  'enzyme-catalysis': {
    badge: 'Tier 2 · Biochemistry',
    headline: 'How Enzymes Speed Up Life’s Chemistry a Million-Fold at 37°C',
    application: 'Drives digestion, DNA copying, and modern drug design (statins, antivirals).',
  },
  'orbitals-chirality': {
    badge: 'Tier 3 · Quantum Chem',
    headline: 'Why Mirror-Image Molecules Smell Different—and Heal Differently',
    application: 'Explains chemical bond orders, light-sensing vision, and asymmetric drug synthesis.',
  },
  'chemical-equilibrium': {
    badge: 'Tier 4 · Equilibrium',
    headline: 'How Reversible Reactions Push Back—and Feed Half the Planet',
    application: 'Drives Haber-Bosch fertilizer plants, blood oxygen transport, ocean acidification, and batteries.',
  },
  'waves-optics': {
    badge: 'AirPods & Fiber Optics',
    headline: 'How Headphones Erase Jet Engine Noise Using Anti-Sound',
    application: 'Drives active noise cancellation, fiber-optic internet, and LIGO gravitational sensors.',
  },
  'quantum-duality': {
    badge: 'Tier 2 · Quantum World',
    headline: 'How One Electron Passes Through Two Slits at the Same Time',
    application: 'Underpins solar fusion, flash memory, electron microscopes, and quantum computers.',
  },
  'em-induction': {
    badge: 'Tier 3 · Maxwell & Light',
    headline: 'How Spinning Magnets Power Cities—and Regenerate Light Itself',
    application: 'Powers generators, wireless chargers, EV regenerative braking, and radio/Wi-Fi.',
  },
  'thermodynamics-entropy': {
    badge: 'Tier 4 · Energy & Time',
    headline: 'Why Time Flows One Way—and Why Heat Pumps Beat Space Heaters by 4×',
    application: 'Governs power plants, jet turbines, refrigerators, climate heat pumps, and biological metabolism.',
  },
  'vectors-transforms': {
    badge: '3D Engines & AI',
    headline: 'How 4 Numbers Rotate, Shear & Project Entire 3D Worlds',
    application: 'The core math inside Pixar rendering, game engines, robotics, and neural networks.',
  },
  'eigenvalues': {
    badge: 'Tier 2 · Eigen-Geometry',
    headline: 'Which Special Arrows Refuse to Turn When Space Warps?',
    application: 'Powers Google PageRank, PCA dimensionality reduction, quantum observables, and bridge resonance.',
  },
  'fourier-transforms': {
    badge: 'Tier 3 · Signal Prism',
    headline: 'How Your Phone Unmixes a Messy Sound Chord Back Into Pure Notes',
    application: 'Powers MP3/JPEG compression, Shazam, Wi-Fi/5G, noise filtering, and MRI brain scans.',
  },
  'calculus-gradient': {
    badge: 'Tier 4 · Change & AI',
    headline: 'How Slopes, Infinite Slices, and 3D Downhill Steps Train Modern AI',
    application: 'Drives rocket trajectories, neural network backpropagation, economics, and physics engines.',
  },
  'sampling-pvalues': {
    badge: 'PhD Bio Core',
    headline: 'Why Underpowered Mouse Studies Produce Dramatic Hits That Vanish on Replication',
    application: 'Foundation for experimental design, grant power calculations, RNA-seq, and reproducible life sciences.',
  },
  'linear-models-design': {
    badge: 'Tier 2 · Design',
    headline: 'Why Pooling 300 Cells From 3 Mice Invents Fake Hits—and How Mixed Models Fix It',
    application: 'Essential for electrophysiology, imaging, animal cohorts, and multi-batch omics experiments.',
  },
  'high-dim-fdr-pca': {
    badge: 'Tier 3 · Omics & Bayes',
    headline: 'Why 20,000 Gene Tests Mint 1,000 Fake Hits—and Why 95%-Accurate Rare Tests Miss',
    application: 'Core intuition behind DESeq2 volcano plots, single-cell PCA, GWAS, and clinical diagnostics.',
  },
  'survival-causal-bio': {
    badge: 'Tier 4 · Real-World Bio',
    headline: 'Right-Censored Mice, Binary GLMs, Non-Normal Bootstraps & Causal DAG Traps',
    application: 'Powers oncology survival curves, sepsis models, nonparametric CIs, and observational medicine.',
  },
  'ml-leakage-overfitting': {
    badge: 'Bio-ML Core',
    headline: 'Why 98% Accurate Bio-AI Models Collapse on the Very Next Patient or Protein Family',
    application: 'Essential leakage, homology clustering, p ≫ n regularization, and external validation rigor for life sciences AI.',
  },
  'ml-metrics-calibration': {
    badge: 'Tier 2 · Evaluation',
    headline: 'Why AUROC = 0.96 Hides 90% False Positives—and Why 0.99 Softmax Scores Lie',
    application: 'Matches metrics, decision thresholds, calibration, and label QC to real wet-lab budgets and patient risk.',
  },
  'bioinformatics-fundamentals': {
    badge: 'Genomics Core',
    headline: 'SAM Flags, Broken Hi-C Pairs, HiFi N50 & Silent Off-by-One AGP Bugs',
    application: 'Essential alignment, filtering, sequencing-tech, and coordinate hygiene for every genomics pipeline.',
  },
};

/** Episode-level real-world hooks surfaced in Inspector, Home Quick-Launch & Episode Cards */
export const EPISODE_HOOKS: Record<string, RealWorldHook> = {
  // Biology
  'central-dogma/blueprint': {
    badge: 'Data Storage',
    headline: '2 meters of error-checked code packed inside a microscopic nucleus',
    application: 'DNA stores ~215 million gigabytes per gram—denser than any silicon chip.',
  },
  'central-dogma/transcription': {
    badge: 'Working Copy',
    headline: 'Why cells photocopy a gene into mRNA instead of risking the master DNA',
    application: 'Modern mRNA vaccines deliver this exact temporary message to train immunity.',
  },
  'central-dogma/splicing': {
    badge: 'Modular Code',
    headline: 'How ~20,000 human genes build over 100,000 distinct proteins',
    application: 'Alternative splicing edits one pre-mRNA transcript in multiple ways.',
  },
  'central-dogma/codons': {
    badge: '3-Bit Words',
    headline: 'Why nature settled on 3-letter words instead of 2 or 4',
    application: '2 bases give only 16 words (too few for 20 amino acids); 3 bases give 64.',
  },
  'central-dogma/translation': {
    badge: 'Nano-Assembler',
    headline: 'Inside the molecular 3D printer linking 15 amino acids per second',
    application: 'Many antibiotics work by selectively jamming bacterial ribosomes.',
  },
  'central-dogma/folding': {
    badge: 'Shape = Function',
    headline: 'How 1 typo in 3 billion letters bends red blood cells into sickles',
    application: 'AlphaFold won the Nobel Prize for predicting this 3D folding step.',
  },

  // Biology: ATP Synthase & Cellular Respiration
  'atp-synthase/electron-chain': {
    badge: 'Why We Breathe O₂',
    headline: 'Oxygen is the molecular drain plug that keeps cellular electrons moving',
    application: 'Explains hypoxia, cyanide poisoning at Complex IV, and aerobic endurance.',
  },
  'atp-synthase/proton-dam': {
    badge: 'Chemiosmotic Battery',
    headline: 'A 36-million-volt-per-meter electric field across a 5 nm membrane',
    application: 'Peter Mitchell’s Nobel-winning discovery connecting pH gradients to cellular energy.',
  },
  'atp-synthase/rotary-turbine': {
    badge: '9,000 RPM Nano-Motor',
    headline: 'The world’s smallest rotary engine mints 3 ATP every full 360° turn',
    application: 'Recycles roughly your entire body weight in ATP every single day.',
  },
  'atp-synthase/uncouplers-heat': {
    badge: 'Brown Fat Heater',
    headline: 'How newborn babies and hibernating bears generate warmth without shivering',
    application: 'Contrasts regulated UCP1 thermogenesis with toxic chemical uncouplers like DNP.',
  },

  // Biotechnology: DNA Sequencing & Gel Electrophoresis
  'dna-sequencing/gel-sieving': {
    badge: 'Run to Red (+)',
    headline: 'Why small DNA strands sprint ahead through agarose pores — and why too much voltage ruins the gel',
    application: 'The everyday workhorse verifying PCR amplicons, plasmids, and CRISPR edits in every bio lab.',
  },
  'dna-sequencing/band-sizing': {
    badge: 'Logarithmic Ruler',
    headline: 'How forensic & clinical labs read invisible mutations straight from a multi-band DNA ladder',
    application: 'Powers RFLP mutation screening, restriction mapping, and STR DNA fingerprinting.',
  },
  'dna-sequencing/sanger-ddntp': {
    badge: 'Missing Oxygen Trick',
    headline: 'Removing a single 3′-OH oxygen atom unlocked the first Human Genome Project',
    application: 'Gold-standard validation for clinical mutations, plasmids, and CRISPR edit confirmation.',
  },
  'dna-sequencing/next-gen-illumina': {
    badge: 'Billion-Read Camera',
    headline: 'How reversible fluorescent terminators dropped whole-genome sequencing from $3B to <$200',
    application: 'Powers rapid newborn genomics, liquid cancer biopsies, and real-time pathogen tracking.',
  },

  // Biology: Action Potentials
  'action-potentials/resting-battery': {
    badge: 'Living Battery',
    headline: 'Up to 40% of brain energy simply charges the −70 mV ion membrane',
    application: 'Maintains readiness for millisecond reactions across billions of neurons.',
  },
  'action-potentials/threshold-spike': {
    badge: 'All-or-None',
    headline: 'Why a whisper and a shout produce the exact same +35 mV spike height',
    application: 'Nerves encode strength via firing frequency, not taller voltage.',
  },
  'action-potentials/repolarization': {
    badge: 'One-Way Traffic',
    headline: 'Why nerve impulses never echo backward into the neuron body',
    application: 'Inactivated Na⁺ gates enforce clean directional signaling.',
  },
  'action-potentials/myelin-leap': {
    badge: 'Saltatory Jump',
    headline: 'How fatty myelin wrapping boosts brain speed by 50×',
    application: 'Demyelination slows this exact node-to-node leap in multiple sclerosis.',
  },

  // Biology: Epigenetics
  'epigenetics/chromatin-switch': {
    badge: 'DNA Dimmer',
    headline: 'Acetyl tags loosen DNA spools to turn silent genes bright green',
    application: 'Reversible chromatin remodeling controls cell identity without mutations.',
  },
  'epigenetics/methylation': {
    badge: 'Cellular Memory',
    headline: 'How methyl locks silence unused genes across a lifetime of divisions',
    application: 'Basis of epigenetic clocks and targeted demethylating oncology drugs.',
  },
  'epigenetics/toggle-switch': {
    badge: 'Bio Flip-Flop',
    headline: 'Two mutually blocking genes store a 1-bit memory inside living bacteria',
    application: 'Core building block of synthetic biology and natural cell-fate forks.',
  },
  'epigenetics/repressilator': {
    badge: 'Living Clock',
    headline: 'Three genes inhibiting each other in a ring never stop ticking',
    application: 'Mirrors the feedback timers driving circadian sleep-wake rhythms.',
  },

  // Biotechnology
  'pcr-amplification/denaturation': {
    badge: 'Thermal Unzip',
    headline: 'Replacing complex cellular enzymes with a 95°C blast of heat',
    application: 'Separates double-stranded DNA in 15 seconds flat without breaking backbones.',
  },
  'pcr-amplification/annealing': {
    badge: 'Molecular GPS',
    headline: 'Pinpointing one 200-letter target inside 3 billion letters of genome',
    application: 'Custom primers act like Ctrl+F search queries for forensic and diagnostic labs.',
  },
  'pcr-amplification/extension': {
    badge: 'Extremophile Tech',
    headline: 'How a Yellowstone hot-spring microbe revolutionized modern biology',
    application: 'Taq polymerase survives boiling cycles that destroy human enzymes.',
  },
  'pcr-amplification/amplification': {
    badge: '2ⁿ Explosion',
    headline: '30 cycles turn 1 invisible strand into 1,073,741,824 copies',
    application: 'Makes trace viral RNA or 40,000-year-old Neanderthal DNA measurable.',
  },

  // Biotechnology: CRISPR-Cas9
  'crispr-cas9/pam-scan': {
    badge: 'Molecular Barcode',
    headline: 'How Cas9 skips 90% of the genome to find one docking tag',
    application: 'Recognizing 5′-NGG-3′ lets Cas9 scan billions of letters in seconds.',
  },
  'crispr-cas9/r-loop': {
    badge: 'Programmable GPS',
    headline: 'Swapping 20 RNA letters aims the same protein at any gene',
    application: 'Forming a full R-loop confirms the exact target before any cut happens.',
  },
  'crispr-cas9/cleavage': {
    badge: 'Dual Scissors',
    headline: 'Two independent enzyme blades snip opposite DNA strands in sync',
    application: 'Disabling one blade created base editors that rewrite single letters without breaks.',
  },
  'crispr-cas9/repair': {
    badge: 'The Cell Edits Itself',
    headline: 'Cas9 only cuts — the cell’s repair crew writes the final code',
    application: 'HDR inserts corrected genes; NHEJ cleanly silences harmful alleles.',
  },

  // Biotechnology: mRNA Vaccines
  'mrna-vaccines/mrna-armor': {
    badge: 'Nobel Discovery',
    headline: 'Swapping one stealth letter silences alarms and unlocks massive protein output',
    application: 'Modified m¹Ψ chemistry enabled rapid clinical mRNA vaccine development.',
  },
  'mrna-vaccines/lnp-shell': {
    badge: 'Fat Shuttle',
    headline: 'Four precision lipids wrap fragile RNA inside an 80-nanometer bubble',
    application: 'Shields genetic cargo from RNases and steers it into target cells.',
  },
  'mrna-vaccines/ph-escape': {
    badge: 'Acid Trigger',
    headline: 'Neutral in the bloodstream, positive inside endosomes to pop open cleanly',
    application: 'pH-switchable lipids solve RNA delivery’s hardest barrier.',
  },
  'mrna-vaccines/immune-memory': {
    badge: 'Lasting Guard',
    headline: 'The mRNA fades in days — your trained B and T cells stand watch for years',
    application: 'Trains adaptive immunity without introducing any live replicating pathogen.',
  },

  // Chemistry
  'bonding-orbitals/valence': {
    badge: 'Reactivity Rule',
    headline: 'Why Neon refuses to react while Sodium explodes in water',
    application: 'Everything in chemistry comes down to filling or emptying the outer shell.',
  },
  'bonding-orbitals/ionic': {
    badge: 'Electron Heist',
    headline: 'Turn a reactive metal and a toxic gas into edible table salt',
    application: 'Na⁺ and Cl⁻ ions power every nerve impulse in your brain.',
  },
  'bonding-orbitals/covalent': {
    badge: 'Quantum Truce',
    headline: 'How shared electron clouds weld carbon lifeforms together',
    application: 'Builds diamond lattices, plastics, and the unbreakable spine of DNA.',
  },
  'bonding-orbitals/polarity': {
    badge: 'Life’s Solvent',
    headline: 'The unequal tug-of-war that makes water stick, climb trees & fold DNA',
    application: 'Without water’s 104.5° polar bend, oceans would boil away below 0°C.',
  },

  // Chemistry: Enzyme Catalysis
  'enzyme-catalysis/energy-hill': {
    badge: 'Lowered Barrier',
    headline: 'Why sugar burns slowly on a desk yet powers cells instantaneously',
    application: 'Enzymes drop the Eₐ hill sharply without changing overall reaction energy ΔG.',
  },
  'enzyme-catalysis/induced-fit': {
    badge: 'Molecular Hug',
    headline: 'Flexible protein jaws close tightly around the transition state to snap bonds',
    application: 'Induced fit gives enzymes extreme precision across thousands of cellular molecules.',
  },
  'enzyme-catalysis/michaelis': {
    badge: 'Traffic Limit',
    headline: 'Why reaction rate hits a speed ceiling even with endless raw fuel',
    application: 'Used in liver drug metabolism, toxicology, and industrial bioreactors.',
  },
  'enzyme-catalysis/inhibition': {
    badge: 'Pharmacology',
    headline: 'How drug molecules mimic natural substrates to pause runaway pathways',
    application: 'Basis of statins, ACE inhibitors, and reversible therapeutic blockers.',
  },

  // Chemistry: Orbitals & Chirality
  'orbitals-chirality/sigma-bonding': {
    badge: 'Electron Waves',
    headline: 'Bonds form when electron waves add up — and break across a red node',
    application: 'Predicts stability and magnetism of molecules from H₂ to O₂.',
  },
  'orbitals-chirality/pi-overlap': {
    badge: 'Locked Rotation',
    headline: 'Sideways p-orbitals weld double bonds flat — enabling vision’s light switch',
    application: 'Photoisomerization of retinal π-bonds initiates human sight.',
  },
  'orbitals-chirality/enantiomers': {
    badge: 'Handed Molecules',
    headline: 'Spin a mirror-image molecule 360° and it still refuses to match',
    application: 'Chirality defines DNA helices, amino acids, and taste/scent molecules.',
  },
  'orbitals-chirality/receptor-lock': {
    badge: 'Drug Selectivity',
    headline: 'Your receptors are chiral gloves — only the matching handedness fits',
    application: 'Drives modern stereoselective pharmaceutical synthesis.',
  },

  // Chemistry: Chemical Equilibrium & Le Chatelier
  'chemical-equilibrium/dynamic-rates': {
    badge: 'Never Frozen',
    headline: 'At equilibrium, molecules keep reacting nonstop — forward and reverse simply tie',
    application: 'Explains hemoglobin O₂ loading in lungs and unloading in active muscles.',
  },
  'chemical-equilibrium/le-chatelier': {
    badge: 'Nature Pushes Back',
    headline: 'Squeeze 4 moles of gas with a piston and chemistry condenses them into 2 moles to fight back',
    application: 'Explains fizzing soda bottles, high-pressure reactors, and deep-sea gas solubility.',
  },
  'chemical-equilibrium/reaction-quotient': {
    badge: 'Thermodynamic GPS',
    headline: 'One ratio (Q vs. K) predicts which way every reaction rolls down the free-energy valley',
    application: 'Separates kinetic speed (catalysts) from thermodynamic destination (K) in drug & plant design.',
  },
  'chemical-equilibrium/haber-bosch': {
    badge: 'Feeding 4 Billion',
    headline: 'Why the world’s most important reactor runs at 450°C even though cold favors higher yield',
    application: 'Synthesizes ~150 million tons of ammonia per year — supplying half the nitrogen in human protein.',
  },

  // Physics
  'waves-optics/wave-types': {
    badge: 'Energy Without Matter',
    headline: 'Why a stadium wave races around the arena while fans stay in their seats',
    application: 'Earthquakes send fast longitudinal P-waves before destructive transverse S-waves.',
  },
  'waves-optics/wave-params': {
    badge: 'Power & Pitch',
    headline: 'Why a tsunami twice as tall carries four times the destructive energy',
    application: 'Wave energy scales with amplitude squared (E ∝ A²) across sound, water & light.',
  },
  'waves-optics/superposition': {
    badge: 'Anti-Sound',
    headline: 'Adding two loud sounds together to create total silence',
    application: 'Noise-canceling headphones sample cabin roar and play its 180°-shifted twin.',
  },
  'waves-optics/refraction': {
    badge: 'Bending Light',
    headline: 'Why a straw looks broken in water—and how diamonds trap sparkle',
    application: 'Snell’s Law guides laser pulses across oceans inside hair-thin fiber optics.',
  },

  // Physics: Quantum Duality
  'quantum-duality/double-slit': {
    badge: 'Wave-Particle Twist',
    headline: 'Fired one dot at a time, electrons still paint interference stripes',
    application: 'Confirmed across photons, electrons, atoms, and even huge organic molecules.',
  },
  'quantum-duality/which-path': {
    badge: 'Quantum Erasure',
    headline: 'Checking which slit an electron took snaps fringes into two plain bands',
    application: 'Information leakage into the environment destroys quantum superposition.',
  },
  'quantum-duality/wavepacket': {
    badge: 'Cosmic Speed Limit',
    headline: 'Pin down where a particle is, and its speed inevitably blurs',
    application: 'Prevents atoms from collapsing and drives zero-point vacuum energy.',
  },
  'quantum-duality/tunneling': {
    badge: 'Through the Wall',
    headline: 'How protons fuse inside the Sun despite lacking the energy to collide',
    application: 'Powers STM atomic imaging, alpha decay, and modern flash SSD chips.',
  },

  // Physics: EM Induction
  'em-induction/flux-loop': {
    badge: 'Field Catcher',
    headline: 'Tilt a single loop from 0° to 90° and magnetic flux vanishes cleanly',
    application: 'Rotating loops convert wind, hydro, and steam into alternating current.',
  },
  'em-induction/faraday-coil': {
    badge: 'Motion = Voltage',
    headline: 'A stationary magnet makes zero power — motion through a coil lights the grid',
    application: 'Principle behind transformers, guitar pickups, and induction cooktops.',
  },
  'em-induction/lenz-law': {
    badge: 'Nature Pushes Back',
    headline: 'Why induced currents drag against magnets — recharging EV batteries downhill',
    application: 'Powers magnetic eddy-current braking on roller coasters and trains.',
  },
  'em-induction/em-wave': {
    badge: 'Unified Light',
    headline: 'Changing E creates B, changing B creates E — marching forever at light speed',
    application: 'Connects electricity, magnetism, Wi-Fi, visible color, and X-rays.',
  },

  // Physics: Thermodynamics, Heat Engines & Entropy
  'thermodynamics-entropy/microstate-entropy': {
    badge: 'Arrow of Time',
    headline: 'Perfume never un-mixes into the bottle purely because disorder has trillions more ways to happen',
    application: 'Explains irreversibility, ice melting, diffusion, and why living cells must export heat.',
  },
  'thermodynamics-entropy/pv-heat-engine': {
    badge: 'Heat to Motion',
    headline: 'Compress gas cold, expand it hot — the area inside the PV loop is pure mechanical work',
    application: 'Powers steam turbines, internal combustion engines, and Stirling generators.',
  },
  'thermodynamics-entropy/carnot-limit': {
    badge: 'Cosmic Ceiling',
    headline: 'Why even a frictionless engine can never hit 100% efficiency without an absolute-zero sink',
    application: 'Sets the theoretical efficiency ceiling of nuclear, solar-thermal, and jet engines.',
  },
  'thermodynamics-entropy/heat-pump-cop': {
    badge: '400% Heating',
    headline: 'Run an engine backwards to move 4 units of outdoor heat indoors per 1 unit of electricity',
    application: 'Powers home air conditioners, refrigerators, EV cabin heaters, and low-carbon building heating.',
  },

  // Mathematics
  'vectors-transforms/vectors': {
    badge: 'Spatial Coordinates',
    headline: 'How two unit steps reach every pixel on your screen',
    application: 'Wind velocity, GPS offsets, and word embeddings in AI are all vectors.',
  },
  'vectors-transforms/basis': {
    badge: 'Secret Shortcut',
    headline: 'Know where 2 arrows land, and you know where infinity points land',
    application: 'Linearity lets GPUs transform millions of 3D vertices with 4 numbers.',
  },
  'vectors-transforms/matrices': {
    badge: 'Space Warping',
    headline: 'Rotating, shearing & aiming 3D cameras with a 2×2 grid of numbers',
    application: 'Every frame in a video game multiplies vertex vectors by camera matrices.',
  },
  'vectors-transforms/determinant': {
    badge: 'Invertibility Test',
    headline: 'The single number that warns when 3D space collapses flat',
    application: 'Used in Jacobian calculus, physics simulations, and normalizing flows in ML.',
  },

  // Mathematics: Eigenvalues
  'eigenvalues/span-lock': {
    badge: 'Invariant Line',
    headline: 'Catch the exact direction where matrix multiplication acts like plain scaling',
    application: 'Reveals natural vibration axes of skyscrapers, molecules, and spinning objects.',
  },
  'eigenvalues/eigenvalue': {
    badge: 'Hidden Shortcut',
    headline: 'Two quick mental checks verify every eigenvalue problem in seconds',
    application: 'Sum equals trace; product equals determinant — works in any dimension.',
  },
  'eigenvalues/powers': {
    badge: 'PageRank Engine',
    headline: 'Why multiplying a matrix repeatedly drives every state toward one axis',
    application: 'Drives Google PageRank, Markov chain equilibria, and population dynamics.',
  },
  'eigenvalues/stability': {
    badge: 'Imaginary λ',
    headline: 'When no real line survives a transform, imaginary numbers signal rotation',
    application: 'Predicts orbits, AC circuits, and whether a mechanical system oscillates or explodes.',
  },

  // Mathematics: Fourier Transforms
  'fourier-transforms/winding-machine': {
    badge: 'Resonance Trap',
    headline: 'Wrap a signal around a circle — its center of mass leaps off zero on hidden notes',
    application: 'Turns messy time vibrations into exact constituent frequencies.',
  },
  'fourier-transforms/harmonics': {
    badge: 'Square From Sine',
    headline: 'Stacking odd sine ripples builds razor-sharp digital square pulses',
    application: 'Explains musical instrument timbre and digital clock harmonics.',
  },
  'fourier-transforms/spectrum': {
    badge: 'Frequency Prism',
    headline: 'Every messy wave splits neatly into clean side-by-side tone bars',
    application: 'Shazam matches songs in milliseconds using peak fingerprints in this spectrum.',
  },
  'fourier-transforms/filtering': {
    badge: 'Compression Magic',
    headline: 'Drop tiny high-frequency noise bars to clean audio & shrink files 10×',
    application: 'Core engine behind MP3 audio, JPEG images, and medical MRI denoising.',
  },

  // Mathematics: Calculus, Integrals & Gradient Descent
  'calculus-gradient/derivative-tangent': {
    badge: 'Instant Slope',
    headline: 'Zoom in until a curved mountain looks flat — catching f′(x) = 0 finds every peak and valley',
    application: 'Used in orbital mechanics, speedometer calculus, economics, and structural optimization.',
  },
  'calculus-gradient/riemann-integral': {
    badge: 'Infinite Slices',
    headline: 'Slice any messy curve into thinner and thinner bars until stair-step error disappears',
    application: 'Computes rocket distance from velocity, battery charge, probability, and 3D volumes.',
  },
  'calculus-gradient/fundamental-theorem': {
    badge: 'The Grand Link',
    headline: 'Total accumulated area keeps rising until the rate curve crosses zero — differentiation undoes integration',
    application: 'Unifies differential equations across fluid dynamics, electromagnetism, and pharmacokinetics.',
  },
  'calculus-gradient/gradient-descent': {
    badge: 'How AI Learns',
    headline: 'Step downhill along −α∇L to train billion-parameter AI models — without exploding to NaN',
    application: 'Core optimization engine behind ChatGPT, AlphaFold, robotics, and modern deep learning.',
  },

  // Biostatistics: Sampling, Uncertainty & p-Values
  'sampling-pvalues/clt-sampling': {
    badge: 'Taming Skew',
    headline: 'Even wildly skewed single-cell counts average into a tight bell curve as n grows',
    application: 'Explains why sample means follow Gaussian math in flow cytometry, qPCR, and clinical trials.',
  },
  'sampling-pvalues/pvalues-phacking': {
    badge: 'Optional Stopping',
    headline: 'Peeking at p after every new mouse silently turns a 5% error rate into ~20%',
    application: 'Drives pre-registration, clinical stopping boundaries, and NIH rigor guidelines.',
  },
  'sampling-pvalues/sd-sem-ci': {
    badge: 'Error Bar Trap',
    headline: 'Adding more replicates shrinks SEM bars to near zero while biological spread stays huge',
    application: 'Essential for reading Nature/Cell figures without mistaking precision of the mean for uniform cells.',
  },
  'sampling-pvalues/power-winners-curse': {
    badge: 'Replication Crisis',
    headline: 'Low-power pilot hits systematically exaggerate true drug effects by 2× or more',
    application: 'Prevents wasted follow-up PhD years chasing noise-inflated preliminary results.',
  },

  // Biostatistics: Linear Models, ANOVA & Experimental Design
  'linear-models-design/linear-model-springs': {
    badge: 'One Unifying Law',
    headline: 't-tests, ANOVA, and regression are all the exact same residual-spring machine',
    application: 'Replaces memorized test flowcharts with y = Xβ + ε across R, Python, and Prism.',
  },
  'linear-models-design/anova-f-ratio': {
    badge: 'Signal / Noise',
    headline: 'One F-ratio shields multi-dose screens from 40% false-positive explosion',
    application: 'Standard gatekeeper before Tukey HSD comparisons in drug and dose-response studies.',
  },
  'linear-models-design/pseudoreplication-mixed': {
    badge: '#1 Bio PhD Trap',
    headline: 'Treating nested cells as independent mice pushes false positives past 40%',
    application: 'Drives superplots, lme4 random intercepts, and NIH-compliant animal statistics.',
  },
  'linear-models-design/confounding-simpson': {
    badge: '3D Reversal',
    headline: 'Rotate one hidden batch axis and a “toxic” drug flips into a lifesaver',
    application: 'Motivates blocking and randomization across sequencing lanes, gels, and cages.',
  },

  // Biostatistics: Multiple Testing, FDR, PCA & Bayes
  'high-dim-fdr-pca/multiple-testing-wall': {
    badge: 'Noise Wall',
    headline: 'Testing 1,000 null genes at p < 0.05 lights up ~50 fake hits automatically',
    application: 'Explains GWAS thresholds (5×10⁻⁸) and multiple-testing correction in genomics.',
  },
  'high-dim-fdr-pca/fdr-volcano-plot': {
    badge: 'RNA-seq Core',
    headline: 'Slide one FDR plane to keep real hits while starving false discoveries',
    application: 'Standard decision plot across DESeq2, proteomics, and CRISPR screens.',
  },
  'high-dim-fdr-pca/pca-cloud-rotation': {
    badge: 'Eigen-Axis',
    headline: 'One unscaled housekeeping gene hijacks PC1 until you Z-score standardize',
    application: 'Prevents misleading clustering in single-cell RNA-seq and metabolomics.',
  },
  'high-dim-fdr-pca/bayes-base-rate': {
    badge: 'Base-Rate Trap',
    headline: 'At 1% prevalence, a 90%-specific test flags mostly healthy people',
    application: 'Essential for cancer biomarker screening and sequential confirmatory testing.',
  },

  // Biostatistics: Survival Analysis, GLMs & Causal DAGs
  'survival-causal-bio/kaplan-meier-censoring': {
    badge: 'Survival Analysis',
    headline: 'Deleting alive study-end mice makes your drug look dramatically worse',
    application: 'Core method for oncology progression-free survival and preclinical trials.',
  },
  'survival-causal-bio/logistic-glm-curve': {
    badge: 'Binary GLMs',
    headline: 'Straight lines predict impossible −20% and +130% probabilities',
    application: 'Foundation for clinical risk models, odds ratios, and count GLMs (DESeq2).',
  },
  'survival-causal-bio/bootstrap-permutation': {
    badge: 'Assumption-Free',
    headline: 'Build honest CIs from bimodal biology with zero bell-curve assumptions',
    application: 'Works for medians, fold-change ratios, hazard ratios, and custom metrics.',
  },
  'survival-causal-bio/causal-dags-collider': {
    badge: 'Causal Trap',
    headline: 'Controlling for a collider invents fake correlations out of thin air',
    application: 'Prevents Berkson’s paradox and over-adjustment in clinical cohort research.',
  },

  // ML & AI for Biology: Wave 1
  'ml-leakage-overfitting/donor-cell-leakage': {
    badge: '#1 Bio-ML Bug',
    headline: 'Splitting single cells randomly turns donor memorization into a fake 98% score',
    application: 'Explains why grouped patient/biopsy cross-validation is mandatory in single-cell and digital pathology AI.',
  },
  'ml-leakage-overfitting/sequence-homology-leakage': {
    badge: 'Sequence Trap',
    headline: 'At 90% sequence identity, your protein model is just looking up close cousins',
    application: 'Core benchmark rule behind AlphaFold, ESM, and scaffold splits in drug discovery.',
  },
  'ml-leakage-overfitting/p-greater-than-n-overfitting': {
    badge: 'Omics Curse',
    headline: 'With 30 patients and 20,000 genes, pure coin-flip noise hits 100% training accuracy',
    application: 'Motivates L1/L2 regularization (LASSO, Ridge, ElasticNet) and nested feature selection.',
  },
  'ml-leakage-overfitting/shortcut-batch-artifacts': {
    badge: 'Site Shift',
    headline: 'A 97% classifier collapses to chance the day it runs on a different hospital’s microscope',
    application: 'Shows why balanced acquisition and external-site validation catch spurious shortcuts.',
  },

  // ML & AI for Biology: Wave 2
  'ml-metrics-calibration/auroc-vs-auprc': {
    badge: 'Rare Events',
    headline: 'AUROC stays frozen near 0.96 while red false positives drown your rare-variant hits',
    application: 'Critical for variant pathogenicity prediction, rare cell discovery, and virtual drug screening.',
  },
  'ml-metrics-calibration/asymmetric-threshold-cost': {
    badge: 'Cost Theory',
    headline: 'Blindly using τ = 0.50 assumes a missed diagnosis costs the exact same as one extra assay',
    application: 'Guides cutoff tuning for CRISPR hit validation vs. high-sensitivity clinical triage.',
  },
  'ml-metrics-calibration/softmax-calibration-temp': {
    badge: 'Honest Scores',
    headline: 'Fix 98%-confident neural networks in one parameter without losing a single point of accuracy',
    application: 'Prepares deep-learning probabilities for Bayesian clinical fusion and active learning loops.',
  },
  'ml-metrics-calibration/label-noise-bayes-ceiling': {
    badge: 'Data-Centric AI',
    headline: 'No transformer can beat 25% noisy assay labels—bigger nets just memorize the errors',
    application: 'Justifies investing in triplicate QC and label adjudication before scaling model size.',
  },

  // Bioinformatics Fundamentals
  'bioinformatics-fundamentals/sam-flags-mapq': {
    badge: 'BAM Hygiene',
    headline: 'MAPQ = 0 does not mean zero errors—it means total ambiguity or unmapped reads',
    application: 'Prevents secondary alignments and multi-mappers from silently corrupting variant and RNA counts.',
  },
  'bioinformatics-fundamentals/hic-pair-filtering': {
    badge: 'Pipeline Bug',
    headline: 'Why one reversed samtools flag turns a million Hi-C contacts into an empty BAM file',
    application: 'Essential for genome scaffolding, 3D chromatin structure (HiC-Pro / Juicer), and paired FASTQ extraction.',
  },
  'bioinformatics-fundamentals/seq-tech-depth': {
    badge: 'De Novo Assembly',
    headline: 'Tripling Illumina depth still cannot jump across an 8 kb repeat—long HiFi reads can',
    application: 'Guides sequencing budget decisions between 150 bp Illumina, 20 kb PacBio HiFi, and Hi-C scaffolding.',
  },
  'bioinformatics-fundamentals/agp-bed-coordinates': {
    badge: 'Off-by-One Guard',
    headline: 'One unadjusted BED/SAM boundary shifts every downstream peak, motif, and scaffold join',
    application: 'Eliminates silent coordinate drift during genome assembly curation and AGP validation.',
  },
};

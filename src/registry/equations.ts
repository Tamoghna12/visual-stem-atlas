export interface EpisodeFormulaSpec {
  formula: string;
  variables: Array<{ sym: string; desc: string }>;
  components: string[];
}

export const EPISODE_EQUATIONS: Record<string, EpisodeFormulaSpec> = {
  // Biology: Central Dogma
  'central-dogma/blueprint': {
    formula: '%A = %T,  %C = %G   (2 H-bonds vs 3 H-bonds)',
    variables: [
      { sym: 'A ↔ T', desc: 'Adenine pairs with Thymine via 2 hydrogen bonds' },
      { sym: 'C ↔ G', desc: 'Cytosine pairs with Guanine via 3 hydrogen bonds' },
    ],
    components: ['Sugar-phosphate helical backbones', 'Purine & pyrimidine base rungs', 'Hydrogen-bond bridge'],
  },
  'central-dogma/transcription': {
    formula: "3'→5' DNA Template  ⇒  5'→3' pre-mRNA (T → U)",
    variables: [
      { sym: 'RNAP', desc: 'RNA polymerase unwinds DNA and synthesizes mRNA' },
      { sym: 'U', desc: 'Uracil replaces Thymine to pair with Adenine' },
    ],
    components: ['Template DNA strand', 'RNA Polymerase clamp', 'Growing single-stranded mRNA'],
  },
  'central-dogma/splicing': {
    formula: 'pre-mRNA (Exon₁ − Intron − Exon₂)  ⇒  Exon₁ + Exon₂',
    variables: [
      { sym: 'Exon', desc: 'Coding sequence retained in mature mRNA' },
      { sym: 'Intron', desc: 'Non-coding lariat excised by the spliceosome' },
    ],
    components: ['Coding exon segments', 'Excised intron lariat', 'Spliced mature mRNA'],
  },
  'central-dogma/codons': {
    formula: '4³ = 64 Codons  →  20 Amino Acids + 3 Stops',
    variables: [
      { sym: 'AUG', desc: 'Universal Start codon (Methionine)' },
      { sym: 'UAA/UAG/UGA', desc: 'Release-factor Stop codons' },
    ],
    components: ['Non-overlapping 3-base reading frame', 'Start & Stop triplet markers'],
  },
  'central-dogma/translation': {
    formula: 'mRNA Codon + tRNA Anticodon  ⇒  Peptide Bond (n − 1 H₂O)',
    variables: [
      { sym: 'tRNA', desc: 'Adaptor matching 3-base anticodon to specific amino acid' },
      { sym: '60S + 40S', desc: 'Large & small ribosomal subunits catalyzing peptide bonds' },
    ],
    components: ['Ribosome A/P/E sites', 'Charged tRNA adaptors', 'Nascent polypeptide chain'],
  },
  'central-dogma/folding': {
    formula: 'GAG (Glu, hydrophilic)  →  GUG (Val, hydrophobic)',
    variables: [
      { sym: 'ΔG < 0', desc: 'Spontaneous folding driven by hydrophobic core packing' },
      { sym: 'Glu → Val', desc: 'Single-base missense swap altering surface polarity' },
    ],
    components: ['Folded 3D functional conformation', 'Point-mutated misfolded ribbon'],
  },

  // Biology: Action Potentials & Neurons (Tier 2 Mechanisms)
  'action-potentials/resting-battery': {
    formula: 'V_rest ≈ −70 mV   (Pump: 3 Na⁺ out, 2 K⁺ in per ATP)',
    variables: [
      { sym: 'ATPase', desc: 'Active pump maintaining steep Na⁺ outside / K⁺ inside gradients' },
    ],
    components: ['Phospholipid bilayer slab', 'Teal Na⁺/K⁺ pump', 'Ion pool gradients'],
  },
  'action-potentials/threshold-spike': {
    formula: 'Vₘ ≥ −55 mV  ⇒  Na⁺ Influx  ⇒  Peak ≈ +35 mV',
    variables: [
      { sym: '−55 mV', desc: 'All-or-none threshold opening voltage-gated Na⁺ channels' },
    ],
    components: ['Amber voltage-gated Na⁺ channel', 'Synced Vₘ(t) spike curve'],
  },
  'action-potentials/repolarization': {
    formula: 'K⁺ Efflux  ⇒  +35 mV → −85 mV (Refractory) → −70 mV',
    variables: [
      { sym: '−85 mV', desc: 'Brief hyperpolarization ensuring one-way signal travel' },
    ],
    components: ['Indigo voltage-gated K⁺ channel', 'Outward K⁺ ion flux'],
  },
  'action-potentials/myelin-leap': {
    formula: 'v_myelin ≈ 100 m/s   vs.   v_bare ≈ 1–2 m/s',
    variables: [
      { sym: 'Nodes', desc: 'Exposed Nodes of Ranvier where Na⁺ channels regenerate the spike' },
    ],
    components: ['Myelinated golden-wrapped axon', 'Bare red comparison axon'],
  },

  // Biology: Epigenetics & Gene Circuits (Tier 3 Frontiers)
  'epigenetics/chromatin-switch': {
    formula: 'Lys–NH₃⁺ + Acetyl (neutral)  ⇒  Neutral Amide → Open Euchromatin',
    variables: [
      { sym: 'Ac', desc: 'Acetyl marks neutralize positive histone charge so DNA loosens' },
    ],
    components: ['3 histone nucleosome spools', 'Green acetyl markers'],
  },
  'epigenetics/methylation': {
    formula: 'CpG + SAM (–CH₃)  ⇒  Silenced Promoter (DNMT1 memory)',
    variables: [
      { sym: '–CH₃', desc: 'Methyl groups copied across replication to lock cell fate' },
    ],
    components: ['Red methyl octahedron locks', 'Compacted heterochromatin'],
  },
  'epigenetics/toggle-switch': {
    formula: 'dA/dt = α/(1 + Bⁿ) − A,   dB/dt = α/(1 + Aⁿ) − B',
    variables: [
      { sym: 'n', desc: 'Hill cooperativity enabling sharp bistable switching' },
    ],
    components: ['Mutually repressing Gene A & B spheres'],
  },
  'epigenetics/repressilator': {
    formula: 'A ⊣ B ⊣ C ⊣ A   (3-gene delayed negative loop)',
    variables: [
      { sym: '2π/3', desc: '120° phase shift between successive protein peaks' },
    ],
    components: ['3-node pulsing repressilator ring'],
  },

  // Biology: ATP Synthase & Cellular Respiration (Tier 4 Systems)
  'atp-synthase/electron-chain': {
    formula: 'NADH + ½O₂ + H⁺  ⇒  NAD⁺ + H₂O   (ΔG°′ ≈ −220 kJ/mol)',
    variables: [
      { sym: 'O₂', desc: 'Terminal electron acceptor at Complex IV keeping the ETC flowing' },
      { sym: '10 H⁺', desc: 'Protons pumped across the inner membrane per NADH oxidized' },
    ],
    components: ['ETC Complexes I, III, IV', 'Electron carrier pulse stream', 'O₂ terminal acceptor orb'],
  },
  'atp-synthase/proton-dam': {
    formula: '|Δp| = |Δψ| + (2.3 RT / F)·|ΔpH|  ≈  180 – 220 mV',
    variables: [
      { sym: 'Δψ', desc: 'Electrical membrane voltage (~150–180 mV, matrix negative)' },
      { sym: 'ΔpH', desc: 'Chemical acidity difference across the impermeable inner membrane' },
    ],
    components: ['Sealed inner mitochondrial bilayer', 'Intermembrane H⁺ reservoir', 'Alkaline matrix below'],
  },
  'atp-synthase/rotary-turbine': {
    formula: '3 ADP + 3 Pᵢ + ~8–10 H⁺_out  ⇄  3 ATP + 3 H₂O + ~8–10 H⁺_in   (1 Rev = 360°)',
    variables: [
      { sym: 'F₀', desc: 'Membrane-embedded c-ring rotor spun by downhill H⁺ flow' },
      { sym: 'F₁', desc: 'Catalytic α₃β₃ hexamer where γ-shaft torque drives Open→Loose→Tight ATP synthesis' },
    ],
    components: ['Spinning F₀ c-ring rotor', 'Asymmetric γ-cam shaft', 'Alternating α/β F₁ lobes & ATP bursts'],
  },
  'atp-synthase/uncouplers-heat': {
    formula: 'ΔG(H⁺_out → H⁺_in)  --(UCP1 / DNP)-->  Thermal Energy (Heat)',
    variables: [
      { sym: 'UCP1', desc: 'Regulated brown-fat proton leak channel for non-shivering thermogenesis' },
    ],
    components: ['Crimson UCP1 proton bypass channel', 'Thermal dissipation glow', 'Stalled F₀F₁ turbine'],
  },

  // Biotechnology: PCR
  'pcr-amplification/denaturation': {
    formula: 'dsDNA + Heat (95°C)  ⇒  2 ssDNA   (ΔG_melt = ΔH − TΔS < 0)',
    variables: [
      { sym: '95°C', desc: 'Thermal energy breaks weak H-bonds without cleaving covalent backbones' },
      { sym: "5'↔3'", desc: 'Antiparallel strands separate into accessible templates' },
    ],
    components: ['Peltier thermal block ring', 'Unzipping 3D double helix', 'Breaking H-bond bridges'],
  },
  'pcr-amplification/annealing': {
    formula: 'T_anneal ≈ T_m − 5°C   (50°C – 60°C)',
    variables: [
      { sym: 'Fwd / Rev', desc: "18–24 nt primers flanking target 3' ends on opposite strands" },
      { sym: 'T_m', desc: 'Primer melting temperature set by GC% and length' },
    ],
    components: ['Separated ssDNA templates', 'Forward & Reverse oligonucleotide primers'],
  },
  'pcr-amplification/extension': {
    formula: "Primer-3'-OH + dNTPs  --(Taq, 72°C)-->  dsDNA + PPᵢ",
    variables: [
      { sym: 'Taq Pol', desc: 'Thermostable polymerase (~35–100 nt/s; protocols allow ~1 min/kb)' },
      { sym: 'dNTPs', desc: 'Free dATP, dTTP, dCTP, dGTP building blocks' },
    ],
    components: ['Thermostable Taq polymerase clamp', 'Ambient dNTP pool', 'Newly synthesized strands'],
  },
  'pcr-amplification/amplification': {
    formula: 'N(n) = N₀ · 2ⁿ   (n = 30  ⇒  1,073,741,824×)',
    variables: [
      { sym: 'N₀', desc: 'Initial target DNA copies before cycling' },
      { sym: 'n', desc: 'Number of completed thermal cycles (95°→55°→72°C)' },
    ],
    components: ['Doubling amplicon array', 'Live 2ⁿ exponential curve overlay'],
  },

  // Biotechnology: CRISPR-Cas9 (Tier 2 Mechanisms)
  'crispr-cas9/pam-scan': {
    formula: 'Cas9 + sgRNA + PAM (5′-NGG-3′)  ⇒  Target Lock',
    variables: [
      { sym: 'PAM', desc: '3-letter Protospacer Adjacent Motif required to initiate DNA unwinding' },
      { sym: 'REC/NUC', desc: 'Bilobed recognition & nuclease architecture of SpCas9' },
    ],
    components: ['Bilobed translucent Cas9 complex', 'Amber 5′-NGG-3′ PAM beacon ring'],
  },
  'crispr-cas9/r-loop': {
    formula: 'dsDNA + sgRNA(20 nt)  ⇒  RNA:DNA Hybrid + Displaced ssDNA',
    variables: [
      { sym: 'sgRNA', desc: 'Programmable 20-nucleotide guide sequence matching the target strand' },
      { sym: 'Seed', desc: 'PAM-proximal bases where mismatches abort cleavage' },
    ],
    components: ['Unzipping R-loop bubble', 'Hybridizing teal sgRNA ribbon'],
  },
  'crispr-cas9/cleavage': {
    formula: 'HNH(target) + RuvC(non-target)  ⇒  Blunt DSB (−3 bp from PAM)',
    variables: [
      { sym: 'HNH', desc: 'Catalytic lobe cleaving the DNA strand paired to sgRNA' },
      { sym: 'RuvC', desc: 'Catalytic lobe cleaving the displaced non-target DNA strand' },
    ],
    components: ['Coral HNH nuclease lobe', 'Violet RuvC nuclease lobe', 'Separating DNA break ends'],
  },
  'crispr-cas9/repair': {
    formula: 'DSB  ⇒  NHEJ (indel knockout)  |  HDR + Donor (precise edit)',
    variables: [
      { sym: 'NHEJ', desc: 'Fast error-prone end joining creating small insertions/deletions' },
      { sym: 'HDR', desc: 'Template-guided repair copying a matching donor sequence' },
    ],
    components: ['NHEJ coral indel patch', 'HDR golden donor DNA template'],
  },

  // Biotechnology: mRNA Vaccines & LNP (Tier 3 Frontiers)
  'mrna-vaccines/mrna-armor': {
    formula: '5′-Cap + m¹Ψ Coding Region + Poly-A Tail  ⇒  High Translation',
    variables: [
      { sym: 'm¹Ψ', desc: 'N1-methylpseudouridine reduces innate immune sensor triggers' },
    ],
    components: ['Coiled mRNA ribbon', 'Amber 5′ cap & indigo poly-A tail'],
  },
  'mrna-vaccines/lnp-shell': {
    formula: 'Ionizable Lipid + Cholesterol + DSPC + PEG-Lipid  ⇒  ~80 nm LNP',
    variables: [
      { sym: 'PEG', desc: 'Hydrophilic outer shield preventing particle aggregation' },
    ],
    components: ['Translucent LNP hemispheres', '16 ionizable lipid nodes'],
  },
  'mrna-vaccines/ph-escape': {
    formula: 'pH 7.4 (neutral)  →  pH 5.5 (cationic +)  ⇒  Endosomal Escape',
    variables: [
      { sym: 'pKₐ ≈ 6.3', desc: 'Protonation switch triggering membrane fusion inside endosome' },
    ],
    components: ['pH-shifting color lipid nodes', 'Opening LNP shell'],
  },
  'mrna-vaccines/immune-memory': {
    formula: 'mRNA → Ribosome → Antigen  ⇒  Memory B & T Cells',
    variables: [
      { sym: 'IgG', desc: 'High-affinity antibodies neutralizing future viral exposure' },
    ],
    components: ['Spike antigen crown', 'Green Y-shaped antibodies'],
  },

  // Biotechnology: DNA Sequencing & Gel Electrophoresis (Tier 4 Systems)
  'dna-sequencing/gel-sieving': {
    formula: 'F = qE  (−PO₂⁻− → Anode +)   ·   d = a − b·log₁₀(bp)',
    variables: [
      { sym: 'q < 0', desc: 'Uniform negative phosphate charge pulls all DNA toward the red (+) anode' },
      { sym: 'V', desc: 'Voltage (optimal ~90–130 V; >155 V causes Joule-heat band smearing)' },
    ],
    components: ['Agarose gel slab & 4 wells', 'Cathode (−) & Anode (+) bars', 'UV-fluorescent DNA bands'],
  },
  'dna-sequencing/band-sizing': {
    formula: 'log₁₀(bp) = m · d + b   (Logarithmic Standard Curve)',
    variables: [
      { sym: 'bp', desc: 'Fragment length in base pairs calibrated against a known DNA ladder' },
      { sym: 'd', desc: 'Migration distance from loading well toward the anode' },
    ],
    components: ['5-band DNA ladder (3000–100 bp)', 'Synced log₁₀(bp) calibration plot'],
  },
  'dna-sequencing/sanger-ddntp': {
    formula: '3′-H (ddNTP)  ⇒  No Phosphodiester Bond  ⇒  Chain Termination',
    variables: [
      { sym: 'ddNTP', desc: 'Fluorescently tagged dideoxynucleotide halting extension at each base' },
    ],
    components: ['Capillary electrophoresis tube', '8 staggered color-coded DNA fragments', 'Laser fluorescence detector'],
  },
  'dna-sequencing/next-gen-illumina': {
    formula: 'Add 1 Blocked Base → Image → Cleave 3′-Blocker → Repeat (10⁹ clusters)',
    variables: [
      { sym: '3′-Block', desc: 'Reversible terminator keeping all strands in a clonal cluster synchronized' },
    ],
    components: ['Glass flow-cell chip', '12 clonal DNA clusters flashing A/T/C/G per cycle'],
  },

  // Chemistry: Bonding & Polarity
  'bonding-orbitals/valence': {
    formula: 'Z_eff = Z − S   (Octet Target: ns² np⁶ = 8 e⁻)',
    variables: [
      { sym: 'e⁻_val', desc: 'Outermost shell electrons governing chemical reactivity' },
      { sym: 'Z_eff', desc: 'Effective nuclear attraction felt by valence shell' },
    ],
    components: ['Proton/neutron nuclear clusters', 'Tilted 3D valence orbital shells', 'Valence electron'],
  },
  'bonding-orbitals/ionic': {
    formula: 'F_coulomb = k · (q₁ · q₂) / r²   (Na + Cl → Na⁺ + Cl⁻)',
    variables: [
      { sym: 'ΔEN > 1.7', desc: 'Large electronegativity gap drives full electron transfer' },
      { sym: 'r', desc: 'Internuclear distance between oppositely charged ions' },
    ],
    components: ['Sodium donor core (Na⁺)', 'Chlorine acceptor core (Cl⁻)', 'Transferred valence electron'],
  },
  'bonding-orbitals/covalent': {
    formula: 'ψ_bond = c₁φ_A + c₂φ_B   (Shared Electron Pair)',
    variables: [
      { sym: 'φ_A, φ_B', desc: 'Overlapping atomic orbitals forming a bonding molecular orbital' },
      { sym: 'r₀', desc: 'Equilibrium bond length balancing attraction & repulsion' },
    ],
    components: ['Overlapping valence shells', 'Shared electron pair', 'Bonding orbital density cloud'],
  },
  'bonding-orbitals/polarity': {
    formula: 'μ = δ · d   (H₂O: ΔEN = 1.24,  ∠HOH = 104.5°)',
    variables: [
      { sym: 'δ⁻ / δ⁺', desc: 'Partial negative (Oxygen) and partial positive (Hydrogen) poles' },
      { sym: 'μ', desc: 'Net molecular dipole moment vector' },
    ],
    components: ['104.5° bent H₂O geometry', 'Oxygen δ⁻ electron cloud', 'Hydrogen δ⁺ poles'],
  },

  // Chemistry: Enzyme Catalysis (Tier 2 Mechanisms)
  'enzyme-catalysis/energy-hill': {
    formula: 'k = A · e^(−Eₐ / RT)   (ΔG_rxn unchanged)',
    variables: [
      { sym: 'Eₐ', desc: 'Activation energy barrier lowered by transition-state stabilization' },
      { sym: 'ΔG', desc: 'Overall free energy difference unaffected by catalysis' },
    ],
    components: ['Uncatalyzed red energy hill', 'Lowered green catalyzed hill'],
  },
  'enzyme-catalysis/induced-fit': {
    formula: 'E + S  ⇄  ES  ⇄  ES‡  →  E + P',
    variables: [
      { sym: 'ES‡', desc: 'High-energy strained transition-state complex stabilized in cleft' },
    ],
    components: ['Hinged amber enzyme jaws', 'Cleavable two-lobe substrate dimer'],
  },
  'enzyme-catalysis/michaelis': {
    formula: 'v = Vₘₐₓ · [S] / (Kₘ + [S])',
    variables: [
      { sym: 'Vₘₐₓ', desc: 'Ceiling velocity when 100% of enzyme active sites are saturated' },
      { sym: 'Kₘ', desc: 'Substrate concentration giving half-maximal reaction speed' },
    ],
    components: ['Synced Michaelis-Menten hyperbola plot'],
  },
  'enzyme-catalysis/inhibition': {
    formula: 'Kₘ,app = Kₘ · (1 + [I] / Kᵢ),   Vₘₐₓ unchanged',
    variables: [
      { sym: '[I]', desc: 'Competitive inhibitor concentration competing for active site' },
    ],
    components: ['Crimson competitive inhibitor pill blocking active site'],
  },

  // Chemistry: Molecular Orbitals & Chirality (Tier 3 Frontiers)
  'orbitals-chirality/sigma-bonding': {
    formula: 'ψ_MO = c₁φ₁ ± c₂φ₂   (BO = ½(N_b − N*))',
    variables: [
      { sym: 'σ / σ*', desc: 'In-phase constructive bond vs. out-of-phase nodal plane' },
    ],
    components: ['Overlapping teal clouds', 'Red σ* nodal divider'],
  },
  'orbitals-chirality/pi-overlap': {
    formula: 'π Bond  =  Sideways p-Orbital Overlap (locks C=C)',
    variables: [
      { sym: 'π', desc: 'Electron density above and below the internuclear bond axis' },
    ],
    components: ['Upper & lower π phase lobes'],
  },
  'orbitals-chirality/enantiomers': {
    formula: 'R / S Enantiomers  (4 distinct groups → non-superimposable)',
    variables: [
      { sym: 'Mirror', desc: 'Reflection swaps handedness; pure rotation never does' },
    ],
    components: ['Two tetrahedral enantiomers', 'Translucent mirror plane'],
  },
  'orbitals-chirality/receptor-lock': {
    formula: '3-Point Binding  ⇒  Chiral Selectivity',
    variables: [
      { sym: 'Fit', desc: 'Matching R/S twin aligns 3/3 pharmacophore pads' },
    ],
    components: ['3-color chiral receptor tray', 'Docking enantiomer'],
  },

  // Chemistry: Chemical Equilibrium & Le Chatelier (Tier 4 Systems)
  'chemical-equilibrium/dynamic-rates': {
    formula: 'k_f [A] = k_r [B]   ⇒   K_eq = k_f / k_r = [B]_eq / [A]_eq',
    variables: [
      { sym: 'rate_f, rate_r', desc: 'Forward and reverse reaction speeds equalized at dynamic equilibrium' },
      { sym: 'K_eq', desc: 'Equilibrium constant set by temperature, independent of starting amounts' },
    ],
    components: ['Closed reaction vessel', 'Forward cyan & reverse amber rate bars', 'Live rate-vs-composition plot'],
  },
  'chemical-equilibrium/le-chatelier': {
    formula: 'N₂(g) + 3H₂(g)  ⇄  2NH₃(g)   (4 mol gas  ⇄  2 mol gas)',
    variables: [
      { sym: 'Δn_gas', desc: 'Change in gas moles (−2 here); high pressure shifts toward fewer moles' },
    ],
    components: ['Movable pressure piston cylinder', 'Reactant N₂/H₂ vs. amber NH₃ gas pool'],
  },
  'chemical-equilibrium/reaction-quotient': {
    formula: 'ΔG = R·T·ln(Q / K)   (Q = K  ⇒  ΔG = 0)',
    variables: [
      { sym: 'Q', desc: 'Instantaneous product-to-reactant ratio; Q < K runs forward, Q > K reverses' },
      { sym: 'ΔG', desc: 'Thermodynamic driving force rolling mixture into the equilibrium valley' },
    ],
    components: ['3D Gibbs free energy valley', 'Q-state marble', 'Synced ΔG = RT ln(Q/K) curve'],
  },
  'chemical-equilibrium/haber-bosch': {
    formula: 'N₂ + 3H₂  ⇄  2NH₃ + 92 kJ/mol   (~450°C · ~200 atm · Fe)',
    variables: [
      { sym: 'ΔH < 0', desc: 'Exothermic release means excessive heat lowers equilibrium NH₃ yield' },
      { sym: 'Fe', desc: 'Iron catalyst accelerates N≡N bond cleavage without shifting K' },
    ],
    components: ['Industrial catalytic converter column', 'Iron catalyst beds', 'Thermal glow core'],
  },

  // Physics: Waves & Optics
  'waves-optics/wave-types': {
    formula: 'v = f · λ   (Transverse: u ⊥ v,  Longitudinal: u ∥ v)',
    variables: [
      { sym: 'u(x,t)', desc: 'Local particle displacement around equilibrium' },
      { sym: 'v', desc: 'Wave propagation speed set by medium elasticity & inertia' },
    ],
    components: ['Coupled medium oscillators', 'Amber single-particle tracker', 'Equilibrium axis'],
  },
  'waves-optics/wave-params': {
    formula: 'y(x,t) = A sin(kx − ωt),   E ∝ A²,   k = 2π / λ',
    variables: [
      { sym: 'A', desc: 'Amplitude: peak displacement from equilibrium (E ∝ A²)' },
      { sym: 'f, λ', desc: 'Frequency (Hz) & wavelength (m), linked by v = f·λ' },
    ],
    components: ['3D transverse wave lattice', 'Vertical displacement stems', 'Synced 2D y(x) plot'],
  },
  'waves-optics/superposition': {
    formula: 'y_sum = 2A cos(Δφ / 2) · sin(kx − ωt + Δφ / 2)',
    variables: [
      { sym: 'Δφ = 0', desc: 'Constructive interference (peak amplitude = 2A)' },
      { sym: 'Δφ = π', desc: 'Destructive cancellation (y_sum = 0 everywhere)' },
    ],
    components: ['Wave 1 & Wave 2 ghost curves', 'Resultant interference wave', 'Live superposition plot'],
  },
  'waves-optics/refraction': {
    formula: 'n₁ sin θ₁ = n₂ sin θ₂,   n = c / v',
    variables: [
      { sym: 'n₁, n₂', desc: 'Refractive indices of incident air (1.0) and optical medium' },
      { sym: 'θ₁, θ₂', desc: 'Angles of incidence and refraction measured from normal' },
    ],
    components: ['Optical medium slab', 'Vertical surface normal', 'Incident & refracted laser beams'],
  },

  // Physics: Quantum Wave-Particle Duality (Tier 2 Mechanisms)
  'quantum-duality/double-slit': {
    formula: 'P(x) = |ψ₁(x) + ψ₂(x)|²  =  |ψ₁|² + |ψ₂|² + 2Re(ψ₁*ψ₂)',
    variables: [
      { sym: 'ψ₁, ψ₂', desc: 'Complex probability amplitudes from slit 1 and slit 2' },
      { sym: '2Re(ψ₁*ψ₂)', desc: 'Interference cross-term producing bright & dark fringes' },
    ],
    components: ['Double-slit barrier', 'Interfering probability waves', 'Born-rule screen hits'],
  },
  'quantum-duality/which-path': {
    formula: 'Measured Path  ⇒  P(x) = |ψ₁(x)|² + |ψ₂(x)|²',
    variables: [
      { sym: 'Decoherence', desc: 'Which-path probing suppresses phase coherence between slits' },
    ],
    components: ['Red which-path detector beacon', 'Two-band particle distribution'],
  },
  'quantum-duality/wavepacket': {
    formula: 'Δx · Δp ≥ ħ / 2   (p = ħk)',
    variables: [
      { sym: 'Δx', desc: 'Spatial spread of the localized wavepacket envelope' },
      { sym: 'Δp', desc: 'Momentum uncertainty from summed wavenumber components k' },
    ],
    components: ['Localized Gaussian wavepacket', 'Synced Δx vs Δp hyperbola plot'],
  },
  'quantum-duality/tunneling': {
    formula: 'T ≈ e^(−2κL),   κ = √(2m(V₀ − E)) / ħ',
    variables: [
      { sym: 'L', desc: 'Width of the classical potential barrier' },
      { sym: 'κ', desc: 'Decay constant inside the classically forbidden region' },
    ],
    components: ['Amber potential barrier slab', 'Evanescent decaying wave & transmitted particle'],
  },

  // Physics: EM Induction & Fields (Tier 3 Frontiers)
  'em-induction/flux-loop': {
    formula: 'Φ_B = B · A · cos(θ)',
    variables: [
      { sym: 'θ', desc: 'Angle between loop area normal and uniform magnetic field B' },
    ],
    components: ['Uniform cyan B-field rods', 'Tiltable golden loop'],
  },
  'em-induction/faraday-coil': {
    formula: 'ℰ = −N · dΦ_B / dt',
    variables: [
      { sym: 'N', desc: 'Number of copper solenoid coil turns' },
    ],
    components: ['Copper helical solenoid', 'Sliding red/blue bar magnet'],
  },
  'em-induction/lenz-law': {
    formula: 'B_induced  opposes  ΔΦ_B / Δt   (energy conserved)',
    variables: [
      { sym: '−', desc: 'Negative sign enforcing resistive pushback against motion' },
    ],
    components: ['Glowing induced current ring'],
  },
  'em-induction/em-wave': {
    formula: 'E ⊥ B ⊥ c,   c = 1 / √(μ₀ ε₀) ≈ 3 × 10⁸ m/s',
    variables: [
      { sym: 'E, B', desc: 'Orthogonal oscillating electric and magnetic field vectors' },
    ],
    components: ['Vertical indigo E-wave', 'Horizontal coral B-wave'],
  },

  // Physics: Thermodynamics, Heat Engines & Entropy (Tier 4 Systems)
  'thermodynamics-entropy/microstate-entropy': {
    formula: 'S = k_B · ln(Ω),   ΔS_universe ≥ 0',
    variables: [
      { sym: 'Ω', desc: 'Number of microscopic particle arrangements yielding the same macrostate' },
      { sym: 'k_B', desc: 'Boltzmann constant (1.38 × 10⁻²³ J/K)' },
    ],
    components: ['Partitioned glass chamber', '28 kinetic gas molecules', 'Liftable divider'],
  },
  'thermodynamics-entropy/pv-heat-engine': {
    formula: 'W_net = ∮ P dV = Q_hot − Q_cold   (ΔU_cycle = 0)',
    variables: [
      { sym: '∮ P dV', desc: 'Enclosed clockwise loop area on the Pressure–Volume diagram' },
    ],
    components: ['Reciprocating power piston', 'Heat burner flame', 'Synced PV loop plot'],
  },
  'thermodynamics-entropy/carnot-limit': {
    formula: 'η_max = 1 − T_cold / T_hot   (T in Kelvin)',
    variables: [
      { sym: 'T_h, T_c', desc: 'Absolute Kelvin temperatures of hot boiler and cold sink' },
    ],
    components: ['Red hot reservoir', 'Cyan cold sink', 'Spinning amber Carnot flywheel'],
  },
  'thermodynamics-entropy/heat-pump-cop': {
    formula: 'COP_heat = Q_h / W ≤ T_h / (T_h − T_c)   (Q_h = Q_c + W)',
    variables: [
      { sym: 'COP', desc: 'Coefficient of Performance: units of heat moved indoors per unit electrical work' },
    ],
    components: ['Cold outdoor evaporator coil', 'Green compressor rotor', 'Warm indoor condenser coil'],
  },

  // Mathematics: Vectors & Linear Transforms
  'vectors-transforms/vectors': {
    formula: 'v = x · î + y · ĵ,   ‖v‖ = √(x² + y²)',
    variables: [
      { sym: 'x, y', desc: 'Scalar coordinates scaling standard basis vectors' },
      { sym: 'span{î, ĵ}', desc: 'All 2D vectors reachable via linear combinations' },
    ],
    components: ['î & ĵ basis arrows', 'Resultant vector v', 'Dashed parallelogram projection guides'],
  },
  'vectors-transforms/basis': {
    formula: 'T(x·î + y·ĵ) = x · T(î) + y · T(ĵ)',
    variables: [
      { sym: 'T(î)', desc: 'Landing coordinates of red unit vector î = [a, c]ᵀ' },
      { sym: 'T(ĵ)', desc: 'Landing coordinates of teal unit vector ĵ = [b, d]ᵀ' },
    ],
    components: ['Static ghost reference grid', 'Transformed coordinate grid', 'Locked linear combination v'],
  },
  'vectors-transforms/matrices': {
    formula: '[a  b; c  d] · [x; y]  =  x·[a; c] + y·[b; d]',
    variables: [
      { sym: 'Col 1 [a,c]', desc: 'Transformed red basis vector î' },
      { sym: 'Col 2 [b,d]', desc: 'Transformed teal basis vector ĵ' },
    ],
    components: ['Live 2×2 sheared/rotated grid', 'Transformed basis columns', 'Unit parallelogram'],
  },
  'vectors-transforms/determinant': {
    formula: 'det(M) = a·d − b·c   (Signed Area Scale Factor)',
    variables: [
      { sym: 'det = 0', desc: 'Collinear basis squashes 2D plane onto a 1D line (non-invertible)' },
      { sym: 'det < 0', desc: 'Negative determinant flips space orientation (coral-red)' },
    ],
    components: ['Orientation-colored unit area tile', 'Live det(M) 3D readout'],
  },

  // Mathematics: Eigenvalues & Eigenvectors (Tier 2 Mechanisms)
  'eigenvalues/span-lock': {
    formula: 'A·v = λ·v   (v ≠ 0 stays on its span line)',
    variables: [
      { sym: 'v', desc: 'Eigenvector whose direction remains invariant under transformation A' },
      { sym: 'λ', desc: 'Eigenvalue scalar measuring stretch, shrink, or flip' },
    ],
    components: ['Amber input vector v', 'Coral/Emerald output Av', 'Transformed unit ellipse'],
  },
  'eigenvalues/eigenvalue': {
    formula: 'det(A − λI) = 0,   λ₁ + λ₂ = tr(A),   λ₁·λ₂ = det(A)',
    variables: [
      { sym: 'tr(A)', desc: 'Sum of diagonal entries equals sum of eigenvalues' },
      { sym: 'det(A)', desc: 'Signed area factor equals product of eigenvalues' },
    ],
    components: ['Emerald & cyan principal eigen-axes', 'Live λ readout'],
  },
  'eigenvalues/powers': {
    formula: 'Aⁿ·v = c₁·λ₁ⁿ·v₁ + c₂·λ₂ⁿ·v₂',
    variables: [
      { sym: 'λ₁', desc: 'Dominant eigenvalue with largest |λ| governing long-term growth' },
    ],
    components: ['12 sample unit-circle vectors marching toward v₁'],
  },
  'eigenvalues/stability': {
    formula: 'R(90°) = [0  −1; 1  0]   ⇒   λ² + 1 = 0   ⇒   λ = ±i',
    variables: [
      { sym: '±i', desc: 'Complex conjugate eigenvalues signaling pure rotation / oscillation' },
    ],
    components: ['Rotated unit circle & persistent 90° angle gap'],
  },

  // Mathematics: Fourier Transforms (Tier 3 Frontiers)
  'fourier-transforms/winding-machine': {
    formula: 'F(ω) = ∫ f(t) · e^(−iωt) dt',
    variables: [
      { sym: 'ω', desc: 'Angular winding frequency revealing constituent tones via resonance' },
    ],
    components: ['Polar wrapped curve', 'Center-of-mass resonance bead'],
  },
  'fourier-transforms/harmonics': {
    formula: 'Sq(t) = (4/π) · Σ sin((2k+1)ωt) / (2k+1)',
    variables: [
      { sym: '2k+1', desc: 'Odd harmonic multipliers sharpening corners toward a square wave' },
    ],
    components: ['5 layered sine ribbons', 'Summed red composite waveform'],
  },
  'fourier-transforms/spectrum': {
    formula: 'Time Domain f(t)   ⇄   Frequency Spectrum |F(ω)|',
    variables: [
      { sym: '|F(ω)|', desc: 'Amplitude strength of each pure tone frequency inside the signal' },
    ],
    components: ['12-band 3D spectrum equalizer bars'],
  },
  'fourier-transforms/filtering': {
    formula: 'F_clean(ω) = F(ω) · H(ω)   (H = 0 for ω > ω_cut)',
    variables: [
      { sym: 'ω_cut', desc: 'Low-pass cutoff frequency silencing high-frequency static hiss' },
    ],
    components: ['Movable golden cutoff plane', 'Attenuated red noise bars'],
  },

  // Mathematics: Calculus, Integrals & Gradient Descent (Tier 4 Systems)
  'calculus-gradient/derivative-tangent': {
    formula: 'f′(x) = lim_(h→0) [f(x + h) − f(x)] / h',
    variables: [
      { sym: 'h', desc: 'Step width shrinking a two-point secant line into an exact tangent' },
      { sym: 'f′=0', desc: 'Horizontal tangent locating stationary maxima and minima' },
    ],
    components: ['3D cubic curve', 'Sliding emerald tangent marker & slope beam'],
  },
  'calculus-gradient/riemann-integral': {
    formula: '∫ₐᵇ f(x) dx = lim_(N→∞) Σ f(xᵢ) · Δx',
    variables: [
      { sym: 'N, Δx', desc: 'Number and width of rectangular slices approximating curved area' },
    ],
    components: ['Smooth parabolic arch', 'Up to 32 extruded 3D Riemann slices'],
  },
  'calculus-gradient/fundamental-theorem': {
    formula: 'd/dx ∫ₐˣ f(t) dt = f(x)   (F′(x) = f(x))',
    variables: [
      { sym: 'F(x)', desc: 'Accumulated signed area peaking where rate curve f(x) crosses zero' },
    ],
    components: ['Oscillating rate curve f(x)', 'Coupled cumulative area tower F(x)'],
  },
  'calculus-gradient/gradient-descent': {
    formula: 'θ_(t+1) = θ_t − α · ∇L(θ_t)',
    variables: [
      { sym: '∇L', desc: 'Gradient vector pointing steepest uphill on the loss landscape' },
      { sym: 'α', desc: 'Learning rate controlling step size (too small crawls; too large explodes)' },
    ],
    components: ['3D paraboloid loss bowl', 'Optimization ball & golden descent trail'],
  },

  // Biostatistics: Sampling, Uncertainty & p-Values (Tier 1 Foundations)
  'sampling-pvalues/clt-sampling': {
    formula: 'SE(x̄) = σ / √n   (x̄ → N(μ, σ²/n) as n grows)',
    variables: [
      { sym: 'σ', desc: 'True biological variability of individual cells or organisms' },
      { sym: '√n', desc: 'Sample-size factor; quadrupling n halves standard error' },
    ],
    components: ['Gray skewed single-cell population', 'Foreground Gaussian sampling-mean bars'],
  },
  'sampling-pvalues/pvalues-phacking': {
    formula: 'p = P(T ≥ t_obs | H₀)   (NOT P(H₀ | data))',
    variables: [
      { sym: 'H₀', desc: 'Null hypothesis assuming zero true biological effect' },
      { sym: 'Peeks', desc: 'Repeated optional stopping inflates Type I false positives well above 5%' },
    ],
    components: ['3D null distribution mountain', 'Decision wall |z|', 'False-Positive Rate cylinder tower'],
  },
  'sampling-pvalues/sd-sem-ci': {
    formula: 'SEM = SD / √n   ·   95% CI ≈ x̄ ± 1.96 · SEM',
    variables: [
      { sym: 'SD', desc: 'Spread of individual biological observations (stays constant as n grows)' },
      { sym: 'SEM', desc: 'Uncertainty in the estimated mean (collapses toward 0 as n grows)' },
    ],
    components: ['Deterministic cell point cloud', 'Amber SD cage', 'Violet SEM pillar', 'Emerald 95% CI bar'],
  },
  'sampling-pvalues/power-winners-curse': {
    formula: 'Power = 1 − β = P(p < α | d, n) ≥ 0.80',
    variables: [
      { sym: 'd', desc: 'Standardized effect size (Cohen’s d = Δμ / σ)' },
      { sym: 'β', desc: 'Type II error rate (probability of missing a true biological effect)' },
    ],
    components: ['Overlapping H₀ & H₁ distributions', 'Red α = 0.05 wall', 'Emerald Power vs. Amber β zones'],
  },

  // Biostatistics: Linear Models, ANOVA & Experimental Design (Tier 2 Mechanisms)
  'linear-models-design/linear-model-springs': {
    formula: 'y = Xβ + ε   ·   min Σ (yᵢ − ŷᵢ)²',
    variables: [
      { sym: 'β₀, β₁', desc: 'Intercept and slope minimizing squared vertical residual energy' },
      { sym: 'ε', desc: 'Residual gap between observed biological data and fitted model' },
    ],
    components: ['16 dose-response spheres', 'Residual spring cylinders', 'Tilted regression beam & SSE bar'],
  },
  'linear-models-design/anova-f-ratio': {
    formula: 'F = MS_between / MS_within',
    variables: [
      { sym: 'MS_between', desc: 'Variance explained by differences among treatment group means' },
      { sym: 'MS_within', desc: 'Unexplained biological scatter inside each treatment group' },
    ],
    components: ['3 treatment point clouds', 'Group mean pedestals', 'Live F-ratio signal/noise tower'],
  },
  'linear-models-design/pseudoreplication-mixed': {
    formula: 'y = Xβ + Zb_mouse + ε   ·   ICC = σ²_mouse / (σ²_mouse + σ²_cell)',
    variables: [
      { sym: 'b_mouse', desc: 'Random intercept capturing shared baseline shifts per animal or cage' },
      { sym: 'ICC', desc: 'Fraction of total variance driven by clustering across biological units' },
    ],
    components: ['6 host mice enclosing 10 cells each', 'Naive vs. mixed-effects FPR tower'],
  },
  'linear-models-design/confounding-simpson': {
    formula: 'y ~ dose + batch   (prevents confounded pooled reversal)',
    variables: [
      { sym: 'Batch', desc: 'Hidden run/day/cage confounder shifting group baselines along the 3rd axis' },
    ],
    components: ['3 color-coded batch cohorts in 3D', 'Pooled red line vs. parallel emerald within-batch lines'],
  },

  // Biostatistics: Multiple Testing, FDR, PCA & Bayes (Tier 3 Frontiers)
  'high-dim-fdr-pca/multiple-testing-wall': {
    formula: 'E[FP] = m · α   ·   α_Bonf = α / m',
    variables: [
      { sym: 'm', desc: 'Number of simultaneous statistical tests (e.g., genes in RNA-seq)' },
      { sym: 'α_Bonf', desc: 'Bonferroni-adjusted cutoff controlling family-wise error rate' },
    ],
    components: ['10×10 3D gene tile wall', 'Expected False Positives tower'],
  },
  'high-dim-fdr-pca/fdr-volcano-plot': {
    formula: 'q_(i) = min_{k ≥ i}[min(1, p_(k) · m / k)]   (Benjamini–Hochberg step-up)',
    variables: [
      { sym: 'q', desc: 'Expected fraction of false positives among called discoveries' },
      { sym: 'log₂FC', desc: 'Biological magnitude separating robust DEGs from tiny-effect noise' },
    ],
    components: ['60 3D gene spheres', 'Movable FDR q-plane', 'Vertical |log₂FC| walls'],
  },
  'high-dim-fdr-pca/pca-cloud-rotation': {
    formula: 'z = (x − μ) / σ   ·   PC1 = argmax Var(Xw)',
    variables: [
      { sym: 'z', desc: 'Z-score scaling preventing high-abundance genes from hijacking PC1' },
      { sym: 'PC1', desc: 'Leading orthogonal eigenvector capturing maximal cloud variance' },
    ],
    components: ['36 single-cell spheres', 'Rotatable emerald PC1 & violet PC2 rods', 'Variance tower'],
  },
  'high-dim-fdr-pca/bayes-base-rate': {
    formula: 'PPV = TP / (TP + FP) = P(disease | test+)',
    variables: [
      { sym: 'Prior', desc: 'Population prevalence before running the diagnostic assay' },
      { sym: 'Specificity', desc: 'True-negative rate keeping false positives small in large healthy cohorts' },
    ],
    components: ['10×10 100-person population grid', 'Live PPV tower'],
  },

  // Biostatistics: Survival Analysis, GLMs & Causal DAGs (Tier 4 Systems)
  'survival-causal-bio/kaplan-meier-censoring': {
    formula: 'S(t) = ∏ (1 − dᵢ / nᵢ)   (right-censored kept at risk until t)',
    variables: [
      { sym: 'dᵢ / nᵢ', desc: 'Fraction of remaining at-risk subjects experiencing the event at time tᵢ' },
    ],
    components: ['Control & Drug survival staircases', 'Amber right-censoring tick markers'],
  },
  'survival-causal-bio/logistic-glm-curve': {
    formula: 'logit(p) = ln(p / (1 − p)) = β₀ + β₁x',
    variables: [
      { sym: 'p', desc: 'Predicted probability strictly bounded inside (0, 1) by the sigmoid link' },
    ],
    components: ['20 binary 0/1 outcome spheres', 'Broken red OLS line vs. emerald sigmoid'],
  },
  'survival-causal-bio/bootstrap-permutation': {
    formula: 'SE_boot = sd(θ*₁, …, θ*_B)   (sampling WITH replacement)',
    variables: [
      { sym: 'B', desc: 'Number of bootstrap resamples stabilizing empirical confidence bounds' },
    ],
    components: ['Bimodal raw data points', '26 foreground bootstrap distribution bars'],
  },
  'survival-causal-bio/causal-dags-collider': {
    formula: 'Confounder: X ← [Z] → Y   ·   Collider: X → Z ← Y (do NOT adjust Z)',
    variables: [
      { sym: 'Z', desc: 'Conditioning on a confounder closes bias; conditioning on a collider opens bias' },
    ],
    components: ['3D X/Y/Z causal nodes', 'Conditioning ring', 'Pulsing spurious red arc'],
  },

  // ML & AI for Biology: Splits, Leakage & The p >> n Curse (Wave 1)
  'ml-leakage-overfitting/donor-cell-leakage': {
    formula: 'Train ∩ Test (Donors) = ∅   (never split cells randomly)',
    variables: [
      { sym: 'Donor', desc: 'Independent biological unit (patient, mouse, biopsy) carrying shared batch/genetic signatures' },
      { sym: 'ΔAcc', desc: 'Leakage mirage gap between cell-split validation and true unseen-donor generalization' },
    ],
    components: ['6 translucent donor shells (60 cells)', 'Apparent Validation bar', 'Honest New-Donor bar'],
  },
  'ml-leakage-overfitting/sequence-homology-leakage': {
    formula: 'max SeqID(train, test) ≤ 30%   (cluster families before splitting)',
    variables: [
      { sym: 'SeqID', desc: 'Pairwise sequence identity threshold grouping close paralogs and orthologs' },
    ],
    components: ['5 protein-family clusters', 'Red cross-split homology links', 'Novel-family accuracy bar'],
  },
  'ml-leakage-overfitting/p-greater-than-n-overfitting': {
    formula: 'min  Loss(w) + λ‖w‖   (tames high-dim variance when p ≫ n)',
    variables: [
      { sym: 'p, n', desc: 'Gene/feature count (p) vs. independent patient count (n = 30)' },
      { sym: 'λ', desc: 'L1/L2 regularization strength shrinking spurious feature weights' },
    ],
    components: ['30 patient spheres', 'Deformable overfitting sheet', 'Train vs. Test accuracy towers'],
  },
  'ml-leakage-overfitting/shortcut-batch-artifacts': {
    formula: 'P_train(y | batch) ≠ P_external(y | batch)   ⇒   Shortcut Collapse',
    variables: [
      { sym: 'Batch', desc: 'Scanner, microscope, or hospital artifact spuriously tied to the disease label' },
    ],
    components: ['Scanner A & B plates', 'Rotatable 3D decision plane', 'Internal vs. External accuracy bars'],
  },

  // ML & AI for Biology: Metrics, Imbalance & Calibration (Wave 2)
  'ml-metrics-calibration/auroc-vs-auprc': {
    formula: 'AUROC = Φ(d′/√2)  (prev-invariant)   ·   Precision = TP / (TP + FP)',
    variables: [
      { sym: 'd′', desc: 'Distribution separation controlling ranking quality independent of prevalence' },
      { sym: 'AUPRC', desc: 'Precision–Recall area exposing false-positive floods under rare-event imbalance' },
    ],
    components: ['10×10 cohort sample grid', 'Frozen sky-blue AUROC bar', 'Prevalence-sensitive AUPRC bar'],
  },
  'ml-metrics-calibration/asymmetric-threshold-cost': {
    formula: 'min_τ [C_FN·P(y=1)(1−TPR(τ)) + C_FP·P(y=0)FPR(τ)]   ·   τ* = C_FP / (C_FP + C_FN)',
    variables: [
      { sym: 'τ', desc: 'Classification probability threshold balancing Recall vs. False Positives' },
      { sym: 'C_FN / C_FP', desc: 'Relative wet-lab or clinical cost of a missed hit vs. a false alarm' },
    ],
    components: ['Overlapping score histograms', 'Sliding decision wall', '3D expected-cost valley curve'],
  },
  'ml-metrics-calibration/softmax-calibration-temp': {
    formula: 'p̂ = softmax(z / T)   ·   ECE = Σ (|Bₘ|/N) · |acc(Bₘ) − conf(Bₘ)|',
    variables: [
      { sym: 'T', desc: 'Validation-fitted temperature softening overconfident logits without flipping rankings' },
      { sym: 'ECE', desc: 'Expected Calibration Error measuring gap between confidence and empirical accuracy' },
    ],
    components: ['Diagonal y = x calibration ramp', '8 reliability bars', 'Red overconfidence gap caps'],
  },
  'ml-metrics-calibration/label-noise-bayes-ceiling': {
    formula: 'Acc_test ≤ 1 − η   (symmetric wet-lab label flip rate η)',
    variables: [
      { sym: 'η', desc: 'Fraction of mislabeled samples imposing an irreducible ceiling on generalization' },
    ],
    components: ['36 wet-lab spheres with pulsing error rings', 'Violet Bayes ceiling plane', 'Train vs. Test bars'],
  },

  // Bioinformatics Fundamentals
  'bioinformatics-fundamentals/sam-flags-mapq': {
    formula: 'MAPQ = −10·log₁₀ P(mapping wrong)   ·   99 = 1+2+32+64 (R1) · 147 = 1+2+16+128 (R2)',
    variables: [
      { sym: 'FLAG', desc: 'Additive bitwise mask encoding pair status, strand, R1/R2, secondary (256), and supplementary (2048)' },
      { sym: 'CIGAR', desc: 'Alignment edit string using M, I, D, S (soft clip), H (hard clip), and N (spliced skip)' },
    ],
    components: ['24 stacked alignment bars', 'Retained proper-pair tower', 'Secondary/multi-mapper noise tower'],
  },
  'bioinformatics-fundamentals/hic-pair-filtering': {
    formula: 'samtools view -b -f 2 -L regions.bed input.bam   (proper pairs BEFORE region filter)',
    variables: [
      { sym: '-f 2', desc: 'Require proper-pair flag before any read-level coordinate or region filter' },
      { sym: 'MAPQ', desc: 'Moderate cutoff (10–35) preserves chimeric Hi-C contacts while dropping Q0 noise' },
    ],
    components: ['Scaffold A & B chromosomes', 'BED region box', 'Curved Hi-C contact arcs'],
  },
  'bioinformatics-fundamentals/seq-tech-depth': {
    formula: 'Coverage = 1 − e^(−depth)   ·   N50 = shortest contig at 50% cumulative assembly',
    variables: [
      { sym: 'd', desc: 'Average sequencing depth (reads stacking per base); HiFi assembly targets 30–50×' },
      { sym: 'N50 / L50', desc: 'Contiguity length threshold (higher = better) and contig count to reach it (lower = better)' },
    ],
    components: ['Genome rail with 8 kb repeats', 'Short vs. HiFi read pileups', 'Rising N50 tower'],
  },
  'bioinformatics-fundamentals/agp-bed-coordinates': {
    formula: 'BED = [SAM_start − 1, SAM_end)   ·   AGP: obj_end − obj_beg + 1 == comp_end − comp_beg + 1',
    variables: [
      { sym: '0-based', desc: 'Half-open [start, end) used by BED and binary BAM (length = end − start)' },
      { sym: '1-based', desc: 'Closed [start, end] used by SAM, VCF, GFF, and AGP (length = end − start + 1)' },
    ],
    components: ['1-based SAM ruler', '0-based BED highlight beam', 'AGP W-contig + U-gap bar'],
  },
};

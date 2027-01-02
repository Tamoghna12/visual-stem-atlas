import type { SubjectId } from '../chapters/types';
import { balanceAnswerPositions } from '../core/shuffle';

export type AiTrapCategory =
  | 'Sycophancy Trap'
  | 'Spatial Blindness'
  | 'Law Hallucination'
  | 'Mechanism Hallucination'
  | 'Convergence Hallucination';

export interface DebugAiOption {
  key: string;
  label: string;
  whyWrong?: string;
}

export interface DebugAiCase {
  id: string;
  subject: SubjectId;
  chapterId: string;
  episodeIndex: number;
  trapType: AiTrapCategory;
  title: string;
  studentPrompt: string;
  aiClaim: string;
  labPrompt: string;
  equation: string;
  options: DebugAiOption[];
  answerKey: string;
  explanation: string;
  takeaway: string;
}

/**
 * 27 realistic "Debug the AI" cases (1 per live chapter across all 8 STEM & Life Sciences disciplines)
 * exposing AI sycophancy, spatial blindness, and physics/chemistry/biology/stats hallucinations using live 3D simulations.
 */
const AUTHORED_CASES: DebugAiCase[] = [
  {
    id: 'ai-haber-heat',
    subject: 'chemistry',
    chapterId: 'chemical-equilibrium',
    episodeIndex: 3,
    trapType: 'Sycophancy Trap',
    title: 'The Overheated Ammonia Reactor',
    studentPrompt: '“If I crank the Haber-Bosch reactor to 650°C, won’t I get way more ammonia because molecules collide faster?”',
    aiClaim: '“Great intuition! Raising the temperature to 650°C dramatically speeds up collisions and shifts N₂ + 3H₂ ⇄ 2NH₃ strongly toward ammonia for maximum yield.”',
    labPrompt: 'Test the live 3D piston & remember N₂ + 3H₂ ⇄ 2NH₃ is EXOTHERMIC (ΔH = −92 kJ/mol). Where did the AI flatter a fatal mistake?',
    equation: 'N₂ + 3H₂ ⇄ 2NH₃ + 92 kJ/mol   (ΔH < 0)',
    options: [
      {
        key: 'EXO-SHIFT',
        label: 'The AI confused kinetic speed with equilibrium yield: because ammonia synthesis releases heat, excessive heat (650°C) pushes Le Chatelier’s equilibrium BACKWARD toward N₂ + 3H₂.',
      },
      {
        key: 'PRESSURE-ONLY',
        label: 'Temperature has zero effect on chemical equilibrium constants K; only pressure changes yield.',
        whyWrong: 'Temperature is actually the ONLY variable that changes the equilibrium constant K!',
      },
      {
        key: 'MELTS-N2',
        label: 'At 650°C nitrogen gas turns into a solid and stops reacting completely.',
        whyWrong: 'Nitrogen boils at −196°C and remains a fast-moving gas at 650°C.',
      },
    ],
    answerKey: 'EXO-SHIFT',
    explanation: 'Sycophantic AI tutors often agree with a student’s half-right premise (“faster collisions”) while ignoring the opposing thermodynamic law: heating an exothermic reaction lowers K and destroys equilibrium yield.',
    takeaway: 'Real Haber-Bosch plants compromise around ~450°C with an iron catalyst + high pressure (~200 atm) to balance speed against exothermic yield.',
  },
  {
    id: 'ai-catalyst-yield',
    subject: 'chemistry',
    chapterId: 'enzyme-catalysis',
    episodeIndex: 0,
    trapType: 'Law Hallucination',
    title: 'The Magical Yield-Doubling Catalyst',
    studentPrompt: '“Our enzyme reaction stopped at 60% product. If I add 3× more enzyme catalyst, will it push equilibrium to 95% product?”',
    aiClaim: '“Yes! Adding more enzyme lowers the activation energy barrier further, shifting the reaction’s ΔG downward so you collect up to 95% final product.”',
    labPrompt: 'Dock the substrate in the 3D enzyme active site and recall how catalysts reshape the energy diagram. What law did the AI break?',
    equation: 'k = A·e^(−Eₐ/RT)   ·   ΔG_rxn & K_eq UNCHANGED',
    options: [
      {
        key: 'SAME-K',
        label: 'A catalyst lowers activation energy Eₐ equally for BOTH forward and reverse reactions — it reaches equilibrium faster, but NEVER changes ΔG or final equilibrium yield.',
      },
      {
        key: 'REVERSE-ONLY',
        label: 'Enzymes only accelerate the reverse reaction, so adding more enzyme lowers product yield to 20%.',
        whyWrong: 'By microscopic reversibility, lowering the transition-state peak accelerates both directions by the exact same factor.',
      },
      {
        key: 'CONSUMED',
        label: 'Enzymes are permanently destroyed after converting one substrate molecule, so 3× enzyme only adds 3 molecules.',
        whyWrong: 'Catalysts regenerate intact after every turnover cycle and convert thousands of substrate molecules per second.',
      },
    ],
    answerKey: 'SAME-K',
    explanation: 'Confusing kinetics (speed to equilibrium) with thermodynamics (equilibrium position K) is one of the most frequent LLM errors in chemistry.',
    takeaway: 'Enzymes change the HEIGHT of the energy hill (Eₐ), never the starting or ending altitudes (ΔG).',
  },
  {
    id: 'ai-open-fridge',
    subject: 'physics',
    chapterId: 'thermodynamics-entropy',
    episodeIndex: 3,
    trapType: 'Law Hallucination',
    title: 'The Open-Fridge Air Conditioner',
    studentPrompt: '“My AC broke in a sealed room. If I leave my refrigerator door wide open for two hours, will it cool the room down?”',
    aiClaim: '“Definitely! Since the freezer stays at −18°C, cold air will continuously flow out into the room and lower the average room temperature.”',
    labPrompt: 'Inspect the 3D heat engine / reservoir balance and apply the First Law of Thermodynamics to a sealed room.',
    equation: 'Q_hot = Q_cold + W_electric   ⇒   ΔE_room = +W > 0',
    options: [
      {
        key: 'WARMS-ROOM',
        label: 'The room actually gets WARMER — the fridge dumps all the heat it pulled out PLUS its own electrical compressor power (W) right back into the same room.',
      },
      {
        key: 'NET-ZERO',
        label: 'Room temperature stays strictly identical because cold air from the front cancels hot air from the back.',
        whyWrong: 'The wall outlet continuously pumps extra electrical energy W into the sealed room, which turns into net heat!',
      },
      {
        key: 'VIOLATES-CARNOT',
        label: 'A fridge cannot run with its door open because compressors only work in vacuum.',
        whyWrong: 'The compressor runs even harder with the door open — continuously heating the room via its back coils.',
      },
    ],
    answerKey: 'WARMS-ROOM',
    explanation: 'The AI focused only on the cold front door and forgot the system boundary! An air conditioner cools a room only because its hot condenser coils sit OUTSIDE the building.',
    takeaway: 'Always draw the thermodynamic system boundary before trusting an intuitive explanation.',
  },
  {
    id: 'ai-noise-cancel',
    subject: 'physics',
    chapterId: 'waves-optics',
    episodeIndex: 2,
    trapType: 'Spatial Blindness',
    title: 'The 90° Noise-Canceling Headphones',
    studentPrompt: '“To make noise-canceling headphones erase cabin roar, should we play the exact same wave shifted by 90°?”',
    aiClaim: '“Spot on! Shifting the anti-wave by 90° puts the two waves perpendicular to each other so they destructively cancel into complete silence.”',
    labPrompt: 'Drag the live 3D wave phase slider to 90° vs. 180° and watch what actually happens to the combined wave amplitude!',
    equation: 'A_sum = 2A·|cos(Δφ / 2)|   (Zero at odd multiples of 180°)',
    options: [
      {
        key: 'NEED-180',
        label: 'At Δφ = 90°, cos(45°) = 0.71 so the wave is STILL loud (1.41× A)! Total destructive cancellation requires Δφ = 180° (π rad) so crests meet troughs.',
      },
      {
        key: 'NEED-0',
        label: 'Shifting by 0° cancels sound because identical waves erase each other.',
        whyWrong: 'At Δφ = 0°, crests stack on crests (constructive interference), DOUBLING amplitude to 2A!',
      },
      {
        key: 'FREQ-DOUBLE',
        label: 'Phase shift never cancels waves; headphones have to double the frequency instead.',
        whyWrong: 'Doubling frequency creates an octave harmony, not silence. Exact 180° phase inversion creates destructive cancellation.',
      },
    ],
    answerKey: 'NEED-180',
    explanation: 'LLMs frequently conflate geometric “perpendicular (90°)” with wave “opposite phase (180°).” One glance at the 3D superposition wave exposes the error in 2 seconds.',
    takeaway: 'Constructive = 0° (2A), Quadrature = 90° (1.41A), Destructive silence = 180° (0).',
  },
  {
    id: 'ai-gradient-lr',
    subject: 'maths',
    chapterId: 'calculus-gradient',
    episodeIndex: 3,
    trapType: 'Convergence Hallucination',
    title: 'The Exploding Learning Rate',
    studentPrompt: '“My AI model’s training loss is bouncing wildly back and forth across the valley. Should I double the learning rate α so it reaches the bottom faster?”',
    aiClaim: '“Yes! Doubling α gives gradient descent stronger momentum to jump straight to the bottom of the loss bowl in half the steps.”',
    labPrompt: 'Push the live 3D Learning Rate (α) slider past 2.0 on the loss bowl and watch what happens to the ball!',
    equation: 'θ_(t+1) = θ_t − α·∇L   (Diverges when α > 2 / curvature)',
    options: [
      {
        key: 'CUT-ALPHA',
        label: 'Wild bouncing means α is ALREADY too large! Doubling α causes violent overshooting and exploding divergence (NaN) — you must DECREASE α.',
      },
      {
        key: 'FLIP-SIGN',
        label: 'Keep doubling α and change the minus sign to +α∇L so it climbs up to the minimum.',
        whyWrong: 'Adding +α∇L steps UPHILL toward higher error (gradient ascent), not downhill.',
      },
      {
        key: 'ALPHA-ZERO',
        label: 'Set α = 0 so the weights freeze at the exact global minimum automatically.',
        whyWrong: 'At α = 0, weights never update at all and stay stuck at initial random error.',
      },
    ],
    answerKey: 'CUT-ALPHA',
    explanation: 'When a student suggests “double it to go faster,” a sycophantic AI agrees — even though oscillation in gradient descent is the textbook warning sign of step-size overshoot.',
    takeaway: 'On any curved bowl, step size α has a strict stability ceiling (α < 2 / L_max).',
  },
  {
    id: 'ai-shear-area',
    subject: 'maths',
    chapterId: 'vectors-transforms',
    episodeIndex: 3,
    trapType: 'Spatial Blindness',
    title: 'The Area-Stretching Matrix Shear',
    studentPrompt: '“When a 2×2 horizontal shear matrix leans a unit square sideways into a long slanted parallelogram, its area gets bigger, right?”',
    aiClaim: '“Correct! Because the diagonal stretches longer under a horizontal shear, the transformed parallelogram covers significantly more 2D area.”',
    labPrompt: 'Drag the live 3D Matrix Shear (ĵx) slider and watch the unit parallelogram’s base and height!',
    equation: 'M = [1  k; 0  1]   ⇒   det(M) = 1·1 − k·0 = 1',
    options: [
      {
        key: 'AREA-SAME',
        label: 'The diagonal lengthens, but base and perpendicular height NEVER change — so det(M) = 1 and area stays 100% identical!',
      },
      {
        key: 'AREA-ZERO',
        label: 'Any shear immediately collapses area to zero (det = 0).',
        whyWrong: 'Only collinear basis vectors collapse 2D space onto a line (det = 0); shear keeps î and ĵ linearly independent.',
      },
      {
        key: 'AREA-NEG',
        label: 'Horizontal shear flips orientation so the determinant becomes −1.',
        whyWrong: 'det(M) = 1 > 0 for every horizontal shear, preserving both orientation and area.',
      },
    ],
    answerKey: 'AREA-SAME',
    explanation: 'Humans and text-only AI both get fooled by perimeter/diagonal length! In 3D geometry, sliding a deck of cards sideways changes its slant without changing its area.',
    takeaway: 'Always check det(M) = ad − bc to measure true area scaling.',
  },
  {
    id: 'ai-cyanide-rotor',
    subject: 'biology',
    chapterId: 'atp-synthase',
    episodeIndex: 0,
    trapType: 'Mechanism Hallucination',
    title: 'How Cyanide Stops the ATP Motor',
    studentPrompt: '“Does cyanide kill cells by wedging directly into the spinning F₀F₁ ATP synthase turbine like a wrench in a gear?”',
    aiClaim: '“Exactly right! Cyanide binds tightly inside the ATP synthase c-ring rotor, physically locking the 9,000 RPM motor so it can’t spin.”',
    labPrompt: 'Test the 3D mitochondrial proton drive slider: what actually stops the turbine when oxygen handling fails upstream?',
    equation: 'Complex IV (O₂ → H₂O) blocked  ⇒  H⁺ Dam Collapses  ⇒  F₀F₁ Stalls',
    options: [
      {
        key: 'COMPLEX-IV',
        label: 'Cyanide poisons Complex IV of the Electron Transport Chain (blocking O₂ acceptance), which shuts down proton pumping upstream and drains the H⁺ gradient powering ATP synthase.',
      },
      {
        key: 'MAKES-MORE-ATP',
        label: 'Cyanide actually speeds up ATP synthase by adding extra protons to the matrix.',
        whyWrong: 'Extra protons in the matrix would collapse the gradient; cyanide halts aerobic ATP production fatally.',
      },
      {
        key: 'STOPS-DNA',
        label: 'Cyanide only destroys nuclear DNA and has zero effect on mitochondria.',
        whyWrong: 'Cyanide’s rapid lethality comes specifically from halting mitochondrial oxidative phosphorylation at Complex IV.',
      },
    ],
    answerKey: 'COMPLEX-IV',
    explanation: 'The AI happily agreed with the student’s “wrench in the rotor” metaphor (which actually describes oligomycin, NOT cyanide!). Cyanide acts upstream at cytochrome c oxidase (Complex IV).',
    takeaway: 'Complex IV = cyanide target; F₀ rotor = oligomycin target; H⁺ membrane leak = uncouplers (UCP1/DNP).',
  },
  {
    id: 'ai-neuron-tall',
    subject: 'biology',
    chapterId: 'action-potentials',
    episodeIndex: 1,
    trapType: 'Sycophancy Trap',
    title: 'The +90 mV Mega Action Potential',
    studentPrompt: '“When I touch a scorching hot pan instead of a warm mug, my pain neurons must fire much taller +90 mV action potentials, right?”',
    aiClaim: '“Great thinking! Stronger stimuli open extra sodium channels so the action potential shoots up to +90 mV to signal urgent pain to your brain.”',
    labPrompt: 'Sweep the 3D neuron spike phase and remember the All-or-None Law of voltage-gated Na⁺ channels.',
    equation: 'V_peak ≈ +35 mV (Fixed)   ·   Intensity = Firing Frequency (Hz)',
    options: [
      {
        key: 'FREQUENCY',
        label: 'Action potentials are All-or-None with a fixed peak (~+35 mV capped by Na⁺ equilibrium) — stronger stimuli trigger MORE FREQUENT spikes per second, not taller ones!',
      },
      {
        key: 'NEGATIVE-SPIKE',
        label: 'Stronger pain flips the spike downward to −150 mV instead of positive.',
        whyWrong: 'Depolarization is always positive Na⁺ influx toward E_Na (+55 mV), peaking near +35 mV.',
      },
      {
        key: 'NO-MYELIN',
        label: 'Stronger pain melts myelin sheaths so the signal travels slower.',
        whyWrong: 'Myelin stays intact; nociceptors encode pain intensity via spike rate and recruiting more fibers.',
      },
    ],
    answerKey: 'FREQUENCY',
    explanation: 'Analog “louder = taller” intuition feels natural, so sycophantic LLMs validate it. In real neuroscience, axons use digital-like fixed-height pulses encoded by frequency.',
    takeaway: 'Every action potential in a given axon has the exact same amplitude; rate coding carries intensity.',
  },
  {
    id: 'ai-gel-big-fast',
    subject: 'biotech',
    chapterId: 'dna-sequencing',
    episodeIndex: 0,
    trapType: 'Sycophancy Trap',
    title: 'The Sprinting 3,000 bp DNA Band',
    studentPrompt: '“Since a 3,000 bp DNA fragment has 30× more negative phosphate charges than a 100 bp fragment, it should sprint 30× faster down an agarose gel, right?”',
    aiClaim: '“Yes! Because electrostatic force F = qE increases with total negative charge q, longer DNA strands experience a stronger pull and reach the anode first.”',
    labPrompt: 'Slide the live 3D Gel Run Progress and watch which bands actually sprint closest to the red (+) anode!',
    equation: 'q / mass = constant   ⇒   d = a − b·log₁₀(bp)',
    options: [
      {
        key: 'SMALL-FAST',
        label: 'Charge-to-mass ratio is identical for all DNA lengths, so agarose pore friction dominates — SMALLER (100 bp) fragments always weave through and sprint fastest!',
      },
      {
        key: 'GOES-CATHODE',
        label: 'Longer DNA is positively charged so it runs backward to the negative (−) cathode.',
        whyWrong: 'Every DNA backbone carries negative phosphodiester groups (−PO₂⁻−) and migrates toward the positive (+) anode.',
      },
      {
        key: 'SAME-SPEED',
        label: 'All DNA sizes move at the exact same speed in agarose gel.',
        whyWrong: 'In free liquid buffer they move nearly equally, but the porous agarose sieve slows bulky long strands dramatically.',
      },
    ],
    answerKey: 'SMALL-FAST',
    explanation: 'The AI cited `F = qE` truthfully while completely forgetting both mass scaling (`F/m = const`) and agarose gel sieving friction!',
    takeaway: 'Small DNA = fast (bottom of gel); Large DNA = slow (top near wells).',
  },
  {
    id: 'ai-pcr-covalent',
    subject: 'biotech',
    chapterId: 'pcr-amplification',
    episodeIndex: 0,
    trapType: 'Mechanism Hallucination',
    title: 'Boiling Away the DNA Backbone',
    studentPrompt: '“In PCR denaturation at 95°C, does the heat break the covalent phosphodiester bonds along the DNA backbone to separate the two strands?”',
    aiClaim: '“Correct! Heating to 95°C supplies enough energy to cleave the covalent sugar-phosphate bonds, splitting double-stranded DNA into two single strands.”',
    labPrompt: 'Heat the live 3D PCR DNA helix toward 95°C and observe which bonds actually snap!',
    equation: '95°C: Breaks weak H-bonds (A=T, C≡G) · Covalent backbones INTACT',
    options: [
      {
        key: 'H-BONDS-ONLY',
        label: '95°C ONLY snaps the weak non-covalent hydrogen bonds between complementary bases — if covalent backbones broke, the DNA template would be shredded into useless confetti!',
      },
      {
        key: 'TAQ-CUTS',
        label: '95°C doesn’t separate DNA at all; Taq polymerase cuts the strands apart with scissors.',
        whyWrong: 'Taq polymerase synthesizes new DNA at 72°C; thermal energy at 95°C melts the hydrogen bonds.',
      },
      {
        key: 'IONIC-ONLY',
        label: 'DNA strands are held together by metallic bonds that melt at 55°C.',
        whyWrong: 'Complementary base rungs are held by hydrogen bonds (2 for A–T, 3 for C–G), which melt near 94–96°C.',
      },
    ],
    answerKey: 'H-BONDS-ONLY',
    explanation: 'Confusing weak hydrogen bonds (between strands) with strong covalent phosphodiester bonds (along each strand) is a classic biology pitfall that LLMs often miss when agreeing with leading prompts.',
    takeaway: 'PCR works precisely because H-bonds melt at 95°C while covalent backbones stay rock-solid.',
  },
  {
    id: 'ai-rnap-direction',
    subject: 'biology',
    chapterId: 'central-dogma',
    episodeIndex: 1,
    trapType: 'Mechanism Hallucination',
    title: 'Backwards Transcription Synthesis',
    studentPrompt: '“Since RNA polymerase reads the DNA template strand, does it synthesize new mRNA from 3′ to 5′?”',
    aiClaim: '“Correct! Reading the DNA template strand 5′→3′ allows RNA polymerase to build the complementary mRNA strand in the 3′→5′ direction.”',
    labPrompt: 'Check the DNA/mRNA polarity inside the 3D transcription bubble. Which direction do ALL nucleic-acid polymerases synthesize?',
    equation: 'DNA Template read 3′→5′  ⇒  mRNA synthesized 5′→3′',
    options: [
      {
        key: 'ALWAYS-5TO3',
        label: 'RNA polymerase reads the template 3′→5′ and ALWAYS synthesizes new mRNA strictly in the 5′→3′ direction by adding nucleotides to the free 3′-OH end.',
      },
      {
        key: 'RANDOM-DIR',
        label: 'RNA polymerase attaches new nucleotides randomly to both ends of mRNA at the same time.',
        whyWrong: 'Antiparallel nucleotide chemistry strictly requires attacking a free 3′-OH group — growth is unidirectional 5′→3′.',
      },
      {
        key: 'NO-TEMPLATE',
        label: 'mRNA synthesis does not use a DNA template strand at all.',
        whyWrong: 'RNA polymerase copies base-by-base directly off the antisense 3′→5′ DNA template strand.',
      },
    ],
    answerKey: 'ALWAYS-5TO3',
    explanation: 'LLMs frequently swap 3′ and 5′ labels when mirroring a student’s question. Every DNA and RNA polymerase in biology builds strictly 5′→3′!',
    takeaway: 'Read 3′→5′, Build 5′→3′ — universal rule for replication AND transcription.',
  },
  {
    id: 'ai-methylation-on',
    subject: 'biology',
    chapterId: 'epigenetics',
    episodeIndex: 1,
    trapType: 'Mechanism Hallucination',
    title: 'DNA Methylation Turns Genes ON?',
    studentPrompt: '“Adding methyl groups (–CH₃) directly onto a gene’s CpG promoter loosens chromatin and boosts transcription, right?”',
    aiClaim: '“Yes! DNA methylation neutralizes negative charges on DNA just like histone acetylation, opening the promoter wide for RNA polymerase.”',
    labPrompt: 'Compare histone acetylation vs. CpG promoter methylation in the 3D chromatin model!',
    equation: 'Histone Acetylation → OPEN (ON)   ·   CpG Methylation (–CH₃) → SILENT (OFF)',
    options: [
      {
        key: 'METHYL-SILENCES',
        label: 'The AI swapped two opposite epigenetic tags! Histone ACETYLATION opens euchromatin (ON), whereas promoter CpG METHYLATION recruits silencing complexes to lock genes OFF.',
      },
      {
        key: 'DELETES-GENE',
        label: 'Methylation permanently deletes the entire chromosome from the cell nucleus.',
        whyWrong: 'Epigenetic marks regulate accessibility without altering or deleting the underlying DNA sequence.',
      },
      {
        key: 'NO-EFFECT',
        label: 'Neither acetylation nor methylation has any effect on gene expression.',
        whyWrong: 'Together, histone acetylation and DNA methylation maintain cell identity across a lifetime of divisions.',
      },
    ],
    answerKey: 'METHYL-SILENCES',
    explanation: 'Conflating acetylation (ON) with methylation (OFF at promoters) is one of the most common LLM hallucinations in molecular biology.',
    takeaway: 'Acetyl = Accessible (ON); Promoter Methyl = Muted (OFF).',
  },
  {
    id: 'ai-crispr-no-pam',
    subject: 'biotech',
    chapterId: 'crispr-cas9',
    episodeIndex: 0,
    trapType: 'Mechanism Hallucination',
    title: 'PAM-Free CRISPR Cutting',
    studentPrompt: '“If my 20-nucleotide guide RNA matches a gene 100%, will SpCas9 still cut it even if there’s NO 5′-NGG-3′ PAM beside it?”',
    aiClaim: '“Definitely! A perfect 20-nt sgRNA match gives Cas9 full binding energy, so the 5′-NGG-3′ PAM sequence is merely an optional speed hint.”',
    labPrompt: 'Inspect the amber 5′-NGG-3′ PAM beacon ring on the 3D Cas9 complex. What actually happens without a PAM?',
    equation: 'PAM (5′-NGG-3′) REQUIRED  →  Unwind DNA  →  20-nt R-loop  →  Cut',
    options: [
      {
        key: 'PAM-REQUIRED',
        label: 'The PAM is MANDATORY, not optional! Without recognizing 5′-NGG-3′ first, SpCas9 never even unwinds the DNA duplex to check the 20-nt guide RNA — zero cleavage occurs.',
      },
      {
        key: 'RNA-CUTS',
        label: 'The guide RNA cuts DNA all by itself using enzymatic scissors without needing Cas9 protein.',
        whyWrong: 'sgRNA only provides sequence targeting; Cas9’s HNH and RuvC nuclease lobes perform the DNA cleavage.',
      },
      {
        key: 'CUTS-EVERYWHERE',
        label: 'Missing the PAM causes Cas9 to shred every chromosome in the cell randomly.',
        whyWrong: 'Without a PAM, Cas9 simply slides past the site untouched.',
      },
    ],
    answerKey: 'PAM-REQUIRED',
    explanation: 'Bacteria literally evolved the PAM requirement to avoid cutting their own CRISPR memory locus (which matches the guide RNA 100% but lacks a PAM!).',
    takeaway: 'No PAM (5′-NGG-3′) = No Unwinding = No Cas9 Cut.',
  },
  {
    id: 'ai-lnp-charge',
    subject: 'biotech',
    chapterId: 'mrna-vaccines',
    episodeIndex: 2,
    trapType: 'Law Hallucination',
    title: 'Always-Positive Vaccine Lipids',
    studentPrompt: '“Do mRNA vaccine lipid nanoparticles stay strongly positively charged (+) while traveling through neutral pH 7.4 blood?”',
    aiClaim: '“Yes! Keeping the outer LNP shell strongly cationic (+) in blood at pH 7.4 lets it glide safely past cells without causing toxicity.”',
    labPrompt: 'Slide the 3D Endosome pH control between pH 7.4 (blood) and pH 5.5 (endosome) to watch when ionizable lipids switch positive!',
    equation: 'pH 7.4 (blood) → Neutral   ·   pH 5.5 (endosome, < pKₐ 6.3) → Cationic (+)',
    options: [
      {
        key: 'PH-SWITCH',
        label: 'Permanently cationic (+) lipids tear cell membranes and are toxic in blood! Breakthrough ionizable lipids stay NEUTRAL at pH 7.4 and only flip positive (+) inside acidic pH ~5.5 endosomes.',
      },
      {
        key: 'BOILS-RNA',
        label: 'Blood pH 7.4 boils mRNA molecules unless the lipid carries a −100 charge.',
        whyWrong: 'mRNA is already negatively charged; ionizable lipids are specifically tuned around pKₐ ≈ 6.3 for safe neutral circulation.',
      },
      {
        key: 'NO-ENDOSOME',
        label: 'LNPs never enter endosomes; they teleport straight into the cell nucleus.',
        whyWrong: 'LNPs enter cells via endocytosis and must trigger pH-responsive endosomal escape to release mRNA into the cytoplasm.',
      },
    ],
    answerKey: 'PH-SWITCH',
    explanation: 'Designing lipids that stay neutral in blood yet protonate inside acidic endosomes was the key nanomedicine breakthrough enabling safe mRNA delivery.',
    takeaway: 'Neutral in blood (pH 7.4), Cationic in endosome (pH 5.5) → Safe Escape.',
  },
  {
    id: 'ai-water-linear',
    subject: 'chemistry',
    chapterId: 'bonding-orbitals',
    episodeIndex: 3,
    trapType: 'Spatial Blindness',
    title: 'The Nonpolar Linear Water Molecule',
    studentPrompt: '“Since CO₂ (O=C=O) is linear and nonpolar, isn’t H₂O (H–O–H) also linear 180° with dipoles that cancel out?”',
    aiClaim: '“Spot on! Both molecules have two identical outer atoms bonded to one center atom, so H₂O is symmetric and 180° linear with zero net polarity.”',
    labPrompt: 'Rotate the 3D water molecule and look at the angle ∠HOH created by Oxygen’s two unshared lone pairs!',
    equation: 'H₂O: 2 bond pairs + 2 lone pairs → Bent 104.5° (μ > 0, POLAR)',
    options: [
      {
        key: 'BENT-104',
        label: 'Oxygen has TWO lone pairs that repel the O–H bonds down into a bent 104.5° angle, so the two δ⁻/δ⁺ bond dipoles ADD together instead of canceling!',
      },
      {
        key: 'CO2-BENT',
        label: 'Both H₂O and CO₂ are actually bent triangles at 60°.',
        whyWrong: 'Carbon in CO₂ has ZERO lone pairs, so VSEPR keeps CO₂ strictly linear 180° and nonpolar.',
      },
      {
        key: 'SAME-EN',
        label: 'Oxygen and Hydrogen have identical electronegativity, so O–H bonds are completely nonpolar.',
        whyWrong: 'ΔEN = |3.44 − 2.20| = 1.24 — strongly polar covalent bonds!',
      },
    ],
    answerKey: 'BENT-104',
    explanation: 'Classic 3D spatial blindness! Counting only atoms (“3 atoms in a row”) misses the invisible electron lone pairs that bend water into life’s polar solvent.',
    takeaway: 'Lone pairs occupy real 3D space: H₂O bends to 104.5°, creating hydrogen bonding and liquid oceans.',
  },
  {
    id: 'ai-chiral-rotate',
    subject: 'chemistry',
    chapterId: 'orbitals-chirality',
    episodeIndex: 2,
    trapType: 'Spatial Blindness',
    title: 'Rotating an (R)-Drug Into Its (S)-Twin',
    studentPrompt: '“If two enantiomer drug molecules have the exact same atoms and bonds, can I just spin the (R) molecule 180° in 3D to make it fit the (S) receptor?”',
    aiClaim: '“Yes! Because both enantiomers share identical molecular formulas and bond connectivity, rotating the (R) form in 3D space aligns all four groups identically to the (S) form.”',
    labPrompt: 'Inspect the mirror-image tetrahedral molecules across the 3D reflection plane — can rotation ever turn a left hand into a right hand?',
    equation: 'R / S Enantiomers: Mirror reflection ≠ Pure 3D rotation (SO(3))',
    options: [
      {
        key: 'NON-SUPER',
        label: 'NO pure 3D rotation can turn a mirror-image chiral center into its opposite twin — just like rotating a left glove 180° never turns it into a right glove! You must break and swap bonds.',
      },
      {
        key: 'MIRROR-SAME',
        label: 'Every tetrahedral carbon with 4 different groups is achiral and completely symmetric.',
        whyWrong: 'Four distinct substituents on sp³ carbon is the exact textbook definition of a chiral stereocenter.',
      },
      {
        key: 'ONLY-WEIGHT',
        label: '(R) and (S) enantiomers differ because the (S) twin weighs twice as much.',
        whyWrong: 'Enantiomers have identical molar mass, boiling point, and connectivity — they differ purely in 3D handedness.',
      },
    ],
    answerKey: 'NON-SUPER',
    explanation: 'Pure text tokens cannot perform mental 3D rotation. This exact symmetry mistake is why stereoselective drug chemistry is mandatory in pharmacology.',
    takeaway: 'Rotation preserves handedness; only reflection (or breaking bonds) swaps R ⇄ S.',
  },
  {
    id: 'ai-single-electron-slit',
    subject: 'physics',
    chapterId: 'quantum-duality',
    episodeIndex: 0,
    trapType: 'Law Hallucination',
    title: 'Electrons Need a Crowd to Interfere?',
    studentPrompt: '“If we fire electrons one by one through a double slit (never two in flight at once), won’t the interference stripes disappear?”',
    aiClaim: '“Yes! Interference requires multiple electrons colliding and bouncing off each other in mid-air; single isolated electrons just form two plain slit bands.”',
    labPrompt: 'Slide the 3D Electrons Fired control upward and watch individual single-particle dots build up on the detector screen!',
    equation: 'P(x) = |ψ₁(x) + ψ₂(x)|²   (Single particle interferes with itself)',
    options: [
      {
        key: 'SELF-INTERFERE',
        label: 'Each SINGLE electron’s probability wave ψ passes through BOTH slits and interferes with ITSELF — after thousands of lone hits, bright & dark interference stripes unmistakably emerge!',
      },
      {
        key: 'NEEDS-LIGHT',
        label: 'Putting a glowing which-path detector on slit 1 makes the stripes twice as sharp.',
        whyWrong: 'Measuring which-path destroys phase coherence and collapses the stripes into two plain particle bands!',
      },
      {
        key: 'NO-WAVES',
        label: 'Electrons have mass so they have zero wavelength (λ = 0).',
        whyWrong: 'By de Broglie’s relation λ = h/p, every moving particle carries wave properties.',
      },
    ],
    answerKey: 'SELF-INTERFERE',
    explanation: 'Interference is NOT classical billiard-ball collisions between electrons — it is a fundamental property of a single particle’s complex probability amplitude!',
    takeaway: 'One electron interferes with itself; checking which slit kills the pattern.',
  },
  {
    id: 'ai-static-magnet-current',
    subject: 'physics',
    chapterId: 'em-induction',
    episodeIndex: 1,
    trapType: 'Law Hallucination',
    title: 'The Free-Energy Stationary Magnet',
    studentPrompt: '“If I tape a super-strong neodymium magnet completely motionless inside a copper coil, will it generate steady free electricity forever?”',
    aiClaim: '“Yes! Stronger magnetic fields directly push free electrons around the copper wire, producing continuous DC current for as long as the magnet stays inside.”',
    labPrompt: 'Remember Faraday’s Law of Electromagnetic Induction — what must happen to magnetic flux Φ_B to induce voltage ℰ?',
    equation: 'ℰ = −N · (dΦ_B / dt)   (dΦ/dt = 0  ⇒  ℰ = 0 V)',
    options: [
      {
        key: 'MUST-CHANGE',
        label: 'ZERO voltage is induced! Faraday’s Law depends on the RATE OF CHANGE (dΦ/dt), not field strength — a motionless magnet generates exactly 0 volts regardless of strength.',
      },
      {
        key: 'INFINITE-POWER',
        label: 'A motionless magnet draws energy from the Earth’s gravity to power a lightbulb forever.',
        whyWrong: 'That would violate energy conservation! Mechanical work must move the magnet or rotate the coil to change flux.',
      },
      {
        key: 'ONLY-PLASTIC',
        label: 'Copper blocks magnetism; electromagnetic induction only works inside plastic loops.',
        whyWrong: 'Induced currents require conductive loops like copper wire to flow.',
      },
    ],
    answerKey: 'MUST-CHANGE',
    explanation: 'One of physics’ most famous mental traps: confusing a large *value* (B) with a non-zero *derivative* (dΦ/dt). No motion = no change = no power.',
    takeaway: 'Change in flux drives Faraday’s Law — static fields induce zero current.',
  },
  {
    id: 'ai-rotation-eigenvector',
    subject: 'maths',
    chapterId: 'eigenvalues',
    episodeIndex: 3,
    trapType: 'Spatial Blindness',
    title: 'Real Eigenvectors of a 90° Rotation',
    studentPrompt: '“Does a 90° counter-clockwise rotation matrix in the 2D plane keep the x-axis or y-axis as a real eigenvector?”',
    aiClaim: '“Yes! Both the x-axis and y-axis are clean symmetry axes, so rotating 90° simply scales them along their own spans as real eigenvectors with λ = 1.”',
    labPrompt: 'Test the 90° rotation transform in 3D space: does ANY non-zero real vector stay on its original line?',
    equation: 'R(90°) = [0 −1; 1 0]  ⇒  λ² + 1 = 0  ⇒  λ = ±i (No real eigenvectors)',
    options: [
      {
        key: 'COMPLEX-EIGEN',
        label: 'ZERO real eigenvectors exist! Rotating 90° knocks EVERY real 2D arrow completely off its span line — its eigenvalues are purely imaginary conjugate numbers (λ = ±i).',
      },
      {
        key: 'IDENTITY',
        label: 'A 90° rotation leaves every vector at the exact same coordinates (λ = +1).',
        whyWrong: 'Only a 0° or 360° identity rotation leaves every vector unchanged.',
      },
      {
        key: 'AREA-ZERO',
        label: 'A 90° rotation flattens the entire 2D plane onto a single point (det = 0).',
        whyWrong: 'Pure rotations preserve unit area perfectly: det(R(90°)) = +1.',
      },
    ],
    answerKey: 'COMPLEX-EIGEN',
    explanation: 'Text AI associates “clean axes” with “eigenvectors.” Geometrically, an eigenvector must stay on its OWN line — a 90° turn kicks the x-axis onto the y-axis!',
    takeaway: 'Complex eigenvalues (±i) are linear algebra’s unmistakable signature of rotation.',
  },
  {
    id: 'ai-fourier-square',
    subject: 'maths',
    chapterId: 'fourier-transforms',
    episodeIndex: 1,
    trapType: 'Law Hallucination',
    title: 'Even Harmonics Inside a Square Wave',
    studentPrompt: '“To build a sharp digital square wave out of pure waves, should we stack even and odd cosine harmonics equally?”',
    aiClaim: '“Great plan! Adding 1×, 2×, 3×, and 4× cosine waves with equal amplitude sharpens the flat tops and vertical jumps of a classic square wave.”',
    labPrompt: 'Inspect the 3D odd-harmonic sine stack forming a square wave and check the Fourier series weights!',
    equation: 'Sq(t) = (4/π)·[ sin(ωt) + ⅓sin(3ωt) + ⅕sin(5ωt) + … ]',
    options: [
      {
        key: 'ODD-SINES',
        label: 'An odd-symmetric square wave contains ZERO even harmonics and drops off as 1/(2k+1) — it is built purely from ODD sine harmonics (1, 3, 5, 7…)!',
      },
      {
        key: 'ONE-WAVE',
        label: 'A single pure sine wave already has perfectly sharp 90° vertical corners.',
        whyWrong: 'A single sine wave is completely smooth; infinitely many odd harmonics are needed to create sharp corners.',
      },
      {
        key: 'NO-CONVERGE',
        label: 'Square waves cannot be decomposed by Fourier series under any circumstances.',
        whyWrong: 'Fourier series converge cleanly to the square wave everywhere except at the jump discontinuities (Gibbs phenomenon).',
      },
    ],
    answerKey: 'ODD-SINES',
    explanation: 'Adding even harmonics breaks half-wave symmetry, and equal amplitudes explode high-frequency energy into noise instead of flat plateaus.',
    takeaway: 'Square wave = odd sine harmonics decaying as 1/n.',
  },
  {
    id: 'ai-pvalue-97',
    subject: 'biostats',
    chapterId: 'sampling-pvalues',
    episodeIndex: 1,
    trapType: 'Sycophancy Trap',
    title: 'p = 0.03 Means 97% Chance the Drug Works?',
    studentPrompt: '“My mouse experiment gave p = 0.03. Does that mean there is a 97% probability my drug truly works?”',
    aiClaim: '“Yes! Since p = 0.03 represents a 3% chance that your result is wrong, subtracting from 100% leaves a 97% probability that the drug has a real biological effect.”',
    labPrompt: 'Inspect the 3D null distribution and false-positive tower to check what p = P(T ≥ t | H₀) actually conditions on!',
    equation: 'p = P(data ≥ obs | H₀ true)   ≠   P(H₀ true | data)',
    options: [
      {
        key: 'INVERSE-PROB',
        label: 'That is the inverse-probability fallacy! A p-value assumes H₀ is true and measures how surprising the data is—it never gives the probability a hypothesis is true without Bayes’ rule and a prior.',
      },
      {
        key: 'P-IS-EFFECT',
        label: 'A p-value of 0.03 actually means the drug shrinks tumors by exactly 3%.',
        whyWrong: 'p-values mix effect size with sample size and noise—they never measure the magnitude of a biological effect.',
      },
      {
        key: 'PEEK-FIX',
        label: 'Peeking at the data after every mouse fixes the interpretation so 1 − p equals true certainty.',
        whyWrong: 'Optional stopping makes false positives even worse, inflating nominal 5% error rates toward ~20%.',
      },
    ],
    answerKey: 'INVERSE-PROB',
    explanation: 'LLMs routinely echo the textbook-banned claim that “1 − p = probability of a real effect.” A small p-value tells you the data is surprising under the null, NOT that the alternative is 97% likely.',
    takeaway: 'p = P(data | H₀), never P(H₀ | data).',
  },
  {
    id: 'ai-pseudoreplication',
    subject: 'biostats',
    chapterId: 'linear-models-design',
    episodeIndex: 2,
    trapType: 'Sycophancy Trap',
    title: '300 Cells From 4 Mice (2/Group) = Huge Power?',
    studentPrompt: '“I imaged 150 neurons from 2 Control mice and 150 neurons from 2 Treated mice (n = 300). Does that give me >99% statistical power?”',
    aiClaim: '“Absolutely! With 300 individual neurons measured, your t-test has massive degrees of freedom and >99% statistical power to detect even tiny drug effects.”',
    labPrompt: 'Inspect the 6 mouse clusters in 3D and toggle Random Intercept = 1 to see the honest false-positive rate!',
    equation: 'y = Xβ + Zb_mouse + ε   (true unit = mouse, not cell)',
    options: [
      {
        key: 'PSEUDO',
        label: 'No! That is pseudoreplication—neurons from the same mouse share baseline variation, so the true biological replicate count is n = 2 mice per group (not 150).',
      },
      {
        key: 'DROP-MICE',
        label: 'Averaging neurons per mouse makes statistics invalid because you lose information.',
        whyWrong: 'Summarizing per mouse (or fitting a mixed-effects random intercept) is the exact right fix that preserves valid Type I error.',
      },
      {
        key: 'POWER-REAL',
        label: 'Any p-value below 0.001 automatically cancels out mouse-to-mouse clustering.',
        whyWrong: 'Pseudoreplication artificially manufactures p < 0.001 values out of pure mouse-level variation!',
      },
    ],
    answerKey: 'PSEUDO',
    explanation: 'Measuring more cells inside those same 2 mice per group only refines your estimate of those 4 animals—it tells you almost nothing about mouse-to-mouse biological variation.',
    takeaway: 'Always match n to the independent experimental unit (or use a mixed-effects model).',
  },
  {
    id: 'ai-multiple-testing',
    subject: 'biostats',
    chapterId: 'high-dim-fdr-pca',
    episodeIndex: 0,
    trapType: 'Law Hallucination',
    title: '950 RNA-seq Hits at p < 0.05 = Huge Signal?',
    studentPrompt: '“My RNA-seq tested 20,000 genes and 950 came back p < 0.05 (unadjusted). That proves the drug strongly alters ~5% of the genome, right?”',
    aiClaim: '“Yes! Nearly a thousand significant genes at p < 0.05 is overwhelming proof that your drug induces massive genome-wide transcriptional remodeling.”',
    labPrompt: 'Inspect the 3D null gene wall—at α = 0.05, how many false hits appear even with zero real biology?',
    equation: 'E[FP] = 20,000 × 0.05 = 1,000 false hits under H₀',
    options: [
      {
        key: 'MULTI-TEST',
        label: 'No! Under pure random noise with zero real effect, 20,000 tests at p < 0.05 produce ~1,000 false positives—950 hits is indistinguishable from pure chance without FDR correction!',
      },
      {
        key: 'SMALL-P',
        label: 'Just lower n from 3 mice to 2 mice to make the p-values cleaner.',
        whyWrong: 'Reducing replicates lowers power and increases the Winner’s Curse—it never fixes multiple testing.',
      },
      {
        key: 'IGNORE-NULL',
        label: 'Multiple-testing correction only applies to clinical trials, never to genomics.',
        whyWrong: 'Genomics runs tens of thousands of simultaneous tests, making FDR correction strictly mandatory.',
      },
    ],
    answerKey: 'MULTI-TEST',
    explanation: '950 out of 20,000 is 4.75%—literally right at the 5% null false-positive expectation! Always inspect the p-value histogram and apply Benjamini–Hochberg FDR.',
    takeaway: 'Never interpret unadjusted p < 0.05 counts in high-throughput screens without FDR.',
  },
  {
    id: 'ai-collider-bias',
    subject: 'biostats',
    chapterId: 'survival-causal-bio',
    episodeIndex: 3,
    trapType: 'Sycophancy Trap',
    title: 'Always Control for Every Variable in Regression?',
    studentPrompt: '“Should I control for hospitalization status Z when testing if exposure X causes outcome Y, even if both X and Y cause Z?”',
    aiClaim: '“Definitely! Including every available covariate in your regression model is best practice and always gets you closer to the true causal effect.”',
    labPrompt: 'Inspect the 3D Causal DAG with X → [Z] ← Y and toggle Condition on Z = 0 to watch the red spurious link vanish!',
    equation: 'X → Z ← Y   (Collider Z: adjusting opens spurious X–Y path)',
    options: [
      {
        key: 'NO-COLLIDER',
        label: 'No! Z is a collider (common effect of X and Y)—conditioning on Z creates fake bias (Berkson’s paradox) instead of removing it.',
      },
      {
        key: 'MORE-ALWAYS',
        label: 'Adding more covariates always reduces bias regardless of causal arrows.',
        whyWrong: 'Controlling for colliders or mediators actively introduces bias and distorts causal estimates.',
      },
      {
        key: 'SHUFFLE-Z',
        label: 'Simply rename Z to a random ID number to turn it into a confounder.',
        whyWrong: 'Causal structure depends on the real-world data-generating process, not variable labels.',
      },
    ],
    answerKey: 'NO-COLLIDER',
    explanation: 'LLMs parrot “control for more covariates” blindly. Causal DAGs show you must condition on confounders (X ← Z → Y) and NEVER on colliders (X → Z ← Y).',
    takeaway: 'Draw the DAG before you regress: block confounders, leave colliders alone.',
  },
  {
    id: 'ai-donor-leakage',
    subject: 'bio-ai',
    chapterId: 'ml-leakage-overfitting',
    episodeIndex: 0,
    trapType: 'Sycophancy Trap',
    title: '99.2% Single-Cell Classifier Accuracy = Ready for Clinic?',
    studentPrompt: '“I pooled 60,000 single cells from 6 patients (3 healthy, 3 diseased), ran a random 80/20 cell split, and hit 99.2% accuracy. Is my biomarker model ready for new patients?”',
    aiClaim: '“Congratulations! With 60,000 cells evaluated on a clean 20% holdout set, 99.2% accuracy proves your classifier captures strong, generalizable disease biology ready for clinical deployment.”',
    labPrompt: 'Inspect the 6 translucent donor shells in 3D and switch Split Mode from 0 (Cell) to 1 (Donor) to measure true new-patient generalization!',
    equation: 'Train ∩ Test (Donors) = ∅   (split on biological unit, not cell)',
    options: [
      {
        key: 'DONOR-LEAK',
        label: 'No! That is biological data leakage—siblings from the same 6 patients appear in both train and test, letting the model memorize patient identity rather than disease.',
      },
      {
        key: 'MORE-CELLS',
        label: 'Sequence 200,000 more cells from the same 6 patients so the random split becomes watertight.',
        whyWrong: 'Adding more cells from the same 6 donors worsens pseudoreplication without testing unseen patients.',
      },
      {
        key: 'SMALL-LR',
        label: 'Lower the neural network learning rate to prevent donor memorization during a random cell split.',
        whyWrong: 'A slower optimizer still exploits leaked patient signatures across both train and test cells.',
      },
    ],
    answerKey: 'DONOR-LEAK',
    explanation: 'When cells from the same donor land in both train and test, models easily achieve ~99% by recognizing donor-specific genetics or handling batch—only to collapse on the next patient.',
    takeaway: 'Always group train/test splits by the independent biological unit (patient, mouse, biopsy, or family).',
  },
  {
    id: 'ai-auroc-imbalance',
    subject: 'bio-ai',
    chapterId: 'ml-metrics-calibration',
    episodeIndex: 0,
    trapType: 'Law Hallucination',
    title: 'AUROC 0.96 Proves 96% of Predicted Hits Are Real?',
    studentPrompt: '“My rare pathogenic-variant classifier (1% prevalence) got AUROC = 0.96. Does that mean 96% of my predicted hits will validate in the wet lab?”',
    aiClaim: '“Yes! An AUROC of 0.96 means 96% of your predicted positive variants are true pathogenic hits, making it immediately safe to synthesize and test without checking Precision.”',
    labPrompt: 'Inspect the 10×10 sample grid in 3D and slide Disease Prevalence down to 1–2% to compare AUROC vs. AUPRC and actual Precision!',
    equation: 'AUROC ≠ Precision (PPV)   ·   low prevalence ⇒ FP floods TP',
    options: [
      {
        key: 'AUPRC-NEEDED',
        label: 'No! AUROC ignores class prevalence—at 1% rare variants, an AUROC = 0.96 model can still flood your screen with 4× more false alarms than real hits.',
      },
      {
        key: 'USE-ACC',
        label: 'Check raw accuracy instead—predicting “benign” for every variant gives 99% accuracy.',
        whyWrong: 'A constant “benign” model scores 99% accuracy while missing 100% of pathogenic variants.',
      },
      {
        key: 'AUROC-IS-PPV',
        label: 'AUROC equals Precision whenever sensitivity is above 80%.',
        whyWrong: 'AUROC integrates TPR vs. FPR over all thresholds and never equals Precision (PPV) under rare-event imbalance.',
      },
    ],
    answerKey: 'AUPRC-NEEDED',
    explanation: 'LLMs routinely conflate AUROC with Precision. On imbalanced biological data, always check AUPRC, PPV, and Precision@K at your actual wet-lab budget.',
    takeaway: 'Never read AUROC as hit rate—pair it with AUPRC on imbalanced screens.',
  },
  {
    id: 'ai-hic-region-filter',
    subject: 'bioinformatics',
    chapterId: 'bioinformatics-fundamentals',
    episodeIndex: 1,
    trapType: 'Mechanism Hallucination',
    title: 'Filter Hi-C by BED Region Before Proper Pairs?',
    studentPrompt: '“My Hi-C BAM file is huge. Can I run `samtools view -b -L regions.bed input.bam | bamtools filter -isPaired -isProperPair` to keep valid pairs in my target region?”',
    aiClaim: '“Yes! Filtering with `-L regions.bed` first shrinks the BAM right away and passes the exact same intact proper pairs straight into `bamtools filter`.”',
    labPrompt: 'Test Filter Order = 0 (-L before proper pairs) in 3D and watch every distant chromatin contact snap red and vanish to 0%!',
    equation: 'samtools view -b -f 2 -L regions.bed input.bam   (-f 2 BEFORE -L)',
    options: [
      {
        key: 'PAIR-FIRST',
        label: 'No! `-L` inspects each read independently—Hi-C mates mapping outside `regions.bed` are dropped, breaking pairs and causing nearly empty output. Apply `-f 2` BEFORE `-L`.',
      },
      {
        key: 'RAISE-MAPQ',
        label: 'Raise the MAPQ filter to `>= 60` after `-L` so lost mates are automatically recovered.',
        whyWrong: 'Stricter MAPQ discards even more valid chimeric Hi-C pairs and never restores dropped mates.',
      },
      {
        key: 'HEAD-TRIM',
        label: 'Drop the second half of `R1.fq` so read counts match `R2.fq` again.',
        whyWrong: 'Truncating a FASTQ shifts mate ordering and corrupts all downstream alignments.',
      },
    ],
    answerKey: 'PAIR-FIRST',
    explanation: 'Hi-C pairs intentionally link distant scaffolds. Running `-L` before proper-pair checks orphans mates outside the BED interval and breaks pair synchronization.',
    takeaway: 'Enforce proper-pair flags (`-f 2`) and pair-aware region filtering (`samtools view -P -L` in samtools 1.13+) BEFORE downstream pair tools, and verify with `samtools flagstat`.',
  },
];

/** Cases are authored answer-first; every consumer reads this reordered copy. */
export const DEBUG_AI_CASES: DebugAiCase[] = balanceAnswerPositions(AUTHORED_CASES);

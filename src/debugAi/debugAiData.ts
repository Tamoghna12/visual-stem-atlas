import type { SubjectId } from '../chapters/types';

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
 * 10 realistic "Debug the AI" cases (2 per STEM discipline) exposing AI sycophancy,
 * spatial blindness, and physics/chemistry hallucinations using live 3D simulations.
 */
export const DEBUG_AI_CASES: DebugAiCase[] = [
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
    equation: 'y_sum = 2A·cos(Δφ / 2)   (Zero only at Δφ = 180°)',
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
    labPrompt: 'Push the live 3D Learning Rate (α) slider past 1.8 on the loss bowl and watch what happens to the ball!',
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
    equation: 'q / mass = constant   ⇒   v_mig ∝ 1 / log₁₀(bp)',
    options: [
      {
        key: 'SMALL-FAST',
        label: 'Charge-to-mass ratio is identical for all DNA lengths, so agarose pore friction dominates — SMALLER (100 bp) fragments always weave through and sprint fastest!',
      },
      {
        key: 'GOES-CATHODE',
        label: 'Longer DNA is positively charged so it runs backward to the negative (−) cathode.',
        whyWrong: 'Every DNA backbone carries negative phosphate groups (PO₄⁻) and migrates toward the positive (+) anode.',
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
];

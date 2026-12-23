import type { SubjectId } from '../chapters/types';

export interface DailySparkSpec {
  id: string;
  subject: SubjectId;
  chapterId: string;
  title: string;
  mystery: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  startValue: number;
  targetValue: number;
  tolerance: number;
  applyToChapter: (value: number, controlOnChange: (v: number) => void) => void;
  hintLow: string;
  hintHigh: string;
  fact: string;
}

/**
 * Curated rotating pool of 15 interactive 60-second challenges — covering ALL 15 live chapters
 * across all 5 subjects & 3 tiers, with zero target numbers leaked in prompt text.
 */
export const DAILY_SPARKS: DailySparkSpec[] = [
  {
    id: 'spark-anti-sound',
    subject: 'physics',
    chapterId: 'waves-optics',
    title: 'Erase the Cabin Roar',
    mystery: 'Shift the anti-wave phase until two identical sound waves cancel each other into complete silence.',
    label: 'Anti-Wave Phase (Δφ)',
    unit: '°',
    min: 0,
    max: 180,
    step: 5,
    startValue: 35,
    targetValue: 180,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Crests are still partially adding — push the phase shift closer to half a full wave cycle.',
    hintHigh: 'You are right at the destructive cancellation point.',
    fact: 'Active noise-canceling headphones sample cabin roar and generate its 180° (π rad) inverted twin.',
  },
  {
    id: 'spark-pcr-melt',
    subject: 'biotech',
    chapterId: 'pcr-amplification',
    title: 'Melt the Double Helix',
    mystery: 'Heat the PCR thermal block just enough to snap weak hydrogen bonds while keeping the DNA backbones intact.',
    label: 'Thermal Block',
    unit: '°C',
    min: 25,
    max: 98,
    step: 1,
    startValue: 42,
    targetValue: 95,
    tolerance: 3,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Too cool — hydrogen bonds still hold the two strands tightly zipped.',
    hintHigh: 'Slightly too hot — standard PCR denaturation peaks just below boiling.',
    fact: 'PCR replaces helicase enzymes with a 15–30 second burst around 94–96°C.',
  },
  {
    id: 'spark-water-dipole',
    subject: 'chemistry',
    chapterId: 'bonding-orbitals',
    title: 'Balance Water’s Dipole',
    mystery: 'Adjust Oxygen’s electronegativity pull to create the strong polar cloud that lets water form hydrogen bonds without becoming fully ionic.',
    label: 'Oxygen Pull (ΔEN)',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 20,
    targetValue: 86,
    tolerance: 8,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Too symmetric — sharing this evenly behaves like a nonpolar gas rather than liquid water.',
    hintHigh: 'Nearly full ionic electron theft — ease back slightly for unequal covalent sharing.',
    fact: 'Oxygen (EN 3.44) vs. Hydrogen (EN 2.20) produces a strong δ⁻/δ⁺ dipole at a 104.5° bend.',
  },
  {
    id: 'spark-shear-area',
    subject: 'maths',
    chapterId: 'vectors-transforms',
    title: 'Lean Space Without Stretching Area',
    mystery: 'Apply a moderate forward horizontal shear so the unit parallelogram leans noticeably right while keeping its height fixed.',
    label: 'Matrix Shear (ĵx)',
    unit: '',
    min: -1.0,
    max: 1.0,
    step: 0.05,
    startValue: -0.4,
    targetValue: 0.5,
    tolerance: 0.12,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Push ĵx further into positive territory to lean the grid forward.',
    hintHigh: 'Skewed a bit too far right — ease back toward a moderate forward lean.',
    fact: 'Horizontal shear shifts ĵ sideways while preserving height, keeping det(M) = 1 unchanged.',
  },
  {
    id: 'spark-dna-bubble',
    subject: 'biology',
    chapterId: 'central-dogma',
    title: 'Open the Reading Bubble',
    mystery: 'Unzip the DNA double helix partway to expose a local transcription bubble for RNA polymerase without melting the entire chromosome.',
    label: 'Unzip DNA Helix',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 10,
    targetValue: 60,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Still too tightly zipped for RNA polymerase to read the inner template letters.',
    hintHigh: 'Too wide — living cells open a compact local bubble and re-zip DNA right behind the enzyme.',
    fact: 'Cells open a ~14-base transcription bubble and immediately rewind DNA behind RNA polymerase.',
  },
  {
    id: 'spark-crispr-cut',
    subject: 'biotech',
    chapterId: 'crispr-cas9',
    title: 'Trigger the Cas9 Cut',
    mystery: 'Drive guide RNA pairing deep enough to snap Cas9 into its active double-strand cutting conformation.',
    label: 'R-Loop / Cut',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 14,
    targetValue: 92,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'The R-loop is still incomplete — HNH and RuvC scissors stay locked until full guide match.',
    hintHigh: 'Right at full cleavage.',
    fact: 'Cas9 checks base pairing from the PAM-proximal seed region outward before licensing a cut.',
  },
  {
    id: 'spark-quantum-fringes',
    subject: 'physics',
    chapterId: 'quantum-duality',
    title: 'Reveal the Interference Pattern',
    mystery: 'Accumulate enough single-electron impacts on the detector screen for unmistakable wave interference stripes to emerge.',
    label: 'Electrons Fired',
    unit: '%',
    min: 5,
    max: 100,
    step: 5,
    startValue: 10,
    targetValue: 95,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Too few individual dots to distinguish interference stripes from random scatter.',
    hintHigh: 'Full Born-rule fringe visibility achieved.',
    fact: 'Even when fired one particle at a time, quantum probability amplitudes interfere through both slits.',
  },
  {
    id: 'spark-eigen-lock',
    subject: 'maths',
    chapterId: 'eigenvalues',
    title: 'Catch the Unrotated Arrow',
    mystery: 'Sweep the test vector angle until the transformed output arrow snaps directly onto the input span line and lights up emerald.',
    label: 'Vector Angle (θ)',
    unit: '°',
    min: 0,
    max: 180,
    step: 1,
    startValue: 10,
    targetValue: 45,
    tolerance: 6,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Output Av still bends away from the input line — rotate further counter-clockwise.',
    hintHigh: 'You passed the first diagonal eigen-axis — rotate back slightly clockwise.',
    fact: 'Along an eigenvector, matrix multiplication reduces to simple scalar stretching: Av = λv.',
  },
  {
    id: 'spark-enzyme-cleave',
    subject: 'chemistry',
    chapterId: 'enzyme-catalysis',
    title: 'Snap the Transition State',
    mystery: 'Seat the substrate deep inside the enzyme active site so induced-fit jaws strain and cleave the central bond.',
    label: 'Substrate Docking',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 12,
    targetValue: 92,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Substrate is still outside the cleft — dock deeper so the catalytic jaws close.',
    hintHigh: 'Bond cleanly cleaved into products.',
    fact: 'Enzymes lower activation energy by stabilizing the strained transition state inside the cleft.',
  },
  {
    id: 'spark-neuron-peak',
    subject: 'biology',
    chapterId: 'action-potentials',
    title: 'Hit Peak Depolarization',
    mystery: 'Advance the neuron spike past threshold to the exact instant Na⁺ influx drives voltage to its highest positive peak.',
    label: 'Spike Phase',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 6,
    targetValue: 42,
    tolerance: 6,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Still near resting or threshold voltage — push further into Na⁺ depolarization.',
    hintHigh: 'Past the peak — K⁺ channels are already repolarizing the membrane downward.',
    fact: 'All-or-none neuron spikes peak near +35 mV before K⁺ efflux drives rapid repolarization.',
  },
  {
    id: 'spark-epigenetics-open',
    subject: 'biology',
    chapterId: 'epigenetics',
    title: 'Unlock Silent Chromatin',
    mystery: 'Add enough histone acetylation marks to unpack tight heterochromatin into readable euchromatin.',
    label: 'Acetylation',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 12,
    targetValue: 92,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Nucleosome spools are still tightly packed, hiding the promoter from RNA polymerase.',
    hintHigh: 'Fully accessible euchromatin.',
    fact: 'Acetyl groups neutralize positive histone tails so negatively charged DNA loosens open.',
  },
  {
    id: 'spark-atp-turbine',
    subject: 'biology',
    chapterId: 'atp-synthase',
    title: 'Spin the Molecular ATP Turbine',
    mystery: 'Charge the mitochondrial proton gradient high enough to drive the F₀F₁ rotary motor into full-speed ATP synthesis.',
    label: 'H⁺ Proton Drive',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    startValue: 15,
    targetValue: 90,
    tolerance: 10,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Proton pressure is too weak — the c-ring rotor is barely turning.',
    hintHigh: 'Full rotary catalysis — 3 fresh ATP minted every 360° revolution!',
    fact: 'ATP Synthase spins up to ~9,000 RPM, recycling roughly your entire body weight in ATP every single day.',
  },
  {
    id: 'spark-gel-run',
    subject: 'biotech',
    chapterId: 'dna-sequencing',
    title: 'Resolve the Agarose Gel',
    mystery: 'Migrate the DNA fragments far enough to cleanly separate every ladder band without running the smallest 100 bp band off the bottom.',
    label: 'Gel Run Progress',
    unit: '%',
    min: 10,
    max: 100,
    step: 5,
    startValue: 15,
    targetValue: 70,
    tolerance: 12,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Bands are still clumped near the top wells — run longer to separate sizes.',
    hintHigh: 'Too far — the fastest 100 bp bands are escaping off the bottom of the gel!',
    fact: 'Negatively charged DNA migrates toward the positive (+) anode at speeds inversely proportional to log₁₀(base pairs).',
  },
  {
    id: 'spark-mrna-escape',
    subject: 'biotech',
    chapterId: 'mrna-vaccines',
    title: 'Trigger Endosomal Escape',
    mystery: 'Acidify the endosome until the neutral lipid nanoparticle switches cationic (+) and releases its mRNA cargo.',
    label: 'Endosome pH',
    unit: '',
    min: 5.0,
    max: 7.4,
    step: 0.1,
    startValue: 7.4,
    targetValue: 5.5,
    tolerance: 0.3,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Strongly acidic — lipid escape already triggered around normal endosomal acidity.',
    hintHigh: 'Still near neutral blood pH — drop pH lower to protonate the ionizable lipids.',
    fact: 'Ionizable lipids stay neutral in blood (pH 7.4) and protonate inside acidic endosomes (~pH 5.5).',
  },
  {
    id: 'spark-orbital-node',
    subject: 'chemistry',
    chapterId: 'orbitals-chirality',
    title: 'Create the Antibonding Node',
    mystery: 'Flip electron wave phase completely out of phase until constructive glue vanishes across a central red nodal plane.',
    label: 'Orbital Phase',
    unit: '%',
    min: 0,
    max: 100,
    step: 2,
    startValue: 10,
    targetValue: 96,
    tolerance: 8,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Electron density still bridges the two nuclei — push phase further toward destructive cancellation.',
    hintHigh: 'Complete σ* nodal plane formed.',
    fact: 'Filling antibonding σ* orbitals cancels bonding stability, which is why He₂ does not form.',
  },
  {
    id: 'spark-le-chatelier-piston',
    subject: 'chemistry',
    chapterId: 'chemical-equilibrium',
    title: 'Squeeze Gas Into Ammonia',
    mystery: 'Compress the reaction cylinder until Le Chatelier’s Principle shifts 4 moles of reactant gas strongly into 2 moles of amber ammonia.',
    label: 'Piston Pressure',
    unit: ' atm',
    min: 10,
    max: 300,
    step: 10,
    startValue: 30,
    targetValue: 220,
    tolerance: 30,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Still too expanded — reactants dominate until you squeeze the cylinder volume much tighter.',
    hintHigh: 'Strongly compressed — industrial Haber-Bosch plants typically run near ~200 atm to balance yield and vessel cost.',
    fact: 'Because N₂ + 3H₂ ⇄ 2NH₃ turns 4 moles of gas into 2 moles, high pressure shifts equilibrium toward ammonia.',
  },
  {
    id: 'spark-zero-flux',
    subject: 'physics',
    chapterId: 'em-induction',
    title: 'Zero Out Magnetic Flux',
    mystery: 'Tilt the golden wire loop edge-on to the uniform magnetic field until zero field lines thread through its interior.',
    label: 'Loop Tilt (θ)',
    unit: '°',
    min: 0,
    max: 90,
    step: 2,
    startValue: 10,
    targetValue: 88,
    tolerance: 5,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Magnetic field lines still pierce the loop face — tilt closer to perpendicular edge-on.',
    hintHigh: 'Flux vanished cleanly at edge-on alignment.',
    fact: 'Because Φ_B = B·A·cos(θ), rotating a coil continuously oscillates flux and powers AC generators.',
  },
  {
    id: 'spark-fourier-resonance',
    subject: 'maths',
    chapterId: 'fourier-transforms',
    title: 'Catch the Hidden Tone',
    mystery: 'Sweep the polar winding speed until the wrapped signal piles up asymmetrically and throws its center of mass far off zero.',
    label: 'Winding Freq',
    unit: ' Hz',
    min: 0.5,
    max: 3.5,
    step: 0.05,
    startValue: 1.0,
    targetValue: 2.0,
    tolerance: 0.15,
    applyToChapter: (v, fn) => fn(v),
    hintLow: 'Winding too slowly — crests still cancel symmetrically around the origin.',
    hintHigh: 'Wound past the hidden harmonic — ease back slower to catch the emerald spike.',
    fact: 'The Fourier Transform locates hidden frequencies by tracking where the wound center of mass spikes.',
  },
];

const EPOCH_MS = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;

export function getDayKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSparkNumber(date: Date = new Date()): number {
  const utcDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.max(1, Math.floor((utcDay - EPOCH_MS) / DAY_MS) + 1);
}

export function getDailySpark(date: Date = new Date()): { number: number; dayKey: string; spec: DailySparkSpec } {
  const number = getSparkNumber(date);
  const idx = (number - 1) % DAILY_SPARKS.length;
  return { number, dayKey: getDayKey(date), spec: DAILY_SPARKS[idx] };
}

export type SparkOutcome = 'correct' | 'low' | 'high';

export function evaluateSparkAttempt(spec: DailySparkSpec, value: number): SparkOutcome {
  const diff = value - spec.targetValue;
  if (Math.abs(diff) <= spec.tolerance) return 'correct';
  return diff < 0 ? 'low' : 'high';
}

export function buildSparkShareText(
  sparkNumber: number,
  spec: DailySparkSpec,
  attempts: number,
  originUrl: string,
): string {
  const tries = attempts === 1 ? '1 try' : `${attempts} tries`;
  const grid = attempts === 1 ? '⚡' : attempts === 2 ? '🟡⚡' : '🟡🟡⚡';
  return `stem·3d Spark #${sparkNumber} · ${tries} ${grid}\n${spec.title} (${spec.targetValue}${spec.unit})\n${originUrl}`;
}

export function buildEmbedSnippet(origin: string, pathname: string, chapterId: string): string {
  const src = `${origin}${pathname}?embed=1&model=${encodeURIComponent(chapterId)}`;
  return `<iframe src="${src}" width="100%" height="460" style="border:0;border-radius:14px;overflow:hidden" loading="lazy" allowfullscreen></iframe>`;
}

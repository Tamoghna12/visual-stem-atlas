import type { ChapterGuide } from '../../types';

export const ATP_SYNTHASE_GUIDE: ChapterGuide = {
  audience: 'High school AP Biology, biochemistry, pre-medical, and curious STEM learners',
  totalMinutes: 28,
  prerequisites: 'Basic ions, pH, and chemical bonds.',
  standards: 'NGSS HS-LS1-7 · AP Biology Unit 3.6: Cellular Respiration & Oxidative Phosphorylation',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'electron-chain',
      minutes: 7,
      objectives: [
        'Trace high-energy electrons from NADH through Complexes I, III, and IV to oxygen.',
        'Explain why oxygen (O₂) is strictly required as the terminal electron acceptor to prevent ETC backup.',
      ],
      terms: ['electron transport chain', 'NADH', 'terminal electron acceptor'],
    },
    {
      episodeId: 'proton-dam',
      minutes: 7,
      objectives: [
        'Explain chemiosmosis: how pumped H⁺ ions build both a ΔpH and ~180 mV electrical gradient.',
        'Connect inner mitochondrial cristae folding and lipid impermeability to bioenergetic capacity.',
      ],
      terms: ['chemiosmosis', 'proton-motive force', 'cristae'],
    },
    {
      episodeId: 'rotary-turbine',
      minutes: 7,
      objectives: [
        'Describe how H⁺ flow turns the F₀ c-ring and asymmetric γ-shaft to drive conformational ATP synthesis in F₁.',
        'Explain why ATP synthase is a reversible rotary chemo-mechanical motor (3 ATP per 360° turn).',
      ],
      terms: ['ATP synthase', 'F₀F₁ rotary motor', 'oxidative phosphorylation'],
    },
    {
      episodeId: 'uncouplers-heat',
      minutes: 7,
      objectives: [
        'Contrast coupled ATP synthesis with uncoupled proton leakage through UCP1 (thermogenin) or DNP.',
        'Explain why uncouplers increase O₂ consumption and heat production while crashing ATP output.',
      ],
      terms: ['uncoupler (UCP1)', 'non-shivering thermogenesis', 'brown adipose tissue'],
    },
  ],
  glossary: [
    { term: 'Electron Transport Chain (ETC)', def: 'Series of inner mitochondrial membrane complexes (I–IV) that transfer electrons from NADH/FADH₂ to O₂ while pumping H⁺ protons.' },
    { term: 'Proton-Motive Force (Δp)', def: 'Combined electrical voltage (~180 mV) and pH gradient across the inner mitochondrial membrane that powers ATP synthase.' },
    { term: 'Chemiosmosis', def: 'The movement of ions (H⁺) down their electrochemical gradient across a selectively permeable membrane to drive ATP synthesis.' },
    { term: 'ATP Synthase (F₀F₁)', def: 'A nanoscale rotary molecular turbine that converts proton flow into mechanical torque to synthesize 3 ATP per full revolution.' },
    { term: 'Uncoupler (UCP1 / Thermogenin)', def: 'A membrane channel that lets H⁺ bypass ATP synthase, dissipating proton-motive energy directly as body heat.' },
  ],
  classroomUse: [
    { when: 'Unit anchor', what: 'Have students drop O₂ to 0% in Episode 1 and then open UCP1 to 100% in Episode 4 to compare hypoxia (ETC stops) vs. uncoupling (ETC races while ATP drops).' },
    { when: 'Cross-subject link', what: 'Connect the ~180 mV proton dam directly to Action Potentials (−70 mV Na⁺/K⁺ battery) and Enzyme Catalysis.' },
  ],
  misconceptions: [
    { myth: 'Oxygen directly combines with ADP to form ATP.', fact: 'Oxygen never touches ADP or ATP synthase — its sole job is accepting spent electrons at Complex IV to form H₂O so proton pumping keeps running.' },
    { myth: 'Uncouplers like DNP stop cellular respiration and oxygen use.', fact: 'Uncouplers actually accelerate electron transport and O₂ consumption because the cell furiously burns fuel trying to rebuild a leaking proton gradient.' },
  ],
  simplifications: [
    'Complexes I, III, and IV are represented as simplified transmembrane capsules; Complex II and mobile carriers (CoQ/Cyt c) are implicit in the electron stream.',
    'The F₀ c-ring shows 10 subunits (matching yeast c₁₀ stoichiometry; mammalian/human mitochondrial ATP synthase has an 8-subunit c₈-ring, PDB 2XND) and releases stylized ATP octahedra proportional to rotor RPM.',
  ],
};

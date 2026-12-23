import type { ChapterGuide } from '../../types';

export const ENZYME_GUIDE: ChapterGuide = {
  audience: 'High school AP Chemistry, AP Biology, and introductory biochemistry learners',
  totalMinutes: 28,
  prerequisites: 'Chemical bonding, polarity, and basic reaction energy concepts.',
  standards: 'NGSS HS-LS1-6 · AP Biology Unit 3.1–3.3: Enzymes & Cellular Energetics',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'energy-hill',
      minutes: 7,
      objectives: [
        'Explain how enzymes dramatically accelerate reactions by lowering activation energy (Eₐ).',
        'Verify that enzymes leave the overall thermodynamic change ΔG completely unchanged.',
      ],
      terms: ['activation energy', 'transition state', 'catalyst'],
    },
    {
      episodeId: 'induced-fit',
      minutes: 7,
      objectives: [
        'Contrast rigid lock-and-key binding with flexible induced-fit conformational closing.',
        'Explain why enzymes stabilize the strained transition state rather than just the resting substrate.',
      ],
      terms: ['active site', 'induced fit', 'enzyme-substrate complex'],
    },
    {
      episodeId: 'michaelis',
      minutes: 7,
      objectives: [
        'Interpret Kₘ as the substrate concentration giving half-maximal velocity (Vₘₐₓ / 2).',
        'Explain why reaction rate plateaus when every active site is saturated.',
      ],
      terms: ['Michaelis-Menten', 'V_max', 'saturation'],
    },
    {
      episodeId: 'inhibition',
      minutes: 7,
      objectives: [
        'Visualize how a competitive inhibitor occupies the active site and raises apparent Kₘ.',
        'Explain why raising substrate concentration [S] can outcompete a reversible competitive inhibitor.',
      ],
      terms: ['competitive inhibitor', 'apparent Kₘ', 'drug design'],
    },
  ],
  glossary: [
    { term: 'Activation Energy (Eₐ)', def: 'The minimum energy hill reactants must climb to reach the unstable transition state.' },
    { term: 'Active Site', def: 'The sculpted 3D cleft on an enzyme shaped and charged to bind a specific substrate.' },
    { term: 'Induced Fit', def: 'Flexible adjustment of an enzyme’s active site as it closes around the substrate to stabilize its transition state.' },
    { term: 'Transition State', def: 'The highest-energy intermediate geometry where old bonds stretch and break before products form.' },
    { term: 'Michaelis Constant (Kₘ)', def: 'The substrate concentration at which reaction velocity reaches half of Vₘₐₓ.' },
    { term: 'Competitive Inhibitor', def: 'A molecule mimicking the substrate that competes for the exact same active site pocket.' },
  ],
  classroomUse: [
    { when: 'Energy bridge', what: 'Use Episode 1 to connect chemistry potential-energy diagrams directly to 3D protein catalysis.' },
    { when: 'Pharmacology hook', what: 'Run Episode 4 to explain why statins and many antibiotics mimic natural transition states.' },
  ],
  misconceptions: [
    { myth: 'Enzymes make unfavorable reactions (ΔG > 0) spontaneously favorable.', fact: 'Enzymes only lower the Eₐ hill; they never alter starting or final energy levels (ΔG).' },
    { myth: 'Enzymes are consumed during a reaction.', fact: 'Enzymes release products unchanged and immediately repeat catalysis thousands of times per second.' },
  ],
  simplifications: [
    'Real enzymes contain hundreds to thousands of amino acids; this model shows two sculptural catalytic lobes framing the active site cleft.',
    'Michaelis-Menten plots assume steady-state conditions with constant total enzyme concentration [E]ₜ.',
  ],
};

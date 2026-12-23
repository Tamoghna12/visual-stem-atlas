import type { ChapterGuide } from '../../types';

export const CHEM_GUIDE: ChapterGuide = {
  audience: 'High school (grades 9–12), general chemistry and biology prep',
  totalMinutes: 26,
  prerequisites: 'Atoms contain a positive nucleus and negative electrons.',
  standards: 'NGSS HS-PS1-1, HS-PS1-3 · AP Chemistry Unit 2: Molecular & Ionic Structure',
  requirements: 'A modern browser. No install required.',
  episodes: [
    {
      episodeId: 'valence',
      minutes: 6,
      objectives: [
        'Explain why outer valence electrons determine how an atom bonds.',
        'Describe the octet rule as reaching a stable filled outer shell.',
      ],
      terms: ['valence electron', 'octet rule', 'electronegativity'],
    },
    {
      episodeId: 'ionic',
      minutes: 6,
      objectives: [
        'Describe how large electronegativity differences cause complete electron transfer (e.g., Na⁺ and Cl⁻).',
        'Explain why opposite charges attract into an ionic bond.',
      ],
      terms: ['ionic bond', 'cation', 'anion'],
    },
    {
      episodeId: 'covalent',
      minutes: 7,
      objectives: [
        'Explain covalent bonding as sharing electron pairs between atoms.',
        'Connect water’s bent 104.5° geometry to its bonding and lone electron pairs.',
      ],
      terms: ['covalent bond', 'shared pair', 'bond angle'],
    },
    {
      episodeId: 'polarity',
      minutes: 7,
      objectives: [
        'Predict partial charges (δ⁻ / δ⁺) from unequal electron sharing.',
        'Explain how polar water molecules attract each other via hydrogen bonds.',
      ],
      terms: ['polar covalent', 'dipole', 'hydrogen bond'],
    },
  ],
  glossary: [
    { term: 'Anion', def: 'A negatively charged ion formed when an atom gains one or more electrons (e.g. Cl⁻).' },
    { term: 'Cation', def: 'A positively charged ion formed when an atom loses electrons (e.g. Na⁺).' },
    { term: 'Covalent bond', def: 'A chemical bond formed by sharing electron pairs between atoms.' },
    { term: 'Dipole', def: 'A separation of partial positive (δ⁺) and negative (δ⁻) charge across a molecule.' },
    { term: 'Electronegativity', def: 'How strongly an atom pulls shared electrons toward itself.' },
    { term: 'Hydrogen bond', def: 'An electrostatic attraction between a δ⁺ hydrogen and a δ⁻ atom like O or N.' },
    { term: 'Ionic bond', def: 'Attraction between oppositely charged ions after electron transfer.' },
    { term: 'Valence electron', def: 'An electron in an atom’s outermost shell that participates in bonding.' },
  ],
  classroomUse: [
    { when: 'Before Biology', what: 'Teach Episode 4 before DNA base pairing and protein folding so hydrogen bonds make physical sense.' },
    { when: 'In class', what: 'Use the electronegativity slider in Episodes 2 & 4 to show bonding as a continuum, not a binary.' },
  ],
  misconceptions: [
    { myth: 'Atoms "want" to be happy by sharing electrons.', fact: 'Lower-energy arrangements are simply more stable due to electrostatic attraction.' },
    { myth: 'A hydrogen bond is a covalent bond.', fact: 'A hydrogen bond is an intermolecular attraction (~10–20× weaker than a covalent O–H bond).' },
  ],
  simplifications: [
    'Electrons are shown as small spheres rather than quantum probability orbitals.',
    'Inner core electron shells are hidden to keep focus on the outer valence shell.',
  ],
};

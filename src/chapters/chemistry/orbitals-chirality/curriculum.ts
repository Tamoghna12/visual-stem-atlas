import type { ChapterGuide } from '../../types';

export const ORBITALS_GUIDE: ChapterGuide = {
  audience: 'AP Chemistry, organic chemistry, medicinal chemistry, and curious learners',
  totalMinutes: 30,
  prerequisites: 'Valence shells, covalent bonding, and wave interference.',
  standards: 'AP Chemistry Unit 2 & Organic Stereochemistry Foundations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'sigma-bonding',
      minutes: 8,
      objectives: [
        'Explain how in-phase constructive wave overlap creates a low-energy bonding orbital (σ).',
        'Contrast σ bonding electron density between nuclei with the zero-density nodal plane of antibonding σ*.',
      ],
      terms: ['bonding orbital (σ)', 'antibonding orbital (σ*)', 'nodal plane'],
    },
    {
      episodeId: 'pi-overlap',
      minutes: 7,
      objectives: [
        'Describe how sideways p-orbital overlap produces a π bond above and below the internuclear axis.',
        'Explain why π bonds restrict free rotation around double bonds.',
      ],
      terms: ['π bond', 'p-orbital', 'bond order'],
    },
    {
      episodeId: 'enantiomers',
      minutes: 8,
      objectives: [
        'Identify a chiral carbon attached to four distinct substituent groups.',
        'Verify visually why mirror-image enantiomers cannot be superimposed by rotation alone.',
      ],
      terms: ['chirality', 'enantiomer', 'stereocenter'],
    },
    {
      episodeId: 'receptor-lock',
      minutes: 7,
      objectives: [
        'Explain why two enantiomers share identical melting points yet behave differently inside chiral protein receptors.',
        'Relate 3-point binding geometry to drug selectivity (e.g., limonene, carvone, ibuprofen).',
      ],
      terms: ['3-point binding', 'pharmacophore', 'racemic mixture'],
    },
  ],
  glossary: [
    { term: 'Molecular Orbital (MO)', def: 'Delocalized electron wave formed by constructive or destructive interference of atomic orbitals.' },
    { term: 'Bonding vs. Antibonding', def: 'In-phase overlap (σ/π) concentrates electrons between nuclei (stabilizing); out-of-phase (σ*/π*) creates a node (destabilizing).' },
    { term: 'Nodal Plane', def: 'A surface where electron probability |ψ|² drops identically to zero.' },
    { term: 'Chirality', def: 'Geometric handedness: an object that is not superimposable on its mirror image (like left and right hands).' },
    { term: 'Enantiomers', def: 'A pair of non-superimposable mirror-image stereoisomers (most commonly arising from one or more tetrahedral stereocenters).' },
    { term: '3-Point Receptor Lock', def: 'Why a chiral protein pocket binds one enantiomer tightly while rejecting its mirror twin.' },
  ],
  classroomUse: [
    { when: 'Wave bridge', what: 'Link Episode 1 directly to Wave Superposition — electrons interfere just like sound waves.' },
    { when: 'Organic chemistry', what: 'Let students rotate the chiral tetrahedron in Episode 3 to break flat 2D textbook confusion.' },
  ],
  misconceptions: [
    { myth: 'Rotating a right-handed molecule 180° turns it into its left-handed twin.', fact: 'Pure rotation preserves handedness; only reflecting across a mirror or breaking bonds converts R ↔ S.' },
    { myth: 'Antibonding orbitals are merely empty imaginary boxes.', fact: 'Populating σ* or π* weakens bonds — that is why He₂ does not exist as a stable molecule.' },
  ],
  simplifications: [
    'Wavefunction phases are represented with teal (+) and coral (−) translucent spheres and dumbbell lobes.',
    'Chiral substituents use color-coded spheres at idealized 109.5° tetrahedral bond angles.',
  ],
};

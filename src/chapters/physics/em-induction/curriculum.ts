import type { ChapterGuide } from '../../types';

export const EM_GUIDE: ChapterGuide = {
  audience: 'AP Physics C / Electricity & Magnetism, university physics, and engineering learners',
  totalMinutes: 29,
  prerequisites: 'Vectors, sine waves, and basic electric/magnetic fields.',
  standards: 'NGSS HS-PS2-5 · AP Physics 2 & C: Faraday’s Law & Maxwell’s Equations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'flux-loop',
      minutes: 7,
      objectives: [
        'Calculate magnetic flux Φ_B = B·A·cos(θ) as a wire loop tilts relative to uniform B-field lines.',
        'Identify maximum flux (θ = 0°) and zero flux (θ = 90°).',
      ],
      terms: ['magnetic flux', 'area vector', 'cosine projection'],
    },
    {
      episodeId: 'faraday-coil',
      minutes: 8,
      objectives: [
        'Explain why only a CHANGING magnetic flux induces voltage (ℰ = −N dΦ_B/dt).',
        'Verify that a stationary magnet inside a coil generates zero induced current.',
      ],
      terms: ['Faraday’s Law', 'induced EMF', 'solenoid'],
    },
    {
      episodeId: 'lenz-law',
      minutes: 7,
      objectives: [
        'Interpret the minus sign in Faraday’s Law as Lenz’s Law opposition preserving conservation of energy.',
        'Explain regenerative braking and eddy-current magnetic damping.',
      ],
      terms: ['Lenz’s Law', 'conservation of energy', 'eddy current'],
    },
    {
      episodeId: 'em-wave',
      minutes: 7,
      objectives: [
        'Visualize perpendicular oscillating E and B fields self-propagating at the speed of light c.',
        'Connect Maxwell’s equations to radio, microwaves, visible light, and X-rays.',
      ],
      terms: ['electromagnetic wave', 'transverse field', 'speed of light'],
    },
  ],
  glossary: [
    { term: 'Magnetic Flux (Φ_B)', def: 'Measure of total magnetic field lines threading through a surface area: Φ_B = B·A·cos(θ).' },
    { term: 'Faraday’s Law', def: 'ℰ = −N dΦ_B/dt: changing magnetic flux through a loop induces an electromotive force (voltage).' },
    { term: 'Lenz’s Law', def: 'The minus sign ensuring induced currents always create a magnetic field opposing the change that caused them.' },
    { term: 'Solenoid', def: 'A multi-turn helical coil of wire multiplying magnetic flux linkage by N turns.' },
    { term: 'Electromagnetic Wave', def: 'Self-sustaining perpendicular E and B waves regenerating each other while traveling at c ≈ 3×10⁸ m/s.' },
  ],
  classroomUse: [
    { when: 'Energy intuition', what: 'Move the magnet back and forth in Episode 2 so students see velocity—not position—creates voltage.' },
    { when: 'Grand finale', what: 'Use Episode 4 to unify electricity, magnetism, and optics in a single 3D light wave.' },
  ],
  misconceptions: [
    { myth: 'A stronger stationary magnet always drives larger continuous current.', fact: 'Even a huge static magnet produces ZERO voltage — only dΦ_B/dt (change over time) induces current.' },
    { myth: 'Electric and magnetic waves in light alternate 90° out of phase.', fact: 'In vacuum plane waves, E and B peak together in phase while pointing 90° perpendicular in space.' },
  ],
  simplifications: [
    'Field vectors display discrete sampling arrows for visual clarity.',
    'EM wave amplitude is normalized across a single vacuum wavelength.',
  ],
};

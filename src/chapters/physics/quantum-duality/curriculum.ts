import type { ChapterGuide } from '../../types';

export const QUANTUM_GUIDE: ChapterGuide = {
  audience: 'High school AP Physics, introductory university physics, and curious learners',
  totalMinutes: 30,
  prerequisites: 'Wave interference and superposition (Waves, Superposition & Light).',
  standards: 'NGSS HS-PS4-3 · AP Physics 2 Unit 6: Geometric & Wave Optics / Modern Physics',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'double-slit',
      minutes: 8,
      objectives: [
        'Explain why single electrons fired one by one still build bright and dark interference fringes.',
        'Describe how probability amplitude waves pass through both slits and interfere constructively/destructively.',
      ],
      terms: ['double-slit', 'interference fringe', 'probability amplitude'],
    },
    {
      episodeId: 'which-path',
      minutes: 7,
      objectives: [
        'Contrast the interference pattern (unobserved path) with the two-band particle pattern (measured path).',
        'Explain why “observation” means physical interaction with the particle, not human consciousness.',
      ],
      terms: ['which-path detector', 'complementarity', 'decoherence'],
    },
    {
      episodeId: 'wavepacket',
      minutes: 8,
      objectives: [
        'Relate spatial localization Δx to momentum spread Δp via Heisenberg’s Uncertainty Principle.',
        'Visualize why squeezing a wavepacket narrower forces more frequency components (higher Δp).',
      ],
      terms: ['wavepacket', 'uncertainty principle', 'de Broglie wavelength'],
    },
    {
      episodeId: 'tunneling',
      minutes: 7,
      objectives: [
        'Explain how a quantum wavefunction decays exponentially inside a barrier yet can emerge on the far side.',
        'Relate barrier width and energy height to tunneling transmission probability.',
      ],
      terms: ['quantum tunneling', 'evanescent tail', 'potential barrier'],
    },
  ],
  glossary: [
    { term: 'Double-Slit Experiment', def: 'Sending waves or particles through two narrow openings to reveal interference fringes from combined amplitudes.' },
    { term: 'Probability Amplitude ψ', def: 'A complex wave whose squared magnitude |ψ(x)|² gives the probability density of detecting a particle at x.' },
    { term: 'Which-Path Detector', def: 'Any physical interaction that records which slit a particle traversed, destroying coherence between paths.' },
    { term: 'Wavepacket', def: 'A localized pulse built by summing waves of different momenta/wavelengths.' },
    { term: 'Uncertainty Principle', def: 'Δx·Δp ≥ ħ/2: compressing a particle’s position wavepacket inevitably widens its spread in momentum.' },
    { term: 'Quantum Tunneling', def: 'The non-zero probability of a particle passing through a potential barrier taller than its classical kinetic energy.' },
  ],
  classroomUse: [
    { when: 'Hook', what: 'Run Episode 1’s single-particle accumulation slider to challenge classic billiard-ball intuition.' },
    { when: 'Concept bridge', what: 'Pair Episode 3 directly with Wave Superposition to derive Δx·Δp ≥ ħ/2 visually.' },
  ],
  misconceptions: [
    { myth: 'A human eye looking at the slit magically collapses the electron.', fact: 'Any physical interaction (such as scattering a photon) that entangles path info with the environment breaks interference.' },
    { myth: 'Tunneling breaks conservation of energy.', fact: 'A particle detected on the far side has the exact same total energy; only its probability tail penetrates the barrier.' },
  ],
  simplifications: [
    'Wavefunction phase is visualized through a real-valued wave envelope for spatial clarity rather than a full complex helix.',
    'Tunneling transmission uses a 1D rectangular barrier approximation T ≈ exp(−2κL).',
    'Detector screen hits are sampled smoothly from analytical Born-rule probabilities |ψ|².',
  ],
};

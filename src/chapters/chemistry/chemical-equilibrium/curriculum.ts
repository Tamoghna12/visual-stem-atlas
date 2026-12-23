import type { ChapterGuide } from '../../types';

export const EQUILIBRIUM_GUIDE: ChapterGuide = {
  audience: 'High school AP Chemistry, introductory general chemistry, and chemical engineering learners',
  totalMinutes: 28,
  prerequisites: 'Chemical bonding and basic reaction energetics (activation energy & ΔG).',
  standards: 'NGSS HS-PS1-6 · AP Chemistry Unit 7: Equilibrium & Le Chatelier’s Principle',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'dynamic-rates',
      minutes: 7,
      objectives: [
        'Distinguish dynamic equilibrium (equal forward and reverse rates) from static completion or 50/50 concentrations.',
        'Interpret rate-vs-composition plots to locate where k_f[A] = k_r[B].',
      ],
      terms: ['dynamic equilibrium', 'equilibrium constant (K)', 'reversible reaction'],
    },
    {
      episodeId: 'le-chatelier',
      minutes: 7,
      objectives: [
        'Predict how pressure/volume compression shifts gas equilibria toward fewer total moles of gas.',
        'Explain why pressure changes cause zero shift when Δn_gas = 0.',
      ],
      terms: ['Le Chatelier’s Principle', 'mole ratio (Δn_gas)', 'stress & shift'],
    },
    {
      episodeId: 'reaction-quotient',
      minutes: 7,
      objectives: [
        'Compare reaction quotient Q to equilibrium constant K to predict spontaneous reaction direction via ΔG = RT ln(Q/K).',
        'Explain why catalysts accelerate reaching equilibrium without altering K or final yield.',
      ],
      terms: ['reaction quotient (Q)', 'Gibbs free energy (ΔG)', 'catalyst invariance'],
    },
    {
      episodeId: 'haber-bosch',
      minutes: 7,
      objectives: [
        'Analyze the kinetics-vs-thermodynamics trade-off in exothermic industrial ammonia synthesis (ΔH = −92 kJ/mol).',
        'Explain how continuous liquid NH₃ condensation and gas recycling push conversion past 98%.',
      ],
      terms: ['Haber-Bosch process', 'exothermic shift', 'kinetic vs. thermodynamic control'],
    },
  ],
  glossary: [
    { term: 'Dynamic Equilibrium', def: 'State in a closed reversible system where forward and reverse reaction rates are equal, keeping macroscopic concentrations constant while molecules continuously react.' },
    { term: 'Le Chatelier’s Principle', def: 'If an equilibrium system is disturbed by a change in concentration, pressure, or temperature, it shifts in the direction that partially counteracts the stress.' },
    { term: 'Reaction Quotient (Q)', def: 'Instantaneous ratio of products to reactants raised to their stoichiometric powers; comparing Q to K predicts forward (Q < K) or reverse (Q > K) shift.' },
    { term: 'Haber-Bosch Process', def: 'Industrial synthesis of ammonia (N₂ + 3H₂ ⇄ 2NH₃, ΔH = −92 kJ/mol) using ~450°C, ~200 atm, and an iron catalyst to balance speed and yield.' },
  ],
  classroomUse: [
    { when: 'Equilibrium kickoff', what: 'Use Episode 1 to demolish the #1 AP Chemistry misconception that equilibrium means reactions stop or that [Reactants] = [Products].' },
    { when: 'Industrial chemistry', what: 'Have students freeze (<340°C) and overheat (>560°C) the Haber-Bosch reactor in Episode 4 before discovering the ~450°C / 200 atm sweet spot.' },
  ],
  misconceptions: [
    { myth: 'At chemical equilibrium, the concentrations of reactants and products are equal (50% / 50%).', fact: 'Equilibrium equalizes the forward and reverse RATES (rate_f = rate_r), not concentrations. K can strongly favor products or reactants.' },
    { myth: 'Adding a catalyst increases the equilibrium yield of products.', fact: 'A catalyst lowers activation energy equally in both directions — it reaches equilibrium faster without changing K or final yield.' },
  ],
  simplifications: [
    'Episode 1 models a first-order A ⇄ B system with K_eq = 1.86 so students immediately see equilibrium landing at ~65% B rather than 50%.',
    'Episode 4 uses a clean Arrhenius + van ’t Hoff response curve for the Haber-Bosch trade-off to highlight the real ~450°C / ~200 atm engineering compromise.',
  ],
};

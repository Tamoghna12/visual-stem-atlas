import type { ChapterGuide } from '../../types';

export const THERMO_GUIDE: ChapterGuide = {
  audience: 'High school AP Physics 2, introductory university physics, and mechanical engineering learners',
  totalMinutes: 28,
  prerequisites: 'Energy conservation, ideal gas behavior, and Kelvin temperature scale.',
  standards: 'NGSS HS-PS3-4 · AP Physics 2 Unit 9: Thermodynamics — Entropy, PV Work & Heat Engines',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'microstate-entropy',
      minutes: 7,
      objectives: [
        'Explain the Second Law of Thermodynamics statistically using Boltzmann’s formula S = k_B ln Ω.',
        'Reconcile local entropy decreases (freezing ice, living cells) with net ΔS_universe > 0.',
      ],
      terms: ['entropy (S)', 'microstates (Ω)', 'Second Law of Thermodynamics'],
    },
    {
      episodeId: 'pv-heat-engine',
      minutes: 7,
      objectives: [
        'Relate net mechanical work of a cyclic heat engine to the enclosed clockwise area on a PV diagram (W = ∮ P dV).',
        'Apply the First Law over a closed cycle (ΔU = 0 ⇒ W_net = Q_hot − Q_cold).',
      ],
      terms: ['PV diagram', 'cyclic work', 'First Law of Thermodynamics'],
    },
    {
      episodeId: 'carnot-limit',
      minutes: 7,
      objectives: [
        'Compute maximum theoretical engine efficiency η_max = 1 − T_c/T_h using absolute Kelvin temperatures.',
        'Explain why no cyclic engine can convert heat from a single reservoir 100% into work.',
      ],
      terms: ['Carnot efficiency', 'Kelvin scale', 'Kelvin-Planck statement'],
    },
    {
      episodeId: 'heat-pump-cop',
      minutes: 7,
      objectives: [
        'Explain how heat pumps achieve COP > 3 by moving ambient thermal energy rather than generating it from scratch.',
        'Analyze why opening a refrigerator door warms a sealed kitchen.',
      ],
      terms: ['heat pump', 'Coefficient of Performance (COP)', 'refrigeration cycle'],
    },
  ],
  glossary: [
    { term: 'Entropy (S)', def: 'Statistical measure of the number of microscopic arrangements (Ω) corresponding to a macroscopic state: S = k_B ln Ω.' },
    { term: 'Carnot Efficiency', def: 'Absolute theoretical upper limit on heat-engine efficiency between two Kelvin reservoirs: η_max = 1 − T_cold / T_hot.' },
    { term: 'PV Work (∮ P dV)', def: 'Net mechanical work output per engine cycle, equal to the area enclosed inside a clockwise Pressure–Volume loop.' },
    { term: 'Coefficient of Performance (COP)', def: 'Ratio of useful heat moved indoors (Q_h) to electrical work supplied (W) in a heat pump; typically 3–5× higher than resistive heating.' },
  ],
  classroomUse: [
    { when: 'Second Law intro', what: 'Have students lift the partition in Episode 1 and calculate 1 / 2²⁸ to feel why irreversibility is statistical, not a hidden force.' },
    { when: 'Climate & energy unit', what: 'Use Episode 4 to show why modern electric heat pumps deliver 300–450% heating per Watt without breaking energy conservation.' },
  ],
  misconceptions: [
    { myth: 'A heat pump with 400% efficiency (COP = 4) violates conservation of energy.', fact: 'It uses 1 unit of electrical work to MOVE 3 units of free outdoor thermal energy indoors (Q_h = Q_c + W = 4).' },
    { myth: 'Leaving a refrigerator door open will cool down a sealed room.', fact: 'The fridge dumps all removed heat PLUS its electrical compressor power back into the same room, making the room warmer.' },
  ],
  simplifications: [
    'Episode 1 uses 28 representative gas particles so students can visually track both spatial spreading and the 2^N combinatorial explosion.',
    'Episode 4 models a realistic heat pump operating at 52% of ideal Carnot COP to reflect real compressor and heat-exchanger performance.',
  ],
};

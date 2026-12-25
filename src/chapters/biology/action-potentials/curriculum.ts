import type { ChapterGuide } from '../../types';

export const ACTION_POTENTIAL_GUIDE: ChapterGuide = {
  audience: 'High school AP Biology, introductory neuroscience, and pre-medical learners',
  totalMinutes: 28,
  prerequisites: 'Ions, charge attraction, and membrane polarity.',
  standards: 'NGSS HS-LS1-2 · AP Biology Unit 4.1: Cell Communication & Neurons',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'resting-battery',
      minutes: 7,
      objectives: [
        'Explain how the Na⁺/K⁺ pump maintains ion gradients while resting K⁺ leak channels establish the −70 mV resting membrane potential.',
        'Recall the ion gradient: high Na⁺ outside, high K⁺ inside.',
      ],
      terms: ['resting potential', 'Na⁺/K⁺ pump', 'membrane gradient'],
    },
    {
      episodeId: 'threshold-spike',
      minutes: 7,
      objectives: [
        'Describe the all-or-none depolarization triggered at −55 mV threshold.',
        'Trace Na⁺ rushing inward to drive membrane voltage up near +35 mV.',
      ],
      terms: ['threshold (−55 mV)', 'depolarization', 'all-or-none'],
    },
    {
      episodeId: 'repolarization',
      minutes: 7,
      objectives: [
        'Explain how delayed K⁺ channel opening repolarizes and briefly hyperpolarizes the cell.',
        'Describe the refractory period that keeps nerve impulses traveling in one direction.',
      ],
      terms: ['repolarization', 'hyperpolarization', 'refractory period'],
    },
    {
      episodeId: 'myelin-leap',
      minutes: 7,
      objectives: [
        'Explain how myelin sheaths insulate axons so signals leap across Nodes of Ranvier.',
        'Contrast continuous conduction (~1–2 m/s) with saltatory conduction (~100 m/s).',
      ],
      terms: ['myelin sheath', 'Node of Ranvier', 'saltatory conduction'],
    },
  ],
  glossary: [
    { term: 'Resting Potential', def: 'The steady −70 mV electrical charge difference across an unstimulated neuron membrane.' },
    { term: 'Na⁺/K⁺ ATPase Pump', def: 'Active transport protein burning ATP to pump 3 Na⁺ out and 2 K⁺ in per cycle.' },
    { term: 'Threshold (−55 mV)', def: 'Minimum depolarization required to trigger voltage-gated Na⁺ channels and fire an action potential.' },
    { term: 'Depolarization', def: 'Rapid voltage swing toward positive (+35 mV) as Na⁺ floods into the axon.' },
    { term: 'Repolarization', def: 'Return toward negative voltage as K⁺ exits through voltage-gated K⁺ channels.' },
    { term: 'Saltatory Conduction', def: 'Rapid node-to-node “leaping” of an action potential along a myelinated axon.' },
  ],
  classroomUse: [
    { when: 'Unit hook', what: 'Challenge students to push the stimulus slider just past −55 mV in Episode 2 to feel the all-or-none threshold.' },
    { when: 'Clinical tie-in', what: 'Use Episode 4 to explain why demyelination slows conduction in multiple sclerosis.' },
  ],
  misconceptions: [
    { myth: 'Action potentials grow stronger with bigger stimuli.', fact: 'An action potential is all-or-none (~+35 mV peak); stronger stimuli increase firing frequency, not spike height.' },
    { myth: 'Electricity flows down neurons like electrons in a copper wire.', fact: 'Neuron spikes are waves of Na⁺ and K⁺ ions crossing the membrane sequentially.' },
  ],
  simplifications: [
    'The Nernst/Goldman voltage curve uses a smooth physiological −70 → +35 → −85 → −70 mV profile.',
    'Only a representative handful of Na⁺ (amber) and K⁺ (indigo) ions are rendered around each transmembrane channel.',
  ],
};

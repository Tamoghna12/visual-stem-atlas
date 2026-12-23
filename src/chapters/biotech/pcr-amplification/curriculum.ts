import type { ChapterGuide } from '../../types';

export const PCR_GUIDE: ChapterGuide = {
  audience: 'High school (grades 10–12), AP Biology, and introductory biotechnology',
  totalMinutes: 25,
  prerequisites: 'DNA base pairing (A–T, C–G).',
  standards: 'NGSS HS-LS3-1 · AP Biology Unit 6.8: Biotechnology',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'denaturation',
      minutes: 6,
      objectives: [
        'Explain why heating DNA to ~95°C separates the two strands without breaking the backbone.',
        'Contrast weak hydrogen bonds between bases with strong covalent bonds in the backbone.',
      ],
      terms: ['denaturation', 'hydrogen bond', 'thermal cycler'],
    },
    {
      episodeId: 'annealing',
      minutes: 6,
      objectives: [
        'Describe what primers are and why forward and reverse primers frame the target gene.',
        'Explain why cooling to ~55°C allows primers to bind before long DNA strands re-zip.',
      ],
      terms: ['primer', 'annealing', 'target sequence'],
    },
    {
      episodeId: 'extension',
      minutes: 7,
      objectives: [
        'Explain why PCR uses heat-tolerant Taq polymerase from Thermus aquaticus.',
        'Describe how 72°C extension doubles the target DNA in a single cycle.',
      ],
      terms: ['Taq polymerase', 'extension', 'dNTPs'],
    },
    {
      episodeId: 'amplification',
      minutes: 6,
      objectives: [
        'Calculate copy count after n cycles using 2ⁿ.',
        'Explain how 30 cycles turn 1 DNA molecule into over 1 billion copies.',
      ],
      terms: ['exponential growth', 'PCR cycle', 'amplicon'],
    },
  ],
  glossary: [
    { term: 'Amplicon', def: 'The specific DNA segment copied millions of times by PCR.' },
    { term: 'Annealing', def: 'Cooling to ~55°C so short DNA primers bind complementary target ends.' },
    { term: 'Denaturation', def: 'Heating to ~95°C to melt hydrogen bonds and separate double-stranded DNA.' },
    { term: 'Extension', def: 'Warming to ~72°C so Taq polymerase synthesizes new complementary strands.' },
    { term: 'Primer', def: 'A short synthetic DNA strand (~20 bases) that gives polymerase a starting 3′ end.' },
    { term: 'Taq polymerase', def: 'A heat-stable DNA polymerase from hot-spring bacterium Thermus aquaticus.' },
  ],
  classroomUse: [
    { when: 'Before lab', what: 'Run Episodes 1–3 so students understand why a thermal cycler jumps 95°C → 55°C → 72°C.' },
    { when: 'In class', what: 'Use Episode 4 to derive 2ⁿ exponential amplification before running gel electrophoresis.' },
  ],
  misconceptions: [
    { myth: '95°C destroys the DNA molecule.', fact: '95°C only breaks weak hydrogen bonds between bases; the covalent sugar-phosphate backbone stays intact.' },
    { myth: 'PCR copies the entire genome.', fact: 'Only the short region flanked by the forward and reverse primers is exponentially amplified.' },
  ],
  simplifications: [
    'Real primers are ~18–25 nucleotides long, not solid blocks.',
    'Free nucleotides (dNTPs) floating in solution are omitted for visual clarity.',
    'Actual PCR takes ~30 cycles; Episode 4 visualizes the first 3 doublings (1 → 8) alongside the full 2ⁿ curve.',
  ],
};

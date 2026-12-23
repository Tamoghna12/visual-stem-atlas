import type { ChapterGuide } from '../../types';

export const EPIGENETICS_GUIDE: ChapterGuide = {
  audience: 'AP Biology, university genetics, systems biology, and synthetic biology learners',
  totalMinutes: 30,
  prerequisites: 'Central Dogma (DNA → mRNA → Protein) and gene expression basics.',
  standards: 'NGSS HS-LS3-1 · AP Biology Unit 6.5–6.6: Regulation of Gene Expression',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'chromatin-switch',
      minutes: 8,
      objectives: [
        'Explain how histone acetylation loosens chromatin (euchromatin) to boost transcription.',
        'Contrast open euchromatin with tightly packed heterochromatin and DNA methylation marks.',
      ],
      terms: ['histone acetylation', 'euchromatin', 'heterochromatin'],
    },
    {
      episodeId: 'methylation',
      minutes: 7,
      objectives: [
        'Describe how CpG DNA methylation silences promoters without changing the underlying nucleotide sequence.',
        'Explain how epigenetic marks persist across cell divisions as cellular memory.',
      ],
      terms: ['DNA methylation', 'CpG island', 'epigenetic memory'],
    },
    {
      episodeId: 'toggle-switch',
      minutes: 8,
      objectives: [
        'Analyze how two mutually repressing genes form a bistable toggle switch with two stable cell fates.',
        'Visualize hysteresis and why temporary signals can lock in permanent fate transitions.',
      ],
      terms: ['mutual repression', 'bistability', 'Hill function'],
    },
    {
      episodeId: 'repressilator',
      minutes: 7,
      objectives: [
        'Explain how a 3-gene negative feedback ring produces sustained biological oscillations.',
        'Relate synthetic gene circuits to natural circadian clocks and cell-cycle timers.',
      ],
      terms: ['repressilator', 'negative feedback', 'biological oscillator'],
    },
  ],
  glossary: [
    { term: 'Epigenetics', def: 'Heritable changes in gene activity that occur without altering the underlying DNA letter sequence.' },
    { term: 'Histone Acetylation', def: 'Adding acetyl groups to histone tails, neutralizing positive charge so negatively charged DNA loosens for reading.' },
    { term: 'DNA Methylation', def: 'Attaching methyl tags (–CH₃) to cytosine bases near promoters, physically blocking or recruiting silencers.' },
    { term: 'Euchromatin / Heterochromatin', def: 'Open accessible DNA (active) vs. tightly condensed DNA (silenced).' },
    { term: 'Bistable Toggle Switch', def: 'A gene circuit where Gene A represses Gene B and vice versa, creating two stable ON/OFF cell states.' },
    { term: 'Repressilator', def: 'A synthetic three-gene ring (A ⊣ B ⊣ C ⊣ A) that generates repeating molecular clock oscillations.' },
  ],
  classroomUse: [
    { when: 'Big question', what: 'Ask how a liver cell and neuron share 100% identical DNA before launching Episode 1.' },
    { when: 'Systems bridge', what: 'Use Episode 3 & 4 to introduce feedback loops and differential equations inside living cells.' },
  ],
  misconceptions: [
    { myth: 'Epigenetics rewrites A, T, C, G letters in the genome.', fact: 'Epigenetic tags sit ON TOP of DNA and histones, controlling which genes are readable.' },
    { myth: 'Only external hormones can create cell memory.', fact: 'Mutual repression toggle switches lock in memory internally via positive-like double-negative feedback.' },
  ],
  simplifications: [
    'Nucleosomes are represented as sculpted histone cylinders wrapped by a smooth DNA ribbon.',
    'Toggle switch and repressilator dynamics use clean normalized Hill-equation trajectories.',
  ],
};

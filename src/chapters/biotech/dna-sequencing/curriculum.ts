import type { ChapterGuide } from '../../types';

export const DNA_SEQUENCING_GUIDE: ChapterGuide = {
  audience: 'High school AP Biology, biotechnology, genomics, and pre-medical learners',
  totalMinutes: 28,
  prerequisites: 'DNA base pairing and PCR basics.',
  standards: 'NGSS HS-LS3-1 · AP Biology Unit 6.8: Biotechnology — Gel Electrophoresis & Sequencing',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'gel-sieving',
      minutes: 7,
      objectives: [
        'Explain why negatively charged DNA migrates toward the positive (+) anode in an electric field.',
        'Predict how agarose gel sieving separates fragments by size and why excess voltage causes Joule-heat smearing.',
      ],
      terms: ['agarose gel', 'electrophoresis', 'cathode (−) / anode (+)'],
    },
    {
      episodeId: 'band-sizing',
      minutes: 7,
      objectives: [
        'Use a DNA molecular-weight ladder and logarithmic migration curve (log₁₀ bp) to size unknown fragments.',
        'Interpret multi-band restriction digest (RFLP) patterns to detect mutations.',
      ],
      terms: ['DNA ladder', 'base pairs (bp)', 'restriction digest (RFLP)'],
    },
    {
      episodeId: 'sanger-ddntp',
      minutes: 7,
      objectives: [
        'Explain how dideoxynucleotides (ddNTPs) lacking a 3′-OH group terminate DNA synthesis at specific bases.',
        'Describe how capillary separation of 1-bp nested fragments generates a 4-color chromatogram.',
      ],
      terms: ['Sanger sequencing', 'ddNTP (dideoxynucleotide)', 'chain termination'],
    },
    {
      episodeId: 'next-gen-illumina',
      minutes: 7,
      objectives: [
        'Contrast permanent Sanger chain termination with reversible 3′-blocked terminators in Illumina SBS.',
        'Explain how clonal flow-cell clusters enable billions of parallel reads per run.',
      ],
      terms: ['Next-Generation Sequencing (NGS)', 'reversible terminator', 'clonal cluster'],
    },
  ],
  glossary: [
    { term: 'Gel Electrophoresis', def: 'Technique that pulls negatively charged DNA through a porous agarose matrix toward a positive anode, separating fragments by length.' },
    { term: 'DNA Ladder', def: 'Reference mixture of DNA fragments of known base-pair lengths run beside unknown samples for logarithmic size calibration.' },
    { term: 'Dideoxynucleotide (ddNTP)', def: 'Modified nucleotide missing its 3′-OH oxygen that permanently terminates DNA strand extension during Sanger sequencing.' },
    { term: 'Reversible Terminator (Illumina SBS)', def: 'Fluorescent nucleotide with a removable 3′ chemical block allowing one synchronized base addition per imaging cycle.' },
  ],
  classroomUse: [
    { when: 'Lab prep', what: 'Let students overheat the gel (>160 V) and run the 100 bp band off the bottom in Episode 1 before touching real classroom gel rigs.' },
    { when: 'Genomics unit', what: 'Use Episodes 3 and 4 side by side to show why reversible terminators reduced whole-genome cost by 10,000,000×.' },
  ],
  misconceptions: [
    { myth: 'Larger DNA fragments move faster in gel electrophoresis because they have more negative charge.', fact: 'Charge-to-mass ratio is constant across all DNA lengths, so agarose pore friction dominates — smaller fragments always migrate faster.' },
    { myth: 'Illumina next-generation sequencing uses the same permanent ddNTPs as Sanger sequencing.', fact: 'Illumina uses chemically REVERSIBLE 3′ terminators so each strand pauses for imaging, gets unblocked, and continues through hundreds of cycles.' },
  ],
  simplifications: [
    'Gel migration uses a clean logarithmic mobility curve (d ∝ −log₁₀ bp) across 100–3,000 bp without buffer salt or agarose % variations.',
    'Sanger capillary and Illumina flow-cell views depict 8-base representative reads and 12 clonal clusters to make single-cycle color calls unmistakable.',
  ],
};

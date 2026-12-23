import type { ChapterGuide } from '../../types';

export const CRISPR_GUIDE: ChapterGuide = {
  audience: 'High school AP Biology, undergraduate molecular biology, and biotechnology learners',
  totalMinutes: 28,
  prerequisites: 'DNA base pairing (A–T, C–G) and basic PCR/gene concepts.',
  standards: 'NGSS HS-LS3-1 · AP Biology Unit 6.8: Biotechnology & Gene Editing',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'pam-scan',
      minutes: 7,
      objectives: [
        'Explain why Cas9 searches DNA for a 3-letter PAM motif (5′-NGG-3′) before unzipping the helix.',
        'Distinguish the PAM anchor from the 20-nucleotide target sequence.',
      ],
      terms: ['PAM site', 'Cas9 nuclease', 'scanning'],
    },
    {
      episodeId: 'r-loop',
      minutes: 7,
      objectives: [
        'Describe how the single-guide RNA (sgRNA) pairs with the complementary target DNA strand.',
        'Visualize the R-loop bubble formed when the non-target DNA strand is displaced.',
      ],
      terms: ['sgRNA', 'R-loop', 'seed region'],
    },
    {
      episodeId: 'cleavage',
      minutes: 7,
      objectives: [
        'Identify the two catalytic nuclease domains of Cas9: HNH and RuvC.',
        'Explain why Cas9 creates a blunt double-strand break (DSB) 3 base pairs upstream of PAM.',
      ],
      terms: ['HNH domain', 'RuvC domain', 'double-strand break'],
    },
    {
      episodeId: 'repair',
      minutes: 7,
      objectives: [
        'Compare error-prone NHEJ (knockouts via indels) with precise HDR (template-guided insertion).',
        'Explain why CRISPR editing relies on the host cell’s own DNA repair machinery.',
      ],
      terms: ['NHEJ', 'HDR', 'donor template'],
    },
  ],
  glossary: [
    { term: 'Cas9', def: 'An RNA-guided bacterial endonuclease that cuts double-stranded DNA at a chosen sequence.' },
    { term: 'PAM (5′-NGG-3′)', def: 'Protospacer Adjacent Motif: the short DNA tag Cas9 must recognize before checking the guide sequence.' },
    { term: 'sgRNA', def: 'Single-guide RNA combining a 20-nt targeting spacer with the scaffold that loads into Cas9.' },
    { term: 'R-loop', def: 'A three-stranded nucleic acid bubble formed when sgRNA hybridizes with one DNA strand and displaces the other.' },
    { term: 'HNH / RuvC', def: 'The two independent catalytic scissors inside Cas9; each cuts one strand of the DNA duplex.' },
    { term: 'NHEJ', def: 'Non-Homologous End Joining: a fast cellular repair pathway that often introduces small insertions or deletions (indels).' },
    { term: 'HDR', def: 'Homology-Directed Repair: a precise repair pathway that copies a matching donor DNA template across the break.' },
  ],
  classroomUse: [
    { when: 'Unit opener', what: 'Run PAM Scanning and R-Loop live on a projector to show how programmable targeting works.' },
    { when: 'Discussion', what: 'Pause on Episode 4 to compare knocking out a gene (NHEJ) vs. correcting a disease allele (HDR).' },
  ],
  misconceptions: [
    { myth: 'Cas9 edits the DNA sequence all by itself.', fact: 'Cas9 only cuts the DNA. The host cell’s repair pathways (NHEJ or HDR) perform the actual edit.' },
    { myth: 'sgRNA can target literally any 20 bases in the genome.', fact: 'SpCas9 strictly requires a 5′-NGG-3′ PAM sequence immediately adjacent to the target site.' },
  ],
  simplifications: [
    'Real SpCas9 uses a 20-nucleotide spacer; this 3D model depicts a condensed 10-rung target region for visual clarity.',
    'The Cas9 bilobed protein shell (REC + NUC lobes) is rendered as translucent sculptural lobes so the internal R-loop remains visible.',
    'Donor template flanking homology arms are represented by matching indigo end caps.',
  ],
};

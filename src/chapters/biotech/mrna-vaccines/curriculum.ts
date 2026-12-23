import type { ChapterGuide } from '../../types';

export const MRNA_GUIDE: ChapterGuide = {
  audience: 'AP Biology, biotechnology, immunology, and curious science learners',
  totalMinutes: 28,
  prerequisites: 'Central Dogma (transcription/translation) and chemical polarity.',
  standards: 'NGSS HS-LS1-1 · AP Biology Unit 6.8 & Immune Response Foundations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'mrna-armor',
      minutes: 7,
      objectives: [
        'Identify the 5′ cap, modified pseudouridine coding region (m¹Ψ), and poly-A tail.',
        'Explain why unmodified mRNA triggers rapid innate immune degradation before translation.',
      ],
      terms: ['5′ cap', 'pseudouridine (m¹Ψ)', 'poly-A tail'],
    },
    {
      episodeId: 'lnp-shell',
      minutes: 7,
      objectives: [
        'Describe the 4 lipid components protecting fragile mRNA inside a Lipid Nanoparticle.',
        'Explain why PEG-lipids prevent clumping and improve circulation stability.',
      ],
      terms: ['lipid nanoparticle (LNP)', 'ionizable lipid', 'cholesterol'],
    },
    {
      episodeId: 'ph-escape',
      minutes: 7,
      objectives: [
        'Explain why ionizable lipids stay neutral in blood (pH 7.4) but turn cationic inside acidic endosomes (pH 5.5).',
        'Visualize endosomal membrane fusion releasing intact mRNA into the cytoplasm.',
      ],
      terms: ['pH-responsive', 'endosomal escape', 'cationic lipid'],
    },
    {
      episodeId: 'immune-memory',
      minutes: 7,
      objectives: [
        'Trace how host ribosomes translate temporary antigen proteins without altering nuclear DNA.',
        'Describe how B cells and T cells build durable antibody memory after antigen display.',
      ],
      terms: ['spike antigen', 'B-cell antibody', 'immune memory'],
    },
  ],
  glossary: [
    { term: 'mRNA', def: 'Temporary messenger RNA blueprint directing cellular ribosomes to synthesize a target protein.' },
    { term: 'N1-methylpseudouridine (m¹Ψ)', def: 'Chemically modified uridine substitute reducing innate inflammatory triggers and boosting translation.' },
    { term: 'Lipid Nanoparticle (LNP)', def: 'A ~80 nm fat sphere shielding fragile mRNA and escorting it across the cell membrane.' },
    { term: 'Ionizable Lipid', def: 'Smart lipid neutral at blood pH 7.4 (low toxicity) that protonates (+) at endosomal pH 5.5 to trigger escape.' },
    { term: 'Endosomal Escape', def: 'Membrane disruption letting encapsulated mRNA exit the endosome into the cytoplasm.' },
    { term: 'Adaptive Immunity', def: 'Specialized B- and T-cell memory trained by transient antigen exposure.' },
  ],
  classroomUse: [
    { when: 'Biotech ethics & literacy', what: 'Run Episodes 1 & 4 to show visually why mRNA never enters the cell nucleus or alters DNA.' },
    { when: 'Chemistry tie-in', what: 'Pair Episode 3 directly with pH and acid-base protonation curves.' },
  ],
  misconceptions: [
    { myth: 'mRNA vaccines rewrite a person’s genome.', fact: 'Translation occurs strictly in the cytoplasm; the mRNA strand is naturally degraded within days.' },
    { myth: 'Naked mRNA could simply be injected in water.', fact: 'Unprotected mRNA is rapidly shredded by blood RNases and cannot cross lipid membranes.' },
  ],
  simplifications: [
    'Lipid nanoparticles contain thousands of lipid molecules; this model uses 2 translucent hemispheres + glowing ionizable nodes.',
    'Immune memory summarizes B-cell antibody production using stylized Y-shaped immunoglobulin complexes.',
  ],
};

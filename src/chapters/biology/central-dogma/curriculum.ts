import type { ChapterGuide } from '../../types';

export const CENTRAL_DOGMA_GUIDE: ChapterGuide = {
  audience: 'High school (grades 9–12), introductory college biology and self-learners',
  totalMinutes: 39,
  prerequisites: 'Basic cell structure (nucleus, cytoplasm). No chemistry needed.',
  standards: 'NGSS HS-LS1-1, HS-LS3-1 · AP Biology Unit 6: Gene Expression and Regulation',
  requirements: 'A modern desktop browser. Mouse or keyboard. No install or account.',
  episodes: [
    {
      episodeId: 'blueprint',
      minutes: 6,
      objectives: [
        'Describe the double helix: two sugar-phosphate backbones joined by base pairs.',
        'Apply the base-pairing rules A–T and C–G to build a complementary strand.',
        'Explain why C–G pairs (3 hydrogen bonds) are more stable than A–T pairs (2).',
      ],
      terms: ['nucleotide', 'backbone', 'hydrogen bond', 'complementary', 'helicase'],
    },
    {
      episodeId: 'transcription',
      minutes: 7,
      objectives: [
        'Explain why DNA stays in the nucleus while an mRNA copy leaves it.',
        'Transcribe a DNA template strand into mRNA.',
        'State that RNA uses uracil (U) in place of thymine (T).',
      ],
      terms: ['RNA polymerase', 'template strand', 'mRNA', 'uracil', 'nuclear pore'],
    },
    {
      episodeId: 'splicing',
      minutes: 5,
      objectives: [
        'Distinguish exons (kept) from introns (removed).',
        'Describe how the spliceosome joins exons into mature mRNA.',
        'Explain how alternative splicing lets one gene produce several proteins.',
      ],
      terms: ['pre-mRNA', 'exon', 'intron', 'spliceosome', 'alternative splicing'],
    },
    {
      episodeId: 'codons',
      minutes: 6,
      objectives: [
        'Explain why codons are three bases long (4³ = 64 combinations).',
        'Identify AUG as the start codon and UAA, UAG, UGA as stop codons.',
        'Describe what a reading frame is and why it matters.',
      ],
      terms: ['codon', 'reading frame', 'start codon', 'stop codon', 'genetic code'],
    },
    {
      episodeId: 'translation',
      minutes: 8,
      objectives: [
        'Describe the ribosome’s two subunits and its role in translation.',
        'Match an mRNA codon to its complementary tRNA anticodon.',
        'Explain how amino acids are linked into a polypeptide chain.',
      ],
      terms: ['ribosome', 'tRNA', 'anticodon', 'amino acid', 'polypeptide'],
    },
    {
      episodeId: 'folding',
      minutes: 7,
      objectives: [
        'Explain why a protein’s 3D shape determines its function.',
        'Predict how a single point mutation can change a protein’s shape.',
        'Connect the GAG → GUG (Glu → Val) change in β-globin to sickle-cell disease.',
      ],
      terms: ['protein folding', 'active site', 'substrate', 'point mutation', 'missense'],
    },
  ],
  glossary: [
    { term: 'Amino acid', def: 'One of 20 building blocks that link together to form proteins.' },
    { term: 'Anticodon', def: 'Three bases on a tRNA that pair with a matching mRNA codon.' },
    { term: 'Codon', def: 'A three-base sequence in mRNA that specifies one amino acid or a stop signal.' },
    { term: 'Complementary', def: 'Bases that pair with each other: A–T (or A–U in RNA) and C–G.' },
    { term: 'Exon', def: 'A stretch of a gene that is kept in mature mRNA and translated.' },
    { term: 'Hydrogen bond', def: 'A weak attraction that holds paired bases together across the helix.' },
    { term: 'Intron', def: 'A non-coding stretch removed from pre-mRNA during splicing.' },
    { term: 'mRNA', def: 'Messenger RNA: a single-stranded copy of a gene carried to the ribosome.' },
    { term: 'Nucleotide', def: 'A sugar, a phosphate and a base: the repeating unit of DNA and RNA.' },
    { term: 'Point mutation', def: 'A change to a single base in the DNA sequence.' },
    { term: 'Polypeptide', def: 'A chain of amino acids; one or more fold into a working protein.' },
    { term: 'Ribosome', def: 'The molecular machine that reads mRNA and builds polypeptides.' },
    { term: 'RNA polymerase', def: 'The enzyme that reads a DNA template and builds mRNA.' },
    { term: 'Spliceosome', def: 'A complex of RNA and protein that cuts out introns and joins exons.' },
    { term: 'tRNA', def: 'Transfer RNA: carries a specific amino acid to the ribosome.' },
    { term: 'Uracil (U)', def: 'The RNA base that takes the place of thymine (T) and pairs with A.' },
  ],
  classroomUse: [
    {
      when: 'Before class',
      what: 'Assign Episodes 1–2 as pre-work (about 15 minutes) so students arrive knowing the pairing rules.',
    },
    {
      when: 'In class',
      what: 'Project Episode 5 and have the room call out each anticodon before you choose it.',
    },
    {
      when: 'After class',
      what: 'Use Episode 6 to start a discussion on sickle-cell disease and how one base change matters.',
    },
  ],
  misconceptions: [
    {
      myth: 'Genes are made of protein.',
      fact: 'Genes are stretches of DNA. Proteins are what most genes are used to make.',
    },
    {
      myth: 'mRNA copies both strands of DNA.',
      fact: 'Only one strand, the template, is read. The mRNA matches the other strand, with U in place of T.',
    },
    {
      myth: 'The ribosome makes amino acids.',
      fact: 'Amino acids already exist in the cell. tRNAs deliver them and the ribosome links them together.',
    },
    {
      myth: 'Every mutation is harmful.',
      fact: 'Many are silent or neutral. Episode 6 shows one that does cause harm.',
    },
  ],
  simplifications: [
    'Molecules are not to scale. A real ribosome (~25 nm) is about 12 times wider than the DNA helix (~2 nm).',
    'Bases carry letter labels for readability. Real bases are flat rings, not capsules.',
    'Only a few bases are shown. A typical human gene is thousands of bases long.',
    'Strand direction (5′ → 3′) is not shown, even though polymerases and ribosomes read in one direction only.',
    'Splicing is eukaryotic. Bacteria have no nucleus and rarely splice their genes.',
    'Protein folding is drawn as a simple curve. Real folds form helices, sheets and loops.',
  ],
};

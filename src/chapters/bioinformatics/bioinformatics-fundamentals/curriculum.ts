import type { ChapterGuide } from '../../types';

export const BIOINFO_FUNDAMENTALS_GUIDE: ChapterGuide = {
  audience: 'Bioinformatics students, genomics PhDs, assembly curators, and wet-lab scientists transitioning to command-line pipelines',
  totalMinutes: 28,
  prerequisites: 'Basic familiarity with DNA base pairing and short-read sequencing (recommended: DNA Sequencing & Gel Electrophoresis).',
  standards: 'SAMv1 / BAM Spec · AGP v2.1 Assembly Spec · VGP / GenomeArk QC Best Practices',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'sam-flags-mapq',
      minutes: 7,
      objectives: [
        'Decode additive SAM bitwise flags (e.g., 99 = proper R1, 147 = proper R2, 4 = unmapped, 256 = secondary, 2048 = supplementary).',
        'Interpret CIGAR strings (M, I, D, S, H, N) and Phred-scaled MAPQ = −10·log₁₀ P(wrong).',
      ],
      terms: ['SAM Bitwise Flag', 'Proper Pair (0x0002)', 'MAPQ (Mapping Quality)', 'CIGAR String', 'Soft vs. Hard Clipping'],
    },
    {
      episodeId: 'hic-pair-filtering',
      minutes: 7,
      objectives: [
        'Explain why running samtools view -L before proper-pair checks destroys distant Hi-C read pairs and produces empty outputs.',
        'Apply proper-pair filtering (-f 2) before region filtering and maintain synchronized R1/R2 FASTQ extraction.',
      ],
      terms: ['Hi-C Scaffolding'],
    },
    {
      episodeId: 'seq-tech-depth',
      minutes: 7,
      objectives: [
        'Contrast Illumina short reads (50–300 bp), PacBio HiFi long reads (10–25 kb, >99.9%), and Hi-C proximity pairs.',
        'Distinguish coverage vs. depth and calculate/interpret N50, L50, and Lander–Waterman coverage expectations.',
      ],
      terms: ['PacBio HiFi (CCS)', 'N50 & L50', 'Coverage vs. Depth'],
    },
    {
      episodeId: 'agp-bed-coordinates',
      minutes: 7,
      objectives: [
        'Convert accurately between 1-based closed formats (SAM, VCF, GFF, AGP) and 0-based half-open formats (BED, BAM binary).',
        'Validate AGP v2 component rows using obj_end − obj_beg + 1 == comp_end − comp_beg + 1 and scaffold gap rules.',
      ],
      terms: ['0-Based Half-Open (BED/BAM)', '1-Based Closed (SAM/VCF/AGP)', 'AGP Assembly Format'],
    },
  ],
  glossary: [
    {
      term: 'SAM Bitwise Flag',
      def: 'An additive integer bitmask describing read alignment properties (e.g., 0x1 paired, 0x2 proper pair, 0x10 reverse, 0x40 R1, 0x80 R2, 0x100 secondary, 0x400 duplicate, 0x800 supplementary).',
    },
    {
      term: 'Proper Pair (0x0002)',
      def: 'Both R1 and R2 mapped in valid relative orientation and expected insert size according to the aligner.',
    },
    {
      term: 'MAPQ (Mapping Quality)',
      def: 'Phred-scaled confidence in read placement: MAPQ = −10·log₁₀ P(mapping is wrong). Q30 equals 0.1% error; Q0 indicates unmapped or ambiguous multi-mapping.',
    },
    {
      term: 'CIGAR String',
      def: 'Compact alignment encoding: M (match/mismatch), I (insertion in read), D (deletion in read), S (soft clip), H (hard clip), and N (spliced skip).',
    },
    {
      term: 'Soft vs. Hard Clipping',
      def: 'Soft-clipped bases (S) remain in the SAM SEQ field though unaligned; hard-clipped bases (H) are omitted from SEQ (common in supplementary chimeric alignments).',
    },
    {
      term: 'PacBio HiFi (CCS)',
      def: 'Circular Consensus Sequencing producing 10–25 kb long reads at >99.9% accuracy (Q20+), ideal for de novo assembly and structural variant detection with minimap2 (-x map-hifi).',
    },
    {
      term: 'Hi-C Scaffolding',
      def: 'Paired-end chromatin conformation capture reads (100–150 bp) whose mates intentionally map to distant loci or different scaffolds to reconstruct chromosome-scale assemblies.',
    },
    {
      term: 'N50 & L50',
      def: 'N50 is the shortest contig length such that contigs of that length or longer cover 50% of total assembly bases. L50 is the count of contigs required to reach N50.',
    },
    {
      term: 'Coverage vs. Depth',
      def: 'Coverage is the percentage of reference bases touched by ≥1 read; depth is the mean number of reads stacked per base (e.g., 30–50× for HiFi assembly).',
    },
    {
      term: '0-Based Half-Open (BED/BAM)',
      def: 'First base is index 0 and end is exclusive: [2, 5) includes indices 2, 3, 4 (length = end − start).',
    },
    {
      term: '1-Based Closed (SAM/VCF/AGP)',
      def: 'First base is position 1 and both ends are inclusive: [2, 5] includes positions 2, 3, 4, 5 (length = end − start + 1).',
    },
    {
      term: 'AGP Assembly Format',
      def: 'Tab-delimited specification describing how WGS contigs (W) and gaps (U/N) assemble into scaffolds or chromosomes, requiring obj_end − obj_beg + 1 == comp_end − comp_beg + 1.',
    },
  ],
  classroomUse: [
    {
      when: 'Before students touch their first FASTQ/BAM pipeline',
      what: 'Run Episode 1 (SAM Flags & MAPQ) and Episode 4 (BED vs. SAM/AGP coordinates) to prevent silent off-by-one and multi-mapper bugs before homework starts.',
    },
    {
      when: 'Debugging empty outputs during Hi-C or genome scaffolding labs',
      what: 'Use Episode 2 to demonstrate why `samtools view -L` breaks distant mates when run before `-f 2`.',
    },
  ],
  misconceptions: [
    {
      myth: 'MAPQ = 0 means a read aligned with zero mismatches.',
      fact: 'MAPQ measures placement uniqueness, not mismatch count. MAPQ = 0 means the read is unmapped OR maps equally well to multiple genomic locations.',
    },
    {
      myth: 'Sequencing Illumina short reads to 100× depth solves genome repeats just like PacBio HiFi.',
      fact: 'Depth fixes random coverage dropouts, not read-length ambiguity. Short 150 bp reads cannot span multi-kilobase repeats, so N50 plateaus.',
    },
  ],
  simplifications: [
    'Episode 1 & 2 model realistic read-pool retention curves rather than streaming an actual multi-gigabyte BAM binary.',
    'Episode 3 uses a smooth sigmoid repeat-spanning curve calibrated around typical 30× HiFi assembly contiguity alongside exact Lander–Waterman coverage (1 − e^(−d)).',
  ],
};

import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import {
  computeAssemblyN50Metrics,
  computeCoordAgpMetrics,
  computeHicFilterMetrics,
  computeSamMapqMetrics,
  type BioinfoStage,
} from './stage';

export interface BioinfoActors {
  stage: BioinfoStage;
}

const ep1: ChapterEpisode<BioinfoActors> = {
  id: 'sam-flags-mapq',
  number: 1,
  playlistId: 'foundations',
  playlistTitle: '01 · Bioinformatics Fundamentals',
  title: 'SAM Bitwise Flags, CIGAR & MAPQ',
  subtitle: 'Filter noisy multi-mappers and secondary alignments using samtools flags (-f 2 -F 256 -F 2048) and Phred-scaled MAPQ',
  artCode: 'FLAG 99 · 50M5I45M · Q30',
  async run(c) {
    c.stage.setMode('sam-mapq');
    c.stage.setMapq(0);
    c.stage.setFilterMode(0);

    c.shot({ target: c.V3(0.15, -0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'sm1', text: 'Aligned Reads (Green=Proper · Red=Secondary)', pos: c.V3(-0.7, 1.18, 0), color: '#059669' },
      { id: 'sm2', text: 'Retained %', pos: c.V3(2.85, 1.15, 0), color: '#0ea5e9' },
      { id: 'sm3', text: 'Noise %', pos: c.V3(3.55, 1.15, 0), color: '#ef4444' },
    ]);

    await c.caption('Every SAM/BAM alignment carries an additive bitwise flag (e.g., 99 = 1+2+32+64 for properly paired R1), a CIGAR string (e.g., 50M5I45M), and MAPQ = −10·log₁₀ P(wrong).', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: What does MAPQ = 0 mean in a BAM file?',
      [
        { key: 'ZERO', label: 'The read is either unmapped OR maps equally well to multiple loci (multi-mapper)', color: '#10b981' },
        { key: 'PERFECT', label: 'Zero alignment errors — the highest possible mapping quality', color: '#ef4444' },
      ],
      'ZERO',
      'Exactly right! MAPQ = 0 signals total ambiguity or an unmapped read — never assume it means zero errors.',
      'Because MAPQ = −10·log₁₀ P(mapping is wrong), MAPQ = 30 means 0.1% error probability and MAPQ = 60 means <0.0001%.',
    );

    await c.experiment({
      title: 'Clean a Noisy BAM Alignment Pool',
      instruction: 'Start with unfiltered alignments (MAPQ = 0, Secondary/Supplementary included — tall red noise bar!). Turn on Strict Flag Filtering (-f 2 -F 256 -F 2048) and raise MAPQ ≥ 30 until the red noise drops below 2%.',
      requireFailureExploration: true,
      commitLabel: 'Lock Clean BAM Filter',
      sliders: [
        {
          id: 'mapq',
          label: 'MAPQ Threshold',
          min: 0,
          max: 60,
          step: 5,
          value: 0,
          onChange: (v) => c.stage.setMapq(v),
        },
        {
          id: 'filterMode',
          label: 'Flag Filter (0=Off · 1=-f 2 -F 256 -F 2048)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setFilterMode(v),
        },
      ],
      evaluate: ({ mapq, filterMode }) => {
        const m = computeSamMapqMetrics(mapq, filterMode);
        if (Math.round(filterMode) < 1) {
          return {
            status: 'fail',
            zoneId: 'secondary-leak',
            headline: `Unfiltered Flags — ${m.secondaryLeakPct}% Secondary/Supplementary Leak`,
            detail: `Without -f 2 -F 256 -F 2048, duplicate/secondary alignments contaminate downstream counts. Switch Flag Filter to 1!`,
          };
        }
        if (mapq < 30) {
          return {
            status: 'fail',
            zoneId: 'low-mapq',
            headline: `Low MAPQ (${mapq}) — Error P = ${m.errorPct} · Multi-Mapper Noise ${m.multiMapperNoisePct}%`,
            detail: 'Raise MAPQ to at least 30 (≤0.1% mapping error probability) to remove ambiguous multi-mappers cleanly!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'clean-bam',
          headline: `Clean BAM (Q${mapq} · -f 2 -F 256 -F 2048) — Error P = ${m.errorPct}, Noise ${m.multiMapperNoisePct}%`,
          detail: `${m.retainedPct}% of high-confidence proper pairs retained with zero secondary/supplementary alignment leakage.`,
        };
      },
    });

    await c.transferChallenge({
      scenario: 'You see a read in your BAM file with SAM flag 147 (0x93 = 1 + 2 + 16 + 128) and CIGAR 50M5I45M.',
      prompt: 'What does this record tell you?',
      options: [
        { key: 'R2-INS', label: 'Properly paired R2 mapped to the reverse strand with a 5 bp insertion in the read', color: '#10b981' },
        {
          key: 'R1-DEL',
          label: 'Single-end R1 with a 5 bp deletion in the read',
          color: '#ef4444',
          whyWrong: 'Flag 128 means second in pair (R2), 16 means reverse strand, and CIGAR I means insertion in the read vs. reference.',
        },
        {
          key: 'UNMAPPED',
          label: 'Unmapped read flagged as a PCR duplicate',
          color: '#f59e0b',
          whyWrong: 'Unmapped is flag 4 and duplicate is flag 1024 — neither bit is set in 147.',
        },
      ],
      answerKey: 'R2-INS',
      explanation: 'Decompose 147 into 1 (paired) + 2 (proper pair) + 16 (reverse strand) + 128 (second in pair/R2), and 5I denotes a 5 bp insertion in the read.',
      closingFact: 'Paired with flag 99 (R1 forward, mate reverse), flag 147 completes a canonical Illumina FR proper pair.',
    });
    c.offerNext('Next: Hi-C & Paired-End Filtering Order →');
  },
};

const ep2: ChapterEpisode<BioinfoActors> = {
  id: 'hic-pair-filtering',
  number: 2,
  playlistId: 'foundations',
  playlistTitle: '01 · Bioinformatics Fundamentals',
  title: 'Hi-C & Paired-End Filtering Order',
  subtitle: 'Why running samtools view -L before proper-pair filtering produces empty BAM files on distant chromatin contacts',
  artCode: '-f 2 BEFORE -L · Hi-C',
  async run(c) {
    c.stage.setMode('hic-filter');
    c.stage.setHicOrder(0);
    c.stage.setHicMapq(60);

    c.shot({ target: c.V3(0.25, -0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'hc1', text: 'Scaffold A (BED Region)', pos: c.V3(-2.35, 1.32, 0), color: '#f59e0b' },
      { id: 'hc2', text: 'Scaffold B (Distant Mate)', pos: c.V3(1.55, 1.32, 0), color: '#0f202e' },
      { id: 'hc3', text: 'Intact Pairs %', pos: c.V3(3.25, 1.25, 0), color: '#10b981' },
    ]);

    await c.caption('Hi-C reads intentionally map R1 and R2 to distant scaffolds or chromosomes. Standard region filtering (samtools view -L) inspects each read alone — breaking pairs apart!', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If you run `samtools view -b -L regions.bed input.bam | bamtools filter -isPaired -isProperPair` on Hi-C data, what comes out?',
      [
        { key: 'EMPTY', label: 'Nearly empty output — -L strips mates outside regions.bed, destroying proper pairs', color: '#10b981' },
        { key: 'FASTER', label: 'The exact same valid pairs, just computed twice as fast', color: '#ef4444' },
      ],
      'EMPTY',
      'Spot on! Filtering by region first orphans one mate in each distant contact, leaving bamtools with broken singletons that fail -isProperPair.',
      'Always apply proper-pair flags (-f 2) BEFORE region filtering (-L), and avoid overly strict MAPQ cutoffs (like Q60) on chimeric Hi-C reads.',
    );

    await c.experiment({
      title: 'Fix a Broken Hi-C Filtering Pipeline',
      instruction: 'Observe 0% intact pairs when Region (-L) runs first! Flip Filter Order to 1 (-f 2 BEFORE -L), then tune Hi-C MAPQ into the sweet spot (10–35) to preserve contacts without keeping Q0 noise.',
      requireFailureExploration: true,
      commitLabel: 'Lock Valid Hi-C Pipeline',
      sliders: [
        {
          id: 'order',
          label: 'Filter Order (0=-L first · 1=-f 2 BEFORE -L)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setHicOrder(v),
        },
        {
          id: 'mapqCutoff',
          label: 'Hi-C MAPQ Cutoff',
          min: 0,
          max: 60,
          step: 5,
          value: 60,
          onChange: (v) => c.stage.setHicMapq(v),
        },
      ],
      evaluate: ({ order, mapqCutoff }) => {
        const m = computeHicFilterMetrics(order, mapqCutoff);
        if (!m.properPairFirst) {
          return {
            status: 'fail',
            zoneId: 'pairs-broken',
            headline: 'EMPTY BAM (0% Intact Pairs) — Region Filter Broke Mates!',
            detail: 'One mate landed inside regions.bed while its distant Hi-C partner fell outside. Flip Filter Order to 1 (-f 2 BEFORE -L).',
          };
        }
        if (mapqCutoff > 35) {
          return {
            status: 'fail',
            zoneId: 'overfiltered-hic',
            headline: `Over-Filtered Hi-C (Q${mapqCutoff}) — Only ${m.intactPairsPct}% Pairs Kept`,
            detail: 'Hi-C chimeric contacts naturally score lower MAPQ than standard WGS reads. Lower MAPQ Cutoff to 10–35!',
          };
        }
        if (mapqCutoff < 10) {
          return {
            status: 'fail',
            zoneId: 'noisy-hic',
            headline: `Too Permissive (Q${mapqCutoff}) — ${m.noisePct}% Multi-Mapper Noise`,
            detail: 'Raise MAPQ Cutoff to at least 10 to drop ambiguous Q0 multi-mappers while preserving true chromatin links.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'hic-preserved',
          headline: `Hi-C Contacts Preserved (${m.intactPairsPct}% Intact · Q${mapqCutoff})`,
          detail: `Noise dropped to ${m.noisePct}% while keeping distant inter-scaffold chromatin links ready for scaffolding.`,
        };
      },
    });

    await c.transferChallenge({
      scenario: 'After filtering a paired-end BAM file, you extract FASTQs and discover R1.fq has 1,420,500 reads while R2.fq has 1,419,880 reads.',
      prompt: 'What caused the mismatched R1/R2 counts and how do you fix it?',
      options: [
        { key: 'PROPER', label: 'A read-level filter broke pairs; re-extract requiring proper pairs (e.g., `samtools fastx --i1-flags 2`)', color: '#10b981' },
        {
          key: 'SWAP',
          label: 'Delete the last 620 lines of R1.fq manually with head/tail',
          color: '#ef4444',
          whyWrong: 'Deleting from the end shifts every mate out of order and corrupts all downstream alignments!',
        },
        {
          key: 'NORMAL',
          label: 'Ignore it — paired-end aligners expect different R1 and R2 line counts',
          color: '#f59e0b',
          whyWrong: 'Aligners crash or mis-pair reads whenever R1 and R2 files lose synchronized mate ordering.',
        },
      ],
      answerKey: 'PROPER',
      explanation: 'Always filter at the pair level and enforce synchronized extraction (`samtools fastx -1 R1.fq.gz -2 R2.fq.gz --i1-flags 2`).',
      closingFact: 'Checking `samtools flagstat` before and after every step catches broken pairs in seconds; in `samtools 1.13+`, pass `-P` (`--pairs`) alongside `-L` for pair-aware region extraction.',
    });
    c.offerNext('Next: Sequencing Tech, Coverage & N50 →');
  },
};

const ep3: ChapterEpisode<BioinfoActors> = {
  id: 'seq-tech-depth',
  number: 3,
  playlistId: 'foundations',
  playlistTitle: '01 · Bioinformatics Fundamentals',
  title: 'Sequencing Tech, Coverage & N50',
  subtitle: 'Contrast 150 bp Illumina short reads vs. 20 kb PacBio HiFi long reads across repeats, coverage depth, and assembly N50',
  artCode: 'N50 · L50 · HiFi 30–50×',
  async run(c) {
    c.stage.setMode('seq-n50');
    c.stage.setSeqTech(0);
    c.stage.setSeqDepth(10);

    c.shot({ target: c.V3(0.25, -0.05, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'sq1', text: 'Red Blocks = Repetitive DNA (8 kb)', pos: c.V3(-0.55, -1.12, 0.35), color: '#ef4444' },
      { id: 'sq2', text: 'Assembled Contigs', pos: c.V3(-0.55, 0.12, 0), color: '#0ea5e9' },
      { id: 'sq3', text: 'N50 (kb)', pos: c.V3(3.25, 1.25, 0), color: '#059669' },
    ]);

    await c.caption('Coverage is the % of genome bases covered ≥1× (Lander–Waterman: 1 − e^(−d)), while depth is average reads per base. Assembly contiguity is summarized by N50 and L50.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: If you triple Illumina 150 bp sequencing depth from 20× to 60×, does the de novo assembly suddenly jump across 8 kb repetitive elements?',
      [
        { key: 'STUCK', label: 'No — 150 bp reads remain shorter than the repeat, so contigs still break and N50 plateaus', color: '#10b981' },
        { key: 'SOLVES', label: 'Yes — higher short-read depth always creates chromosome-scale N50', color: '#ef4444' },
      ],
      'STUCK',
      'Exactly right! Depth closes random Poisson gaps, but only long reads (like 10–25 kb PacBio HiFi) physically bridge repeats!',
      'Using minimap2 (`-x map-hifi`), >99.9% accurate HiFi reads span multi-kb repeats and push N50 dramatically higher at 30–50× depth.',
    );

    await c.experiment({
      title: 'Break the Repeat Barrier for High-N50 Assembly',
      instruction: 'Try raising Illumina depth first — watch N50 stay trapped near ~7 kb! Then switch Technology to 1 (PacBio HiFi 20 kb) and dial Depth to 30–50× to fuse long emerald contigs.',
      requireFailureExploration: true,
      commitLabel: 'Lock Assembly Spec',
      sliders: [
        {
          id: 'tech',
          label: 'Sequencing Tech (0=Illumina 150bp · 1=PacBio HiFi 20kb)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setSeqTech(v),
        },
        {
          id: 'depth',
          label: 'Sequencing Depth',
          min: 5,
          max: 60,
          step: 5,
          value: 10,
          unit: '×',
          onChange: (v) => c.stage.setSeqDepth(v),
        },
      ],
      evaluate: ({ tech, depth }) => {
        const m = computeAssemblyN50Metrics(tech, depth);
        if (!m.isHiFi) {
          return {
            status: 'fail',
            zoneId: 'short-read-cap',
            headline: `Illumina Repeats Shattered (${depth}×) — N50 = ${m.n50Kb} kb (L50 = ${m.l50})`,
            detail: `Coverage is ${m.coveredPct}%, yet 150 bp reads cannot span 8 kb repeats. Switch Technology to 1 (PacBio HiFi)!`,
          };
        }
        if (depth < 30) {
          return {
            status: 'fail',
            zoneId: 'low-hifi-depth',
            headline: `Under-Sequenced HiFi (${depth}×) — N50 = ${m.n50Kb} kb`,
            detail: 'De novo HiFi assembly targets 30–50× depth for contiguous haplotype resolution. Raise Depth ≥ 30×!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'contiguous-hifi',
          headline: `Contiguous HiFi Assembly (${depth}×) — N50 = ${m.n50Kb} kb (L50 = ${m.l50})`,
          detail: `HiFi 20 kb reads (>99.9% Q20+) span the 8 kb repeats with ${m.coveredPct}% Lander–Waterman coverage!`,
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Assembly A has N50 = 40 Mb and L50 = 12 contigs. Assembly B has N50 = 4 Mb and L50 = 180 contigs for the same 3 Gb genome.',
      prompt: 'Which statement accurately interprets N50 and L50?',
      options: [
        { key: 'N50-DEF', label: 'Half of Assembly A’s total length sits in just 12 contigs of length ≥ 40 Mb — far more contiguous than B', color: '#10b981' },
        {
          key: 'AVG',
          label: 'N50 is the simple arithmetic mean length of all contigs',
          color: '#ef4444',
          whyWrong: 'N50 is a length-weighted median: walk contigs longest-to-shortest until passing 50% of total assembly bases.',
        },
        {
          key: 'ERR',
          label: 'Higher N50 automatically guarantees zero base-level sequencing errors',
          color: '#f59e0b',
          whyWrong: 'N50 measures contiguity only; base accuracy is evaluated with QV (Merqury) and completeness with BUSCO.',
        },
      ],
      answerKey: 'N50-DEF',
      explanation: 'N50 captures contiguity (higher = longer pieces) while L50 counts how many contigs are needed to reach 50% (lower = fewer pieces).',
      closingFact: 'Pair N50/NG50 with BUSCO completeness and Merqury QV scores (plus Hi-C scaffolding) for full assembly QC.',
    });
    c.offerNext('Next: 0- vs. 1-Based Coordinates & AGP →');
  },
};

const ep4: ChapterEpisode<BioinfoActors> = {
  id: 'agp-bed-coordinates',
  number: 4,
  playlistId: 'foundations',
  playlistTitle: '01 · Bioinformatics Fundamentals',
  title: '0- vs. 1-Based Coordinates & AGP',
  subtitle: 'Eliminate off-by-one bugs between 0-based half-open BED [start, end) and 1-based closed SAM/VCF/AGP [start, end]',
  artCode: 'BED = SAM−1 · AGP Δ=0',
  async run(c) {
    c.stage.setMode('agp-coord');
    c.stage.setBedStart(1001);
    c.stage.setAgpCompEnd(4999);

    c.shot({ target: c.V3(0.1, -0.05, 0), dir: c.V3(0.06, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.1);
    c.showLabels([
      { id: 'ag1', text: 'SAM 1-Based Closed: [1001, 2000] = 1000 bp', pos: c.V3(0, 1.12, 0), color: '#0ea5e9' },
      { id: 'ag2', text: 'BED 0-Based Half-Open: [bedStart, 2000)', pos: c.V3(0, 0.44, 0), color: '#f59e0b' },
      { id: 'ag3', text: 'AGP Row: chr1 1..5000 (W contig_1 1..end)', pos: c.V3(-0.3, -1.08, 0.35), color: '#0f202e' },
    ]);

    await c.caption('One of the most expensive silent bugs in genomics is mixing 0-based half-open formats (BED, BAM binary) with 1-based closed formats (SAM, VCF, GFF, AGP).', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: A feature spans bases [1001, 2000] in a 1-based closed SAM/VCF/AGP file (1,000 bp long). How should it be written in a 0-based half-open BED file?',
      [
        { key: '1000', label: 'start = 1000, end = 2000  (BED_start = SAM_start − 1; BED_end = SAM_end)', color: '#10b981' },
        { key: '999', label: 'start = 1000, end = 1999  (subtract 1 from both start and end)', color: '#ef4444' },
      ],
      '1000',
      'Spot on! Subtract 1 from start ONLY — keeping end = 2000 because BED intervals exclude the end position [1000, 2000) = 1,000 bp.',
      'In AGP files (1-based closed), every component row must satisfy: obj_end − obj_beg + 1 == comp_end − comp_beg + 1.',
    );

    await c.experiment({
      title: 'Fix Off-by-One BED & AGP Validation Errors',
      instruction: 'Both rulers start misaligned (red)! Set BED Start = 1000 to match SAM [1001, 2000] exactly, and set AGP Component End = 5000 so obj_len == comp_len (Δ = 0 bp).',
      requireFailureExploration: true,
      commitLabel: 'Validate Coordinates & AGP',
      sliders: [
        {
          id: 'bedStart',
          label: 'BED Start (for SAM 1001..2000)',
          min: 998,
          max: 1002,
          step: 1,
          value: 1001,
          onChange: (v) => c.stage.setBedStart(v),
        },
        {
          id: 'agpCompEnd',
          label: 'AGP comp_end (for chr1 1..5000)',
          min: 4998,
          max: 5002,
          step: 1,
          value: 4999,
          onChange: (v) => c.stage.setAgpCompEnd(v),
        },
      ],
      evaluate: ({ bedStart, agpCompEnd }) => {
        const m = computeCoordAgpMetrics(bedStart, agpCompEnd);
        if (m.bedOffBy !== 0) {
          return {
            status: 'fail',
            zoneId: 'bed-off-by-one',
            headline: `BED Off-by-${Math.abs(m.bedOffBy)} — Span ${m.bedSpanBp} bp (Expected 1000 bp)`,
            detail: `BED [${m.bedStart}, 2000) disagrees with SAM [1001, 2000]. Use BED_start = SAM_start − 1 = 1000!`,
          };
        }
        if (m.agpDelta !== 0) {
          return {
            status: 'fail',
            zoneId: 'agp-length-mismatch',
            headline: `AGP Length Mismatch (Δ = ${m.agpDelta > 0 ? '+' : ''}${m.agpDelta} bp)`,
            detail: `obj_len = ${m.agpObjLenBp} bp but comp_len = ${m.agpCompLenBp} bp. Set comp_end = 5000 so lengths match strictly!`,
          };
        }
        return {
          status: 'pass',
          zoneId: 'coords-valid',
          headline: 'Coordinates & AGP Validated — BED 1000 bp · AGP Δ = 0 bp',
          detail: 'Zero off-by-one shift: BED [1000, 2000) equals SAM [1001, 2000], and AGP chr1 1..5000 matches contig_1 1..5000.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'An AGP row reads: `chr1  5001  5100  2  U  100  scaffold  yes  proximity_ligation` right after contig_1 ends at 5000.',
      prompt: 'What does this line describe and is its length valid?',
      options: [
        { key: 'VALID-GAP', label: 'A valid 100 bp unknown-length scaffold gap (U, default 100 bp) linking contig_1 across a proximity-ligation join (5100 − 5001 + 1 = 100)', color: '#10b981' },
        {
          key: 'OFF-BY-ONE',
          label: 'Invalid — it should be 99 bp because 5100 − 5001 = 99',
          color: '#ef4444',
          whyWrong: 'AGP uses 1-based closed coordinates, so length is end − start + 1 = 100 bp.',
        },
        {
          key: 'CONTIG',
          label: 'A 100 bp reversed DNA contig sequence',
          color: '#f59e0b',
          whyWrong: 'Type U indicates a gap of unknown length (conventionally 100 bp); type N indicates a gap of known/specified length; W indicates a WGS contig.',
        },
      ],
      answerKey: 'VALID-GAP',
      explanation: 'In NCBI AGP v2.1, type U encodes a gap of unknown length (conventionally `gap_length = 100` bp), while type N encodes a gap of known length — both matching the 1-based closed span `5100 − 5001 + 1 = 100`.',
      closingFact: 'Test your own AGP files and SAM flags offline in the new Bioinformatics QC Calculator (#/tools?tool=bioinfo)!',
    });
    c.offerNext('Finish · Open the Bioinformatics QC Calculator →');
  },
};

export const BIOINFO_FUNDAMENTALS_PLAYLISTS: ChapterPlaylist[] = [
  {
    id: 'foundations',
    code: '01',
    title: '01 · Bioinformatics Fundamentals',
    color: '#059669',
    episodeIds: ['sam-flags-mapq', 'hic-pair-filtering', 'seq-tech-depth', 'agp-bed-coordinates'],
  },
];

export const BIOINFO_FUNDAMENTALS_EPISODES: Array<ChapterEpisode<BioinfoActors>> = [ep1, ep2, ep3, ep4];

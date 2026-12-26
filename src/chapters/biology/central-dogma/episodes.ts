import { BASE_COLORS, decodeCodon, type DnaBase, type RnaBase } from './biology';
import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { CellularStage } from './stage';
import type { DnaHelixActor, MrnaStrandActor, RibosomeAndProteinActor } from './molecules';

export interface CentralDogmaActors {
  stage: CellularStage;
  helix: DnaHelixActor;
  mrna: MrnaStrandActor;
  ribo: RibosomeAndProteinActor;
}

function chip(letter: keyof typeof BASE_COLORS): string {
  return `<b style="background:${BASE_COLORS[letter]}">${letter}</b>`;
}

function baseOpts(letters: Array<keyof typeof BASE_COLORS>) {
  return letters.map((b) => ({ key: b, label: b, color: BASE_COLORS[b] }));
}

const ep1: ChapterEpisode<CentralDogmaActors> = {
  id: 'blueprint',
  number: 1,
  playlistId: 'archive',
  playlistTitle: '01 · The Archive',
  title: 'The Master Blueprint',
  subtitle: 'DNA double helix, hydrogen bonds & replication',
  artCode: 'ATCGAC/TAGCTG',
  async run(c) {
    c.mrna.show(false);
    c.ribo.showRibosome(false);
    c.ribo.showProtein(false);
    c.helix.showPolymerase(false);

    const template: DnaBase[] = ['A', 'T', 'C', 'G', 'A', 'C', 'G', 'T'];
    const partners: DnaBase[] = ['T', 'A', 'G', 'C', 'T', 'G', 'C', 'A'];
    c.helix.setSequence(template, partners);
    c.helix.setUnzip(0);
    c.helix.setTwist(0.54, true);
    c.helix.show(true);

    c.shot({
      target: c.V3(-0.7, 0.16, 0),
      dir: c.V3(0.14, 0.14, 0.98),
      pts: [...c.helix.getBounds(), c.V3(-0.2, 0.1, 0)],
      margin: { l: 0.08, r: 0.08, t: 0.14, b: 0.28 },
      pad: 1.12,
    }, 1.4);
    await c.caption('Protected behind the nuclear envelope sits DNA — the cell’s master archive.', 0, 5);
    await c.wait(2.2);

    c.shot({
      target: c.V3(-1.18, 0.18, 0),
      dir: c.V3(0.08, 0.08, 0.99),
      pts: c.helix.getBounds(),
      margin: { l: 0.1, r: 0.1, t: 0.14, b: 0.28 },
      pad: 1.08,
    }, 1.4);
    await c.caption('Two sugar-phosphate backbones zip together via hydrogen bonds: 2 between A–T, and 3 between C–G.', 1, 5);
    await c.wait(2.4);

    await c.experiment({
      title: 'Unzip the Double Helix with Helicase',
      instruction: 'Inspect the tightly zipped helix (DNA polymerase cannot read buried bases), then unwind and separate the strands past 80% to expose the template.',
      requireFailureExploration: true,
      commitLabel: 'Lock Open Replication Fork',
      sliders: [
        {
          id: 'unzip',
          label: 'Helicase Unzipping',
          min: 0,
          max: 100,
          step: 5,
          value: 0,
          unit: '%',
          onChange: (v) => {
            const u = v / 100;
            c.helix.setUnzip(u);
            c.helix.setTwist(0.54 * (1 - u * 0.9), false);
          },
        },
      ],
      evaluate: ({ unzip }) => {
        if (unzip < 40) {
          return {
            status: 'fail',
            zoneId: 'zipped',
            headline: 'Helix Locked Shut — Template Bases Buried',
            detail: 'Hydrogen bonds hold the two strands tightly together inside the helix core; DNA polymerase cannot read the base sequence yet.',
          };
        }
        if (unzip < 80) {
          return {
            status: 'fail',
            zoneId: 'partially-open',
            headline: 'Partially Unwound — Fork Too Narrow',
            detail: 'Keep advancing helicase to break the remaining hydrogen bonds and flatten the helical twist for clean base pairing.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'fork-open',
          headline: 'Replication Fork Open — Template Exposed!',
          detail: 'Hydrogen bonds between base pairs are broken while the strong covalent sugar-phosphate backbones remain completely intact.',
        };
      },
    });

    const turnSeq: DnaBase[] = ['A', 'C', 'T', 'G'];
    const expected: DnaBase[] = ['T', 'G', 'A', 'C'];
    c.helix.setSequence(turnSeq, [null, null, null, null]);
    c.helix.setUnzip(0.85);
    c.helix.setTwist(0.04, false);

    await c.caption('Now pair each exposed DNA nucleotide using the base buttons or your keyboard (A, T, C, G).', 3, 5);

    for (let i = 0; i < turnSeq.length; i++) {
      const b = turnSeq[i];
      const need = expected[i];
      c.hint(`Pair ${chip(b)} → choose ${chip('A')}${chip('T')}${chip('C')}${chip('G')}`);
      await c.waitForKey(
        need,
        baseOpts(['A', 'T', 'C', 'G']),
        'Remember: Adenine pairs with Thymine, Cytosine pairs with Guanine.',
      );
      c.helix.setPartnerAt(i, need);
      await c.wait(0.4);
    }

    c.hint(null);
    c.helix.setUnzip(0);
    c.helix.setTwist(0.54, true);
    c.audio.chime();
    await c.caption('Hydrogen bonds snap shut — one strand can always reconstruct its exact complement.', 4, 5);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A molecular biologist compares two DNA samples of equal length in a thermal cycler: Sample X is 72% G–C base pairs, while Sample Y is 72% A–T base pairs.',
      prompt: 'Which sample requires a HIGHER melting temperature to separate into single strands, and why?',
      options: [
        {
          key: 'GC-HIGH',
          label: 'Sample X (GC-rich), because each C–G pair is joined by 3 hydrogen bonds whereas each A–T pair has only 2',
          color: BASE_COLORS.C,
        },
        {
          key: 'AT-HIGH',
          label: 'Sample Y (AT-rich), because A–T pairs form covalent bonds across the center of the helix',
          color: BASE_COLORS.A,
          whyWrong: 'All base pairs across the helix center are joined by reversible hydrogen bonds, not covalent bonds — and A–T has 2 H-bonds while C–G has 3.',
        },
        {
          key: 'SAME-TM',
          label: 'Both melt at the exact same temperature because every DNA strand has an identical sugar-phosphate backbone',
          color: '#64748b',
          whyWrong: 'Melting separates the two strands by breaking the hydrogen bonds between bases (not the backbone), so base composition strongly controls melting temperature.',
        },
        {
          key: 'NO-MELT',
          label: 'Neither melts with heat — only cutting the covalent backbone separates the two strands',
          color: '#ef4444',
          whyWrong: 'Heating (~95°C) breaks the weaker hydrogen bonds cleanly while leaving both covalent backbones intact — which is how PCR works.',
        },
      ],
      answerKey: 'GC-HIGH',
      explanation: 'Every extra C–G pair adds a third hydrogen bond (plus stronger base-stacking interactions), measurably raising the DNA melting temperature.',
      closingFact: 'Every human cell faithfully duplicates 6 billion base pairs before dividing, with fewer than 1 error per billion bases copied.',
    });

    c.offerNext('Next: Opening the Vault →');
  },
};

const ep2: ChapterEpisode<CentralDogmaActors> = {
  id: 'transcription',
  number: 2,
  playlistId: 'transcript',
  playlistTitle: '02 · The Transcript',
  title: 'Opening the Vault',
  subtitle: 'RNA Polymerase & DNA → mRNA transcription',
  artCode: 'TACG>AUGC',
  async run(c) {
    c.ribo.showRibosome(false);
    c.ribo.showProtein(false);

    const dnaTemplate: DnaBase[] = ['T', 'A', 'C', 'G', 'A', 'T'];
    c.helix.setSequence(dnaTemplate, ['A', 'T', 'G', 'C', 'T', 'A']);
    c.helix.setUnzip(0.82);
    c.helix.setTwist(0.08, false);
    c.helix.showPolymerase(true);
    c.helix.show(true);

    c.mrna.clear();
    c.mrna.show(true);

    c.shot({
      target: c.V3(-0.35, 0.14, 0),
      dir: c.V3(0.06, 0.16, 0.98),
      pts: [...c.helix.getBounds(), ...c.mrna.getBounds()],
      margin: { l: 0.06, r: 0.06, t: 0.14, b: 0.28 },
      pad: 1.06,
    }, 1.4);

    await c.caption('Master DNA stays safely inside the nucleus. RNA Polymerase opens a local transcription bubble.', 0, 5);
    await c.wait(2.3);

    await c.caption('It weaves a portable single-stranded messenger RNA (mRNA) that exits through the nuclear pore.', 1, 5);
    await c.wait(2.3);

    await c.caption('Crucial chemistry shift: RNA swaps Thymine (T) for Uracil (U) whenever pairing opposite DNA Adenine (A).', 2, 5);
    await c.wait(2.2);

    const shortDna: DnaBase[] = ['T', 'A', 'C', 'G'];
    const needRna: RnaBase[] = ['A', 'U', 'G', 'C'];
    await c.caption('Your turn: transcribe DNA template T–A–C–G into the emerging mRNA strand.', 3, 5);

    for (let i = 0; i < shortDna.length; i++) {
      c.hint(`DNA ${chip(shortDna[i])} → build mRNA ${chip('A')}${chip('U')}${chip('C')}${chip('G')}`);
      await c.waitForKey(
        needRna[i],
        baseOpts(['A', 'U', 'C', 'G']),
        shortDna[i] === 'A' ? 'In RNA, DNA Adenine (A) transcribes to Uracil (U)!' : 'Pair T→A, A→U, C→G, G→C.',
      );
      c.mrna.appendBase(needRna[i]);
      await c.wait(0.4);
    }

    c.hint(null);
    c.audio.chime();
    await c.caption('Transcribed! Your mRNA strand A–U–G–C glides out through the nuclear pore into the cytoplasm.', 4, 5);
    await c.wait(2.1);

    await c.experiment({
      title: 'Check RNA Base-Pairing Chemistry',
      instruction: 'Test unzipping a closed promoter (too tight) or mistakenly using DNA Thymine (T), then switch to open bubble + RNA Uracil (U) pairing.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Valid mRNA',
      sliders: [
        {
          id: 'bubble',
          label: 'Transcription Bubble Opening',
          min: 0,
          max: 100,
          step: 5,
          value: 20,
          unit: '%',
          onChange: (v) => c.helix.setUnzip(v / 100),
        },
        {
          id: 'useUracil',
          label: 'Nucleotide Opposite A (0=Thymine T, 1=Uracil U)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: () => {},
        },
      ],
      evaluate: ({ bubble, useUracil }) => {
        if (bubble < 55) {
          return {
            status: 'fail',
            zoneId: 'promoter-closed',
            headline: 'Promoter Closed — Polymerase Blocked',
            detail: 'DNA strands remain tightly zipped, so RNA Polymerase cannot read the template base sequence.',
          };
        }
        if (useUracil < 0.5) {
          return {
            status: 'fail',
            zoneId: 'dna-thymine-error',
            headline: 'Chemistry Error — Thymine Used in RNA',
            detail: 'RNA incorporates Uracil (U), never Thymine (T), opposite DNA Adenine (A).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'mrna-transcribed',
          headline: 'Valid Transcript — 5′-AUGC-3′ Synthesized!',
          detail: 'Open transcription bubble with A→U, T→A, C→G, G→C pairing builds clean export-ready mRNA.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A sequencing lab reads a short stretch of the DNA template strand inside a human gene as 3′-A–A–C–T–G–5′ and needs to predict the complementary mRNA transcript RNA Polymerase will synthesize.',
      prompt: 'What 5′→3′ mRNA sequence will RNA Polymerase build from DNA template 3′-A–A–C–T–G-5′?',
      options: [
        {
          key: 'UUGAC',
          label: '5′-U–U–G–A–C-3′ (pairing A→U, C→G, T→A, G→C)',
          color: BASE_COLORS.U,
          mono: true,
        },
        {
          key: 'TTGAC',
          label: '5′-T–T–G–A–C-3′',
          color: BASE_COLORS.T,
          mono: true,
          whyWrong: 'RNA uses Uracil (U) instead of Thymine (T); T–T–G–A–C would be a complementary DNA strand, not mRNA.',
        },
        {
          key: 'AACUG',
          label: '5′-A–A–C–U–G-3′',
          color: BASE_COLORS.A,
          mono: true,
          whyWrong: 'RNA Polymerase builds the COMPLEMENTARY strand, not a copy of the template strand itself.',
        },
        {
          key: 'CCAGU',
          label: '5′-C–C–A–G–U-3′',
          color: BASE_COLORS.C,
          mono: true,
          whyWrong: 'Remember base-pairing rules: A pairs with U (not C), and C pairs with G (not A).',
        },
      ],
      answerKey: 'UUGAC',
      explanation: 'RNA Polymerase reads the template antiparallel and pairs A→U, T→A, C→G, and G→C, turning 3′-A–A–C–T–G-5′ into 5′-U–U–G–A–C-3′.',
      closingFact: 'RNA Polymerase synthesizes roughly 40 to 80 nucleotides per second while leaving the original DNA archive completely unharmed.',
    });

    c.offerNext('Next: Cutting the Tape →');
  },
};

const ep3: ChapterEpisode<CentralDogmaActors> = {
  id: 'splicing',
  number: 3,
  playlistId: 'transcript',
  playlistTitle: '02 · The Transcript',
  title: 'Cutting the Tape',
  subtitle: 'Spliceosome excision of introns & exon joining',
  artCode: 'AUG|cca|GAU',
  async run(c) {
    c.helix.show(false);
    c.ribo.showRibosome(false);
    c.ribo.showProtein(false);

    const preMrna: RnaBase[] = ['A', 'U', 'G', 'C', 'C', 'A', 'G', 'A', 'U', 'U', 'G', 'U'];
    c.mrna.setSequence(preMrna, [3, 4, 5]);
    c.mrna.show(true);

    c.shot({
      target: c.V3(0.18, 0.14, 0),
      dir: c.V3(0, 0.18, 0.98),
      pts: c.mrna.getBounds(),
      margin: { l: 0.08, r: 0.08, t: 0.14, b: 0.28 },
      pad: 1.08,
    }, 1.35);

    await c.caption('Fresh eukaryotic pre-mRNA is a rough draft interrupted by non-coding spacer segments.', 0, 5);
    await c.wait(2.2);

    await c.caption('Coding sequences are exons. The crimson intervening region is an intron that must be snipped out.', 1, 5);
    await c.wait(2.2);

    await c.caption('Before export, the spliceosome excises every intron as a lariat loop and welds the flanking exons seamlessly.', 2, 5);
    await c.wait(2.1);

    await c.caption('Your turn: activate the spliceosome to excise the crimson intron.', 3, 5);
    c.hint('Excise the crimson intron and join the flanking exons');
    await c.choose([{ key: 'S', label: 'Splice Intron Lariat', color: '#dc2626' }]);
    c.hint(null);

    c.audio.snip();
    c.mrna.spliceIntrons();
    await c.wait(1.4);
    c.audio.chime();

    await c.caption('Seamless ligation! Only the expressed exons remain in the mature mRNA headed to the ribosome.', 4, 5);
    await c.wait(2.1);

    await c.experiment({
      title: 'Tune Spliceosome Excision',
      instruction: 'Compare intron retention (too little cutting) and exon skipping (over-cutting) before dialing in clean intron-only excision.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Mature mRNA',
      sliders: [
        {
          id: 'excision',
          label: 'Spliceosome Cut Target (0=Retain Intron, 1=Excise Intron Only, 2=Skip Exon)',
          min: 0,
          max: 2,
          step: 1,
          value: 0,
          onChange: (v) => {
            if (v >= 1) c.mrna.spliceIntrons();
          },
        },
      ],
      evaluate: ({ excision }) => {
        if (excision < 0.5) {
          return {
            status: 'fail',
            zoneId: 'intron-retained',
            headline: 'Intron Retained — Garbled Reading Frame',
            detail: 'Leaving non-coding intron bases inside the transcript inserts junk amino acids or premature STOP codons.',
          };
        }
        if (excision > 1.5) {
          return {
            status: 'fail',
            zoneId: 'exon-skipped',
            headline: 'Exon Deleted — Truncated Protein',
            detail: 'Over-splicing removes coding exon sequence, losing essential protein domains.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'clean-splice',
          headline: 'Clean Lariat Excision — Exons Joined!',
          detail: 'All intervening intron bases are removed as a lariat loop and flanking coding exons are welded seamlessly.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Humans have only ~20,000 protein-coding genes — roughly the same count as a tiny microscopic roundworm — yet human cells manufacture over 100,000 distinct proteins across brain, muscle, and immune tissues.',
      prompt: 'How does pre-mRNA splicing allow a single gene to produce different specialized proteins in different organs?',
      options: [
        {
          key: 'ALT-SPLICE',
          label: 'Alternative splicing removes introns and selectively combines different subsets of exons from the same pre-mRNA depending on cell type',
          color: BASE_COLORS.C,
        },
        {
          key: 'KEEP-INTRON',
          label: 'Human cells delete all exons and translate only the crimson introns into brain proteins',
          color: '#dc2626',
          whyWrong: 'Exons are the expressed coding segments kept in mature mRNA, whereas introns are the non-coding spacers excised out.',
        },
        {
          key: 'DNA-CHOP',
          label: 'The spliceosome permanently cuts and rearranges chromosomal DNA inside every cell each morning',
          color: '#64748b',
          whyWrong: 'Splicing edits temporary pre-mRNA copies only — the nuclear DNA gene stays intact.',
        },
        {
          key: 'RANDOM-RIBO',
          label: 'Ribosomes randomly swap amino acids while reading identical mRNA transcripts',
          color: '#f59e0b',
          whyWrong: 'Ribosomes decode each codon deterministically; protein diversity comes from regulated alternative splicing (and post-translational modifications).',
        },
      ],
      answerKey: 'ALT-SPLICE',
      explanation: 'By shuffling which exons are stitched together during splicing, one gene acts like modular footage that editors cut into tissue-specific isoforms.',
      closingFact: 'Over 95% of multi-exon human genes undergo alternative splicing — and splice-site mutations cause roughly 15% of inherited genetic diseases.',
    });

    c.offerNext('Next: Reading in Threes →');
  },
};

const ep4: ChapterEpisode<CentralDogmaActors> = {
  id: 'codons',
  number: 4,
  playlistId: 'code',
  playlistTitle: '03 · Code & Factory',
  title: 'Reading in Threes',
  subtitle: 'The triplet genetic code & AUG start codon',
  artCode: 'AUG|GAU|UGU|UAA',
  async run(c) {
    c.helix.show(false);
    c.ribo.showRibosome(false);
    c.ribo.showProtein(false);

    const mature: RnaBase[] = ['A', 'U', 'G', 'G', 'A', 'U', 'U', 'G', 'U', 'U', 'A', 'A'];
    c.mrna.setSequence(mature);
    c.mrna.show(true);

    c.shot({
      target: c.V3(0.18, 0.14, 0),
      dir: c.V3(0, 0.15, 0.99),
      pts: c.mrna.getBounds(),
      margin: { l: 0.08, r: 0.08, t: 0.14, b: 0.28 },
      pad: 1.08,
    }, 1.35);

    await c.caption('Only 4 RNA letters must encode 20 different amino acids — plus STOP signals.', 0, 5);
    await c.wait(2.2);

    c.mrna.highlightCodon(0);
    c.audio.keyStrike('A');
    await c.caption('Pairs of 2 give only 4² = 16 combinations (too few!), so life reads non-overlapping triplets called codons.', 1, 5);
    await c.wait(1.8);

    c.mrna.highlightCodon(1);
    c.audio.keyStrike('G');
    await c.wait(0.85);
    c.mrna.highlightCodon(2);
    c.audio.keyStrike('C');
    await c.wait(0.85);
    c.mrna.highlightCodon(3);
    c.audio.keyStrike('U');
    await c.caption('4³ = 64 triplets: plenty for all 20 amino acids (with built-in redundancy) plus 3 STOP codons.', 2, 5);
    await c.wait(2.2);

    c.mrna.highlightCodon(null);
    await c.caption('Your turn: identify the universal START codon that locks in the ribosome’s reading frame.', 3, 5);
    c.hint('Select the universal START codon');

    let ok = false;
    while (!ok) {
      const pick = await c.choose([
        { key: 'AUG', label: 'AUG', color: BASE_COLORS.A, mono: true },
        { key: 'GAU', label: 'GAU', color: BASE_COLORS.G, mono: true },
        { key: 'UGU', label: 'UGU', color: BASE_COLORS.C, mono: true },
        { key: 'UAA', label: 'UAA', color: '#dc2626', mono: true },
      ]);
      if (pick === 'AUG') {
        ok = true;
        c.mrna.highlightCodon(0);
        c.audio.chime();
      } else {
        c.audio.wrong();
        await c.caption(
          pick === 'UAA' ? 'UAA is a STOP codon — try again for the START codon.' : 'That codes an interior amino acid. Look for AUG!',
          3,
          5,
        );
      }
    }

    c.hint(null);
    await c.caption('Locked in! AUG starts translation with Methionine and defines every downstream triplet boundary.', 4, 5);
    await c.wait(2.0);

    await c.experiment({
      title: 'Shift the Triplet Reading Frame',
      instruction: 'Slide the ribosome reading-frame offset by +1 or +2 bases to watch every downstream codon scramble, then align frame 0 on AUG.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Reading Frame',
      sliders: [
        {
          id: 'frameShift',
          label: 'Reading-Frame Offset',
          min: 0,
          max: 2,
          step: 1,
          value: 1,
          unit: ' nt',
          onChange: (v) => c.mrna.highlightCodon(v === 0 ? 0 : 1),
        },
      ],
      evaluate: ({ frameShift }) => {
        if (frameShift > 0) {
          return {
            status: 'fail',
            zoneId: 'frameshift-mutation',
            headline: `Frameshift (+${frameShift} nt) — Every Codon Scrambled`,
            detail: 'Because RNA is read in non-overlapping triplets, shifting by 1 or 2 nucleotides alters every downstream amino acid.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'in-frame-aug',
          headline: 'In-Frame (+0 nt) — Locked on AUG!',
          detail: 'Zero offset keeps AUG|GAU|UGU|UAA grouped into the intended triplets for accurate protein synthesis.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'During DNA replication, a mutation accidentally deletes a SINGLE nucleotide right after the AUG start codon of a 300-amino-acid enzyme, whereas a second mutation deletes THREE consecutive nucleotides in the same spot.',
      prompt: 'Why is deleting 1 nucleotide almost always catastrophic, whereas deleting 3 nucleotides often leaves most of the protein readable?',
      options: [
        {
          key: 'FRAMESHIFT',
          label: 'Deleting 1 base causes a frameshift that scrambles every downstream 3-letter codon (often hitting an early STOP), while deleting 3 removes just 1 amino acid and preserves the reading frame',
          color: BASE_COLORS.A,
        },
        {
          key: 'THREE-WORSE',
          label: 'Deleting 3 bases is always 3× worse because codons are read one single nucleotide at a time',
          color: '#64748b',
          whyWrong: 'Codons are 3 nucleotides long; removing an exact multiple of 3 keeps every subsequent triplet aligned.',
        },
        {
          key: 'SKIP-STOP',
          label: 'Deleting 1 base makes the ribosome skip over the AUG start codon and start at the end',
          color: '#ef4444',
          whyWrong: 'Translation still initiates at AUG; the catastrophe occurs downstream where every triplet grouping shifts by 1 letter.',
        },
        {
          key: 'REPAIR-1',
          label: 'The ribosome automatically inserts a spare Uracil whenever a single base is missing',
          color: '#f59e0b',
          whyWrong: 'Ribosomes have no memory of the intended sequence — they strictly step 3 nucleotides at a time down whatever mRNA arrives.',
        },
      ],
      answerKey: 'FRAMESHIFT',
      explanation: 'Just like removing one letter from “THE BIG CAT ATE” turns it into “THE IGC ATA TE…”, a 1-base indel shifts the triplet reading frame for the entire rest of the gene.',
      closingFact: 'This exact frameshift principle is why CRISPR NHEJ indels (usually +1 or −2 bp) reliably knock out target genes.',
    });

    c.offerNext('Next: The Ribosome Factory →');
  },
};

const ep5: ChapterEpisode<CentralDogmaActors> = {
  id: 'translation',
  number: 5,
  playlistId: 'code',
  playlistTitle: '03 · Code & Factory',
  title: 'The Ribosome Factory',
  subtitle: '60S/40S Ribosome, tRNA anticodons & polypeptide growth',
  artCode: "5'-AUG|GAU|UGU/3'-UAC|CUA|ACA",
  async run(c) {
    c.helix.show(false);

    const codons = ['AUG', 'GAU', 'UGU', 'UAA'];
    c.mrna.setSequence(codons.join('').split('') as RnaBase[]);
    c.mrna.show(true);

    c.ribo.clearProtein();
    c.ribo.showRibosome(true);
    c.ribo.showProtein(true);
    c.ribo.setRibosomeX(-0.62);

    c.shot({
      target: c.V3(0.25, 0.36, 0),
      dir: c.V3(0.05, 0.14, 0.99),
      pts: [...c.mrna.getBounds(), ...c.ribo.getBounds()],
      margin: { l: 0.08, r: 0.08, t: 0.14, b: 0.28 },
      pad: 1.1,
    }, 1.4);

    await c.caption('In the cytoplasm, the large 60S and small 40S ribosome subunits clamp onto the mature mRNA.', 0, 5);
    await c.wait(2.3);

    await c.caption('Adapter tRNA molecules drift in, matching each 3-letter codon with its complementary anticodon.', 1, 5);
    await c.wait(2.3);

    await c.caption('Each verified tRNA links its amino acid onto the growing polypeptide chain.', 2, 5);
    await c.wait(2.1);

    const steps = [
      { idx: 0, codon: 'AUG', anti: 'UAC', x: -0.62, decoys: ['UAG', 'GUA'] },
      { idx: 1, codon: 'GAU', anti: 'CUA', x: -0.06, decoys: ['GCA', 'AUG'] },
      { idx: 2, codon: 'UGU', anti: 'ACA', x: 0.48, decoys: ['UGU', 'CCA'] },
    ];

    await c.caption('Your turn: dock the antiparallel 3′→5′ tRNA anticodon matching each 5′→3′ mRNA codon.', 3, 5);

    for (const s of steps) {
      c.mrna.highlightCodon(s.idx);
      c.ribo.setRibosomeX(s.x);
      const info = decodeCodon(s.codon);
      c.hint(`mRNA 5′-${s.codon}-3′ → match tRNA 3′-anticodon-5′ (A↔U, C↔G)`);

      let done = false;
      while (!done) {
        const pick = await c.choose([
          { key: s.anti, label: `3′-${s.anti}-5′ · ${info.short}`, color: info.color, mono: true },
          { key: s.decoys[0], label: `3′-${s.decoys[0]}-5′`, color: '#64748b', mono: true },
          { key: s.decoys[1], label: `3′-${s.decoys[1]}-5′`, color: '#475569', mono: true },
        ]);
        if (pick === s.anti) {
          done = true;
          c.audio.keyStrike('C');
          c.ribo.addAminoAcid(info.color, true);
          await c.wait(0.9);
        } else {
          c.audio.wrong();
          await c.caption(`Mismatch! Pair mRNA 5′-${s.codon}-3′ antiparallel using A↔U and C↔G.`, 3, 5);
        }
      }
    }

    c.hint(null);
    c.mrna.highlightCodon(3);
    c.ribo.setRibosomeX(1.0);
    c.audio.chime();
    await c.caption('UAA signals STOP! A release factor enters instead of a tRNA, freeing the finished polypeptide.', 4, 5);
    await c.wait(2.1);

    await c.experiment({
      title: 'Verify tRNA Anticodon Docking',
      instruction: 'Misalign the codon–anticodon match count to watch translation stall, then match all 3 complementary base pairs (A↔U, C↔G) antiparallel.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Peptide Bond',
      sliders: [
        {
          id: 'matchedPairs',
          label: 'Matched Codon–Anticodon Base Pairs',
          min: 0,
          max: 3,
          step: 1,
          value: 1,
          unit: '/3',
          onChange: (v) => c.ribo.setRibosomeX(-0.62 + v * 0.36),
        },
      ],
      evaluate: ({ matchedPairs }) => {
        if (matchedPairs < 3) {
          return {
            status: 'fail',
            zoneId: 'trna-mismatch',
            headline: `Mismatch (${matchedPairs}/3 Pairs) — tRNA Rejected`,
            detail: 'Weak hydrogen bonding fails ribosomal proofreading, preventing incorrect amino acids from entering the chain.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'trna-locked',
          headline: 'Exact 3/3 Antiparallel Match — Bond Formed!',
          detail: 'All three codon–anticodon Watson–Crick pairs click in, catalyzing peptide bond formation and advancing the ribosome.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'In a classic 1962 biochemistry experiment (Chapeville & Lipmann), researchers chemically converted cysteine already attached to a cysteine-tRNA into alanine without altering its anticodon.',
      prompt: 'When a ribosome encounters the cysteine codon UGU on an mRNA strand, which amino acid gets inserted into the growing protein?',
      options: [
        {
          key: 'ALA',
          label: 'Alanine — because the ribosome verifies codon–anticodon pairing on the tRNA adapter, not the amino acid attached to its tail',
          color: BASE_COLORS.C,
        },
        {
          key: 'CYS',
          label: 'Cysteine — because the mRNA codon UGU directly grabs free cysteine out of the cytoplasm without tRNA',
          color: '#64748b',
          whyWrong: 'Amino acids cannot recognize mRNA codons directly; tRNA is the essential physical translator bridging codons to amino acids.',
        },
        {
          key: 'STOP',
          label: 'Translation halts immediately because the ribosome rejects any amino acid that doesn’t chemically touch the codon',
          color: '#ef4444',
          whyWrong: 'Chapeville & Lipmann’s famous 1962 experiment proved the ribosome only inspects the tRNA anticodon–codon fit — once charged, the wrong amino acid gets incorporated!',
        },
        {
          key: 'DNA-HEL',
          label: 'DNA helicase steps in to swap Alanine back into Cysteine inside the ribosome',
          color: '#f59e0b',
          whyWrong: 'DNA helicase unwinds DNA in the nucleus; aminoacyl-tRNA synthetases are the enzymes responsible for charging each tRNA accurately beforehand.',
        },
      ],
      answerKey: 'ALA',
      explanation: 'Translation accuracy is a two-step handshake: first, aminoacyl-tRNA synthetases load the right amino acid onto each tRNA; second, the ribosome checks the tRNA’s anticodon against the mRNA codon.',
      closingFact: 'A single mammalian cell operates up to 10 million ribosomes translating simultaneously — and many antibiotics work by jamming bacterial 70S ribosomes without touching human 80S ones.',
    });

    c.offerNext('Next: Shape Is the Job →');
  },
};

const ep6: ChapterEpisode<CentralDogmaActors> = {
  id: 'folding',
  number: 6,
  playlistId: 'shape',
  playlistTitle: '04 · Shape & Typos',
  title: 'Shape Is the Job',
  subtitle: '3D protein folding, active sites & point mutations',
  artCode: 'GAG>GUG',
  async run(c) {
    c.helix.show(false);
    c.ribo.showRibosome(true);
    c.ribo.setRibosomeX(0.55);

    const healthy: RnaBase[] = ['A', 'U', 'G', 'G', 'A', 'G', 'U', 'G', 'U', 'C', 'C', 'A'];
    c.mrna.setSequence(healthy);
    c.mrna.show(true);

    c.ribo.clearProtein();
    c.ribo.showProtein(true);
    const palette = ['#f59e0b', '#6366f1', '#10b981', '#ec4899', '#06b6d4', '#f43f5e', '#8b5cf6', '#14b8a6'];
    for (const col of palette) c.ribo.addAminoAcid(col, false);
    c.ribo.setProteinState('linear', false);

    c.shot({
      target: c.V3(0.55, 0.72, 0),
      dir: c.V3(-0.04, 0.08, 0.995),
      pts: c.ribo.getBounds(),
      margin: { l: 0.1, r: 0.1, t: 0.14, b: 0.28 },
      pad: 1.12,
    }, 1.45);

    await c.caption('A freshly translated linear chain of amino acids has zero biological function until it folds in 3D.', 0, 5);
    await c.wait(2.2);

    await c.experiment({
      title: 'Diagnose Folding & a Single-Letter Point Mutation',
      instruction: 'Compare State 0 (unfolded chain) and State 1 (point mutation GAG → GUG: Glu → Val misfold), then restore State 2 (native functional fold) to rescue the binding pocket.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Functional 3D Fold',
      sliders: [
        {
          id: 'foldState',
          label: 'Protein State (0=Linear, 1=Mutant, 2=Native)',
          min: 0,
          max: 2,
          step: 1,
          value: 0,
          onChange: () => {},
        },
      ],
      evaluate: ({ foldState }) => {
        if (foldState === 0) {
          c.mrna.setSequence(healthy);
          c.ribo.setProteinState('linear', true);
          return {
            status: 'fail',
            zoneId: 'unfolded',
            headline: 'Unfolded Linear Ribbon — No Active Pocket',
            detail: 'Without 3D folding driven by hydrophobic collapse and hydrogen bonds, catalytic side chains are scattered apart and cannot bind any target.',
          };
        }
        if (foldState === 1) {
          c.mrna.setSequence(healthy);
          c.mrna.mutateBase(4, 'U');
          c.ribo.setProteinState('misfolded', true);
          return {
            status: 'fail',
            zoneId: 'misfolded',
            headline: 'Point Mutation (GAG → GUG · Glu → Val) — Pocket Collapsed!',
            detail: 'Swapping one hydrophilic Glutamate for hydrophobic Valine warps the 3D fold, collapsing the active site and rejecting the substrate.',
          };
        }
        c.mrna.setSequence(healthy);
        c.ribo.setProteinState('folded', true);
        return {
          status: 'pass',
          zoneId: 'native-folded',
          headline: 'Native 3D Structure Restored — Substrate Docked!',
          detail: 'Correct amino acid sequence folds in milliseconds into a precise binding cleft where shape directly creates biological function.',
        };
      },
    });

    await c.caption('Shape is function! One single nucleotide typo in DNA propagates through mRNA into a distorted 3D protein.', 4, 5);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'In sickle-cell disease, a single A→T DNA mutation changes codon 6 of mature β-globin (HGVS codon 7, p.Glu7Val) from GAG (charged Glutamate) to GUG (hydrophobic Valine). Under low oxygen, mutant hemoglobin molecules stick together into stiff fibers that deform red blood cells.',
      prompt: 'How does the Central Dogma explain why ONE swapped DNA letter alters red blood cell shape?',
      options: [
        {
          key: 'FLOW',
          label: 'DNA → mRNA → Protein: the single base change alters one codon, replacing a polar amino acid with a sticky hydrophobic patch that reshapes 3D protein assembly',
          color: BASE_COLORS.C,
        },
        {
          key: 'REVERSE',
          label: 'Protein → RNA → DNA: sickled red blood cells rewrite the patient’s DNA when oxygen drops',
          color: BASE_COLORS.G,
          whyWrong: 'Genetic information flows from DNA → RNA → Protein; misshapen proteins cannot rewrite nuclear genes.',
        },
        {
          key: 'NO-TRANS',
          label: 'The GUG codon stops RNA Polymerase completely so zero hemoglobin is ever made',
          color: '#64748b',
          whyWrong: 'GUG is a valid Valine codon, not a STOP signal — full-length hemoglobin is still made, just with one sticky surface amino acid.',
        },
        {
          key: 'SILENT',
          label: 'A single-letter DNA change is always harmless because proteins fold into the same shape regardless of sequence',
          color: '#ef4444',
          whyWrong: 'While some substitutions are silent or conservative, swapping a charged surface residue (Glu) for a hydrophobic one (Val) can dramatically alter 3D folding and protein–protein interactions.',
        },
      ],
      answerKey: 'FLOW',
      explanation: 'Sequence determines 3D structure, and 3D structure determines function — the entire Central Dogma connects a 1-letter DNA edit directly to organism-level physiology.',
      closingFact: 'You just completed Biology Tier 1: From DNA to Protein! Explore CRISPR-Cas9 next to see how scientists treat this exact sickle-cell mutation.',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-fold',
          label: 'Protein State (0=Linear, 1=Mutant, 2=Native)',
          min: 0,
          max: 2,
          step: 1,
          value: 2,
          onChange: (v) => {
            c.mrna.setSequence(healthy);
            if (v === 0) c.ribo.setProteinState('linear', true);
            else if (v === 1) {
              c.mrna.mutateBase(4, 'U');
              c.ribo.setProteinState('misfolded', true);
            } else {
              c.ribo.setProteinState('folded', true);
            }
          },
        },
      ],
      'Free Explore — Toggle native vs. mutant 3D protein fold',
    );
    c.offerNext('Restart from Episode 1 ↺');
  },
};

export const CENTRAL_DOGMA_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'archive', code: 'Playlist 01', title: 'The Archive', color: '#6366f1', episodeIds: ['blueprint'] },
  { id: 'transcript', code: 'Playlist 02', title: 'The Transcript', color: '#14b8a6', episodeIds: ['transcription', 'splicing'] },
  { id: 'code', code: 'Playlist 03', title: 'Code & Factory', color: '#f59e0b', episodeIds: ['codons', 'translation'] },
  { id: 'shape', code: 'Playlist 04', title: 'Shape & Typos', color: '#ef4444', episodeIds: ['folding'] },
];

export const CENTRAL_DOGMA_EPISODES: Array<ChapterEpisode<CentralDogmaActors>> = [ep1, ep2, ep3, ep4, ep5, ep6];

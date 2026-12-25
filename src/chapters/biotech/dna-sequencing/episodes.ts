import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { DnaSequencingStage } from './stage';

export interface SequencingActors {
  stage: DnaSequencingStage;
}

const ep1: ChapterEpisode<SequencingActors> = {
  id: 'gel-sieving',
  number: 1,
  playlistId: 'gel',
  playlistTitle: '01 · Gel Electrophoresis',
  title: 'Agarose Gel Sieving',
  subtitle: 'Pull negatively charged DNA through a molecular obstacle course by size',
  artCode: '(−) → DNA → (+)',
  async run(c) {
    c.stage.setMode('gel');
    c.stage.setVoltage(20);
    c.stage.setRunProgress(0.2);

    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'cath', text: 'Cathode (−) · Wells', pos: c.V3(0, 0.88, 0), color: '#64748b' },
      { id: 'anod', text: 'Anode (+) · Target Pull', pos: c.V3(0, -0.82, 0), color: '#ef4444' },
    ]);

    await c.caption('After running PCR or cutting DNA with enzymes, all fragments look like one clear drop of water. How do we separate them?', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Because every DNA sugar-phosphate backbone carries a negative (−) charge, which electrode do fragments sprint toward — and which size moves faster?',
      [
        { key: 'POS-SMALL', label: 'Toward the positive (+) anode, with SMALLER fragments weaving through gel pores faster', color: '#10b981' },
        { key: 'NEG-BIG', label: 'Toward the negative (−) cathode, with larger heavy fragments pushing ahead', color: '#64748b' },
      ],
      'POS-SMALL',
      'Spot on! Opposite charges pull DNA toward (+), and the agarose mesh slows down bulky long strands. Tune the gel run below!',
      'Remember DNA carries a negatively charged phosphodiester backbone (−PO₂⁻−) so it runs toward (+), and small fragments slip through agarose pores much faster than huge ones.',
    );

    await c.experiment({
      title: 'Optimize Voltage & Run Time on the Agarose Gel',
      instruction: 'Test a failure state first (too-high >160 V Joule heat smearing, or running bands off the bottom of the gel), then dial into crisp separation (85–135 V, 55%–82% run).',
      requireFailureExploration: true,
      commitLabel: 'Photograph UV Gel',
      sliders: [
        {
          id: 'voltage',
          label: 'Voltage (V)',
          min: 10,
          max: 200,
          step: 5,
          value: 20,
          unit: ' V',
          onChange: (v) => c.stage.setVoltage(v),
        },
        {
          id: 'run',
          label: 'Run Time',
          min: 10,
          max: 100,
          step: 5,
          value: 20,
          unit: '%',
          onChange: (v) => c.stage.setRunProgress(v / 100),
        },
      ],
      evaluate: ({ voltage, run }) => {
        if (voltage > 155) {
          return {
            status: 'fail',
            zoneId: 'joule-smear',
            headline: `Overheated Gel (${voltage} V) — Joule Heat Smearing!`,
            detail: 'Excess current boils the buffer and melts the agarose matrix, turning sharp DNA bands into unreadable blurry smears.',
          };
        }
        if (voltage < 75 || run < 50) {
          return {
            status: 'fail',
            zoneId: 'unseparated',
            headline: 'Insufficient Migration — Bands Clumped Near Wells',
            detail: 'DNA fragments haven’t traveled far enough through the agarose sieve to resolve closely spaced sizes.',
          };
        }
        if (c.stage.getMigrationForBp(100) > 1.04) {
          return {
            status: 'fail',
            zoneId: 'ran-off',
            headline: 'Ran Off the Gel — 100 bp Band Lost in Buffer!',
            detail: 'You ran the gel too long or too fast! The smallest 100 bp fragments exited past the (+) anode into the liquid tank.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'crisp-gel',
          headline: `Crisp Size Separation (${voltage} V · ${run}% Run)!`,
          detail: 'All five ladder bands (3000 → 100 bp) and every unknown sample band are razor-sharp and cleanly resolved inside the gel.',
        };
      },
    });

    await c.caption('Razor sharp! Remember the classic lab mantra: “Run to Red” — negatively charged DNA always runs toward the red (+) anode.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A student loads a PCR sample into an agarose gel, accidentally plugs the power leads in BACKWARDS (putting the positive red electrode right behind the wells), and turns on 110 V for 40 minutes.',
      prompt: 'What will the student see when they place the gel under UV light?',
      options: [
        {
          key: 'EMPTY',
          label: 'An empty gel — the negatively charged DNA ran backwards straight out of the top wells into the buffer tank',
          color: '#ef4444',
        },
        {
          key: 'REVERSED-SIZE',
          label: 'Normal bands inside the gel, except large 3,000 bp fragments now move faster than 100 bp fragments',
          color: '#64748b',
          whyWrong: 'Reversing polarity reverses the DIRECTION of migration (out the top of the wells), not the physical sieving order of agarose pores.',
        },
        {
          key: 'STAYS-STILL',
          label: 'DNA ignores electric polarity and still migrates forward down the gel anyway',
          color: '#0ea5e9',
          whyWrong: 'Electrophoresis is driven purely by electrostatic force F = qE; flipping E reverses the force on negative DNA.',
        },
        {
          key: 'MELTS-DNA',
          label: 'Reversing voltage breaks covalent bonds and turns DNA into RNA',
          color: '#f59e0b',
          whyWrong: '110 V DC electric fields do not chemically alter DNA backbones or convert deoxyribose into ribose.',
        },
      ],
      answerKey: 'EMPTY',
      explanation: 'Because the wells sit right next to the top edge of the gel, reversing the leads pulls DNA backward out of the wells into the buffer within minutes!',
      closingFact: 'Biologists add visible tracking dyes (like bromophenol blue) to every sample specifically to confirm DNA is running in the right direction before it vanishes.',
    });
    c.offerNext('Next: DNA Ladder & Band Sizing →');
  },
};

const ep2: ChapterEpisode<SequencingActors> = {
  id: 'band-sizing',
  number: 2,
  playlistId: 'gel',
  playlistTitle: '01 · Gel Electrophoresis',
  title: 'DNA Ladder & Log Sizing',
  subtitle: 'Read unknown fragment lengths using a logarithmic molecular-weight ruler',
  artCode: 'd ∝ −log₁₀(bp)',
  async run(c) {
    c.stage.setMode('gel');
    c.stage.setVoltage(110);
    c.stage.setRunProgress(0.72);

    const drawLogPlot = (guessBp: number) => {
      const ladder = [100, 300, 750, 1500, 3000];
      const pts: Array<[number, number]> = ladder.map((bp) => [Math.round(c.stage.getMigrationForBp(bp) * 100), Math.log10(bp)]);
      const targetMig = Math.round(c.stage.getMigrationForBp(750) * 100);
      c.showGraph({
        title: 'Log₁₀(bp) vs. Migration',
        xLabel: 'Distance (%)',
        yLabel: 'log₁₀(bp)',
        xRange: [10, 80],
        yRange: [1.8, 3.7],
        series: [{ points: pts, color: '#38bdf8', width: 2.5 }],
        marker: { x: targetMig, y: Math.log10(guessBp), label: `${guessBp} bp`, color: '#f59e0b' },
      });
    };

    drawLogPlot(2000);
    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'l1', text: 'Ladder (3k–100 bp)', pos: c.V3(-0.78, 0.78, 0), color: '#38bdf8' },
      { id: 'l2', text: 'Sample B (Amber)', pos: c.V3(0.26, 0.78, 0), color: '#f59e0b' },
    ]);

    await c.caption('Notice that DNA bands aren’t spaced linearly! Migration distance scales linearly with log₁₀(base pairs).', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Calibrate Unknown Sample B Against the Ladder',
      instruction: 'Compare Sample B’s amber band position horizontally against the blue DNA ladder (3000, 1500, 750, 300, 100 bp) and slide your size estimate onto the calibration line.',
      requireFailureExploration: true,
      commitLabel: 'Confirm Sample B Size',
      sliders: [
        {
          id: 'size',
          label: 'Estimated Size of Sample B',
          min: 100,
          max: 3000,
          step: 50,
          value: 2000,
          unit: ' bp',
          onChange: (v) => drawLogPlot(v),
        },
      ],
      evaluate: ({ size }) => {
        if (size > 900) {
          return {
            status: 'fail',
            zoneId: 'too-big',
            headline: `Overestimate (${size} bp) — Above the Calibration Line`,
            detail: 'A fragment that large would lag higher up near the 1500–3000 bp ladder bands. Sample B migrated further down!',
          };
        }
        if (size < 600) {
          return {
            status: 'fail',
            zoneId: 'too-small',
            headline: `Underestimate (${size} bp) — Below the Calibration Line`,
            detail: 'A fragment that short would sprint further down near the 100–300 bp bands. Align horizontally with the middle ladder rung!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'matched-750',
          headline: `Exact Match (~${size} bp · Expected 750 bp)!`,
          detail: 'Sample B aligns directly with the 750 bp ladder marker right on the log₁₀(bp) standard curve — confirming our PCR amplified the right target length.',
        };
      },
    });

    await c.caption('Verified! Gel sizing confirms fragment length — next, how do we read the actual A, T, C, G letters inside that 750 bp band?', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A geneticist cuts a circular 4,000 bp bacterial plasmid with a restriction enzyme that recognizes ONE site in normal plasmids, or TWO sites if a patient’s mutation created a second cut site.',
      prompt: 'How does the agarose gel distinguish the mutated plasmid (2 cut sites) from the normal plasmid (1 cut site)?',
      options: [
        {
          key: 'TWO-BANDS',
          label: 'The normal plasmid linearizes into 1 band (4,000 bp), whereas the mutated plasmid splits into 2 smaller faster-moving bands whose sizes sum to 4,000 bp',
          color: '#38bdf8',
        },
        {
          key: 'NO-BANDS',
          label: 'Cutting a circular plasmid twice vaporizes the DNA so zero bands appear on the gel',
          color: '#64748b',
          whyWrong: 'Restriction enzymes cleave specific phosphodiester bonds cleanly, leaving two intact dsDNA pieces that fluoresce brightly.',
        },
        {
          key: 'HEAVIER',
          label: 'The mutated plasmid produces a single 8,000 bp band because two cuts double the DNA mass',
          color: '#f59e0b',
          whyWrong: 'Cutting splits the original 4,000 bp circle into two pieces whose lengths add back up to 4,000 bp.',
        },
        {
          key: 'READ-BASES',
          label: 'An agarose gel directly prints every A, T, C, G letter across all 4,000 bases',
          color: '#ef4444',
          whyWrong: 'Standard agarose gels resolve fragment LENGTH (to ~10–50 bp), not individual nucleotide sequence letters — that requires Sanger or NGS sequencing.',
        },
      ],
      answerKey: 'TWO-BANDS',
      explanation: 'Restriction Fragment Length Polymorphism (RFLP) turns invisible single-base mutations into unmistakable multi-band fingerprints on a gel.',
      closingFact: 'Forensic DNA profiling (STR analysis) uses this exact size-separation principle on capillary gels to distinguish individuals with 1-in-a-trillion precision.',
    });
    c.offerNext('Next: Sanger Chain Termination →');
  },
};

const ep3: ChapterEpisode<SequencingActors> = {
  id: 'sanger-ddntp',
  number: 3,
  playlistId: 'sequencing',
  playlistTitle: '02 · Reading Every Letter',
  title: 'Sanger Chain Termination',
  subtitle: 'Fluorescent ddNTPs halt copying at every single base to spell out DNA',
  artCode: '3′-H (ddNTP) 🛑',
  async run(c) {
    c.stage.setMode('sanger');
    c.hideGraph();
    c.stage.setDdntpRatio(0.02);

    c.shot({ target: c.V3(0.06, 0.08, 0), dir: c.V3(0.04, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'laser', text: 'Laser Color Detector', pos: c.V3(0.95, 0.62, 0), color: '#38bdf8' },
      { id: 'dd', text: 'A=Green · T=Red · C=Blue · G=Amber', pos: c.V3(-0.35, -0.45, 0), color: '#f59e0b' },
    ]);

    await c.caption('Fred Sanger won his second Nobel Prize with a genius chemical trick: spike normal DNA copying with fluorescent chain-terminators (ddNTPs).', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Tune the ddNTP : dNTP Terminator Ratio',
      instruction: 'Test 0% ddNTP (no chain stops — unreadable full-length strand) and 85% ddNTP (everything stops at base 1–2), then find the Goldilocks 15%–45% ratio (scaled up for this 8-base demo; real 800-bp Sanger reactions use ~0.5%–1% ddNTP).',
      requireFailureExploration: true,
      commitLabel: 'Read Chromatogram Sequence',
      sliders: [
        {
          id: 'ratio',
          label: 'Fluorescent ddNTP Spike',
          min: 0,
          max: 100,
          step: 5,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setDdntpRatio(v / 100),
        },
      ],
      evaluate: ({ ratio }) => {
        if (ratio < 10) {
          return {
            status: 'fail',
            zoneId: 'no-stops',
            headline: 'Too Little ddNTP — Zero Intermediate Fragments!',
            detail: 'Polymerase copies straight to the end without stopping. Only one full-length strand reaches the laser — no interior bases can be read.',
          };
        }
        if (ratio > 60) {
          return {
            status: 'fail',
            zoneId: 'premature-stop',
            headline: 'Too Much ddNTP — Premature Termination!',
            detail: 'Almost every strand terminates on the first 1–2 bases right next to the primer; the rest of the gene is completely invisible.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'sanger-ladder',
          headline: 'Complete 1-bp Nested Ladder — Sequence Readable!',
          detail: 'Fragments differing by exactly 1 nucleotide march past the laser shortest-first, flashing A–T–G–C–C–A–T–G in exact order!',
        };
      },
    });

    await c.caption('Every fragment ends in a color-coded fluorescent ddNTP — sorting them by 1-base length spells out the DNA sequence directly!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A normal deoxyribonucleotide (dNTP) has an —OH group at its 3′ sugar carbon, whereas a Sanger dideoxyribonucleotide (ddNTP) has only a hydrogen (—H) at the 3′ carbon.',
      prompt: 'Why does incorporating a single ddNTP permanently stop DNA polymerase from adding the next nucleotide?',
      options: [
        {
          key: 'NO-3OH',
          label: 'Without a reactive 3′-OH oxygen, DNA polymerase cannot form the next phosphodiester bond, permanently terminating that strand at that exact base',
          color: '#f59e0b',
        },
        {
          key: 'MELTS-HELIX',
          label: 'The missing oxygen raises tube temperature to 95°C and denatures the template',
          color: '#64748b',
          whyWrong: 'Chain termination is a direct covalent chemistry block at the 3′ growing end, not a temperature effect.',
        },
        {
          key: 'CUTS-DNA',
          label: 'ddNTPs act like CRISPR Cas9 scissors that shred the template strand in half',
          color: '#ef4444',
          whyWrong: 'The template strand stays completely intact; the newly synthesized complementary strand simply cannot extend any further.',
        },
        {
          key: 'STOPS-ALL',
          label: 'One ddNTP destroys every DNA polymerase molecule in the tube permanently',
          color: '#0ea5e9',
          whyWrong: 'Polymerase detaches unharmed and can copy other templates; only that specific terminated DNA strand stops growing.',
        },
      ],
      answerKey: 'NO-3OH',
      explanation: 'DNA polymerization strictly requires a free 3′-OH nucleophile to attack the incoming nucleotide’s 5′-phosphate. Removing that single oxygen atom turns a building block into a molecular full-stop.',
      closingFact: 'Automated capillary Sanger sequencers read the entire first Human Genome Project (~3 billion bases, completed in 2003 for ~$3 billion).',
    });
    c.offerNext('Next: Next-Gen Illumina Sequencing →');
  },
};

const ep4: ChapterEpisode<SequencingActors> = {
  id: 'next-gen-illumina',
  number: 4,
  playlistId: 'sequencing',
  playlistTitle: '02 · Reading Every Letter',
  title: 'Next-Gen Sequencing (Illumina)',
  subtitle: 'Read millions of clonal clusters in parallel using reversible fluorescent terminators',
  artCode: 'SBS · 10⁹ Reads',
  async run(c) {
    c.stage.setMode('illumina');
    c.stage.setReversibleBlock(false);
    c.stage.setFlowCycle(1);

    c.shot({ target: c.V3(0, -0.05, 0), dir: c.V3(0.06, 0.56, 0.82), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'chip', text: 'Flow Cell · Millions of Clonal Clusters', pos: c.V3(0, 0.42, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Sanger reads ~96 sequences at a time. Next-Generation Sequencing (Illumina SBS) reads BILLIONS of DNA clusters simultaneously on one glass slide!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Run Reversible-Terminator Sequencing Cycles',
      instruction: 'First inspect what happens WITHOUT reversible 3′ blockers (Blocker = 0: clusters lose synchronization into grey blur), then enable Reversible Blockers (1) and step past Cycle 5 to read crisp base calls.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Parallel SBS Read',
      sliders: [
        {
          id: 'block',
          label: 'Reversible 3′-OH Blocker (0=Off, 1=On)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setReversibleBlock(v >= 0.5),
        },
        {
          id: 'cycle',
          label: 'Sequencing Cycle',
          min: 1,
          max: 8,
          step: 1,
          value: 1,
          onChange: (v) => c.stage.setFlowCycle(v),
        },
      ],
      evaluate: ({ block, cycle }) => {
        if (block < 0.5) {
          return {
            status: 'fail',
            zoneId: 'dephased',
            headline: 'Dephased Signal Blur — Uncontrolled Multi-Base Incorporation!',
            detail: 'Without a reversible 3′ blocker, polymerases race ahead through repeats (like AAAA), causing every strand in a cluster to flash different colors at once!',
          };
        }
        if (cycle < 5) {
          return {
            status: 'fail',
            zoneId: 'early-cycles',
            headline: `Cycle ${cycle} Captured — Keep Stepping Cycles!`,
            detail: 'In each cycle: add 1 blocked fluorescent base → snap camera image → cleave off dye & 3′ blocker → repeat. Step to Cycle 5+!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'ngs-complete',
          headline: `Cycle ${cycle} Resolved — Massively Parallel Reads Locked!`,
          detail: 'Every clonal cluster stays in perfect lockstep across the flow cell, generating billions of accurate base calls in a single run.',
        };
      },
    });

    await c.caption('Add one reversible terminator → photograph the whole chip → wash & unblock → repeat 150 times. That chemistry cut genome sequencing from \$3 billion to under \$200!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'During the Human Genome Project (2003), sequencing one human genome took 13 years and cost ~$3 billion using Sanger capillary machines. Today a hospital sequences a newborn’s whole genome in under 24 hours for ~$200.',
      prompt: 'What key chemical difference lets Illumina Sequencing-by-Synthesis (SBS) read billions of strands in parallel WITHOUT needing gel separation?',
      options: [
        {
          key: 'REV-TERM',
          label: 'Reversible 3′-blocked fluorescent nucleotides pause every polymerase after exactly ONE base for imaging, then chemically unblock the 3′-OH so the next cycle continues on the same strand',
          color: '#0ea5e9',
        },
        {
          key: 'PERM-DDNTP',
          label: 'Illumina uses permanent Sanger ddNTPs and runs a 10-kilometer-wide agarose gel',
          color: '#64748b',
          whyWrong: 'Permanent ddNTPs can never be unblocked; Illumina’s breakthrough is chemically REVERSIBLE 3′ terminators imaged directly on a glass flow cell.',
        },
        {
          key: 'NO-POLYMERASE',
          label: 'Illumina reads DNA directly with X-rays without using DNA polymerase or nucleotides',
          color: '#f59e0b',
          whyWrong: 'Illumina is “Sequencing-by-Synthesis” — engineered DNA polymerase incorporates one fluorescently labeled reversible terminator per cycle.',
        },
        {
          key: 'SINGLE-MOLECULE-ONLY',
          label: 'Each spot contains only one single DNA molecule because PCR amplification is impossible on glass',
          color: '#ef4444',
          whyWrong: 'Illumina uses bridge amplification on the flow cell to grow each fragment into a bright clonal cluster of ~1,000 identical copies.',
        },
      ],
      answerKey: 'REV-TERM',
      explanation: 'Making chain termination REVERSIBLE turned DNA sequencing from a serial gel-sizing process into a digital camera photographing billions of synchronized chemical flashes per cycle.',
      closingFact: 'You just completed Biotechnology Tier 4: DNA Sequencing & Gel Electrophoresis!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-block',
          label: 'Reversible 3′ Blocker (0=Off, 1=On)',
          min: 0,
          max: 1,
          step: 1,
          value: 1,
          onChange: (v) => c.stage.setReversibleBlock(v >= 0.5),
        },
        {
          id: 'sb-cycle',
          label: 'Flow-Cell Cycle',
          min: 1,
          max: 8,
          step: 1,
          value: 5,
          onChange: (v) => c.stage.setFlowCycle(v),
        },
      ],
      'Free Explore — Step Illumina flow-cell cycles & toggle 3′-blocking',
    );
    c.offerNext('Restart Sequencing Chapter ↺');
  },
};

export const DNA_SEQUENCING_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'gel', code: 'Playlist 01', title: 'Gel Electrophoresis', color: '#38bdf8', episodeIds: ['gel-sieving', 'band-sizing'] },
  { id: 'sequencing', code: 'Playlist 02', title: 'Reading Every Letter', color: '#f59e0b', episodeIds: ['sanger-ddntp', 'next-gen-illumina'] },
];

export const DNA_SEQUENCING_EPISODES: Array<ChapterEpisode<SequencingActors>> = [ep1, ep2, ep3, ep4];

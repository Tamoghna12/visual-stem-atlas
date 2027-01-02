import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { EpigeneticsStage } from './stage';

export interface EpigeneticsActors {
  stage: EpigeneticsStage;
}

const ep1: ChapterEpisode<EpigeneticsActors> = {
  id: 'chromatin-switch',
  number: 1,
  playlistId: 'marks',
  playlistTitle: '01 · Epigenetic Marks',
  title: 'Histone Acetylation',
  subtitle: 'Loosen tight chromatin spools so RNA polymerase can read genes',
  artCode: 'Lys⁺ + Ac → EUCHROMATIN',
  async run(c) {
    c.stage.setMode('chromatin');
    c.stage.setMethylation(0);
    let open = 0.15;
    c.stage.setOpenness(open);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'state', text: () => (open > 0.65 ? 'Euchromatin (OPEN · Active)' : 'Heterochromatin (PACKED · Silent)'), pos: c.V3(0, 0.56, 0), color: '#10b981' },
    ]);

    await c.caption('A neuron and a liver cell share the EXACT same 3-billion-letter haploid genome (6 billion base pairs per diploid cell) — wrapped around positively charged histone spools.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: DNA’s phosphate backbone is negatively charged (−). Adding acetyl groups neutralizes positive (+) lysine tails on histones — what happens to the DNA wrap?',
      [
        { key: 'L', label: 'Electrostatic grip weakens, loosening chromatin open into active euchromatin', color: '#10b981' },
        { key: 'T', label: 'Acetyl groups add bulk to the histone tails, so nucleosomes pack tighter and transcription falls', color: '#64748b' },
      ],
      'L',
      'Exactly right! Compare tightly packed heterochromatin against open euchromatin below.',
      'Check the charges — neutralizing (+) histone tails weakens their pull on (−) DNA, letting the spools slide open!',
    );

    await c.experiment({
      title: 'Unlock Chromatin via Histone Acetylation',
      instruction: 'The gene is intact but silent. Can you make RNA polymerase able to reach it without touching the DNA sequence?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Open Euchromatin',
      sliders: [
        {
          id: 'acetyl',
          label: 'Histone Acetylation',
          min: 0,
          max: 100,
          step: 5,
          value: 15,
          unit: '%',
          onChange: (v) => {
            open = v / 100;
            c.stage.setOpenness(open);
          },
        },
      ],
      evaluate: ({ acetyl }) => {
        if (acetyl < 35) {
          return {
            status: 'fail',
            zoneId: 'heterochromatin',
            headline: 'Tight Heterochromatin — Promoter Buried & Silent',
            detail: 'Positively charged histone tails grip the negative DNA backbone tightly; RNA Polymerase cannot physically reach the gene.',
          };
        }
        if (acetyl < 85) {
          return {
            status: 'fail',
            zoneId: 'loosening',
            headline: 'Partially Loosened — Crowded Access',
            detail: 'Histone spools are beginning to separate, but transcription factors still struggle to assemble cleanly. Push acetylation higher!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'euchromatin',
          headline: 'Open Euchromatin — Transcription Active!',
          detail: 'Acetylated histone tails release their electrostatic hold on DNA, exposing promoters to RNA Polymerase without altering a single DNA letter.',
        };
      },
    });

    await c.caption('Open euchromatin! The gene turns ON purely by changing physical accessibility — zero DNA edits required.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Oncologists treat certain lymphomas with HDAC inhibitors — drugs that block Histone Deacetylase (the enzyme that normally STRIPS acetyl tags off histones).',
      prompt: 'How does blocking histone deacetylase help wake up silenced tumor-suppressor genes inside cancer cells?',
      options: [
        {
          key: 'KEEP-OPEN',
          label: 'The histone tails stay acetylated, so chromatin stays open and the suppressor genes are transcribed',
          color: '#10b981',
        },
        {
          key: 'REWRITE-DNA',
          label: 'HDAC inhibitors make the cell copy the tumor-suppressor gene many times, so one copy escapes silencing',
          color: '#64748b',
          whyWrong: 'They change access to the existing copies, not their number.',
        },
        {
          key: 'PACK-TIGHTER',
          label: 'Blocking deacetylases removes the DNA methylation on the promoter, which is what silenced the gene',
          color: '#ef4444',
          whyWrong: 'HDAC inhibitors act on histone acetylation. DNMT inhibitors are the ones that affect methylation.',
        },
        {
          key: 'DESTROY-HISTONE',
          label: 'HDAC inhibitors strip histones off the DNA altogether, leaving the silenced gene bare',
          color: '#f59e0b',
          whyWrong: 'Nucleosomes stay in place, and their tails simply remain acetylated.',
        },
      ],
      answerKey: 'KEEP-OPEN',
      explanation: 'HAT enzymes (“writers”) add acetyl groups to open genes; HDAC enzymes (“erasers”) remove them to shut genes down. Inhibiting HDAC tips the balance toward open euchromatin.',
      closingFact: 'Identical twins start life with identical DNA yet accumulate different epigenetic marks over decades of differing diets, environments, and experiences.',
    });
    c.offerNext('Next: DNA Methylation Silencing →');
  },
};

const ep2: ChapterEpisode<EpigeneticsActors> = {
  id: 'methylation',
  number: 2,
  playlistId: 'marks',
  playlistTitle: '01 · Epigenetic Marks',
  title: 'DNA Methylation Silencing',
  subtitle: 'Snap red –CH₃ locks onto promoters to preserve long-term gene silencing',
  artCode: 'CpG + CH₃ → OFF',
  async run(c) {
    c.stage.setMode('chromatin');
    c.stage.setOpenness(0.95);
    let meth = 0.1;
    c.stage.setMethylation(meth);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'meth', text: () => `Methylation: ${Math.round(meth * 100)}%`, pos: c.V3(0, 0.56, 0), color: '#ef4444' },
    ]);

    await c.caption('While acetylation toggles genes rapidly, attaching methyl groups (–CH₃) to CpG promoter islands locks genes OFF for the long haul.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Silence a Promoter with CpG DNA Methylation',
      instruction: 'Can you switch an active gene off while leaving every letter of it unchanged?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Methylated Silence',
      sliders: [
        {
          id: 'methyl',
          label: 'CpG Methylation',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => {
            meth = v / 100;
            c.stage.setMethylation(meth);
          },
        },
      ],
      evaluate: ({ methyl }) => {
        if (methyl < 35) {
          return {
            status: 'fail',
            zoneId: 'unmethylated',
            headline: 'Unmethylated CpG Island — Gene Still Actively Expressing',
            detail: 'Without –CH₃ tags, transcription factors bind the open promoter freely and keep transcribing the gene.',
          };
        }
        if (methyl < 85) {
          return {
            status: 'fail',
            zoneId: 'partial-meth',
            headline: 'Patchy Methylation — Leaky Expression',
            detail: 'A few methyl tags aren’t enough to compact the entire locus; keep methylating the promoter island to enforce stable silencing.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'silenced',
          headline: 'Promoter Hypermethylated — Stable Long-Term Silencing!',
          detail: 'Methyl-binding proteins recruit deacetylases and compact the DNA, locking this gene OFF across future cell divisions via maintenance enzyme DNMT1.',
        };
      },
    });

    await c.caption('Silenced! When the cell divides, DNMT1 reads each hemimethylated daughter strand and copies the exact –CH₃ pattern over.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'When a skin fibroblast divides into two new skin fibroblasts, both daughter cells immediately remember to keep liver-specific genes locked OFF — even though both received newly synthesized DNA strands.',
      prompt: 'How is that silenced state faithfully inherited across cell division WITHOUT deleting the liver genes from DNA?',
      options: [
        {
          key: 'DNMT1',
          label: 'DNMT1 recognises methyl marks on the old strand and adds matching marks to the new one',
          color: '#ef4444',
        },
        {
          key: 'DELETE-GENE',
          label: 'Each daughter cell decides again from scratch, using signals from the liver cells around it',
          color: '#64748b',
          whyWrong: 'Signals matter, but the silenced state is inherited even by isolated cells.',
        },
        {
          key: 'MUTATE-C',
          label: 'The silencing proteins stay bound through DNA replication, so no chemical mark has to be copied',
          color: '#f59e0b',
          whyWrong: 'Replication displaces most bound proteins. Methylation patterns are actively copied.',
        },
        {
          key: 'RIBO-MEM',
          label: 'DNA polymerase copies the marks itself, inserting methylated cytosine opposite each marked position',
          color: '#0ea5e9',
          whyWrong: 'DNA polymerase uses ordinary cytosine. A maintenance enzyme adds methyl groups afterwards.',
        },
      ],
      answerKey: 'DNMT1',
      explanation: 'Because CpG sites are palindromic (5′-CG-3′ paired with 3′-GC-5′), each old strand serves as an epigenetic template telling DNMT1 exactly where to place –CH₃ on the new strand.',
      closingFact: 'DNA methylation also powers X-chromosome inactivation in female mammals — creating the patchwork orange-and-black fur patterns of calico cats!',
    });
    c.offerNext('Next: The Bistable Toggle Switch →');
  },
};

const ep3: ChapterEpisode<EpigeneticsActors> = {
  id: 'toggle-switch',
  number: 3,
  playlistId: 'circuits',
  playlistTitle: '02 · Synthetic Circuits',
  title: 'The Bistable Toggle Switch',
  subtitle: 'Mutual repression locks a cell into two clean stable fates (A or B)',
  artCode: 'A ⊣ B  &  B ⊣ A',
  async run(c) {
    c.stage.setMode('toggle');
    c.stage.setToggleBias(-0.8);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'ga', text: 'Gene A (Teal)', pos: c.V3(-0.78, 0.56, 0), color: '#14b8a6' },
      { id: 'gb', text: 'Gene B (Indigo)', pos: c.V3(0.78, 0.56, 0), color: '#6366f1' },
    ]);

    await c.caption('Wire two genes to shut each other off (A ⊣ B and B ⊣ A) and you build a biological 1-bit flip-flop memory switch!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Flip a Bistable Cellular Memory Switch',
      instruction: 'A passing signal can leave a lasting decision. How hard must you push before the cell stays flipped after you let go?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Fate B State',
      sliders: [
        {
          id: 'bias',
          label: 'Signal Pulse (A ↔ B)',
          min: -100,
          max: 100,
          step: 5,
          value: -80,
          onChange: (v) => c.stage.setToggleBias(v / 100),
        },
      ],
      evaluate: ({ bias }) => {
        if (bias < -25) {
          return {
            status: 'fail',
            zoneId: 'fate-a',
            headline: 'Locked in Fate A (Gene A High · Gene B Silenced)',
            detail: 'Abundant Repressor A clamps Gene B shut. A weak nudge won’t flip it — push the signal pulse across the tipping barrier!',
          };
        }
        if (bias < 80) {
          return {
            status: 'fail',
            zoneId: 'tipping-point',
            headline: 'Unstable Tipping Point — Halfway Between Fates',
            detail: 'At symmetric 50/50 expression, the circuit balances on a knife-edge like a ball atop a hill. Push past +80 to commit cleanly to Fate B!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'fate-b',
          headline: 'Switched to Fate B (Gene B High · Gene A Silenced)!',
          detail: 'Even after the external input pulse vanishes, high Gene B keeps repressing Gene A — storing 1 bit of stable cellular memory.',
        };
      },
    });

    await c.caption('Flipped! Notice how double-negative repression (A blocks B, which would have blocked A) creates net POSITIVE feedback and bistability.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Synthetic biologists engineer gut bacteria with a mutual-repression toggle switch (Gene A ⊣ Gene B, Gene B ⊣ A) that starts in Fate A. A brief 10-minute flash of an inflammation molecule flips the bacteria into Fate B, and doctors test the bacteria 2 days later after the inflammation is gone.',
      prompt: 'What state will the engineered bacteria be in 2 days later, and why?',
      options: [
        {
          key: 'STAY-B',
          label: 'Still in Fate B, because Gene B goes on keeping Gene A switched off even after the trigger has gone',
          color: '#6366f1',
        },
        {
          key: 'DRIFT-50',
          label: 'Near 50/50 in every cell, as the two repressors gradually come to balance each other',
          color: '#64748b',
          whyWrong: 'The balanced point is unstable: small differences drive a cell to A or B.',
        },
        {
          key: 'SNAP-A',
          label: 'Back in Fate A, because once the signal is gone the circuit returns to its starting state',
          color: '#14b8a6',
          whyWrong: 'A bistable switch has two stable states and no built-in preference to return.',
        },
        {
          key: 'OSCILLATE',
          label: 'Alternating between A and B, since each gene switches the other off and then recovers',
          color: '#f59e0b',
          whyWrong: 'Two-gene mutual repression is positive feedback overall, so it settles instead of cycling.',
        },
      ],
      answerKey: 'STAY-B',
      explanation: 'Bistable switches remember transient environmental events — both in engineered “living diagnostic” bacteria and in natural embryonic stem-cell lineage decisions. Mutual repression makes the switch bistable.',
      closingFact: 'Gardner, Cantor & Collins built the landmark synthetic genetic toggle switch in E. coli in 2000, launching modern synthetic biology.',
    });
    c.offerNext('Next: The 3-Gene Repressilator →');
  },
};

const ep4: ChapterEpisode<EpigeneticsActors> = {
  id: 'repressilator',
  number: 4,
  playlistId: 'circuits',
  playlistTitle: '02 · Synthetic Circuits',
  title: 'The 3-Gene Repressilator',
  subtitle: 'A ring of 3 negative feedback links creates a living molecular clock',
  artCode: 'A ⊣ B ⊣ C ⊣ A',
  async run(c) {
    c.stage.setMode('oscillator');
    let spd = 0.25;
    c.stage.setOscillatorSpeed(spd);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'r', text: 'A ⊣ B ⊣ C ⊣ A Ring', pos: c.V3(0, 0.85, 0), color: '#f59e0b' },
    ]);

    await c.caption('Now wire THREE repressors into an odd ring: A shuts down B, B shuts down C, and C shuts down A.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Tune the 3-Gene Repressilator Clock',
      instruction: 'Three repressors in a ring can keep time. What does protein lifetime have to do with whether the clock ticks?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Sustained Oscillation',
      sliders: [
        {
          id: 'speed',
          label: 'Turnover & Clock Speed',
          min: 0.2,
          max: 2.5,
          step: 0.1,
          value: 0.2,
          unit: '×',
          onChange: (v) => {
            spd = v;
            c.stage.setOscillatorSpeed(v);
          },
        },
      ],
      evaluate: ({ speed }) => {
        if (speed < 0.5) {
          return {
            status: 'fail',
            zoneId: 'sluggish',
            headline: `Stalled Turnover (${speed.toFixed(1)}×) — Clock Barely Cycles`,
            detail: 'If repressor proteins linger too long without degrading, the loop gets bogged down instead of pulsing crisply.',
          };
        }
        if (speed > 2.1) {
          return {
            status: 'fail',
            zoneId: 'too-fast',
            headline: `Overdriven (${speed.toFixed(1)}×) — Transcription Delay Outpaced`,
            detail: 'Real cells need enough synthesis/degradation delay to separate A, B, and C peaks cleanly. Tune into the 1.0×–2.0× sweet spot.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'oscillating',
          headline: `Sustained 3-Phase Oscillation (${speed.toFixed(1)}×)!`,
          detail: 'Because an odd repression loop creates delayed negative feedback, A, B, and C chase each other endlessly in a smooth molecular clock.',
        };
      },
    });

    await c.caption('Because an odd repression loop can never satisfy all three constraints at once, protein levels pulse endlessly in 3-phase waves!', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A bioengineering student wants to design a synthetic bacterial clock that flashes green fluorescent protein every 2 hours. She builds a 2-gene ring (A ⊣ B ⊣ A) instead of a 3-gene ring (A ⊣ B ⊣ C ⊣ A) and wonders why her bacteria lock permanently ON or OFF instead of blinking.',
      prompt: 'Why does a 3-gene repression ring oscillate whereas a 2-gene repression ring locks into a static switch?',
      options: [
        {
          key: 'ODD-NEG',
          label: 'Three repressions in a ring give delayed negative feedback, whereas two repressions give positive feedback',
          color: '#f59e0b',
        },
        {
          key: 'THREE-ZERO',
          label: 'Two repressors are too weak to oscillate, and a third simply makes the same repression stronger',
          color: '#64748b',
          whyWrong: 'The third link flips the overall feedback from positive to negative.',
        },
        {
          key: 'TWO-FAST',
          label: 'A three-gene loop is longer, and any loop with a long enough delay will oscillate',
          color: '#0ea5e9',
          whyWrong: 'Delay alone is not enough. The overall sign of the feedback matters.',
        },
        {
          key: 'NEEDS-LIGHT',
          label: 'In a three-gene ring each gene represses both of the others, so they are forced to take turns',
          color: '#ef4444',
          whyWrong: 'Each gene represses only the next one.',
        },
      ],
      answerKey: 'ODD-NEG',
      explanation: 'Sign of the feedback loop determines behavior: even negative links = net positive feedback (memory switch); odd negative links + time delay = autonomous oscillator. Delayed negative feedback overshoots repeatedly, while positive feedback locks into one state.',
      closingFact: 'You just completed Biology Tier 3: Epigenetics & Gene Circuits in the Visual STEM Atlas!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-osc',
          label: 'Clock Speed',
          min: 0.3,
          max: 2.5,
          step: 0.1,
          value: spd,
          unit: '×',
          onChange: (v) => {
            spd = v;
            c.stage.setOscillatorSpeed(v);
          },
        },
      ],
      'Free Explore — Tune the synthetic repressilator clock',
    );
    c.offerNext('Restart Epigenetics Chapter ↺');
  },
};

export const EPIGENETICS_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'marks', code: 'Playlist 01', title: 'Epigenetic Marks', color: '#14b8a6', episodeIds: ['chromatin-switch', 'methylation'] },
  { id: 'circuits', code: 'Playlist 02', title: 'Synthetic Circuits', color: '#f59e0b', episodeIds: ['toggle-switch', 'repressilator'] },
];

export const EPIGENETICS_EPISODES: Array<ChapterEpisode<EpigeneticsActors>> = [ep1, ep2, ep3, ep4];

import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { PcrStage } from './stage';

export interface PcrActors {
  stage: PcrStage;
}

const ep1: ChapterEpisode<PcrActors> = {
  id: 'denaturation',
  number: 1,
  playlistId: 'cycle',
  playlistTitle: '01 · The 3-Step Cycle',
  title: 'Denaturation (95°C)',
  subtitle: 'Melt weak hydrogen bonds without shredding the DNA backbone',
  artCode: '95°C · UNZIP',
  async run(c) {
    c.stage.showCopies(0);
    c.stage.setPrimerState('unbound');
    c.stage.setExtension(0);
    let tempC = 30;
    c.stage.setTemperature(tempC);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.08, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'temp', text: () => `${Math.round(tempC)}°C`, pos: c.V3(0, 0.72, 0), color: '#0ea5e9' },
      { id: 'strandTop', text: "5' → 3' Strand", pos: c.V3(-0.55, -0.34, 0), color: '#6366f1' },
      { id: 'strandBot', text: "3' ← 5' Strand", pos: c.V3(0.55, -0.34, 0), color: '#14b8a6' },
    ]);

    await c.caption('To copy one gene billions of times, PCR first separates the two intertwined DNA strands using heat.', 0, 4);
    await c.wait(2.1);

    await c.predict(
      'Prediction: As you heat DNA toward boiling, which bonds give way first?',
      [
        { key: 'R', label: 'Inner hydrogen-bond rungs between paired bases', color: '#0ea5e9' },
        { key: 'B', label: 'The sugar-phosphate backbone, because heat snaps the long chains before it parts the pairs', color: '#6366f1' },
      ],
      'R',
      'Good hypothesis — test both low and high temperatures on the thermal block to confirm.',
      'Hold that hypothesis — test temperatures from 30°C to 98°C and observe what breaks and what holds.',
    );

    await c.caption('Experiment: Explore how temperature affects the helix, then lock in the clean denaturation window.', 2, 4);

    await c.experiment({
      instruction: 'Can you separate the two strands without destroying them? Find what is too cool to work.',
      sliders: [
        {
          id: 'temp',
          label: 'Thermal Block',
          min: 25,
          max: 98,
          step: 1,
          value: 30,
          unit: '°C',
          onChange: (v) => {
            tempC = v;
            c.stage.setTemperature(v);
          },
        },
      ],
      evaluate: ({ temp }) => {
        if (temp < 78) {
          return {
            status: 'fail',
            zoneId: 'denat-too-cold',
            headline: 'Strands Locked Zipped',
            detail: 'Below ~80°C, hydrogen bonds stay stable and polymerase cannot access the inner base sequence.',
          };
        }
        if (temp < 92) {
          return {
            status: 'fail',
            zoneId: 'denat-partial',
            headline: 'Incomplete Melting',
            detail: 'AT-rich pockets begin loosening, but stronger triple-H-bond GC regions still hold the duplex together.',
          };
        }
        if (temp > 97) {
          return {
            status: 'fail',
            zoneId: 'denat-overheat',
            headline: 'Excess Thermal Stress',
            detail: 'Holding DNA near boiling (98°C+) degrades polymerase activity faster across 30 repeated cycles.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'denat-optimal',
          headline: 'Clean Denaturation (92–97°C)',
          detail: 'Hydrogen bonds snap across the duplex while covalent backbones stay completely intact.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Denaturation Temp',
    });

    await c.caption('Clean separation! Weak hydrogen bonds broke around 95°C while the covalent sugar-phosphate rails survived.', 3, 4);
    await c.wait(1.8);

    await c.transferChallenge({
      scenario: 'Real-World Lab Diagnostic',
      prompt: 'A biotech team switches to a gene fragment that is 75% G–C pairs instead of 40% G–C, and their usual 90°C step fails to separate strands. Why?',
      options: [
        {
          key: 'A',
          label: 'G–C pairs have 3 hydrogen bonds where A–T pairs have 2, so they melt at a higher temperature',
          color: '#0ea5e9',
        },
        {
          key: 'B',
          label: 'G–C pairs are joined by covalent bonds between the bases, which need more heat to break',
          color: '#64748b',
          whyWrong: 'Base pairs are held by hydrogen bonds and stacking, not covalent bonds.',
        },
        {
          key: 'C',
          label: 'Taq works more slowly on G–C rich templates, so the strands stay joined for longer',
          color: '#f59e0b',
          whyWrong: 'Strand separation at this step is caused by heat. The polymerase is not involved yet.',
        },
        {
          key: 'D',
          label: 'G–C pairs are bulkier, so the sample takes longer to reach the block temperature',
          color: '#8b5cf6',
          whyWrong: 'Heating rate is unaffected. What differs is the stability of the duplex.',
        },
      ],
      answerKey: 'A',
      explanation: 'Three hydrogen bonds per G–C pair require more thermal energy to snap, so GC-rich targets need ~95–96°C denaturation.',
      closingFact: 'Standard denaturation lasts just 15–30 seconds per cycle to minimize thermal enzyme loss.',
    });

    c.offerNext('Next: Primer Annealing →');
  },
};

const ep2: ChapterEpisode<PcrActors> = {
  id: 'annealing',
  number: 2,
  playlistId: 'cycle',
  playlistTitle: '01 · The 3-Step Cycle',
  title: 'Primer Annealing (55°C)',
  subtitle: 'Find the sweet spot between nonspecific mis-binding and total detachment',
  artCode: '55°C · PRIMERS',
  async run(c) {
    c.stage.showCopies(0);
    let tempC = 82;
    c.stage.setTemperature(tempC);
    c.stage.setPrimerState('unbound');
    c.stage.setExtension(0);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'temp', text: () => `${Math.round(tempC)}°C`, pos: c.V3(0, 0.72, 0), color: '#f59e0b' },
    ]);

    await c.caption('With both strands open, short synthetic primers act like Ctrl+F probes flanking your exact target gene.', 0, 4);
    await c.wait(2.1);

    await c.caption('Experiment: Try BOTH too cold (<45°C) and too hot (>68°C) to see both annealing failure modes before locking in!', 1, 4);

    await c.experiment({
      instruction: 'Primers must stick, but only in the right place. Can you find a temperature that satisfies both?',
      sliders: [
        {
          id: 'temp',
          label: 'Annealing Temp',
          min: 32,
          max: 88,
          step: 1,
          value: 82,
          unit: '°C',
          onChange: (v) => {
            tempC = v;
            c.stage.setTemperature(v);
            if (v < 46) c.stage.setPrimerState('nonspecific');
            else if (v <= 60) c.stage.setPrimerState('specific');
            else c.stage.setPrimerState('unbound');
          },
        },
      ],
      evaluate: ({ temp }) => {
        if (temp < 46) {
          return {
            status: 'fail',
            zoneId: 'anneal-too-cold',
            headline: 'Nonspecific Mis-Binding (<46°C)',
            detail: 'Too cold! Primers stick weakly to partially matching wrong regions across the genome, creating junk bands.',
          };
        }
        if (temp > 60) {
          return {
            status: 'fail',
            zoneId: 'anneal-too-hot',
            headline: 'Primers Detached (>60°C)',
            detail: 'Thermal motion shakes short 20-nt primers loose before they can form stable base pairs with the template.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'anneal-optimal',
          headline: 'Specific Target Lock (50–60°C)',
          detail: 'Exact complementary primers lock tightly onto target ends while mismatched sites melt off.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Annealing Temp',
    });

    await c.caption('Specific lock achieved! Exact-match primers hold firm at ~55°C while wrong-site mismatches shake off.', 3, 4);
    await c.wait(1.8);

    await c.transferChallenge({
      scenario: 'Forensic Gel Troubleshooting',
      prompt: 'After running a crime-scene PCR, the gel shows 6 smeared unexpected extra bands alongside the target band. Which adjustment fixes this?',
      options: [
        {
          key: 'R',
          label: 'Raise the annealing temperature by 4–6°C to reject partially mismatched binding',
          color: '#f59e0b',
        },
        {
          key: 'L',
          label: 'Lower the annealing temperature so the primers bind the target more completely',
          color: '#64748b',
          whyWrong: 'A lower temperature tolerates mismatches and adds bands.',
        },
        {
          key: 'S',
          label: 'Shorten the denaturation step so the template has less chance to open at off-target sites',
          color: '#ef4444',
          whyWrong: 'Extra bands come from primers binding loosely during annealing.',
        },
        {
          key: 'D',
          label: 'Add more of both primers so the correct sites are filled before the wrong ones',
          color: '#6366f1',
          whyWrong: 'Excess primer usually increases off-target binding.',
        },
      ],
      answerKey: 'R',
      explanation: 'Increasing annealing stringency melts weak mismatched primers off non-target sequences while leaving exact matches bound.',
      closingFact: 'Optimal annealing sits roughly 3–5°C below the primer melting temperature (Tₘ).',
    });

    c.offerNext('Next: Taq Extension →');
  },
};

const ep3: ChapterEpisode<PcrActors> = {
  id: 'extension',
  number: 3,
  playlistId: 'cycle',
  playlistTitle: '01 · The 3-Step Cycle',
  title: 'Taq Extension (72°C)',
  subtitle: 'Find hot-spring Taq polymerase’s peak speed without denaturing it',
  artCode: '72°C · TAQ',
  async run(c) {
    c.stage.showCopies(0);
    let tempC = 45;
    c.stage.setTemperature(tempC);
    c.stage.setPrimerState('specific');
    c.stage.setExtension(0.15);
    c.stage.setEnzymeState('stalled');

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'temp', text: () => `${Math.round(tempC)}°C · Taq`, pos: c.V3(0, 0.72, 0), color: '#ef4444' },
    ]);

    await c.caption('Human DNA polymerase unfolds permanently at 95°C. PCR relies on Taq polymerase from Yellowstone hot-spring microbes.', 0, 4);
    await c.wait(2.1);

    await c.caption('Experiment: Test cold stalling (<60°C) and overheating (>86°C) before locking in Taq’s peak synthesis zone.', 1, 4);

    await c.experiment({
      instruction: 'The polymerase has a favourite temperature. Can you find it, and see what happens either side?',
      sliders: [
        {
          id: 'temp',
          label: 'Extension Temp',
          min: 40,
          max: 96,
          step: 1,
          value: 45,
          unit: '°C',
          onChange: (v) => {
            tempC = v;
            c.stage.setTemperature(v);
            if (v < 62) {
              c.stage.setEnzymeState('stalled');
              c.stage.setExtension(0.18);
            } else if (v <= 78) {
              c.stage.setEnzymeState('active');
              c.stage.setExtension(0.95);
            } else {
              c.stage.setEnzymeState('denatured');
              c.stage.setExtension(0.25);
            }
          },
        },
      ],
      evaluate: ({ temp }) => {
        if (temp < 62) {
          return {
            status: 'fail',
            zoneId: 'taq-too-cold',
            headline: 'Sluggish Extension (<62°C)',
            detail: 'Taq evolved for boiling hot springs — at low temperatures its synthesis speed crawls and stalls.',
          };
        }
        if (temp > 78) {
          return {
            status: 'fail',
            zoneId: 'taq-too-hot',
            headline: 'Primers Melt / Enzyme Stress (>78°C)',
            detail: 'Above 80°C, newly extended primers peel back off the template and prolonged heat stresses Taq.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'taq-optimal',
          headline: 'Peak Taq Synthesis (68–76°C)',
          detail: 'Taq races along both templates at ~35–100 nt/s (~2–4 kb/min; standard protocols allow ~1 min per kb), doubling the target duplex.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Extension Temp',
    });

    c.stage.setExtension(1);
    await c.caption('One full cycle complete: 1 original target DNA duplex has doubled into 2 identical copies.', 3, 4);
    await c.wait(1.8);

    await c.transferChallenge({
      scenario: 'Clinical Assay Engineering',
      prompt: 'A lab tries to save cost by replacing Taq with human DNA polymerase (optimal at 37°C) inside a standard 30-cycle thermal cycler. What happens?',
      options: [
        {
          key: 'D',
          label: 'The first 95°C step permanently unfolds the human enzyme, so no further copies are made',
          color: '#ef4444',
        },
        {
          key: 'F',
          label: 'It works but more slowly, so a longer extension step at 72°C would recover the full yield',
          color: '#64748b',
          whyWrong: 'It is destroyed at 95°C, not merely slowed.',
        },
        {
          key: 'G',
          label: 'It survives the heating because the DNA bound to it protects its folded shape',
          color: '#f59e0b',
          whyWrong: 'Bound DNA does not protect it from denaturing temperatures.',
        },
        {
          key: 'R',
          label: 'It cannot extend DNA primers, because human cells only ever start copies from RNA primers',
          color: '#6366f1',
          whyWrong: 'Human polymerases can extend a DNA 3′ end. Heat is the problem.',
        },
      ],
      answerKey: 'D',
      explanation: 'Before discovering Taq from Thermus aquaticus, scientists had to pipette fresh enzyme by hand after every single 95°C cycle!',
      closingFact: 'Thermostable polymerases turned PCR into an automated tabletop diagnostic engine.',
    });

    c.offerNext('Next: Exponential Amplification →');
  },
};

const ep4: ChapterEpisode<PcrActors> = {
  id: 'amplification',
  number: 4,
  playlistId: 'scale',
  playlistTitle: '02 · Exponential Scale',
  title: 'Exponential Growth (2ⁿ)',
  subtitle: 'Connect thermal cycle count to clinical viral detection thresholds',
  artCode: '1 → 2 → 4 → 2ⁿ',
  async run(c) {
    c.stage.setTemperature(72);
    c.stage.setPrimerState('unbound');
    c.stage.setExtension(0);
    c.stage.showCopies(1);

    const drawCurve = (cycle: number) => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 30; i++) pts.push([i, Math.log10(Math.pow(2, i))]);
      c.showGraph({
        title: 'PCR Scale (log₁₀ copies)',
        xLabel: 'Cycle (n)',
        yLabel: 'log₁₀(2ⁿ)',
        xRange: [0, 30],
        yRange: [0, 9.5],
        series: [{ points: pts, color: '#0ea5e9', width: 2.5 }],
        marker: {
          x: cycle,
          y: Math.log10(Math.pow(2, cycle)),
          label: `n=${cycle}`,
          color: '#ef4444',
        },
      });
    };

    let currentCycle = 4;
    c.shot({ target: c.V3(0, 0.14, 0), dir: c.V3(0.05, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.15 }, 1.2);
    c.showLabels([
      {
        id: 'copies',
        text: () => `${Math.pow(2, currentCycle).toLocaleString()} copies (2^${currentCycle})`,
        pos: c.V3(0, 0.72, 0),
        color: '#0ea5e9',
      },
    ]);
    drawCurve(currentCycle);

    await c.caption('Every complete cycle doubles every target strand: 1 → 2 → 4 → 8 → 16… growing exponentially as 2ⁿ.', 0, 4);
    await c.wait(2.1);

    await c.caption('Experiment: Suppose a fluorescence detector needs at least 1,000,000 copies (10⁶) to trigger a positive test. Find the minimum cycle range!', 1, 4);

    await c.experiment({
      instruction: 'How many cycles does it take to turn a few copies into millions? Predict the count at 10 cycles before you look.',
      sliders: [
        {
          id: 'cycles',
          label: 'PCR Cycles (n)',
          min: 1,
          max: 30,
          step: 1,
          value: 4,
          onChange: (v) => {
            currentCycle = v;
            drawCurve(v);
            c.stage.showCopies(Math.min(8, Math.pow(2, v)));
          },
        },
      ],
      evaluate: ({ cycles }) => {
        const copies = Math.pow(2, cycles);
        if (copies < 1_000_000) {
          return {
            status: 'fail',
            zoneId: 'pcr-below-threshold',
            headline: `Below Detection (${copies.toLocaleString()} copies)`,
            detail: 'Still too faint for the optical fluorescence sensor — keep doubling past 1,000,000 copies.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'pcr-detectable',
          headline: `Detectable Signal (${copies.toLocaleString()} copies)`,
          detail: `At cycle ${cycles}, exponential doubling crosses 10⁶ copies and registers a crisp positive signal!`,
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Detection Threshold',
    });

    await c.caption('Just 20 cycles pass 1 million copies, and 30 cycles pass 1 billion — turning 1 invisible molecule into a measurable signal.', 3, 4);
    await c.wait(1.8);

    await c.transferChallenge({
      scenario: 'Real-World qPCR Viral Load Comparison',
      prompt: 'Patient A triggers a positive qPCR signal at Cycle 18, while Patient B triggers at Cycle 28. Who had more starting virus in their swab?',
      options: [
        {
          key: 'A',
          label: 'Patient A, with about 1,000× more starting template, because each extra cycle doubles the DNA',
          color: '#0ea5e9',
        },
        {
          key: 'B',
          label: 'Patient B, because needing more cycles means more copies were built from the sample',
          color: '#64748b',
          whyWrong: 'A later signal means there were fewer copies at the start.',
        },
        {
          key: 'E',
          label: 'Patient A, with about 20× more template, since each of the 10 cycles doubles it',
          color: '#f59e0b',
          whyWrong: 'Doublings multiply: 2¹⁰, not 2 × 10.',
        },
        {
          key: 'T',
          label: 'Patient A, with about 10× more template, one for each cycle of head start',
          color: '#8b5cf6',
          whyWrong: 'Each cycle doubles, so 10 cycles is a factor of 2¹⁰.',
        },
      ],
      answerKey: 'A',
      explanation: 'Every 1-cycle difference represents a 2× change in starting DNA, so a 10-cycle lower Ct indicates ~1,024× higher initial viral load. 10 cycles is 2¹⁰ = 1,024×.',
      closingFact: 'You completed the flagship PCR Lab — explore the sandbox below or continue to your next milestone!',
    });

    c.sandboxSliders(
      [
        {
          id: 'cycles-free',
          label: 'Sandbox Cycle (n)',
          min: 1,
          max: 30,
          step: 1,
          value: currentCycle,
          onChange: (v) => {
            currentCycle = v;
            drawCurve(v);
            c.stage.showCopies(Math.min(8, Math.pow(2, v)));
          },
        },
      ],
      'Free Explore — Slide PCR cycles & orbit 3D view',
    );
    c.offerNext('Complete PCR Lab →');
  },
};

export const PCR_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'cycle', code: 'Playlist 01', title: 'The 3-Step Cycle', color: '#0ea5e9', episodeIds: ['denaturation', 'annealing', 'extension'] },
  { id: 'scale', code: 'Playlist 02', title: 'Exponential Scale', color: '#6366f1', episodeIds: ['amplification'] },
];

export const PCR_EPISODES: Array<ChapterEpisode<PcrActors>> = [ep1, ep2, ep3, ep4];

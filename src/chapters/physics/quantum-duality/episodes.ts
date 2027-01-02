import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { QuantumStage } from './stage';

export interface QuantumActors {
  stage: QuantumStage;
}

const ep1: ChapterEpisode<QuantumActors> = {
  id: 'double-slit',
  number: 1,
  playlistId: 'interference',
  playlistTitle: '01 · Wave Interference',
  title: 'The Double-Slit Paradox',
  subtitle: 'Single electrons fired one by one still paint wave fringes',
  artCode: '|ψ₁ + ψ₂|²',
  async run(c) {
    c.stage.setMode('double-slit');
    c.stage.setDetector(false);
    c.stage.setAccumulation(0.08);

    c.shot({ target: c.V3(0.05, 0.02, 0), dir: c.V3(0.45, 0.36, 0.82), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'src', text: 'Single-Electron Gun', pos: c.V3(-1.12, 0.32, 0), color: '#6366f1' },
      { id: 'scr', text: 'Born Rule |ψ|²', pos: c.V3(1.05, 0.56, 0), color: '#38bdf8' },
    ]);

    await c.caption('Fire electrons one at a time toward two narrow slits. Each electron arrives on the screen as a single localized dot.', 0, 4);
    await c.wait(2.1);

    await c.predict(
      'Prediction: After firing hundreds of electrons one by one, what pattern builds up on the screen?',
      [
        { key: 'I', label: 'Multiple bright & dark wave interference stripes', color: '#0ea5e9' },
        { key: 'T', label: 'Two bright bands behind the slits, which sharpen as more electrons arrive', color: '#64748b' },
      ],
      'I',
      'Test small vs. large sample counts to see the Born probability rule emerge.',
      'Test both tiny counts (noisy dots) and full accumulation (clear wave fringes)!',
    );

    await c.experiment({
      instruction: 'Electrons arrive one at a time. How many must land before a pattern you can trust appears?',
      sliders: [
        {
          id: 'accum',
          label: 'Electrons Fired',
          min: 5,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setAccumulation(v / 100),
        },
      ],
      evaluate: ({ accum }) => {
        if (accum < 35) {
          return {
            status: 'fail',
            zoneId: 'slit-sparse',
            headline: 'Sparse Particle Scatter',
            detail: 'With only a handful of electrons, hits look random and wave fringes cannot yet be distinguished.',
          };
        }
        if (accum < 85) {
          return {
            status: 'fail',
            zoneId: 'slit-emerging',
            headline: 'Emerging Probability Bands',
            detail: 'Dark gaps are starting to appear where ψ₁ and ψ₂ cancel, but gather more counts for clean fringes.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'slit-fringes',
          headline: 'Clear Interference Fringes (|ψ₁ + ψ₂|²)',
          detail: 'Each electron interferes with itself as a probability wave through both slits before registering as one dot.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Fringe Pattern',
    });

    await c.transferChallenge({
      scenario: 'Electron Microscope & Matter-Wave Physics',
      prompt: 'A lab repeats the double-slit experiment with the beam dimmed so only ONE electron travels through the chamber at a time. What happens to the interference stripes?',
      options: [
        {
          key: 'S',
          label: 'The same stripes build up, as each electron interferes with itself',
          color: '#0ea5e9',
        },
        {
          key: 'V',
          label: 'A single broad band, because interference needs electrons to meet one another',
          color: '#64748b',
          whyWrong: 'Each electron’s own wavefunction passes through both slits.',
        },
        {
          key: 'O',
          label: 'Two broad bands, because a lone electron can only pass through one slit',
          color: '#f59e0b',
          whyWrong: 'With no which-path information, each electron interferes.',
        },
        {
          key: 'B',
          label: 'Stripes that are spaced further apart, because fewer electrons arrive each second',
          color: '#ef4444',
          whyWrong: 'Spacing depends on wavelength and slit geometry, not on the rate.',
        },
      ],
      answerKey: 'S',
      explanation: 'Single-electron interference has been verified experimentally (Tonomura et al., 1989): every electron travels as a wave and lands as a particle.',
      closingFact: 'Feynman called the double-slit experiment the central mystery of quantum mechanics.',
    });
    c.offerNext('Next: Which-Path Observation →');
  },
};

const ep2: ChapterEpisode<QuantumActors> = {
  id: 'which-path',
  number: 2,
  playlistId: 'interference',
  playlistTitle: '01 · Wave Interference',
  title: 'Which-Path Observation',
  subtitle: 'Detecting which slit an electron took erases interference',
  artCode: '|ψ₁|² + |ψ₂|²',
  async run(c) {
    c.stage.setMode('double-slit');
    c.stage.setDetector(false);
    c.stage.setAccumulation(1);

    c.shot({ target: c.V3(0.1, 0.04, 0), dir: c.V3(0.45, 0.36, 0.82), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'det', text: 'Which-Path Detector', pos: c.V3(-0.48, 0.72, 0.24), color: '#ef4444' },
    ]);

    await c.caption('Experiment: Toggle the red which-path detector ON and OFF to compare coherent fringes vs. distinguishable particle bands.', 0, 3);

    await c.experiment({
      instruction: 'What happens to the pattern once it becomes possible to know which slit each electron used?',
      sliders: [
        {
          id: 'det',
          label: 'Which-Path Detector (0=OFF, 1=ON)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setDetector(v >= 0.5),
        },
      ],
      evaluate: ({ det }) => {
        if (det < 0.5) {
          return {
            status: 'fail',
            zoneId: 'path-unobserved',
            headline: 'Detector OFF — Interference Active',
            detail: 'With no path record in the environment, amplitudes stay coherent (|ψ₁ + ψ₂|²). Switch ON to observe collapse.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'path-measured',
          headline: 'Detector ON — Fringes Erased',
          detail: 'Measuring which slit entangles path info with the detector, reducing distribution to two classical bands |ψ₁|² + |ψ₂|².',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Decoherence',
    });

    await c.transferChallenge({
      scenario: 'Quantum Computing Engineering',
      prompt: 'Why must superconducting quantum computers operate inside ultra-cold vacuum shields isolated from stray light and vibrations?',
      options: [
        {
          key: 'D',
          label: 'Any stray interaction acts as a which-path measurement and causes decoherence',
          color: '#ef4444',
        },
        {
          key: 'H',
          label: 'Stray light warms the qubits until they stop superconducting, which is the only real risk',
          color: '#64748b',
          whyWrong: 'Even a single photon can cause decoherence without any heating.',
        },
        {
          key: 'S',
          label: 'Vacuum keeps signals from slowing down, so operations finish before anything notices',
          color: '#f59e0b',
          whyWrong: 'What matters is the environment gaining information about the state.',
        },
        {
          key: 'W',
          label: 'Cold stops the qubits moving, which gives each an exact position and momentum',
          color: '#6366f1',
          whyWrong: 'The uncertainty principle forbids that. The aim is to stop information leaking out.',
        },
      ],
      answerKey: 'D',
      explanation: 'Environment-induced decoherence is the exact same physical mechanism as a which-path slit detector.',
      closingFact: 'Wave visibility and path distinguishability obey Bohr’s Complementarity tradeoff.',
    });
    c.offerNext('Next: Heisenberg Wavepackets →');
  },
};

const ep3: ChapterEpisode<QuantumActors> = {
  id: 'wavepacket',
  number: 3,
  playlistId: 'limits',
  playlistTitle: '02 · Limits & Barriers',
  title: 'Wavepackets & Uncertainty',
  subtitle: 'Squeezing position Δx inevitably spreads momentum Δp',
  artCode: 'Δx · Δp ≥ ħ/2',
  async run(c) {
    c.stage.setMode('wavepacket');
    let sigma = 0.65;
    c.stage.setSigmaX(sigma);

    const drawPlot = (s: number) => {
      const dp = Math.min(1, 0.14 / s);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 40; i++) {
        const dx = 0.14 + (i / 40) * 0.72;
        pts.push([dx, Math.min(1, 0.14 / dx)]);
      }
      c.showGraph({
        title: 'Uncertainty Tradeoff',
        xLabel: 'Position width Δx',
        yLabel: 'Momentum spread Δp',
        xRange: [0.1, 0.9],
        yRange: [0, 1.05],
        series: [{ points: pts, color: '#6366f1', width: 2.5 }],
        marker: { x: s, y: dp, label: `Δx=${s.toFixed(2)}`, color: '#ef4444' },
      });
    };

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'unc', text: () => `Δx = ${sigma.toFixed(2)} · Δp ∝ ${(0.14 / sigma).toFixed(2)}`, pos: c.V3(0, 0.56, 0), color: '#6366f1' },
    ]);
    drawPlot(sigma);

    await c.caption('Experiment: Compare a wide calm wave (well-defined wavelength) against a tightly squeezed pulse!', 0, 3);

    await c.experiment({
      instruction: 'Can you pin down the particle\'s position and keep its momentum sharp too?',
      sliders: [
        {
          id: 'sigmax',
          label: 'Position Width (Δx)',
          min: 0.14,
          max: 0.85,
          step: 0.02,
          value: 0.65,
          onChange: (v) => {
            sigma = v;
            c.stage.setSigmaX(v);
            drawPlot(v);
          },
        },
      ],
      evaluate: ({ sigmax }) => {
        if (sigmax > 0.45) {
          return {
            status: 'fail',
            zoneId: 'unc-wide',
            headline: 'Wide Wavepacket (Uncertain Position)',
            detail: 'Momentum is well-defined, but the electron could be detected anywhere across a broad region.',
          };
        }
        if (sigmax > 0.24) {
          return {
            status: 'fail',
            zoneId: 'unc-mid',
            headline: 'Moderate Localization',
            detail: 'Keep squeezing Δx below 0.24 to force the wavepacket into a steep momentum spread.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'unc-tight',
          headline: 'Tightly Localized — High Δp',
          detail: 'Pinning position sharply requires summing many wavelengths, expanding momentum spread (Δx·Δp ≥ ħ/2).',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Localized Packet',
    });

    await c.transferChallenge({
      scenario: 'Why Atoms Do Not Collapse',
      prompt: 'If a negatively charged electron is strongly attracted to the positive nucleus, why doesn’t it spiral all the way into the tiny nucleus and stop moving?',
      options: [
        {
          key: 'U',
          label: 'Squeezing it into a nucleus would demand enormous kinetic energy',
          color: '#6366f1',
        },
        {
          key: 'G',
          label: 'At very short range the electron and proton repel, which holds them apart',
          color: '#64748b',
          whyWrong: 'Their electrical attraction does not reverse.',
        },
        {
          key: 'F',
          label: 'It does spiral, but keeps reabsorbing its own radiation, so the orbit never decays',
          color: '#f59e0b',
          whyWrong: 'There is no classical orbit. The ground state is set by uncertainty.',
        },
        {
          key: 'M',
          label: 'It moves fast enough that centrifugal force balances the attraction, like a planet',
          color: '#14b8a6',
          whyWrong: 'A classical orbiting charge would radiate and collapse.',
        },
      ],
      answerKey: 'U',
      explanation: 'The ground-state radius of hydrogen balances inward electrostatic attraction against outward quantum confinement kinetic energy. Δx·Δp ≥ ħ/2, so a tiny Δx forces a large Δp.',
      closingFact: 'Zero-point quantum kinetic energy also keeps liquid helium from freezing at normal pressure.',
    });
    c.offerNext('Next: Quantum Tunneling →');
  },
};

const ep4: ChapterEpisode<QuantumActors> = {
  id: 'tunneling',
  number: 4,
  playlistId: 'limits',
  playlistTitle: '02 · Limits & Barriers',
  title: 'Quantum Tunneling',
  subtitle: 'Evanescent wave tails leak exponentially through energy barriers',
  artCode: 'T ≈ e^(−2κL)',
  async run(c) {
    c.stage.setMode('tunneling');
    let width = 0.78;
    c.stage.setBarrierWidth(width);
    c.hideGraph();

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'bar', text: () => `T ≈ ${(c.stage.getTunnelTransmission() * 100).toFixed(0)}%`, pos: c.V3(0, 0.56, 0), color: '#f59e0b' },
      { id: 'trans', text: 'Transmitted ψ', pos: c.V3(0.85, 0.35, 0), color: '#14b8a6' },
    ]);

    await c.caption('Experiment: Test thick barriers (near-zero leak) vs. ultra-thin barriers where the evanescent wave emerges strong.', 0, 3);

    await c.experiment({
      instruction: 'How thick must the barrier be before almost nothing gets through?',
      sliders: [
        {
          id: 'barrier',
          label: 'Barrier Width (L)',
          min: 0.18,
          max: 0.95,
          step: 0.02,
          value: 0.78,
          onChange: (v) => {
            width = v;
            c.stage.setBarrierWidth(v);
          },
        },
      ],
      evaluate: ({ barrier }) => {
        const pct = Math.round(Math.exp(-3.1 * barrier) * 100);
        if (barrier > 0.55) {
          return {
            status: 'fail',
            zoneId: 'tunnel-blocked',
            headline: `Thick Barrier (T ≈ ${pct}% — Blocked)`,
            detail: 'The wavefunction decays almost to zero before reaching the far wall.',
          };
        }
        if (barrier > 0.3) {
          return {
            status: 'fail',
            zoneId: 'tunnel-weak',
            headline: `Weak Leak (T ≈ ${pct}%)`,
            detail: 'A faint probability tail survives, but thin L below 0.30 for strong tunneling current.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'tunnel-strong',
          headline: `Strong Tunneling Current (T ≈ ${pct}%)`,
          detail: 'Because transmission falls as e⁻²ᵏᴸ, thinning the barrier boosts tunneling exponentially.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Tunneling Gap',
    });

    await c.transferChallenge({
      scenario: '2-Nanometer Microchip Engineering',
      prompt: 'When chipmakers shrink transistor insulating gates too thin (~1 nm), chips leak power and overheat even when switched OFF. What causes this leakage?',
      options: [
        {
          key: 'T',
          label: 'Electrons quantum-tunnel straight through the very thin oxide barrier',
          color: '#f59e0b',
        },
        {
          key: 'M',
          label: 'Heat gives some electrons enough energy to jump over the oxide barrier',
          color: '#64748b',
          whyWrong: 'This leakage persists when cool and rises steeply as the layer thins: it is tunneling.',
        },
        {
          key: 'W',
          label: 'Such thin layers always have pinholes that form tiny metal wires straight through',
          color: '#ef4444',
          whyWrong: 'Even a flawless oxide this thin leaks.',
        },
        {
          key: 'S',
          label: 'The gate’s field is strong enough to break down the oxide permanently',
          color: '#6366f1',
          whyWrong: 'The leakage appears at normal voltages without breakdown.',
        },
      ],
      answerKey: 'T',
      explanation: 'Quantum tunneling sets a fundamental atomic-scale limit on transistor gate thickness — and is also how Flash SSDs store bits and how the Sun fuses hydrogen! Transmission falls off roughly as e⁻²ᵏᴸ.',
      closingFact: 'You completed Physics Tier 2: Quantum Wave-Particle Duality.',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-bar',
          label: 'Barrier Width (L)',
          min: 0.18,
          max: 0.95,
          step: 0.02,
          value: width,
          onChange: (v) => {
            width = v;
            c.stage.setBarrierWidth(v);
          },
        },
      ],
      'Free Explore — Adjust barrier width & orbit 3D view',
    );
    c.offerNext('Restart Quantum Chapter ↺');
  },
};

export const QUANTUM_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'interference', code: 'Playlist 01', title: 'Wave Interference', color: '#6366f1', episodeIds: ['double-slit', 'which-path'] },
  { id: 'limits', code: 'Playlist 02', title: 'Limits & Barriers', color: '#0ea5e9', episodeIds: ['wavepacket', 'tunneling'] },
];

export const QUANTUM_EPISODES: Array<ChapterEpisode<QuantumActors>> = [ep1, ep2, ep3, ep4];

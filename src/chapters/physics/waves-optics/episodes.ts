import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { WavesStage } from './stage';

export interface PhysicsActors {
  stage: WavesStage;
}

const ep1: ChapterEpisode<PhysicsActors> = {
  id: 'wave-types',
  number: 1,
  playlistId: 'mech',
  playlistTitle: '01 · Wave Motion',
  title: 'Transverse & Longitudinal',
  subtitle: 'How energy sweeps forward while local particles oscillate in place',
  artCode: 'TRANSVERSE ↕ · LONGITUDINAL ↔',
  async run(c) {
    c.stage.amplitude = 0.28;
    c.stage.frequency = 1.5;
    c.stage.setMode('transverse');

    c.shot({ target: c.V3(0, 0.14, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    await c.caption('Watch the amber particle: it bobs straight up and down while the wave sweeps right.', 0, 4);
    await c.wait(2.2);

    await c.caption('When particle vibration is perpendicular to travel, you have a transverse wave — like light or ripples.', 1, 4);
    await c.wait(2.1);

    await c.caption('Switch to a longitudinal wave (like sound) and compare how the amber bead moves.', 2, 4);
    await c.choose([{ key: 'L', label: 'Switch to Longitudinal ↔', color: '#6366f1' }]);
    c.stage.setMode('longitudinal');
    c.audio.chime();
    await c.caption('Now particles oscillate parallel to wave travel, creating traveling compression pulses.', 3, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Test S-Wave vs P-Wave Transmission',
      instruction: 'Which kind of seismic wave can cross a liquid? Use that to work out what Earth\'s outer core must be.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Solid Transmission',
      sliders: [
        {
          id: 'rigidity',
          label: 'Medium Shear Rigidity (0=Liquid, 1=Solid)',
          min: 0,
          max: 1,
          step: 0.25,
          value: 0,
          onChange: (v) => c.stage.setMode(v < 0.5 ? 'longitudinal' : 'transverse'),
        },
      ],
      evaluate: ({ rigidity }) => {
        if (rigidity < 0.5) {
          return {
            status: 'fail',
            zoneId: 's-wave-shadow',
            headline: 'Liquid Medium — S-Wave Shadow Zone',
            detail: 'Liquids support longitudinal compression (P-waves) but lack shear rigidity, blocking transverse S-waves completely.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'both-waves-pass',
          headline: 'Solid Medium — Both P & S Waves Transmit!',
          detail: 'Elastic shear restoring force allows transverse particle oscillation while compression carries longitudinal waves.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Seismology & Earth’s Core',
      prompt: 'During an earthquake, transverse S-waves disappear completely when they hit Earth’s liquid outer core, while longitudinal P-waves pass right through. Why?',
      options: [
        {
          key: 'S',
          label: 'Liquids cannot resist shearing, so sideways S-waves cannot travel through them',
          color: '#6366f1',
        },
        {
          key: 'L',
          label: 'Flow in the liquid core scrambles the S-wave’s direction until it averages to zero',
          color: '#64748b',
          whyWrong: 'The flow is far too slow to matter.',
        },
        {
          key: 'T',
          label: 'The outer core is so dense that it absorbs sideways waves completely',
          color: '#f59e0b',
          whyWrong: 'The solid inner core is denser still and can carry S-waves.',
        },
        {
          key: 'P',
          label: 'S-waves slow so much in the liquid that they arrive too late to be recorded',
          color: '#14b8a6',
          whyWrong: 'They cannot travel through a liquid at all.',
        },
      ],
      answerKey: 'S',
      explanation: 'Shear (transverse) waves require a solid restoring force; observing S-wave shadow zones proved Earth’s outer core is liquid!',
      closingFact: 'Waves transmit energy and information without transporting bulk matter.',
    });
    c.offerNext('Next: Amplitude & Frequency →');
  },
};

const ep2: ChapterEpisode<PhysicsActors> = {
  id: 'wave-params',
  number: 2,
  playlistId: 'mech',
  playlistTitle: '01 · Wave Motion',
  title: 'Amplitude & Frequency',
  subtitle: 'Explore wave energy (E ∝ A²) and wavelength compression (v = f·λ)',
  artCode: 'y = A sin(kx − ωt)',
  async run(c) {
    c.stage.setMode('transverse');
    c.stage.amplitude = 0.2;
    c.stage.frequency = 1.2;

    const plot = () => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * Math.PI * 2;
        pts.push([x, c.stage.amplitude * Math.sin(x * c.stage.frequency)]);
      }
      c.showGraph({
        title: 'Wave Snapshot',
        xLabel: 'x',
        yLabel: 'y(x)',
        xRange: [0, Math.PI * 2],
        yRange: [-0.5, 0.5],
        series: [{ points: pts, color: '#6366f1', width: 2.4 }],
      });
    };

    c.shot({ target: c.V3(0, 0.14, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'wave', text: () => `A = ${c.stage.amplitude.toFixed(2)} · f = ${c.stage.frequency.toFixed(1)} Hz · E ∝ ${(c.stage.amplitude * c.stage.amplitude * 100).toFixed(0)}`, pos: c.V3(0, 0.64, 0), color: '#6366f1' },
    ]);
    plot();
    await c.caption('Experiment: Tune both Amplitude and Frequency to build a high-energy, short-wavelength pulse.', 0, 3);

    await c.experiment({
      instruction: 'Which control changes how strong the wave is, and which changes how often it arrives?',
      sliders: [
        {
          id: 'amp',
          label: 'Amplitude (A)',
          min: 0.1,
          max: 0.45,
          step: 0.02,
          value: 0.2,
          onChange: (v) => {
            c.stage.amplitude = v;
            plot();
          },
        },
        {
          id: 'freq',
          label: 'Frequency (f)',
          min: 0.8,
          max: 3.0,
          step: 0.1,
          value: 1.2,
          unit: ' Hz',
          onChange: (v) => {
            c.stage.frequency = v;
            plot();
          },
        },
      ],
      evaluate: ({ amp, freq }) => {
        if (amp < 0.36 && freq < 2.2) {
          return {
            status: 'fail',
            zoneId: 'wave-low-both',
            headline: 'Low Energy & Long Wavelength',
            detail: 'Both A and f are low — peaks stay gentle and cycles spread wide apart.',
          };
        }
        if (amp < 0.36) {
          return {
            status: 'fail',
            zoneId: 'wave-low-amp',
            headline: 'Fast Cycles, Weak Energy',
            detail: 'Frequency packed the wavelengths tight, but energy scales with A² — raise Amplitude above 0.36.',
          };
        }
        if (freq < 2.2) {
          return {
            status: 'fail',
            zoneId: 'wave-low-freq',
            headline: 'High Energy, Long Wavelength',
            detail: 'Amplitude carries high energy, but wavelengths are still wide — raise Frequency ≥ 2.2 Hz.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'wave-high-pulse',
          headline: 'High-Energy Short-Wavelength Wave',
          detail: 'Strong amplitude (E ∝ A²) combined with tight rapid cycles (λ = v/f).',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Wave Parameters',
    });

    await c.transferChallenge({
      scenario: 'Coastal Tsunami Engineering',
      prompt: 'A coastal gauge records Wave B with 3× the amplitude of Wave A at the same wavelength. How much more energy per unit area does Wave B deliver to a seawall?',
      options: [
        { key: '9', label: '9× the energy (since E ∝ A²)', color: '#6366f1' },
        { key: '3', label: '3× the energy (linear with height)', color: '#14b8a6', whyWrong: 'Wave energy scales with the SQUARE of amplitude (3² = 9), not linearly.' },
        { key: '1', label: 'The exact same energy because wavelength didn’t change', color: '#f59e0b', whyWrong: 'Amplitude directly determines wave energy independent of wavelength.' },
        { key: '6', label: '6× the energy (2 × 3)', color: '#64748b', whyWrong: 'Square the ratio (3² = 9), rather than multiplying by 2.' },
      ],
      answerKey: '9',
      explanation: 'Because E ∝ A², tripling wave height multiplies destructive impact energy ninefold.',
      closingFact: 'In sound, amplitude governs loudness while frequency governs musical pitch.',
    });

    c.sandboxSliders([
      { id: 'amp-free', label: 'Amplitude (A)', min: 0.1, max: 0.45, step: 0.01, value: c.stage.amplitude, onChange: (v) => { c.stage.amplitude = v; plot(); } },
      { id: 'freq-free', label: 'Frequency (f)', min: 0.8, max: 2.8, step: 0.1, value: c.stage.frequency, unit: ' Hz', onChange: (v) => { c.stage.frequency = v; plot(); } },
    ], 'Free Explore — Tune A & f or drag 3D wave');
    c.offerNext('Next: Superposition & Interference →');
  },
};

const ep3: ChapterEpisode<PhysicsActors> = {
  id: 'superposition',
  number: 3,
  playlistId: 'optics',
  playlistTitle: '02 · Interference & Light',
  title: 'Superposition & Interference',
  subtitle: 'Diagnose constructive boost vs. destructive noise cancellation',
  artCode: 'Δφ = π → CANCEL',
  async run(c) {
    c.stage.amplitude = 0.26;
    c.stage.frequency = 1.5;
    c.stage.phase = 0;
    c.stage.setMode('superposition');

    const plotSum = () => {
      const w1: Array<[number, number]> = [];
      const w2: Array<[number, number]> = [];
      const sum: Array<[number, number]> = [];
      for (let i = 0; i <= 44; i++) {
        const x = (i / 44) * Math.PI * 2;
        const y1 = 0.25 * Math.sin(x * 1.5);
        const y2 = 0.25 * Math.sin(x * 1.5 + c.stage.phase);
        w1.push([x, y1]);
        w2.push([x, y2]);
        sum.push([x, y1 + y2]);
      }
      c.showGraph({
        title: 'Superposition (Wave 1 + Wave 2)',
        xLabel: 'x',
        yLabel: 'y₁+y₂',
        xRange: [0, Math.PI * 2],
        yRange: [-0.55, 0.55],
        series: [
          { points: w1, color: '#94a3b8', width: 1.4, dashed: true },
          { points: w2, color: '#0ea5e9', width: 1.4, dashed: true },
          { points: sum, color: '#6366f1', width: 2.6 },
        ],
      });
    };

    c.shot({ target: c.V3(0, 0.14, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    plotSum();
    await c.caption('Two waves occupying the same space add algebraically at every point: y_sum = y₁ + y₂.', 0, 3);
    await c.wait(2.1);

    await c.predict(
      'Prediction: What happens when two identical loud waves meet shifted by half a cycle (180°)?',
      [
        { key: 'S', label: 'They erase each other into flat silence', color: '#6366f1' },
        { key: 'L', label: 'They add up to twice the loudness', color: '#f59e0b' },
      ],
      'S',
      'Test both constructive boost (0°) and destructive cancellation (180°) on the phase dial!',
      'Test it right now — compare 0° constructive amplification against 180° cancellation!',
    );

    await c.experiment({
      instruction: 'Can you add a second wave and get silence?',
      sliders: [
        {
          id: 'phase',
          label: 'Phase Shift (Δφ)',
          min: 0,
          max: 180,
          step: 5,
          value: 0,
          unit: '°',
          onChange: (deg) => {
            c.stage.phase = (deg * Math.PI) / 180;
            plotSum();
          },
        },
      ],
      evaluate: ({ phase }) => {
        if (phase < 40) {
          return {
            status: 'fail',
            zoneId: 'interf-constructive',
            headline: 'Constructive Boost (Louder!)',
            detail: 'Crests align with crests, doubling the cabin roar instead of silencing it.',
          };
        }
        if (phase < 170) {
          return {
            status: 'fail',
            zoneId: 'interf-partial',
            headline: 'Partial Cancellation (Residual Hum)',
            detail: 'Out of phase enough to dampen peaks, but noticeable wave energy still leaks through.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'interf-destructive',
          headline: 'Total Destructive Silence (180°)',
          detail: 'Every positive crest meets an equal negative trough, flattening the resultant wave to zero.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Anti-Noise Phase',
    });

    await c.transferChallenge({
      scenario: 'Active Noise-Canceling Headphones Debug',
      prompt: 'An engineer’s headphone firmware has a tiny processing delay that accidentally outputs the anti-wave at Δφ = 0° instead of 180° for 500 Hz engine hum. What does the passenger hear?',
      options: [
        { key: 'L', label: 'The hum gets LOUDER, because the two waves now add together', color: '#ef4444' },
        { key: 'S', label: 'Total silence, because an anti-wave cancels the original whatever small delay it has', color: '#64748b', whyWrong: 'With a phase difference of zero the waves reinforce everywhere.' },
        { key: 'P', label: 'The pitch shifts upward to 1,000 Hz', color: '#f59e0b', whyWrong: 'Superposition of identical frequencies keeps the same 500 Hz frequency.' },
        { key: 'N', label: 'No change, because the delayed wave only overlaps the hum for part of each cycle', color: '#14b8a6', whyWrong: 'The two waves overlap continuously.' },
      ],
      answerKey: 'L',
      explanation: 'That is why ANC microphones and DSP chips must respond in microseconds — phase error turns silence into amplification!',
      closingFact: 'Superposition applies equally to sound, water ripples, radio antennas, and quantum wavefunctions.',
    });
    c.hideGraph();
    c.offerNext('Next: Refraction Across Media →');
  },
};

const ep4: ChapterEpisode<PhysicsActors> = {
  id: 'refraction',
  number: 4,
  playlistId: 'optics',
  playlistTitle: '02 · Interference & Light',
  title: 'Refraction Across Media',
  subtitle: 'Snell’s Law: bend light by tuning refractive index n₂',
  artCode: 'n₁ sin θ₁ = n₂ sin θ₂',
  async run(c) {
    c.stage.indexN2 = 1.05;
    c.stage.setMode('refraction');

    c.shot({ target: c.V3(0, -0.05, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'n2', text: () => `n₂ = ${c.stage.indexN2.toFixed(2)}`, pos: c.V3(0.55, -0.35, 0), color: '#ef4444' },
    ]);
    await c.caption('Light slows down when entering water, glass, or diamond — and that speed drop bends its trajectory.', 0, 3);
    await c.wait(2.1);

    await c.experiment({
      instruction: 'How does the light\'s path change as the second material gets optically denser?',
      sliders: [
        {
          id: 'n2',
          label: 'Refractive Index (n₂)',
          min: 1.0,
          max: 2.45,
          step: 0.05,
          value: 1.05,
          onChange: (v) => {
            c.stage.indexN2 = v;
          },
        },
      ],
      evaluate: ({ n2 }) => {
        if (n2 < 1.2) {
          return {
            status: 'fail',
            zoneId: 'refract-air',
            headline: 'Nearly Unbent (Air-like n₂)',
            detail: 'With n₂ ≈ n₁, light barely slows down and travels almost straight through.',
          };
        }
        if (n2 < 1.95) {
          return {
            status: 'fail',
            zoneId: 'refract-glass',
            headline: 'Moderate Bending (Water / Glass)',
            detail: 'Noticeable bending toward the normal, but not yet high-index optical material (≥2.0).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'refract-diamond',
          headline: 'Steep High-Index Bending (n₂ ≥ 2.0)',
          detail: 'Light slows dramatically inside the dense optical medium, bending steeply toward the vertical normal.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock High-Index Medium',
    });

    await c.transferChallenge({
      scenario: 'Fiber-Optic Cable Design',
      prompt: 'Light inside a glass fiber core (n = 1.50) hits the outer cladding boundary at a shallow angle. To trap light via total internal reflection, what must the cladding index n_clad be?',
      options: [
        { key: 'L', label: 'Lower than the core, so light can be totally reflected back', color: '#ef4444' },
        { key: 'H', label: 'Higher than the core (e.g. n_clad ≈ 2.40) so light bends into the cladding', color: '#64748b', whyWrong: 'A higher-index cladding pulls rays OUT of the core instead of trapping them.' },
        { key: 'E', label: 'Identical to the core (n_clad = 1.50)', color: '#f59e0b', whyWrong: 'Matching indices eliminates the optical boundary so light leaks straight out.' },
        { key: 'Z', label: 'Any value, since total internal reflection depends only on how shallow the angle is', color: '#6366f1', whyWrong: 'It also requires the outer index to be lower than the core’s.' },
      ],
      answerKey: 'L',
      explanation: 'Total internal reflection only occurs when light tries to enter a FASTER (lower-n) medium past the critical angle. A typical value is 1.46 against a core of 1.50.',
      closingFact: 'The same Snell’s Law traps sparkle inside diamonds and carries internet traffic under oceans.',
    });

    c.sandboxSliders([
      { id: 'n2-free', label: 'Refractive Index (n₂)', min: 1.0, max: 2.45, step: 0.05, value: c.stage.indexN2, onChange: (v) => { c.stage.indexN2 = v; } },
    ], 'Free Explore — Adjust n₂ (1.0 air → 2.42 diamond)');
    c.offerNext('Restart Physics Chapter ↺');
  },
};

export const PHYSICS_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'mech', code: 'Playlist 01', title: 'Wave Motion', color: '#6366f1', episodeIds: ['wave-types', 'wave-params'] },
  { id: 'optics', code: 'Playlist 02', title: 'Interference & Light', color: '#ef4444', episodeIds: ['superposition', 'refraction'] },
];

export const PHYSICS_EPISODES: Array<ChapterEpisode<PhysicsActors>> = [ep1, ep2, ep3, ep4];

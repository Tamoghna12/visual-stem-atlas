import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { EmStage } from './stage';

export interface EmActors {
  stage: EmStage;
}

const ep1: ChapterEpisode<EmActors> = {
  id: 'flux-loop',
  number: 1,
  playlistId: 'induction',
  playlistTitle: '01 · Faraday & Lenz',
  title: 'Magnetic Flux Through a Loop',
  subtitle: 'Explore Φ_B = B·A·cos(θ) from maximum capture to edge-on zero',
  artCode: 'Φ_B = B·A·cos(θ)',
  async run(c) {
    c.stage.setMode('flux');
    let deg = 10;
    c.stage.setTiltDeg(deg);

    const drawFlux = (t: number) => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 30; i++) {
        const ang = (i / 30) * 90;
        pts.push([ang, Math.cos((ang * Math.PI) / 180) * 100]);
      }
      c.showGraph({
        title: 'Magnetic Flux vs. Tilt',
        xLabel: 'Loop Tilt θ (°)',
        yLabel: 'Flux (%)',
        xRange: [0, 90],
        yRange: [0, 105],
        series: [{ points: pts, color: '#f59e0b', width: 2.5 }],
        marker: { x: t, y: Math.cos((t * Math.PI) / 180) * 100, label: `${Math.round(Math.cos((t * Math.PI) / 180) * 100)}%`, color: '#0ea5e9' },
      });
    };
    drawFlux(deg);

    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.32, 0.32, 0.89), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'fl', text: () => `Φ_B = ${Math.round(c.stage.getFluxFraction() * 100)}%`, pos: c.V3(0, 0.72, 0), color: '#f59e0b' },
    ]);

    await c.caption('Experiment: Rotate the golden loop from face-on (maximum flux) to edge-on (zero flux).', 0, 3);

    await c.experiment({
      sliders: [
        {
          id: 'tilt',
          label: 'Coil Tilt (θ)',
          min: 0,
          max: 90,
          step: 2,
          value: 10,
          unit: '°',
          onChange: (v) => {
            deg = v;
            c.stage.setTiltDeg(v);
            drawFlux(v);
          },
        },
      ],
      evaluate: ({ tilt }) => {
        if (tilt < 35) {
          return {
            status: 'fail',
            zoneId: 'flux-high',
            headline: 'High Flux Capture',
            detail: 'Most cyan field lines still pierce straight through the loop interior.',
          };
        }
        if (tilt < 84) {
          return {
            status: 'fail',
            zoneId: 'flux-partial',
            headline: 'Partial Flux Threading',
            detail: 'The projected opening is narrowing — keep tilting until the coil lies edge-on.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'flux-zero',
          headline: 'Zero Magnetic Flux (Edge-On 90°)',
          detail: 'Field lines skim parallel to the loop face (cos 90° = 0), threading zero flux through the coil.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Zero-Flux Angle',
    });

    await c.transferChallenge({
      scenario: 'Wireless Phone Charging Pad',
      prompt: 'A smartphone’s internal receiver coil sits flat against its back glass. Why does placing the phone standing upright (90° edge-on) on a flat wireless charger fail to charge?',
      options: [
        {
          key: 'Z',
          label: 'The pad’s vertical B-field runs parallel to the upright coil face (θ = 90°), giving zero magnetic flux linkage',
          color: '#f59e0b',
        },
        {
          key: 'G',
          label: 'Gravity pulls electrons downward out of the phone battery',
          color: '#64748b',
          whyWrong: 'Wireless charging relies on magnetic flux linkage Φ_B = B·A·cos(θ), not gravity.',
        },
        {
          key: 'T',
          label: 'Standing upright reverses alternating current into direct current',
          color: '#6366f1',
          whyWrong: 'Orientation scales flux by cos(θ); it does not rectify AC into DC.',
        },
        {
          key: 'B',
          label: 'Glass blocks magnetic fields when tilted vertically',
          color: '#14b8a6',
          whyWrong: 'Non-magnetic glass is transparent to magnetic fields at any angle.',
        },
      ],
      answerKey: 'Z',
      explanation: 'Maximizing wireless power transfer requires aligning receiver and transmitter coil faces (θ ≈ 0°).',
      closingFact: 'Continuously spinning a coil oscillates Φ_B(t) = BA cos(ωt) — the basis of AC generators.',
    });
    c.offerNext('Next: Faraday’s Law Coil →');
  },
};

const ep2: ChapterEpisode<EmActors> = {
  id: 'faraday-coil',
  number: 2,
  playlistId: 'induction',
  playlistTitle: '01 · Faraday & Lenz',
  title: 'Faraday’s Law in Action',
  subtitle: 'Changing flux (dΦ_B/dt) — not a parked magnet — induces voltage',
  artCode: 'ℰ = −N dΦ_B/dt',
  async run(c) {
    c.stage.setMode('coil');
    c.hideGraph();
    c.stage.setMagnetX(-0.85);

    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.18, 0.24, 0.95), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'emf', text: () => `Induced EMF: ${(c.stage.getEmf() * 100).toFixed(0)}%`, pos: c.V3(0, 0.68, 0), color: '#38bdf8' },
    ]);

    await c.caption('Experiment: Park the magnet still at the center (0 voltage!), then plunge it swiftly across the copper solenoid.', 0, 3);

    await c.experiment({
      sliders: [
        {
          id: 'mag',
          label: 'Bar Magnet Position',
          min: -1.0,
          max: 1.0,
          step: 0.05,
          value: -0.85,
          onChange: (v) => c.stage.setMagnetX(v),
        },
      ],
      evaluate: ({ mag }) => {
        if (mag < -0.3) {
          return {
            status: 'fail',
            zoneId: 'mag-outside-left',
            headline: 'Outside Solenoid (Low Flux)',
            detail: 'Push the magnet into and across the copper windings to drive a sharp flux change.',
          };
        }
        if (mag < 0.7) {
          return {
            status: 'fail',
            zoneId: 'mag-parked-mid',
            headline: 'Notice: Static Magnet = 0V',
            detail: 'Even right inside the coil, stopping motion makes dΦ_B/dt = 0! Sweep all the way past +0.70.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'mag-swept',
          headline: 'Full Solenoid Sweep Complete',
          detail: 'Changing magnetic flux across all N coil turns drove an electric current pulse without a battery.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Induced Pulse',
    });

    await c.transferChallenge({
      scenario: 'Power Transformer Diagnostics',
      prompt: 'An engineer hooks a standard 12 V DC car battery directly to a step-up power transformer expecting 120 V output. Instead, the secondary coil reads 0 V after the first millisecond. Why?',
      options: [
        {
          key: 'C',
          label: 'Steady DC produces a constant magnetic field (dΦ_B/dt = 0), so Faraday’s Law induces zero voltage',
          color: '#38bdf8',
        },
        {
          key: 'W',
          label: 'Transformers only work above 100 volts',
          color: '#64748b',
          whyWrong: 'Transformers step small AC signals too — the requirement is CHANGING current (AC), not high voltage.',
        },
        {
          key: 'R',
          label: 'Copper wires refuse to carry direct current',
          color: '#f59e0b',
          whyWrong: 'Copper conducts DC easily; steady DC simply fails to induce voltage in the secondary winding.',
        },
        {
          key: 'M',
          label: 'Iron cores melt instantly when touched by DC',
          color: '#ef4444',
          whyWrong: 'The physical reason secondary output drops to zero is dΦ_B/dt = 0.',
        },
      ],
      answerKey: 'C',
      explanation: 'That is the exact reason our global electrical grid uses Alternating Current (AC) — transformers need continuously changing flux!',
      closingFact: 'Wind turbines, hydro dams, and electric guitar pickups all run on Faraday’s Law.',
    });
    c.offerNext('Next: Lenz’s Law Pushback →');
  },
};

const ep3: ChapterEpisode<EmActors> = {
  id: 'lenz-law',
  number: 3,
  playlistId: 'induction',
  playlistTitle: '01 · Faraday & Lenz',
  title: 'Lenz’s Law Pushback',
  subtitle: 'Why induced currents always oppose the motion that created them',
  artCode: '− dΦ_B / dt',
  async run(c) {
    c.stage.setMode('coil');
    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.18, 0.24, 0.95), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'lenz', text: 'Opposing B_induced', pos: c.V3(0, 0.68, 0), color: '#ef4444' },
    ]);

    await c.caption('Why is there a minus sign in ℰ = −N dΦ_B/dt? Because energy cannot appear for free.', 0, 3);
    await c.wait(2.1);

    await c.caption('Push a North pole IN and the coil’s induced current creates a repelling North face; pull it OUT and the coil attracts it back.', 1, 3);
    await c.wait(2.2);

    await c.experiment({
      title: 'Test Lenz’s Law Opposition',
      instruction: 'Hold the magnet stationary (zero flux change), then plunge it swiftly to induce an opposing Lenz magnetic pushback.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Opposing Pushback',
      sliders: [
        {
          id: 'plungeRate',
          label: 'Magnet Speed (|dΦ_B / dt|)',
          min: 0,
          max: 100,
          step: 5,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setMagnetX(-0.75 + (v / 100) * 1.1),
        },
      ],
      evaluate: ({ plungeRate }) => {
        if (plungeRate < 20) {
          return {
            status: 'fail',
            zoneId: 'no-flux-change',
            headline: 'Zero Motion — Zero Induced Current',
            detail: 'Even a strong stationary magnet yields dΦ_B/dt = 0, so no eddy current or Lenz braking force develops.',
          };
        }
        if (plungeRate < 55) {
          return {
            status: 'fail',
            zoneId: 'weak-pushback',
            headline: `Weak Pushback (${plungeRate}%) — Modest Braking`,
            detail: 'Slow flux change induces only slight opposing EMF (−N dΦ_B/dt). Increase speed to feel strong Lenz opposition.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'lenz-opposition',
          headline: `Strong Opposing Field (${plungeRate}%) — Braking Active!`,
          detail: 'Rapid flux change induces strong circular currents whose B_induced pushes back to conserve energy.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Roller Coaster Magnetic Brakes & EVs',
      prompt: 'A heavy neodymium magnet dropped straight down a vertical copper pipe falls weirdly slowly — even though copper is non-magnetic. What brakes the magnet?',
      options: [
        {
          key: 'E',
          label: 'Falling flux induces circular eddy currents in copper whose magnetic field pushes UP against the magnet (Lenz’s Law)',
          color: '#ef4444',
        },
        {
          key: 'S',
          label: 'Static air friction inside narrow copper pipes is 50× stronger than in plastic pipes',
          color: '#64748b',
          whyWrong: 'A non-magnetic steel weight of the same size drops normally down the exact same copper pipe.',
        },
        {
          key: 'C',
          label: 'Copper is ferromagnetic like iron and glues the magnet to the wall',
          color: '#f59e0b',
          whyWrong: 'Copper is not ferromagnetic — a stationary magnet does not stick to copper at all.',
        },
        {
          key: 'G',
          label: 'Gravity weakens inside metallic cylinders',
          color: '#6366f1',
          whyWrong: 'Metals do not shield gravity; opposing Lenz eddy currents dissipate kinetic energy as mild heat.',
        },
      ],
      answerKey: 'E',
      explanation: 'Eddy-current braking needs zero contact pads and never wears out — and electric vehicles harvest that exact Lenz resistance to recharge batteries!',
      closingFact: 'Lenz’s Law is conservation of energy wearing a magnetic costume.',
    });
    c.offerNext('Next: Self-Sustaining Light Waves →');
  },
};

const ep4: ChapterEpisode<EmActors> = {
  id: 'em-wave',
  number: 4,
  playlistId: 'light',
  playlistTitle: '02 · Light & Maxwell',
  title: 'Self-Sustaining EM Waves',
  subtitle: 'Changing E creates B, changing B creates E — racing at c',
  artCode: 'E ⊥ B ⊥ c',
  async run(c) {
    c.stage.setMode('wave');
    let spd = 1.0;
    c.stage.setWaveSpeed(spd);

    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.32, 0.28, 0.9), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'ef', text: 'Electric Field E (vertical)', pos: c.V3(-0.6, 0.72, 0), color: '#6366f1' },
      { id: 'bf', text: 'Magnetic Field B (horizontal)', pos: c.V3(0.6, -0.58, 0), color: '#ef4444' },
    ]);

    await c.caption('Maxwell united electricity and magnetism: a changing B induces E, and a changing E induces B — forever leapfrogging through vacuum!', 0, 3);
    await c.wait(2.3);

    await c.experiment({
      title: 'Couple E and B Fields in Vacuum',
      instruction: 'Misalign the phase offset between oscillating E and B fields (breaking self-regeneration), then lock in 0° in-phase propagation.',
      requireFailureExploration: true,
      commitLabel: 'Lock In EM Wave',
      sliders: [
        {
          id: 'phaseOffset',
          label: 'E–B Phase Offset',
          min: 0,
          max: 90,
          step: 15,
          value: 90,
          unit: '°',
          onChange: (v) => c.stage.setWaveSpeed(v === 0 ? 1.2 : 0.35),
        },
        {
          id: 'speedMult',
          label: 'Wave Speed Multiplier',
          min: 0.3,
          max: 2.2,
          step: 0.1,
          value: 1.0,
          unit: '×',
          onChange: (v) => {
            spd = v;
            c.stage.setWaveSpeed(v);
          },
        },
      ],
      evaluate: ({ phaseOffset }) => {
        if (phaseOffset > 15) {
          return {
            status: 'fail',
            zoneId: 'fields-decoupled',
            headline: `Out of Phase (${phaseOffset}°) — Self-Regeneration Fails`,
            detail: 'A vacuum electromagnetic wave requires perpendicular E and B fields oscillating together in phase to sustain travel at c.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'em-wave-propagating',
          headline: 'In-Phase Coupling (0°) — Racing at c!',
          detail: 'Changing E and perpendicular B mutually regenerate each other across empty vacuum with zero material medium needed.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'Space Communications & Polarized Sunglasses',
      prompt: 'Radio signals from Voyager 1 travel billions of kilometers across empty space where there is no air or water. How can an electromagnetic wave propagate through total vacuum?',
      options: [
        {
          key: 'S',
          label: 'Oscillating perpendicular E and B fields continuously regenerate each other without needing any material medium',
          color: '#6366f1',
        },
        {
          key: 'A',
          label: 'Deep space is filled with invisible air molecules that vibrate longitudinally',
          color: '#64748b',
          whyWrong: 'Sound requires a material medium and cannot cross space; EM waves are self-sustaining fields.',
        },
        {
          key: 'P',
          label: 'The spacecraft shoots tiny copper wires back toward Earth',
          color: '#f59e0b',
          whyWrong: 'Radio waves are electromagnetic radiation traveling at c = 1/√(μ₀ε₀).',
        },
        {
          key: 'G',
          label: 'Electric fields travel alone while magnetic fields stay behind on the antenna',
          color: '#ef4444',
          whyWrong: 'A vacuum EM wave strictly couples both perpendicular E and B oscillations in phase.',
        },
      ],
      answerKey: 'S',
      explanation: 'Maxwell’s equations predicted c = 1/√(μ₀ε₀) ≈ 3×10⁸ m/s — proving that visible light itself is an electromagnetic wave!',
      closingFact: 'You completed Physics Tier 3: Electromagnetic Induction & Fields.',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-spd',
          label: 'Wave Speed Multiplier',
          min: 0.3,
          max: 2.2,
          step: 0.1,
          value: spd,
          unit: '×',
          onChange: (v) => {
            spd = v;
            c.stage.setWaveSpeed(v);
          },
        },
      ],
      'Free Explore — Orbit E ⊥ B fields in 3D space',
    );
    c.offerNext('Restart EM Induction ↺');
  },
};

export const EM_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'induction', code: 'Playlist 01', title: 'Faraday & Lenz', color: '#f59e0b', episodeIds: ['flux-loop', 'faraday-coil', 'lenz-law'] },
  { id: 'light', code: 'Playlist 02', title: 'Light & Maxwell', color: '#6366f1', episodeIds: ['em-wave'] },
];

export const EM_EPISODES: Array<ChapterEpisode<EmActors>> = [ep1, ep2, ep3, ep4];

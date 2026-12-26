import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { NeuronStage } from './stage';

export interface NeuronActors {
  stage: NeuronStage;
}

function drawVmPlot(c: any, phase: number, stage: NeuronStage) {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 50; i++) {
    const p = i / 50;
    pts.push([p * 4, stage.getVoltageMv(p)]);
  }
  const vm = stage.getVoltageMv(phase);
  c.showGraph({
    title: 'Membrane Potential Vₘ(t)',
    xLabel: 'Time (ms)',
    yLabel: 'mV',
    xRange: [0, 4],
    yRange: [-95, 45],
    series: [{ points: pts, color: '#14b8a6', width: 2.5 }],
    marker: { x: phase * 4, y: vm, label: `${Math.round(vm)} mV`, color: vm >= -55 ? '#f59e0b' : '#6366f1' },
  });
}

const ep1: ChapterEpisode<NeuronActors> = {
  id: 'resting-battery',
  number: 1,
  playlistId: 'spike',
  playlistTitle: '01 · The Electrical Spike',
  title: 'The Resting Battery (−70 mV)',
  subtitle: 'How the Na⁺/K⁺ pump charges every neuron before it fires',
  artCode: '−70 mV REST',
  async run(c) {
    c.stage.setMode('membrane');
    c.stage.setPhase(0);
    drawVmPlot(c, 0, c.stage);

    c.shot({ target: c.V3(0.1, 0, 0), dir: c.V3(0.06, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'pump', text: 'Na⁺/K⁺ Pump (3 out / 2 in)', pos: c.V3(-0.56, 0.56, 0), color: '#14b8a6' },
      { id: 'na', text: 'Na⁺ Channel (closed)', pos: c.V3(0.08, -0.52, 0), color: '#f59e0b' },
      { id: 'k', text: 'K⁺ Channel (closed)', pos: c.V3(0.74, -0.52, 0), color: '#6366f1' },
    ]);

    await c.caption('Every thought begins with a microscopic battery: your resting neuron holds −70 mV across its membrane.', 0, 4);
    await c.wait(2.2);

    await c.caption('The teal Na⁺/K⁺ pump burns ATP to export 3 Na⁺ out and pull 2 K⁺ in — keeping sodium high OUTSIDE and potassium high INSIDE.', 1, 4);
    await c.wait(2.3);

    await c.predict(
      'Prediction: Because Na⁺ is packed outside and the inside is negative (−70 mV), what happens the instant voltage-gated Na⁺ channels pop open?',
      [
        { key: 'I', label: 'Na⁺ floods IN, driving membrane voltage sharply positive', color: '#f59e0b' },
        { key: 'O', label: 'Na⁺ rushes OUT, making the neuron even more negative', color: '#64748b' },
      ],
      'I',
      'Right on! Both concentration and electric pull drive Na⁺ rushing inward.',
      'Check the gradient — Na⁺ is concentrated outside and attracted to the negative interior, so it surges INSIDE.',
    );

    await c.experiment({
      title: 'Charge the Resting Ion Battery',
      instruction: 'Simulate ouabain poisoning (0% pump activity) to watch the resting gradient drain toward 0 mV, then restore ATP-driven Na⁺/K⁺ pumping to hold −70 mV.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Resting Battery',
      sliders: [
        {
          id: 'pump',
          label: 'Na⁺/K⁺-ATPase Pump Activity',
          min: 0,
          max: 100,
          step: 5,
          value: 20,
          unit: '%',
          onChange: (v) => {
            c.stage.setPhase(v < 50 ? 0.42 : 0);
            drawVmPlot(c, v < 50 ? 0.42 : 0, c.stage);
          },
        },
      ],
      evaluate: ({ pump }) => {
        const vm = Math.round(-70 * (pump / 100));
        if (pump < 45) {
          return {
            status: 'fail',
            zoneId: 'battery-collapsed',
            headline: `Gradient Collapsed (~${vm} mV) — Neuron Silenced`,
            detail: 'Without ATP-driven 3 Na⁺ out / 2 K⁺ in pumping, ion gradients dissipate and resting potential drifts toward 0 mV.',
          };
        }
        if (pump < 80) {
          return {
            status: 'fail',
            zoneId: 'partial-charge',
            headline: `Weakly Polarized (~${vm} mV) — Unstable Rest`,
            detail: 'Pump activity is too low to keep the membrane reliably hyperpolarized below the −55 mV firing threshold.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'resting-charged',
          headline: `Resting Battery Charged (${vm} mV)!`,
          detail: 'Strong 3 Na⁺ out / 2 K⁺ in pumping sustains steep electrochemical gradients ready to drive an all-or-none spike.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A plant toxin called ouabain blocks the Na⁺/K⁺-ATPase pump in cultured neurons. Over several hours of firing, ion concentrations gradually equalize on both sides of the membrane and the resting potential drifts from −70 mV toward 0 mV.',
      prompt: 'Why does blocking the 3-Na⁺-out / 2-K⁺-in pump eventually silence the neuron’s ability to fire action potentials?',
      options: [
        {
          key: 'DEPLETE-GRADIENT',
          label: 'Without ATP-driven 3 Na⁺ out / 2 K⁺ in pumping, the concentration gradients run flat like a dead battery — leaving no electrochemical push when channels open',
          color: '#14b8a6',
        },
        {
          key: 'NO-CHANNEL',
          label: 'The Na⁺/K⁺ pump is the exact same protein that fires the +35 mV depolarization spike',
          color: '#64748b',
          whyWrong: 'Voltage-gated Na⁺ channels create the rapid spike; the Na⁺/K⁺ pump is the slow recharger that maintains the ion gradients in the background.',
        },
        {
          key: 'WRONG-DIR',
          label: 'The pump normally imports 3 Na⁺ in and pushes 2 K⁺ out to keep the cell positive at rest',
          color: '#f59e0b',
          whyWrong: 'It pumps 3 Na⁺ OUT and 2 K⁺ IN — maintaining the steep Na⁺/K⁺ gradients (while resting K⁺ leak channels drive most of the −70 mV resting potential, plus a small electrogenic pump boost).',
        },
        {
          key: 'MYELIN-MELT',
          label: 'Ouabain immediately dissolves myelin insulation around the axon',
          color: '#ef4444',
          whyWrong: 'Ouabain specifically inhibits the Na⁺/K⁺-ATPase pump, collapsing the transmembrane ion battery.',
        },
      ],
      answerKey: 'DEPLETE-GRADIENT',
      explanation: 'Action potentials consume stored electrochemical energy from the Na⁺ and K⁺ gradients; the ATP-powered 3-out / 2-in pump constantly recharges that battery.',
      closingFact: 'Up to 40% of your brain’s resting metabolic energy goes strictly toward powering Na⁺/K⁺ pumps!',
    });
    c.offerNext('Next: Threshold & All-or-None →');
  },
};

const ep2: ChapterEpisode<NeuronActors> = {
  id: 'threshold-spike',
  number: 2,
  playlistId: 'spike',
  playlistTitle: '01 · The Electrical Spike',
  title: 'Threshold & All-or-None',
  subtitle: 'Cross −55 mV and watch Na⁺ flood in to hit +35 mV',
  artCode: '−55 → +35 mV',
  async run(c) {
    c.stage.setMode('membrane');
    let p = 0.04;
    c.stage.setPhase(p);
    drawVmPlot(c, p, c.stage);

    c.shot({ target: c.V3(0.1, 0, 0), dir: c.V3(0.06, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'vm', text: () => `Vₘ = ${Math.round(c.stage.getVoltageMv(p))} mV`, pos: c.V3(0.08, 0.62, 0), color: '#f59e0b' },
    ]);

    await c.caption('Small sub-threshold nudges below −55 mV fizzle out quietly. Cross −55 mV, and positive feedback triggers an all-or-none explosion!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Cross the −55 mV Firing Threshold',
      instruction: 'Test a sub-threshold nudge (Phase < 18% — stays below −55 mV and fails to fire), then drive past threshold into the +35 mV depolarization peak (40%–48%).',
      requireFailureExploration: true,
      commitLabel: 'Lock In Action Potential Peak',
      sliders: [
        {
          id: 'depol',
          label: 'Spike Phase',
          min: 0,
          max: 50,
          step: 2,
          value: 4,
          unit: '%',
          onChange: (v) => {
            p = v / 100;
            c.stage.setPhase(p);
            drawVmPlot(c, p, c.stage);
          },
        },
      ],
      evaluate: ({ depol }) => {
        const vm = Math.round(c.stage.getVoltageMv(depol / 100));
        if (depol < 18) {
          return {
            status: 'fail',
            zoneId: 'subthreshold',
            headline: `Sub-Threshold (${vm} mV) — Stimulus Fades Out!`,
            detail: 'Below −55 mV, voltage-gated Na⁺ channels stay shut. No action potential fires — the graded ripple decays locally.',
          };
        }
        if (depol < 38) {
          return {
            status: 'fail',
            zoneId: 'rising',
            headline: `Rising Phase (${vm} mV) — Positive Feedback Ignition`,
            detail: 'Crossing −55 mV pops open neighboring Na⁺ gates, letting positive sodium rush inward. Drive to the peak!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'peak',
          headline: `Action Potential Peak (${vm} mV) — All-or-None Fired!`,
          detail: 'Voltage-gated Na⁺ channels opened wide, reversing membrane polarity all the way to +35 mV.',
        };
      },
    });

    await c.caption('FIRE! Every spike hits the exact same ~+35 mV ceiling regardless of whether the stimulus barely crossed −55 mV or smashed way past it.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'You gently rest a feather on your fingertip, then press a heavy book onto the exact same skin receptor. Recording electrodes on the sensory axon show every spike has the exact same +35 mV height in both cases.',
      prompt: 'How does the sensory neuron tell your brain the heavy book is 100× stronger than the feather if every action potential has the exact same height?',
      options: [
        {
          key: 'FREQ',
          label: 'Frequency (rate) coding — stronger pressure triggers many more +35 mV spikes per second (plus recruits more neighboring fibers)',
          color: '#f59e0b',
        },
        {
          key: 'TALLER',
          label: 'The heavy book actually fires a single giant +350 mV spike that the electrode clipped',
          color: '#64748b',
          whyWrong: 'Action potentials are strictly all-or-none: Na⁺ influx drives Vₘ toward E_Na (~+55 to +65 mV), peaking near +35 to +40 mV before Na⁺ inactivation and K⁺ efflux reverse the spike.',
        },
        {
          key: 'SLOWER',
          label: 'Stronger touches travel slower down the axon so the brain knows they are heavier',
          color: '#0ea5e9',
          whyWrong: 'Conduction speed depends on axon diameter and myelination, not stimulus intensity.',
        },
        {
          key: 'REVERSE-POL',
          label: 'A heavy book flips the spike upside down so potassium enters instead of sodium',
          color: '#ef4444',
          whyWrong: 'Every action potential in that axon uses the same Na⁺-inward depolarization mechanism.',
        },
      ],
      answerKey: 'FREQ',
      explanation: 'Digital-amplitude pulses don’t degrade over a 1-meter leg nerve — and encoding intensity as firing frequency (Hz) gives both noise immunity and huge dynamic range.',
      closingFact: 'Pufferfish toxin (tetrodotoxin, TTX) causes instant paralysis precisely because it plugs voltage-gated Na⁺ channels so no neuron can cross threshold.',
    });
    c.offerNext('Next: Repolarization & Reset →');
  },
};

const ep3: ChapterEpisode<NeuronActors> = {
  id: 'repolarization',
  number: 3,
  playlistId: 'spike',
  playlistTitle: '01 · The Electrical Spike',
  title: 'Repolarization & Reset',
  subtitle: 'K⁺ rushes out to pull voltage down to −85 mV and back to rest',
  artCode: '+35 → −85 mV',
  async run(c) {
    c.stage.setMode('membrane');
    let p = 0.42;
    c.stage.setPhase(p);
    drawVmPlot(c, p, c.stage);

    c.shot({ target: c.V3(0.2, 0, 0), dir: c.V3(0.06, 0.2, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'vm', text: () => `Vₘ = ${Math.round(c.stage.getVoltageMv(p))} mV`, pos: c.V3(0.74, 0.62, 0), color: '#6366f1' },
    ]);

    await c.caption('At +35 mV, Na⁺ channels automatically snap into an inactivated state while delayed indigo K⁺ channels swing open.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Repolarize & Observe the Refractory Undershoot',
      instruction: 'Watch the membrane stuck depolarized at 42% (cannot fire again yet), pass through the −85 mV hyperpolarization dip, and reset cleanly to −70 mV (≥94%).',
      requireFailureExploration: true,
      commitLabel: 'Complete Reset to −70 mV',
      sliders: [
        {
          id: 'repol',
          label: 'Spike Phase',
          min: 42,
          max: 100,
          step: 2,
          value: 42,
          unit: '%',
          onChange: (v) => {
            p = v / 100;
            c.stage.setPhase(p);
            drawVmPlot(c, p, c.stage);
          },
        },
      ],
      evaluate: ({ repol }) => {
        const vm = Math.round(c.stage.getVoltageMv(repol / 100));
        if (repol < 64) {
          return {
            status: 'fail',
            zoneId: 'abs-refractory',
            headline: `Falling Phase (${vm} mV) — Absolute Refractory Period`,
            detail: 'Na⁺ inactivation gates are plugged shut while K⁺ pours outward. No stimulus — no matter how huge — can fire a second spike yet.',
          };
        }
        if (repol < 94) {
          return {
            status: 'fail',
            zoneId: 'undershoot',
            headline: `Hyperpolarized Undershoot (${vm} mV) — Relative Refractory`,
            detail: 'Slow-closing K⁺ channels overshoot past −70 mV toward −85 mV, making the axon temporarily harder to re-excite. Continue to resting reset!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'reset-ready',
          headline: `Membrane Reset (${vm} mV) — Ready for Next Pulse!`,
          detail: 'K⁺ channels have closed and Na⁺ inactivation plugs have cleared. The membrane is back at −70 mV and primed to fire again.',
        };
      },
    });

    await c.caption('Reset complete! That brief refractory wake behind every spike acts like a one-way check valve along the axon.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'During an action potential traveling down a motor axon from spinal cord to foot, local positive current actually spreads BOTH forward AND backward inside the axon cylinder — yet the spike only marches forward.',
      prompt: 'What prevents the spreading internal current from re-igniting the patch of membrane right behind the spike?',
      options: [
        {
          key: 'INACT-NA',
          label: 'Voltage-gated Na⁺ channels in the just-fired patch behind the spike are locked in their inactivated refractory state',
          color: '#6366f1',
        },
        {
          key: 'GRAV-DOWN',
          label: 'Gravity pulls positively charged sodium ions downward toward the foot',
          color: '#64748b',
          whyWrong: 'Sensory action potentials sprint UPWARD from your toes to your brain against gravity at the exact same speed!',
        },
        {
          key: 'VALVES',
          label: 'Tiny mechanical flap-valves inside the cytoplasm physically block ions from flowing backward',
          color: '#f59e0b',
          whyWrong: 'No physical valves exist inside the axon; directionality emerges purely from the refractory kinetics of ion channels.',
        },
        {
          key: 'NO-NA-BEHIND',
          label: 'All Na⁺ channels behind the spike are permanently destroyed and must be rebuilt by ribosomes',
          color: '#ef4444',
          whyWrong: 'Na⁺ channels simply recover from inactivation within ~1–2 ms so the axon can fire hundreds of times per second.',
        },
      ],
      answerKey: 'INACT-NA',
      explanation: 'Because the patch behind is refractory while the patch ahead is resting and excitable, the action potential can only propagate forward — cleanly capping max firing rate too.',
      closingFact: 'Fun fact: if you artificially zap the MIDDLE of an axon with an electrode, two spikes actually race outward in BOTH directions from the middle!',
    });
    c.offerNext('Next: Myelin & Saltatory Leaps →');
  },
};

const ep4: ChapterEpisode<NeuronActors> = {
  id: 'myelin-leap',
  number: 4,
  playlistId: 'speed',
  playlistTitle: '02 · High-Speed Axons',
  title: 'Myelin & Saltatory Leaps',
  subtitle: 'Watch insulation speed neuron signals from 2 m/s to over 100 m/s',
  artCode: '100 m/s LEAP',
  async run(c) {
    c.stage.setMode('axon');
    c.stage.setMyelin(false);
    c.hideGraph();

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.06, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'fast', text: 'Top Axon (Toggle Myelin)', pos: c.V3(0, 0.56, 0), color: '#14b8a6' },
      { id: 'slow', text: 'Unmyelinated (~2 m/s)', pos: c.V3(0, -0.56, 0), color: '#ef4444' },
    ]);

    await c.caption('Without insulation, current leaks continuously across every millimeter of axon membrane, crawling at just ~2 m/s.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Enable Myelin Sheath for Saltatory Conduction',
      instruction: 'Observe the slow unmyelinated top axon first (Myelin = 0, crawling alongside the red control), then wrap it in golden myelin (Myelin = 1) to launch 100 m/s node-to-node leaps.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Saltatory Conduction',
      sliders: [
        {
          id: 'myelin',
          label: 'Myelin Insulation (0=Off, 1=On)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setMyelin(v >= 0.5),
        },
      ],
      evaluate: ({ myelin }) => {
        if (myelin < 0.5) {
          c.showLabels([
            { id: 'fast', text: 'Demyelinated (~2 m/s · Slow)', pos: c.V3(0, 0.56, 0), color: '#ef4444' },
            { id: 'slow', text: 'Unmyelinated (~2 m/s)', pos: c.V3(0, -0.56, 0), color: '#ef4444' },
          ]);
          return {
            status: 'fail',
            zoneId: 'unmyelinated',
            headline: 'Bare Axon (~2 m/s) — Slow Continuous Conduction',
            detail: 'Current leaks out everywhere and the spike must regenerate continuously at every tiny patch of membrane — slow and ATP-expensive.',
          };
        }
        c.showLabels([
          { id: 'fast', text: 'Myelinated (~100 m/s · Saltatory!)', pos: c.V3(0, 0.56, 0), color: '#14b8a6' },
          { id: 'slow', text: 'Unmyelinated (~2 m/s)', pos: c.V3(0, -0.56, 0), color: '#ef4444' },
        ]);
        return {
          status: 'pass',
          zoneId: 'myelinated',
          headline: 'Myelin Sheath Active (~100 m/s) — Saltatory Leaps!',
          detail: 'Fatty myelin blocks ion leakage and cuts capacitance so electrical current shoots nearly instantaneously between Nodes of Ranvier, where clustered Na⁺ channels recharge the spike.',
        };
      },
    });

    await c.caption('The teal pulse LEAPS from Node of Ranvier to Node of Ranvier — 50× faster and using a tiny fraction of the ATP!', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'In Multiple Sclerosis (MS), the immune system mistakenly strips patches of myelin off central nervous system axons, causing blurred vision, numbness, and slowed motor reflexes.',
      prompt: 'Why does losing myelin patches slow down or completely block nerve impulses even when the underlying axon cable isn’t cut?',
      options: [
        {
          key: 'LEAK-NODES',
          label: 'Exposed internode membrane leaks current and lacks dense voltage-gated Na⁺ channels (which are concentrated at Nodes of Ranvier), causing the passive signal to decay before reaching the next node',
          color: '#14b8a6',
        },
        {
          key: 'MYELIN-CARRIES',
          label: 'Myelin itself is a copper-like metal wire that conducts the electrons instead of the axon',
          color: '#64748b',
          whyWrong: 'Myelin is a fatty lipid INSULATOR that stops current leakage; ionic current flows inside the axon cytoplasm.',
        },
        {
          key: 'NO-ATP-BRAIN',
          label: 'Stripping myelin stops the lungs from delivering oxygen to the brain',
          color: '#ef4444',
          whyWrong: 'MS slows conduction locally along demyelinated tracts due to increased membrane capacitance and current leakage.',
        },
        {
          key: 'CHANNELS-UNDER',
          label: 'Removing myelin exposes huge clusters of hidden Na⁺ channels underneath that fire too fast',
          color: '#f59e0b',
          whyWrong: 'Voltage-gated Na⁺ channels are densely clustered at the bare Nodes of Ranvier, not under the insulated internode wraps.',
        },
      ],
      answerKey: 'LEAK-NODES',
      explanation: 'Saltatory conduction depends on low-leakage myelin bridges linking Na⁺-rich Nodes of Ranvier. Stripping that insulation lets charge leak away before the next node hits −55 mV.',
      closingFact: 'Without myelin, a human spinal nerve would need to be as thick as a garden hose (like a giant squid axon!) just to react fast enough to catch a ball.',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-myelin',
          label: 'Myelin Insulation (0=Off, 1=On)',
          min: 0,
          max: 1,
          step: 1,
          value: 1,
          onChange: (v) => c.stage.setMyelin(v >= 0.5),
        },
      ],
      'Free Explore — Toggle myelin sheath to compare conduction speeds',
    );
    c.offerNext('Restart Action Potentials ↺');
  },
};

export const ACTION_POTENTIAL_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'spike', code: 'Playlist 01', title: 'The Electrical Spike', color: '#14b8a6', episodeIds: ['resting-battery', 'threshold-spike', 'repolarization'] },
  { id: 'speed', code: 'Playlist 02', title: 'High-Speed Axons', color: '#f59e0b', episodeIds: ['myelin-leap'] },
];

export const ACTION_POTENTIAL_EPISODES: Array<ChapterEpisode<NeuronActors>> = [ep1, ep2, ep3, ep4];

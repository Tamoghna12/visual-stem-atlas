import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { EnzymeStage } from './stage';

export interface EnzymeActors {
  stage: EnzymeStage;
}

const ep1: ChapterEpisode<EnzymeActors> = {
  id: 'energy-hill',
  number: 1,
  playlistId: 'catalysis',
  playlistTitle: '01 · Catalysis & Fit',
  title: 'The Activation Energy Hill',
  subtitle: 'Lower the Eₐ peak while keeping ΔG completely unchanged',
  artCode: 'Eₐ ↓ · ΔG = const',
  async run(c) {
    c.stage.setHillsVisible(true);
    c.stage.setInhibitor(0);
    c.stage.setDock(0.2);
    let drop = 0.1;
    c.stage.setBarrierDrop(drop);

    c.shot({ target: c.V3(0.02, 0.08, -0.2), dir: c.V3(0.08, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'uncat', text: 'Uncatalyzed Eₐ', pos: c.V3(0, 0.66, -0.78), color: '#ef4444' },
      { id: 'cat', text: () => `Catalyzed Eₐ (−${Math.round(drop * 65)}%)`, pos: c.V3(0, -0.35, -0.78), color: '#10b981' },
    ]);

    await c.caption('Every chemical reaction must climb an activation energy hill (Eₐ) before old bonds stretch and new bonds form.', 0, 4);
    await c.wait(2.1);

    await c.predict(
      'Prediction: When an enzyme catalyzes a reaction, what happens to the start-to-finish free energy difference (ΔG)?',
      [
        { key: 'S', label: 'ΔG stays completely unchanged — only the Eₐ hill peak drops', color: '#10b981' },
        { key: 'D', label: 'ΔG becomes more negative, which is why the catalysed reaction runs faster', color: '#64748b' },
      ],
      'S',
      'Exactly right! Watch both endpoints stay glued in place as you lower the barrier.',
      'Test it below — keep your eyes on the start and finish heights as the green curve drops!',
    );

    await c.experiment({
      title: 'Lower the Activation Barrier (Eₐ)',
      instruction: 'Can you speed this reaction up without changing where it ends?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Catalyzed Pathway',
      sliders: [
        {
          id: 'ea',
          label: 'Enzyme Catalysis',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => {
            drop = v / 100;
            c.stage.setBarrierDrop(drop);
            c.stage.setReactionSpeed(0.6 + drop * 2.1);
          },
        },
      ],
      evaluate: ({ ea }) => {
        if (ea < 40) {
          return {
            status: 'fail',
            zoneId: 'stalled',
            headline: 'Barrier Too High — Reaction Crawls',
            detail: 'At body temperature (37°C), almost no colliding molecules have enough thermal energy to summit the tall red Eₐ peak.',
          };
        }
        if (ea < 85) {
          return {
            status: 'fail',
            zoneId: 'partial-drop',
            headline: 'Modest Drop — Still Sub-Optimal',
            detail: 'Lowering Eₐ helps, but rate depends exponentially on −Eₐ/RT — push catalysis higher to unleash physiological turnover.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'catalyzed',
          headline: 'Eₐ Lowered by >55% — Rate Skyrockets!',
          detail: 'Start and end energies (ΔG) did not budge by a single joule, yet exponential Arrhenius speedup multiplies reaction rate by millions.',
        };
      },
    });

    await c.caption('Because rate scales exponentially with exp(−Eₐ/RT), cutting the hill turns a million-year reaction into milliseconds!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A biochemist adds an enzyme to a reversible reaction A ⇄ B that has an unfavorable ΔG = +15 kJ/mol, hoping the enzyme will force 99% of A to convert into B.',
      prompt: 'Why will the biochemist’s plan fail?',
      options: [
        {
          key: 'EQ-FIXED',
          label: 'It speeds both directions equally, so the equilibrium ratio cannot change',
          color: '#10b981',
        },
        {
          key: 'ONE-WAY',
          label: 'It will work only if there are more enzyme molecules than molecules of A',
          color: '#64748b',
          whyWrong: 'The amount of catalyst changes the speed, never the equilibrium.',
        },
        {
          key: 'CONSUMED',
          label: 'It would work with repeated doses, but one dose is used up before the ratio can shift',
          color: '#f59e0b',
          whyWrong: 'Enzymes are not consumed by the reaction.',
        },
        {
          key: 'HEAT',
          label: 'The enzyme speeds only the forward reaction, but product then inhibits it and the ratio drifts back',
          color: '#0ea5e9',
          whyWrong: 'An enzyme speeds both directions equally.',
        },
      ],
      answerKey: 'EQ-FIXED',
      explanation: 'Thermodynamics (ΔG) decides WHERE equilibrium sits; kinetics (Eₐ) decides HOW FAST you get there. To drive an uphill reaction, cells couple it to ATP hydrolysis. It lowers Eₐ but leaves ΔG alone.',
      closingFact: 'Without carbonic anhydrase lowering Eₐ, CO₂ hydration in your blood would be 10 million times too slow to let you exhale properly.',
    });
    c.offerNext('Next: Induced Fit in 3D →');
  },
};

const ep2: ChapterEpisode<EnzymeActors> = {
  id: 'induced-fit',
  number: 2,
  playlistId: 'catalysis',
  playlistTitle: '01 · Catalysis & Fit',
  title: 'Induced Fit in 3D',
  subtitle: 'Watch the enzyme jaws hug the transition state and cleave the bond',
  artCode: 'E + S ⇄ ES → E + P',
  async run(c) {
    c.stage.setHillsVisible(false);
    c.stage.setInhibitor(0);
    c.stage.setDock(0.1);

    c.shot({ target: c.V3(0.08, 0.05, 0), dir: c.V3(0.12, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    c.showLabels([
      { id: 'sub', text: 'Substrate', pos: c.V3(-0.92, 0.42, 0), color: '#14b8a6' },
      { id: 'enz', text: 'Active Site Cleft', pos: c.V3(0.55, 0.56, 0), color: '#f59e0b' },
    ]);

    await c.caption('An enzyme isn’t a stiff iron lock — its flexible protein jaws close around the substrate to strain the bond being broken.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Drive Induced-Fit Bond Cleavage',
      instruction: 'Binding alone does not break the bond. What does the enzyme have to do to the substrate?',
      requireFailureExploration: true,
      commitLabel: 'Cleave & Release Products',
      sliders: [
        {
          id: 'dock',
          label: 'Substrate Docking',
          min: 0,
          max: 100,
          step: 2,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setDock(v / 100),
        },
      ],
      evaluate: ({ dock }) => {
        if (dock < 45) {
          return {
            status: 'fail',
            zoneId: 'unbound',
            headline: 'Outside Active Site — Zero Catalytic Strain',
            detail: 'The substrate drifts in solvent too far from catalytic residues to align or polarize its central bond.',
          };
        }
        if (dock < 90) {
          return {
            status: 'fail',
            zoneId: 'ground-es',
            headline: 'Loose ES Complex — Bond Still Intact',
            detail: 'The substrate has entered the cleft, but the jaws haven’t clamped fully onto the strained transition-state geometry yet.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'cleaved',
          headline: 'Transition State Stabilized — Bond Snapped!',
          detail: 'Induced-fit clamping concentrates binding energy into the strained transition state, splitting the substrate cleanly into two products.',
        };
      },
    });

    c.audio.snip();
    await c.caption('Induced fit! Once the bond breaks, the products no longer fit tightly and diffuse away so the enzyme resets.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A biotech startup designs an artificial enzyme whose active site matches the UNREACTED ground-state substrate with extraordinarily tight, rigid perfection.',
      prompt: 'Why does this “perfect substrate lock” actually make catalysis SLOWER instead of faster?',
      options: [
        {
          key: 'TRAP',
          label: 'Gripping the resting substrate too well makes the climb up to the transition state even taller',
          color: '#f59e0b',
        },
        {
          key: 'CANT-BIND',
          label: 'A tight lock slows the substrate’s arrival so much that diffusion becomes the limit',
          color: '#64748b',
          whyWrong: 'A snug fit does not slow how often substrate arrives.',
        },
        {
          key: 'DENATURE',
          label: 'The tight grip uses up the enzyme’s stored energy, which has to be restored each time',
          color: '#ef4444',
          whyWrong: 'Binding does not spend a stored energy supply in the enzyme.',
        },
        {
          key: 'REVERSE-DG',
          label: 'Tight substrate binding raises ΔG of the overall reaction, so less product can form',
          color: '#0ea5e9',
          whyWrong: 'The overall ΔG is unchanged by the enzyme.',
        },
      ],
      answerKey: 'TRAP',
      explanation: 'Great enzymes are complementary to the high-energy TRANSITION STATE, not the ground-state substrate. That is also why transition-state analogs make the most potent enzyme-inhibiting drugs. The substrate sits in a deeper energy well.',
      closingFact: 'Tamiflu (oseltamivir) works against influenza precisely because it mimics the distorted transition state of viral neuraminidase.',
    });
    c.offerNext('Next: Saturation & Vₘₐₓ →');
  },
};

const ep3: ChapterEpisode<EnzymeActors> = {
  id: 'michaelis',
  number: 3,
  playlistId: 'kinetics',
  playlistTitle: '02 · Kinetics & Drugs',
  title: 'Saturation & Vₘₐₓ',
  subtitle: 'Explore the hyperbolic curve v = Vₘₐₓ [S] / (Kₘ + [S])',
  artCode: 'v = Vₘₐₓ[S]/(Kₘ+[S])',
  async run(c) {
    c.stage.setHillsVisible(true);
    c.stage.setBarrierDrop(0.8);
    c.stage.setInhibitor(0);
    c.stage.setDock(0.3);

    const km = 25;
    const vmax = 100;
    const drawMM = (sVal: number) => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 40; i++) {
        const s = (i / 40) * 100;
        pts.push([s, (vmax * s) / (km + s)]);
      }
      const vNow = (vmax * sVal) / (km + sVal);
      c.showGraph({
        title: 'Michaelis-Menten Rate',
        xLabel: 'Substrate [S]',
        yLabel: 'Velocity v (%)',
        xRange: [0, 100],
        yRange: [0, 105],
        series: [{ points: pts, color: '#f59e0b', width: 2.5 }],
        marker: { x: sVal, y: vNow, label: `v=${Math.round(vNow)}%`, color: '#10b981' },
      });
    };

    let sConc = 8;
    drawMM(sConc);
    c.shot({ target: c.V3(0.1, 0.06, -0.1), dir: c.V3(0.12, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'km', text: () => `Kₘ = ${km} · v = ${Math.round((vmax * sConc) / (km + sConc))}%`, pos: c.V3(0, 0.56, 0), color: '#f59e0b' },
    ]);

    await c.caption('At low substrate [S], most active sites sit empty — so adding substrate speeds up the reaction almost linearly.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Push the Enzyme to Saturation (Vₘₐₓ)',
      instruction: 'Does adding more substrate always make the reaction faster? Find out where that stops being true.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Saturated Regime',
      sliders: [
        {
          id: 'conc',
          label: 'Substrate [S]',
          min: 0,
          max: 100,
          step: 2,
          value: 8,
          onChange: (v) => {
            sConc = v;
            drawMM(v);
            c.stage.setReactionSpeed(0.4 + ((vmax * v) / (km + v)) * 0.025);
            c.stage.setDock(0.2 + (v / 100) * 0.75);
          },
        },
      ],
      evaluate: ({ conc }) => {
        const vNow = Math.round((vmax * conc) / (km + conc));
        if (conc < 20) {
          return {
            status: 'fail',
            zoneId: 'starved',
            headline: `Substrate-Limited (v = ${vNow}% Vₘₐₓ)`,
            detail: '[S] < Kₘ: most enzyme molecules are waiting idle between random collisions. Speed scales almost linearly with [S].',
          };
        }
        if (conc < 80) {
          return {
            status: 'fail',
            zoneId: 'mid-curve',
            headline: `Half-Max Zone (v = ${vNow}% Vₘₐₓ)`,
            detail: 'Around [S] = Kₘ (25), half the active sites are occupied and velocity hits 50% Vₘₐₓ. Keep pushing [S] to saturate the plateau!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'saturated',
          headline: `Near Vₘₐₓ Saturation (v = ${vNow}% Vₘₐₓ)!`,
          detail: 'Almost every active site is continuously occupied. The curve flattens because enzyme concentration — not substrate — is now the bottleneck.',
        };
      },
    });

    await c.caption('Every active site is busy full-time — doubling [S] again barely moves the needle once you approach Vₘₐₓ!', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Your brain uses Hexokinase (Kₘ ≈ 0.05 mM) to capture glucose even while fasting, whereas your liver uses Glucokinase (cooperative sigmoidal enzyme, effective half-saturation S₀.₅ ≈ 8–10 mM, Hill n_H ≈ 1.7) so it mainly stores glucose after a carbohydrate-rich meal.',
      prompt: 'What does a 200× lower Kₘ tell you about Hexokinase compared to Glucokinase?',
      options: [
        {
          key: 'AFFINITY',
          label: 'Hexokinase reaches half speed at very low glucose, so the brain stays fed',
          color: '#f59e0b',
        },
        {
          key: 'SLOWER-VMAX',
          label: 'Hexokinase needs far more glucose than Glucokinase to reach half of its top speed',
          color: '#64748b',
          whyWrong: 'A lower Kₘ means less substrate is needed.',
        },
        {
          key: 'ZERO-SPEED',
          label: 'Glucokinase binds glucose more tightly, which suits the liver when blood sugar is low',
          color: '#ef4444',
          whyWrong: 'A higher Kₘ means weaker apparent affinity.',
        },
        {
          key: 'NO-SAT',
          label: 'Hexokinase has a higher top speed, so it clears glucose faster at every concentration',
          color: '#0ea5e9',
          whyWrong: 'Kₘ says nothing about Vₘₐₓ.',
        },
      ],
      answerKey: 'AFFINITY',
      explanation: 'Kₘ is the substrate concentration that gives v = ½ Vₘₐₓ. A low Kₘ lets brain cells run near full speed even during fasting, while liver Glucokinase scales smoothly with post-meal surges.',
      closingFact: 'Notice how nature tunes a single kinetic constant (Kₘ) to allocate fuel between organs automatically.',
    });
    c.offerNext('Next: Competitive Inhibition →');
  },
};

const ep4: ChapterEpisode<EnzymeActors> = {
  id: 'inhibition',
  number: 4,
  playlistId: 'kinetics',
  playlistTitle: '02 · Kinetics & Drugs',
  title: 'Competitive Inhibition',
  subtitle: 'How red drug mimics block the active site pocket',
  artCode: 'E + I ⇄ EI (blocked)',
  async run(c) {
    c.stage.setHillsVisible(false);
    c.stage.setDock(0.8);
    c.stage.setInhibitor(0.1);

    c.shot({ target: c.V3(0.08, 0.04, 0), dir: c.V3(0.12, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.06 }, 1.2);
    c.showLabels([
      { id: 'inh', text: 'Competitive Inhibitor', pos: c.V3(-0.7, -0.5, 0.2), color: '#ef4444' },
    ]);

    await c.caption('Many blockbuster medicines (like cholesterol-lowering statins) are molecular lookalikes of the natural substrate.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Block the Active Site with a Competitive Mimic',
      instruction: 'Can you block this enzyme with a lookalike molecule? See how much it takes to matter.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Therapeutic Block',
      sliders: [
        {
          id: 'inh',
          label: 'Inhibitor Dose [I]',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => c.stage.setInhibitor(v / 100),
        },
      ],
      evaluate: ({ inh }) => {
        if (inh < 35) {
          return {
            status: 'fail',
            zoneId: 'underdosed',
            headline: 'Sub-Therapeutic Dose — Substrate Wins',
            detail: 'Too few inhibitor molecules are present; natural substrate keeps docking and driving the pathway.',
          };
        }
        if (inh < 85) {
          return {
            status: 'fail',
            zoneId: 'partial-block',
            headline: 'Partial Competition — Leaky Pathway',
            detail: 'Inhibitor and substrate are trading turns in the cleft. Raise [I] to dominate pocket occupancy.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'blocked',
          headline: 'Active Site Blocked — Pathway Throttled!',
          detail: 'The reversible mimic occupies the active site so substrate cannot bind. Because they compete for the same pocket, flooding [S] can still outcompete [I].',
        };
      },
    });

    await c.caption('Blocked! Because inhibitor and substrate fight for the exact same pocket, flooding the cell with [S] can still recover Vₘₐₓ.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Emergency doctors treat accidental methanol poisoning (which liver alcohol dehydrogenase turns into toxic formic acid) by giving a controlled IV infusion of ethanol — the enzyme’s natural competing substrate.',
      prompt: 'How does competitive inhibition alter the enzyme’s apparent Kₘ and Vₘₐₓ toward methanol, and why does high-dose ethanol save the patient?',
      options: [
        {
          key: 'KM-UP',
          label: 'Ethanol competes for the active site, which raises methanol’s apparent Kₘ and slows toxin formation',
          color: '#ef4444',
        },
        {
          key: 'VMAX-ZERO',
          label: 'It lowers Vₘₐₓ and leaves Kₘ unchanged, so less toxin is made at any methanol level',
          color: '#64748b',
          whyWrong: 'That describes pure noncompetitive inhibition.',
        },
        {
          key: 'ALLOSTERIC',
          label: 'It lowers apparent Kₘ for methanol, so the enzyme clears methanol faster and more safely',
          color: '#f59e0b',
          whyWrong: 'It raises apparent Kₘ, which slows methanol processing.',
        },
        {
          key: 'REACT-DIRECT',
          label: 'It raises Kₘ and lowers Vₘₐₓ together, so methanol can never saturate the enzyme',
          color: '#0ea5e9',
          whyWrong: 'Competitive inhibition leaves Vₘₐₓ unchanged.',
        },
      ],
      answerKey: 'KM-UP',
      explanation: 'A reversible competitive inhibitor forces you to supply more substrate to hit half-max speed (apparent Kₘ increases), while saturating substrate still reaches the same Vₘₐₓ. Vₘₐₓ is unchanged, and the kidneys gradually clear the methanol.',
      closingFact: 'You just completed Chemistry Tier 2: Enzyme Catalysis & Transition States!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-dock',
          label: 'Substrate Docking',
          min: 0,
          max: 100,
          step: 2,
          value: 80,
          unit: '%',
          onChange: (v) => c.stage.setDock(v / 100),
        },
        {
          id: 'sb-inh',
          label: 'Inhibitor Dose',
          min: 0,
          max: 100,
          step: 2,
          value: 100,
          unit: '%',
          onChange: (v) => c.stage.setInhibitor(v / 100),
        },
      ],
      'Free Explore — Balance substrate vs. inhibitor in 3D',
    );
    c.offerNext('Restart Enzyme Chapter ↺');
  },
};

export const ENZYME_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'catalysis', code: 'Playlist 01', title: 'Catalysis & Fit', color: '#f59e0b', episodeIds: ['energy-hill', 'induced-fit'] },
  { id: 'kinetics', code: 'Playlist 02', title: 'Kinetics & Drugs', color: '#ef4444', episodeIds: ['michaelis', 'inhibition'] },
];

export const ENZYME_EPISODES: Array<ChapterEpisode<EnzymeActors>> = [ep1, ep2, ep3, ep4];

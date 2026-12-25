import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { ChemicalEquilibriumStage } from './stage';

export interface EquilibriumActors {
  stage: ChemicalEquilibriumStage;
}

const ep1: ChapterEpisode<EquilibriumActors> = {
  id: 'dynamic-rates',
  number: 1,
  playlistId: 'balance',
  playlistTitle: '01 · Reversible Balance',
  title: 'Dynamic Equilibrium',
  subtitle: 'Forward and reverse reactions never stop — they race at the exact same speed',
  artCode: 'rate_f = rate_r',
  async run(c) {
    c.stage.setMode('rates');
    c.stage.setProductFraction(0.15);

    const drawRatesPlot = (prodPct: number) => {
      const ptsFwd: Array<[number, number]> = [];
      const ptsRev: Array<[number, number]> = [];
      for (let p = 5; p <= 95; p += 5) {
        ptsFwd.push([p, +(1.86 * (1 - p / 100)).toFixed(2)]);
        ptsRev.push([p, +(p / 100).toFixed(2)]);
      }
      const { forward } = c.stage.getRates();
      c.showGraph({
        title: 'Forward vs. Reverse Rate',
        xLabel: 'Product [B] (%)',
        yLabel: 'Rate (mol/s)',
        xRange: [5, 95],
        yRange: [0, 2.0],
        series: [
          { points: ptsFwd, color: '#0ea5e9', width: 2.5 },
          { points: ptsRev, color: '#f59e0b', width: 2.5 },
        ],
        marker: { x: prodPct, y: forward, label: `${prodPct}% B`, color: '#10b981' },
      });
    };

    drawRatesPlot(15);
    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.14, 0.18, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'react', text: 'Reactants [A] (Cyan)', pos: c.V3(-0.75, 0.78, 0), color: '#38bdf8' },
      { id: 'prod', text: 'Products [B] (Amber)', pos: c.V3(0.75, 0.78, 0), color: '#f59e0b' },
    ]);

    await c.caption('In a closed flask, reversible reactions A ⇄ B run in BOTH directions simultaneously. Watch the cyan forward bar and amber reverse bar.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Once a reversible reaction reaches chemical equilibrium, what is true about the molecules inside the flask?',
      [
        { key: 'DYNAMIC', label: 'Forward and reverse reactions keep running at EQUAL speeds, so [A] and [B] stay constant', color: '#10b981' },
        { key: 'FROZEN', label: 'All molecular collisions stop completely and [A] always equals [B] (50% / 50%)', color: '#64748b' },
      ],
      'DYNAMIC',
      'Exactly! Equilibrium is DYNAMIC — molecules cross back and forth nonstop, and [B] does NOT have to equal 50%!',
      'Not frozen! Molecules never stop colliding. Equilibrium means rate_forward = rate_reverse — and products can outnumber reactants (or vice versa)!',
    );

    await c.experiment({
      title: 'Find the Dynamic Equilibrium Composition (rate_f = rate_r)',
      instruction: 'First inspect an imbalanced state (far too little product <30% or excess product >85%), then dial Product [B] to the crossing point where the cyan and amber rates match.',
      requireFailureExploration: true,
      commitLabel: 'Lock Dynamic Equilibrium',
      sliders: [
        {
          id: 'prod',
          label: 'Product [B] Share',
          min: 5,
          max: 95,
          step: 5,
          value: 15,
          unit: '%',
          onChange: (v) => {
            c.stage.setProductFraction(v / 100);
            drawRatesPlot(v);
          },
        },
      ],
      evaluate: ({ prod }) => {
        if (prod < 55) {
          return {
            status: 'fail',
            zoneId: 'fwd-dominant',
            headline: `Forward Dominant (${prod}% B) — Net Shift Right →`,
            detail: 'Reactants [A] are crowded, so the cyan forward rate outpaces the amber reverse rate. More product is still forming!',
          };
        }
        if (prod > 75) {
          return {
            status: 'fail',
            zoneId: 'rev-dominant',
            headline: `Reverse Dominant (${prod}% B) — Net Shift Left ←`,
            detail: 'Too much product [B] has piled up! Reverse collisions outpace forward ones, pushing molecules back toward A.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'dynamic-eq',
          headline: `Dynamic Equilibrium Reached (~${prod}% B, rate_f ≈ rate_r)!`,
          detail: 'Notice equilibrium landed at ~65% product (not 50%!) because K_eq = k_f / k_r = 1.86 > 1. Both rates match continuously.',
        };
      },
    });

    await c.caption('Equal RATES, not equal amounts! Because k_f > k_r here, equilibrium favors products at 65% B / 35% A.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A chemist seals pure colorless N₂O₄ gas in a glass tube. Over 5 minutes it turns brown as N₂O₄ ⇄ 2NO₂ reaches equilibrium, and then the brown color stops darkening.',
      prompt: 'If you inject a tiny trace of heavy stable-isotope ¹⁵N-labeled N₂O₄ (tracked by mass spectrometry) without changing total pressure, where will the ¹⁵N atoms be 10 minutes later?',
      options: [
        {
          key: 'BOTH',
          label: 'Distributed across BOTH N₂O₄ and NO₂ molecules — proving forward and reverse reactions are still rapidly exchanging atoms at equilibrium',
          color: '#10b981',
        },
        {
          key: 'STUCK-REACTANT',
          label: '100% trapped inside N₂O₄ because reactions completely cease once the brown color stabilizes',
          color: '#64748b',
          whyWrong: 'Isotopic tracer experiments proved directly that equilibrium is dynamic: bonds continuously break and reform at matching rates.',
        },
        {
          key: 'ALL-PRODUCT',
          label: '100% converted into NO₂ because equilibrium always drives reactions to 100% completion',
          color: '#f59e0b',
          whyWrong: 'Reversible reactions settle at a finite ratio K = [NO₂]²/[N₂O₄] where both species coexist.',
        },
        {
          key: 'FIFTY-FIFTY',
          label: 'Exactly 50.0% N₂O₄ and 50.0% NO₂ regardless of temperature',
          color: '#0ea5e9',
          whyWrong: 'Equilibrium equalizes forward and reverse RATES, not concentrations; the exact ratio depends on K(T).',
        },
      ],
      answerKey: 'BOTH',
      explanation: 'Isotopic tracing is the classic experimental proof of dynamic equilibrium: macroscopic color stays constant while microscopic atoms constantly swap sides.',
      closingFact: 'Your blood’s hemoglobin–oxygen binding (Hb + 4O₂ ⇄ Hb(O₂)₄) relies on this exact reversible balance to load O₂ in lungs and unload it in muscles.',
    });
    c.offerNext('Next: Le Chatelier’s Principle →');
  },
};

const ep2: ChapterEpisode<EquilibriumActors> = {
  id: 'le-chatelier',
  number: 2,
  playlistId: 'balance',
  playlistTitle: '01 · Reversible Balance',
  title: 'Le Chatelier’s Principle',
  subtitle: 'Squeeze a gas equilibrium and the system pushes back toward fewer moles',
  artCode: '4 mol ⇄ 2 mol',
  async run(c) {
    c.stage.setMode('le-chatelier');
    c.hideGraph();
    c.stage.setPressure(25);
    c.stage.setReactantBoost(0);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.22, 0.24, 0.94), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'rxn', text: 'N₂ + 3H₂ (4 mol)  ⇄  2NH₃ (2 mol)', pos: c.V3(0, 1.02, 0), color: '#f59e0b' },
      { id: 'pis', text: 'Movable Piston (Pressure)', pos: c.V3(0.95, 0.55, 0), color: '#94a3b8' },
    ]);

    await c.caption('Le Chatelier’s Principle: disturb an equilibrium (pressure, concentration, or temperature), and the reaction shifts to partially counteract your push.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Compress the Piston to Drive Ammonia (NH₃) Formation',
      instruction: 'Watch 4 moles of gas (1 N₂ + 3 H₂) convert into just 2 moles of amber NH₃. First test low pressure (<60 atm), then compress the piston (>180 atm) to relieve crowding by forming amber NH₃!',
      requireFailureExploration: true,
      commitLabel: 'Measure Shifted Yield',
      sliders: [
        {
          id: 'pressure',
          label: 'Piston Pressure',
          min: 10,
          max: 300,
          step: 10,
          value: 25,
          unit: ' atm',
          onChange: (v) => c.stage.setPressure(v),
        },
        {
          id: 'feed',
          label: 'Inject Extra N₂/H₂',
          min: 0,
          max: 100,
          step: 10,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setReactantBoost(v / 100),
        },
      ],
      evaluate: ({ pressure, feed }) => {
        if (pressure < 150) {
          return {
            status: 'fail',
            zoneId: 'low-pressure',
            headline: `Expanded Cylinder (${pressure} atm) — Favors 4 Moles of Reactants`,
            detail: 'With plenty of room in the cylinder, ammonia decomposes back into 4 separate N₂ + 3H₂ gas molecules. Push the piston down past 180 atm!',
          };
        }
        if (feed < 30 && pressure < 210) {
          return {
            status: 'fail',
            zoneId: 'moderate-shift',
            headline: `Partial Shift (${pressure} atm) — Compress Harder or Feed Reactants`,
            detail: 'Good start — amber NH₃ is appearing, but higher pressure (>210 atm) or injecting extra N₂/H₂ pushes yield much further right!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'high-nh3',
          headline: `Strong Rightward Shift (${pressure} atm) — Crowding Relieved into 2NH₃!`,
          detail: 'By merging 4 gas molecules into 2 amber NH₃ molecules, the system cuts total gas moles in half to counteract your piston squeeze!',
        };
      },
    });

    await c.caption('Every 4 reactant molecules that merge into 2 NH₃ cut their gas-molecule count (and partial pressure contribution) in half — nature’s automatic shock absorber.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Consider the gas equilibrium H₂(g) + I₂(g) ⇄ 2HI(g), where there are 2 moles of gas on the left and 2 moles of gas on the right.',
      prompt: 'If you suddenly double the pressure by pushing a piston down at constant temperature, which way does the equilibrium shift?',
      options: [
        {
          key: 'NO-SHIFT',
          label: 'No net shift — both sides have 2 moles of gas, so neither side relieves the pressure',
          color: '#10b981',
        },
        {
          key: 'RIGHT',
          label: 'Strongly to the right because higher pressure always produces more product in every reaction',
          color: '#f59e0b',
          whyWrong: 'Pressure only shifts a gas equilibrium when Δn_gas ≠ 0 (different total moles of gas on left vs. right).',
        },
        {
          key: 'LEFT',
          label: 'Strongly to the left because HI molecules are heavier than H₂',
          color: '#ef4444',
          whyWrong: 'Gas pressure depends on the NUMBER of moles of gas (PV = nRT), not molecular mass.',
        },
        {
          key: 'CHANGES-K',
          label: 'The equilibrium constant K doubles immediately',
          color: '#0ea5e9',
          whyWrong: 'The equilibrium constant K ONLY changes when temperature changes — pressure never alters K.',
        },
      ],
      answerKey: 'NO-SHIFT',
      explanation: 'When Δn_gas = 2 − 2 = 0, compressing the volume raises forward and reverse collision rates by the exact same factor — zero net shift!',
      closingFact: 'Opening a pressurized soda bottle drops CO₂ pressure above the liquid, shifting CO₂(aq) ⇄ CO₂(g) toward gas bubbles immediately!',
    });
    c.offerNext('Next: Reaction Quotient Q vs. K →');
  },
};

const ep3: ChapterEpisode<EquilibriumActors> = {
  id: 'reaction-quotient',
  number: 3,
  playlistId: 'thermo',
  playlistTitle: '02 · Thermodynamics & Industry',
  title: 'Reaction Quotient (Q vs. K)',
  subtitle: 'Roll down the Gibbs Free Energy valley until Q = K and ΔG = 0',
  artCode: 'ΔG = RT ln(Q/K)',
  async run(c) {
    c.stage.setMode('q-vs-k');
    c.stage.setQRatio(0.2);

    const drawGibbsPlot = (qVal: number) => {
      const pts: Array<[number, number]> = [];
      for (let q = 0.15; q <= 3.8; q += 0.15) {
        const dg = +(2.48 * Math.log(q)).toFixed(2); // RT ln(Q/K) with K=1
        pts.push([+q.toFixed(2), dg]);
      }
      const curDg = +(2.48 * Math.log(qVal)).toFixed(2);
      c.showGraph({
        title: 'ΔᵣG = RT ln(Q/K)  (K = 1.0)',
        xLabel: 'Reaction Quotient Q',
        yLabel: 'ΔᵣG = ∂G/∂ξ (kJ/mol)',
        xRange: [0.1, 4.0],
        yRange: [-6, 4],
        series: [{ points: pts, color: '#f59e0b', width: 2.5 }],
        marker: { x: qVal, y: curDg, label: `Q=${qVal.toFixed(1)}`, color: Math.abs(qVal - 1) <= 0.16 ? '#10b981' : '#38bdf8' },
      });
    };

    drawGibbsPlot(0.2);
    c.shot({ target: c.V3(0, -0.08, 0), dir: c.V3(0.05, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'qlow', text: 'Q < K (Spontaneous →)', pos: c.V3(-0.95, 0.42, 0), color: '#38bdf8' },
      { id: 'qeq', text: 'Q = K (ΔG = 0 Valley)', pos: c.V3(0, -0.78, 0), color: '#10b981' },
      { id: 'qhi', text: 'Q > K (Spontaneous ←)', pos: c.V3(0.95, 0.42, 0), color: '#f43f5e' },
    ]);

    await c.caption('Think of total Gibbs energy G(ξ) as a valley whose bottom is Q = K, and its slope ΔᵣG = RT ln(Q/K) crosses zero right at equilibrium!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Navigate the Gibbs Free Energy Valley (Q vs. K = 1.0)',
      instruction: 'Test both sides of the valley first (Q < 0.7 forward-spontaneous or Q > 1.5 reverse-spontaneous), then park the marble at the emerald bottom where Q = K = 1.0 (ΔG = 0).',
      requireFailureExploration: true,
      commitLabel: 'Lock Thermodynamic Minimum',
      sliders: [
        {
          id: 'q',
          label: 'Reaction Quotient Q (K = 1.0)',
          min: 0.1,
          max: 4.0,
          step: 0.1,
          value: 0.2,
          unit: '',
          onChange: (v) => {
            c.stage.setQRatio(v);
            drawGibbsPlot(v);
          },
        },
      ],
      evaluate: ({ q }) => {
        if (q < 0.85) {
          return {
            status: 'fail',
            zoneId: 'q-less-k',
            headline: `Q = ${q.toFixed(1)} < K — Negative ΔG, Rolling Forward →`,
            detail: 'Too few products relative to reactants! ln(Q/K) is negative, so ΔG < 0 drives the reaction spontaneously forward.',
          };
        }
        if (q > 1.15) {
          return {
            status: 'fail',
            zoneId: 'q-greater-k',
            headline: `Q = ${q.toFixed(1)} > K — Positive ΔG, Rolling Reverse ←`,
            detail: 'Overshot with excess products! ln(Q/K) is positive, so the reaction reverses spontaneously back down into the valley.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'q-equals-k',
          headline: `Equilibrium Valley Reached (Q ≈ ${q.toFixed(1)} = K, ΔG = 0)!`,
          detail: 'Zero net thermodynamic driving force remains — the mixture rests at minimum Gibbs Free Energy.',
        };
      },
    });

    await c.caption('One simple comparison — Q vs. K — predicts the spontaneous direction of EVERY chemical reaction in the universe!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'An engineer adds a powerful platinum catalyst to a reversible reaction mixture that is currently at Q = 0.2 (while K = 1.0).',
      prompt: 'How does the catalyst affect the equilibrium constant K and the final equilibrium yield?',
      options: [
        {
          key: 'FASTER-SAME-K',
          label: 'It speeds up BOTH forward and reverse rates equally so the marble reaches Q = K much faster, but K and final yield do NOT change',
          color: '#10b981',
        },
        {
          key: 'DOUBLES-K',
          label: 'It doubles K from 1.0 to 2.0, shifting the valley floor deeper toward products',
          color: '#f59e0b',
          whyWrong: 'A catalyst lowers the activation energy hill (Eₐ) for both directions equally; it cannot alter ΔG° or the thermodynamic equilibrium constant K.',
        },
        {
          key: 'ONLY-FORWARD',
          label: 'It accelerates only the forward reaction while blocking the reverse reaction completely',
          color: '#ef4444',
          whyWrong: 'By microscopic reversibility, lowering the transition-state barrier necessarily lowers the barrier from both sides.',
        },
        {
          key: 'STOPS-EQ',
          label: 'It prevents equilibrium from ever being reached by trapping Q at 0.2',
          color: '#64748b',
          whyWrong: 'Catalysts accelerate the approach to equilibrium — they never prevent it.',
        },
      ],
      answerKey: 'FASTER-SAME-K',
      explanation: 'Kinetics (how fast you get there) and thermodynamics (where the valley sits) are separate: catalysts accelerate the journey without moving the destination.',
      closingFact: 'This exact separation between kinetics and thermodynamics sets up the most important industrial engineering compromise of the 20th century — next!',
    });
    c.offerNext('Next: The Haber-Bosch Trade-off →');
  },
};

const ep4: ChapterEpisode<EquilibriumActors> = {
  id: 'haber-bosch',
  number: 4,
  playlistId: 'thermo',
  playlistTitle: '02 · Thermodynamics & Industry',
  title: 'The Haber-Bosch Trade-off',
  subtitle: 'Balance kinetics vs. Le Chatelier thermodynamics to feed half the planet',
  artCode: 'ΔH = −92 kJ/mol',
  async run(c) {
    c.stage.setMode('haber');
    c.hideGraph();
    c.stage.setTemperature(240);
    c.stage.setPressure(60);

    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.24, 0.22, 0.94), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'hb', text: 'N₂ + 3H₂ ⇄ 2NH₃ + Heat (Exothermic)', pos: c.V3(0, 0.98, 0), color: '#f97316' },
      { id: 'cat', text: 'Iron (Fe) Catalyst Beds', pos: c.V3(0.92, -0.05, 0), color: '#94a3b8' },
    ]);

    await c.caption('The Haber-Bosch process makes ammonia fertilizer that feeds ~4 billion people. Because it is EXOTHERMIC (ΔH = −92 kJ/mol), engineers face a brutal tug-of-war!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Engineer the Haber-Bosch Reactor (Temp vs. Pressure)',
      instruction: 'Test a failure state first: too cold (<340°C = kinetically frozen!) OR too hot (>560°C = Le Chatelier destroys NH₃ yield!). Then dial into the real industrial sweet spot (400–500°C, 160–260 atm).',
      requireFailureExploration: true,
      commitLabel: 'Commission Ammonia Plant',
      sliders: [
        {
          id: 'temp',
          label: 'Reactor Temperature',
          min: 200,
          max: 700,
          step: 20,
          value: 240,
          unit: '°C',
          onChange: (v) => c.stage.setTemperature(v),
        },
        {
          id: 'press',
          label: 'Reactor Pressure',
          min: 20,
          max: 300,
          step: 20,
          value: 60,
          unit: ' atm',
          onChange: (v) => c.stage.setPressure(v),
        },
      ],
      evaluate: ({ temp, press }) => {
        const m = c.stage.getHaberMetrics();
        if (temp < 350) {
          return {
            status: 'fail',
            zoneId: 'too-cold',
            headline: `Kinetically Frozen (${temp}°C · Speed ${m.kineticSpeed}%)!`,
            detail: 'Even though thermodynamics loves low temperature (high K), the triple bond in N≡N refuses to break fast enough — net output is near zero!',
          };
        }
        if (temp > 540) {
          return {
            status: 'fail',
            zoneId: 'too-hot',
            headline: `Overheated (${temp}°C · Yield ${m.thermoYield}%) — Le Chatelier Backfires!`,
            detail: 'Because ammonia synthesis releases heat, pumping in excessive heat shifts equilibrium BACK toward N₂ + 3H₂ — destroying your yield!',
          };
        }
        if (press < 150) {
          return {
            status: 'fail',
            zoneId: 'low-press',
            headline: `Low Pressure (${press} atm) — Weak Gas Compression`,
            detail: 'Temperature is great, but you need 160–260 atm to squeeze 4 gas moles into 2 NH₃ moles!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'industrial-optimum',
          headline: `Industrial Optimum (${temp}°C · ${press} atm · Output ${m.netOutput}%)!`,
          detail: 'With an iron catalyst, ~450°C and ~200 atm balance fast N≡N cleavage against strong exothermic NH₃ equilibrium yield.',
        };
      },
    });

    await c.caption('Chemistry in the real world is an optimization problem: high pressure + iron catalyst + moderate 450°C heat feeds half the world!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Even at the optimal 450°C and 200 atm, a single pass through a Haber-Bosch reactor only converts about 15% of N₂ and H₂ into NH₃ before reaching equilibrium.',
      prompt: 'How do modern ammonia plants achieve >98% total conversion using Le Chatelier’s Principle?',
      options: [
        {
          key: 'CONDENSE-RECYCLE',
          label: 'Continuously cool and condense liquid NH₃ out of the exit stream and recycle unreacted N₂ + H₂ back in — removing product constantly pulls equilibrium forward',
          color: '#10b981',
        },
        {
          key: 'HEAT-1500C',
          label: 'Crank the reactor to 1,500°C to force exothermic synthesis all the way to 100%',
          color: '#ef4444',
          whyWrong: 'Heating an exothermic reaction pushes equilibrium BACKWARD toward reactants, dropping NH₃ yield near zero.',
        },
        {
          key: 'REMOVE-CATALYST',
          label: 'Remove the iron catalyst after 5 minutes so the reverse reaction stops',
          color: '#64748b',
          whyWrong: 'Removing a catalyst slows BOTH forward and reverse rates; it does not increase equilibrium yield.',
        },
        {
          key: 'ADD-ARGON',
          label: 'Pump in inert argon gas at constant volume to push N₂ molecules together',
          color: '#0ea5e9',
          whyWrong: 'Adding an inert gas at constant volume does not change the partial pressures of N₂, H₂, or NH₃, so equilibrium does not shift.',
        },
      ],
      answerKey: 'CONDENSE-RECYCLE',
      explanation: 'Because NH₃ liquefies at a much higher temperature than N₂ or H₂, chilling the outlet stream removes product continuously — keeping Q < K on every pass!',
      closingFact: 'You just completed Chemistry Tier 4: Chemical Equilibrium & Le Chatelier’s Principle!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-temp',
          label: 'Reactor Temp',
          min: 200,
          max: 700,
          step: 20,
          value: 450,
          unit: '°C',
          onChange: (v) => c.stage.setTemperature(v),
        },
        {
          id: 'sb-press',
          label: 'Reactor Pressure',
          min: 20,
          max: 300,
          step: 20,
          value: 200,
          unit: ' atm',
          onChange: (v) => c.stage.setPressure(v),
        },
      ],
      'Free Explore — Balance Haber-Bosch kinetics vs. Le Chatelier thermodynamics',
    );
    c.offerNext('Restart Equilibrium Chapter ↺');
  },
};

export const EQUILIBRIUM_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'balance', code: 'Playlist 01', title: 'Reversible Balance', color: '#f59e0b', episodeIds: ['dynamic-rates', 'le-chatelier'] },
  { id: 'thermo', code: 'Playlist 02', title: 'Thermodynamics & Industry', color: '#10b981', episodeIds: ['reaction-quotient', 'haber-bosch'] },
];

export const EQUILIBRIUM_EPISODES: Array<ChapterEpisode<EquilibriumActors>> = [ep1, ep2, ep3, ep4];

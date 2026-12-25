import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { ThermodynamicsStage } from './stage';

export interface ThermoActors {
  stage: ThermodynamicsStage;
}

const ep1: ChapterEpisode<ThermoActors> = {
  id: 'microstate-entropy',
  number: 1,
  playlistId: 'entropy',
  playlistTitle: '01 · Entropy & Work',
  title: 'Entropy & Arrow of Time',
  subtitle: 'Why gas spontaneously fills a room — and never un-mixes back into one corner',
  artCode: 'S = k_B ln Ω',
  async run(c) {
    c.stage.setMode('entropy');
    c.stage.setPartitionOpen(0);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.12, 0.18, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'left', text: 'Ordered Half (Low Ω)', pos: c.V3(-0.68, 0.82, 0), color: '#6366f1' },
      { id: 'right', text: 'Vacuum Half', pos: c.V3(0.68, 0.82, 0), color: '#94a3b8' },
    ]);

    await c.caption('Every gas molecule obeys time-reversible Newton’s laws — yet perfume spreads through a room and NEVER spontaneously gathers back into the bottle. Why?', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: When we lift the central divider separating gas (left) from vacuum (right), why does the gas spread evenly across both halves?',
      [
        { key: 'MICROSTATES', label: 'Overwhelming probability — there are exponentially more ways (Ω) for particles to arrange evenly than all in one half', color: '#6366f1' },
        { key: 'REPEL', label: 'A mysterious anti-gravity force pushes gas molecules away from the left wall', color: '#64748b' },
      ],
      'MICROSTATES',
      'Spot on! With even 28 particles, the odds of all 28 randomly returning to the left half are 1 in 2²⁸ (~268 million)!',
      'No special force is needed! Pure random motion explores every microstate equally — and evenly spread microstates outnumber clustered ones by astronomical factors.',
    );

    await c.experiment({
      title: 'Lift the Partition & Measure Microstate Growth (Ω)',
      instruction: 'First inspect the sealed low-entropy state (0% open), then slide the divider completely open (>90%) to maximize accessible microstates Ω and entropy S = k_B ln Ω.',
      requireFailureExploration: true,
      commitLabel: 'Lock Maximum Entropy',
      sliders: [
        {
          id: 'open',
          label: 'Partition Lift',
          min: 0,
          max: 100,
          step: 10,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setPartitionOpen(v / 100),
        },
      ],
      evaluate: ({ open }) => {
        if (open < 85) {
          return {
            status: 'fail',
            zoneId: 'constrained',
            headline: `Partition Still Blocking (${open}%) — Constrained Microstates`,
            detail: 'Particles are still restricted to a fraction of the chamber volume. Lift the divider all the way to let entropy reach its equilibrium maximum!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'max-entropy',
          headline: 'Maximum Entropy Reached (ΔS = N·k_B ln 2 > 0)!',
          detail: 'Doubling the accessible volume multiplies microstates by 2^N. The Second Law of Thermodynamics is pure statistics at scale!',
        };
      },
    });

    await c.caption('Boltzmann carved S = k_B ln Ω onto his tombstone: the Arrow of Time emerges from counting microscopic ways to arrange matter and energy.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A student claims: "Freezing liquid water into an ordered ice crystal inside my freezer violates the Second Law of Thermodynamics because ice has LOWER entropy than liquid water!"',
      prompt: 'Why does making ice cubes NOT violate the Second Law of Thermodynamics?',
      options: [
        {
          key: 'UNIVERSE-UP',
          label: 'The freezer pumps heat into the kitchen, raising the surrounding room’s entropy MORE than the ice’s entropy decreased — so total ΔS_universe > 0',
          color: '#6366f1',
        },
        {
          key: 'ICE-HIGHER',
          label: 'Solid ice actually has higher entropy than liquid water because crystals are rigid',
          color: '#64748b',
          whyWrong: 'Rigid ice crystals have far fewer molecular microstates (lower entropy) than flowing liquid water.',
        },
        {
          key: 'ONLY-GASES',
          label: 'The Second Law only applies to ideal gases, never to liquids or solids',
          color: '#f59e0b',
          whyWrong: 'The Second Law applies universally to every isolated system in physics, chemistry, and biology.',
        },
        {
          key: 'NO-ENERGY',
          label: 'Freezing water absorbs heat from the room instead of releasing it',
          color: '#ef4444',
          whyWrong: 'Freezing is exothermic — heat must be removed from the water and dumped into the warmer kitchen air.',
        },
      ],
      answerKey: 'UNIVERSE-UP',
      explanation: 'Local entropy can decrease anytime (building ice crystals, DNA, or cities) as long as the surrounding environment’s entropy increases by an even larger amount!',
      closingFact: 'Living cells are not entropy violations — they stay ordered by eating low-entropy fuel and exporting higher-entropy heat and CO₂.',
    });
    c.offerNext('Next: PV Diagrams & Heat Engines →');
  },
};

const ep2: ChapterEpisode<ThermoActors> = {
  id: 'pv-heat-engine',
  number: 2,
  playlistId: 'entropy',
  playlistTitle: '01 · Entropy & Work',
  title: 'PV Diagrams & Mechanical Work',
  subtitle: 'Turn random heat jiggling into useful piston motion around a closed PV loop',
  artCode: 'W = ∮ P dV',
  async run(c) {
    c.stage.setMode('pv-engine');
    c.stage.setCompression(0.2);
    c.stage.setHeatInput(0.15);

    const drawPvLoop = (comp: number, heat: number) => {
      const vMin = +(1.0 - comp * 0.65).toFixed(2);
      const vMax = 1.0;
      const pCold = 1.0;
      const pHot = +(1.2 + heat * 3.4).toFixed(2);
      const pts: Array<[number, number]> = [
        [vMin, pCold],
        [vMin, pHot],
        [vMax, +(pHot * 0.68).toFixed(2)],
        [vMax, pCold],
        [vMin, pCold],
      ];
      c.showGraph({
        title: 'Engine PV Cycle (Area = Net Work)',
        xLabel: 'Volume V (L)',
        yLabel: 'Pressure P (atm)',
        xRange: [0.2, 1.15],
        yRange: [0.5, 5.2],
        series: [{ points: pts, color: '#f97316', width: 2.6 }],
        marker: { x: vMin, y: pHot, label: `ΔP=${(pHot - pCold).toFixed(1)}`, color: '#6366f1' },
      });
    };

    drawPvLoop(0.2, 0.15);
    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.2, 0.22, 0.95), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'pis', text: 'Power Piston (W = ∫ P dV)', pos: c.V3(0, 0.85, 0), color: '#f97316' },
      { id: 'burn', text: 'Thermal Heat Input Q_h', pos: c.V3(0, -1.05, 0), color: '#ef4444' },
    ]);

    await c.caption('A heat engine converts disordered thermal energy into mechanical work by compressing gas while COLD, heating it up, and expanding it while HOT!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Maximize Net Work Area Inside the PV Loop',
      instruction: 'First inspect a weak low-heat / low-compression cycle (tiny enclosed PV area), then dial Compression (>60%) and Heat Input (>70%) to enclose a massive high-work loop!',
      requireFailureExploration: true,
      commitLabel: 'Measure Cycle Work Output',
      sliders: [
        {
          id: 'comp',
          label: 'Compression Ratio',
          min: 10,
          max: 85,
          step: 5,
          value: 20,
          unit: '%',
          onChange: (v) => {
            c.stage.setCompression(v / 100);
            drawPvLoop(v / 100, 0.5);
          },
        },
        {
          id: 'heat',
          label: 'Thermal Heat Input (Q_h)',
          min: 10,
          max: 100,
          step: 5,
          value: 15,
          unit: '%',
          onChange: (v) => {
            c.stage.setHeatInput(v / 100);
            drawPvLoop(0.6, v / 100);
          },
        },
      ],
      evaluate: ({ comp, heat }) => {
        if (heat < 65) {
          return {
            status: 'fail',
            zoneId: 'low-heat',
            headline: `Low Heat Input (${heat}%) — Flat PV Loop, Weak Work`,
            detail: 'Without strong thermal expansion on the hot stroke, expansion pressure barely exceeds compression pressure — tiny net work!',
          };
        }
        if (comp < 55) {
          return {
            status: 'fail',
            zoneId: 'low-comp',
            headline: `Weak Compression (${comp}%) — Narrow Volume Stroke`,
            detail: 'Work equals Pressure × ΔVolume. Increase compression past 55% to widen the PV loop horizontally!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'high-work',
          headline: `High-Power PV Loop (${comp}% Compression · ${heat}% Heat)!`,
          detail: 'The large enclosed clockwise area on the PV diagram represents strong net mechanical work delivered every revolution!',
        };
      },
    });

    await c.caption('Geometrically, the net work of ANY cyclic engine is simply the area enclosed inside its clockwise PV loop: W_net = ∮ P dV.', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'During a full engine cycle, the gas returns to its EXACT starting temperature, pressure, and volume (so its internal energy change ΔU_cycle = 0).',
      prompt: 'By the First Law of Thermodynamics (ΔU = Q − W), if the engine absorbs 1,000 J of heat from the hot boiler and dumps 650 J of waste heat into the radiator, how much net mechanical work W did it deliver?',
      options: [
        {
          key: '350J',
          label: '350 J — net work equals Q_hot − Q_cold (1,000 J − 650 J)',
          color: '#10b981',
        },
        {
          key: '1000J',
          label: '1,000 J — waste heat does not count against energy conservation',
          color: '#ef4444',
          whyWrong: 'Energy is conserved! Any heat rejected into the cold radiator (650 J) is energy that was NOT turned into shaft work.',
        },
        {
          key: '1650J',
          label: '1,650 J — add both heat transfers together',
          color: '#f59e0b',
          whyWrong: 'Q_cold is heat LEAVING the engine, so Q_net = Q_in − Q_out = 350 J.',
        },
        {
          key: '0J',
          label: '0 J — because ΔU = 0 over a closed loop, no work can ever be extracted',
          color: '#64748b',
          whyWrong: 'ΔU = 0 simply means W_net = Q_net; heat engines convert the DIFFERENCE (Q_h − Q_c) into continuous mechanical work!',
        },
      ],
      answerKey: '350J',
      explanation: 'Over a complete cycle ΔU = 0, so W_net = Q_hot − Q_cold = 350 J (35% thermal efficiency).',
      closingFact: 'Even the world’s best gasoline car engines reject ~60–65% of fuel energy as exhaust and radiator heat — next, why physics forbids 100%!',
    });
    c.offerNext('Next: The Carnot Efficiency Limit →');
  },
};

const ep3: ChapterEpisode<ThermoActors> = {
  id: 'carnot-limit',
  number: 3,
  playlistId: 'cycles',
  playlistTitle: '02 · Limits & Heat Pumps',
  title: 'Carnot Efficiency Ceiling',
  subtitle: 'Even a frictionless ideal engine cannot exceed η = 1 − T_cold / T_hot',
  artCode: 'η ≤ 1 − T_c/T_h',
  async run(c) {
    c.stage.setMode('carnot');
    c.stage.setCarnotTemps(420, 380);

    const drawCarnotPlot = (th: number, tc: number) => {
      const pts: Array<[number, number]> = [];
      for (let t = 350; t <= 1200; t += 50) {
        const eff = Math.max(0, Math.round((1 - tc / t) * 100));
        pts.push([t, eff]);
      }
      const cur = Math.round(c.stage.getCarnotEfficiency() * 100);
      c.showGraph({
        title: `Carnot Limit vs. T_hot (T_cold = ${tc} K)`,
        xLabel: 'Hot Reservoir T_h (K)',
        yLabel: 'Max Efficiency (%)',
        xRange: [350, 1200],
        yRange: [0, 90],
        series: [{ points: pts, color: '#ef4444', width: 2.5 }],
        marker: { x: th, y: cur, label: `${cur}%`, color: '#10b981' },
      });
    };

    drawCarnotPlot(420, 380);
    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.14, 0.16, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'hot', text: 'Hot Reservoir (T_h)', pos: c.V3(0, 1.02, 0), color: '#ef4444' },
      { id: 'cold', text: 'Cold Sink (T_c)', pos: c.V3(0, -1.02, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Sadi Carnot proved a shocking universal speed limit: NO heat engine — no matter how clever or frictionless — can convert 100% of heat into work unless T_cold = 0 K!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Engineer a High-Efficiency Turbine Above 60% Carnot Ceiling',
      instruction: 'First test a narrow temperature gap (T_h ≈ T_c → stalled flywheel!), then widen the Kelvin ratio (raise T_h high and keep T_c near ambient ~300 K) to exceed 60% Carnot efficiency.',
      requireFailureExploration: true,
      commitLabel: 'Lock Turbine Operating Point',
      sliders: [
        {
          id: 'thot',
          label: 'Hot Reservoir T_h',
          min: 350,
          max: 1200,
          step: 50,
          value: 420,
          unit: ' K',
          onChange: (v) => {
            c.stage.setCarnotTemps(v, 300);
            drawCarnotPlot(v, 300);
          },
        },
        {
          id: 'tcold',
          label: 'Cold Sink T_c',
          min: 200,
          max: 500,
          step: 25,
          value: 380,
          unit: ' K',
          onChange: (v) => {
            c.stage.setCarnotTemps(800, v);
            drawCarnotPlot(800, v);
          },
        },
      ],
      evaluate: ({ thot, tcold }) => {
        c.stage.setCarnotTemps(thot, tcold);
        drawCarnotPlot(thot, tcold);
        const eff = Math.round(c.stage.getCarnotEfficiency() * 100);
        if (thot <= tcold) {
          return {
            status: 'fail',
            zoneId: 'no-gradient',
            headline: 'Zero Temperature Gradient — Flywheel Dead (0%)!',
            detail: 'Heat only flows spontaneously from hotter to colder. Without T_h > T_c, zero work can be extracted from thermal energy!',
          };
        }
        if (eff < 60) {
          return {
            status: 'fail',
            zoneId: 'low-eff',
            headline: `Modest Carnot Ceiling (${eff}%) — Too Narrow a Kelvin Gap`,
            detail: 'Raise T_h above 800 K and keep T_c cool (~250–300 K) so the ratio T_c / T_h drops below 0.40!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'high-carnot',
          headline: `High-Efficiency Carnot Ceiling (${eff}% at ${thot} K / ${tcold} K)!`,
          detail: 'This is why modern jet turbines and combined-cycle gas plants use exotic nickel superalloys to survive 1,500+ K combustion!',
        };
      },
    });

    await c.caption('Always use KELVIN (K = °C + 273) in η = 1 − T_c/T_h — using Celsius is the #1 exam trap in thermodynamics!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A startup claims to have invented a revolutionary ship engine that sucks warm 300 K seawater in, converts 100% of that heat into propeller work, and drops ice cubes out the back — needing zero fuel.',
      prompt: 'Which fundamental law of physics makes this "ocean-heat perpetual motion ship" impossible?',
      options: [
        {
          key: 'SECOND-LAW',
          label: 'The Second Law of Thermodynamics (Kelvin-Planck statement) — no cyclic engine can convert heat from a SINGLE temperature reservoir 100% into work without rejecting waste heat to a colder sink',
          color: '#ef4444',
        },
        {
          key: 'FIRST-LAW',
          label: 'The First Law of Thermodynamics — ocean water contains zero thermal energy',
          color: '#64748b',
          whyWrong: 'Oceans hold enormous thermal energy! The ship does NOT violate conservation of energy (First Law) — it violates the Second Law (entropy).',
        },
        {
          key: 'FRICTION',
          label: 'Only mechanical friction — if you built magnetic frictionless bearings, it would work',
          color: '#f59e0b',
          whyWrong: 'Even a 100% frictionless Carnot engine has η = 1 − T_c/T_h = 0% when operating on a single reservoir (T_c = T_h).',
        },
        {
          key: 'GRAVITY',
          label: 'Newton’s law of gravitation prevents water from cooling down at sea level',
          color: '#0ea5e9',
          whyWrong: 'Gravity does not forbid cooling water; the Second Law of Thermodynamics (ΔS_universe ≥ 0, non-decrease of entropy) forbids turning disordered heat from one temperature purely into ordered work.',
        },
      ],
      answerKey: 'SECOND-LAW',
      explanation: 'That imaginary device is called a "Perpetual Motion Machine of the Second Kind": it conserves energy, yet decreases the universe’s total entropy!',
      closingFact: 'Ocean Thermal Energy Conversion (OTEC) DOES work — by pumping 4°C deep-sea water up as a cold sink beside 28°C surface water (η_max ≈ 8%)!',
    });
    c.offerNext('Next: Heat Pumps & Refrigerators →');
  },
};

const ep4: ChapterEpisode<ThermoActors> = {
  id: 'heat-pump-cop',
  number: 4,
  playlistId: 'cycles',
  playlistTitle: '02 · Limits & Heat Pumps',
  title: 'Heat Pumps & Refrigerators',
  subtitle: 'Run a heat engine backwards to move 300%+ thermal energy per unit of electricity',
  artCode: 'COP = Q_h / W > 3',
  async run(c) {
    c.stage.setMode('heat-pump');
    c.hideGraph();
    let curOut = -18;
    let curInd = 28;
    c.stage.setPumpTemps(curOut, curInd);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.08, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'out', text: 'Cold Outdoor Coil (Q_c)', pos: c.V3(-0.88, 0.56, 0), color: '#38bdf8' },
      { id: 'comp', text: 'Compressor Work (W)', pos: c.V3(0, -0.45, 0), color: '#10b981' },
      { id: 'in', text: 'Warm Indoor Coil (Q_h)', pos: c.V3(0.88, 0.56, 0), color: '#f97316' },
    ]);

    await c.caption('Run a Carnot heat engine IN REVERSE: spend a little electrical work W to pump existing heat UPHILL from cold outdoor air into your warm house!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Optimize Heat Pump Coefficient of Performance (COP)',
      instruction: 'First test a deep freeze (−18°C outside, 28°C inside — low COP), then dial mild outdoor air (≥2°C) and efficient indoor thermostat (20–22°C) to push COP above 4.0 (400% heating efficiency)!',
      requireFailureExploration: true,
      commitLabel: 'Verify Heat Pump COP',
      sliders: [
        {
          id: 'out',
          label: 'Outdoor Air Temp',
          min: -20,
          max: 16,
          step: 2,
          value: -18,
          unit: '°C',
          onChange: (v) => {
            curOut = v;
            c.stage.setPumpTemps(curOut, curInd);
          },
        },
        {
          id: 'ind',
          label: 'Indoor Thermostat',
          min: 18,
          max: 30,
          step: 1,
          value: 28,
          unit: '°C',
          onChange: (v) => {
            curInd = v;
            c.stage.setPumpTemps(curOut, curInd);
          },
        },
      ],
      evaluate: ({ out, ind }) => {
        c.stage.setPumpTemps(out, ind);
        const cop = c.stage.getHeatPumpCOP();
        if (cop < 4.0) {
          return {
            status: 'fail',
            zoneId: 'steep-lift',
            headline: `Steep Thermal Lift (COP = ${cop}) — Compressor Working Overtime`,
            detail: `Pumping heat across a ${ind - out}°C temperature hill takes extra compressor work. Raise outdoor temp or trim the indoor thermostat to ~20°C!`,
          };
        }
        return {
          status: 'pass',
          zoneId: 'high-cop',
          headline: `Ultra-Efficient Heat Pump (COP = ${cop} · ${Math.round(cop * 100)}% Heat per Watt)!`,
          detail: `Every 1 kWh of electricity delivers ${cop} kWh of heat indoors — beating an electric space heater (COP = 1.0) by ${cop}×!`,
        };
      },
    });

    await c.caption('A heat pump doesn’t CREATE 400% energy — it uses 1 unit of work to MOVE 3 units of free outdoor thermal energy indoors (Q_h = Q_c + W)!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'On a sweltering 35°C summer afternoon, a student leaves their kitchen refrigerator door wide open hoping to cool down the sealed room.',
      prompt: 'After two hours with the fridge door wide open in a sealed room, what happens to the average room temperature?',
      options: [
        {
          key: 'WARMER',
          label: 'The room gets WARMER — the fridge dumps all the heat it removed PLUS its own electrical compressor work (Q_h = Q_c + W) straight back into the same room',
          color: '#f97316',
        },
        {
          key: 'COOLER',
          label: 'The room gets noticeably cooler because cold air spills out of the freezer',
          color: '#38bdf8',
          whyWrong: 'Cold air spills out the front, while even MORE heat (Q_c + W) blasts off the hot condenser coils on the back of the fridge!',
        },
        {
          key: 'UNCHANGED',
          label: 'Room temperature stays exactly unchanged because heat in equals heat out',
          color: '#64748b',
          whyWrong: 'Electrical energy W enters from the wall outlet continuously and ends up as net extra thermal energy inside the sealed room.',
        },
        {
          key: 'FREEZES',
          label: 'The room drops to 0°C as long as the thermostat is set to maximum',
          color: '#6366f1',
          whyWrong: 'An air conditioner only cools a room because its hot condenser coils sit OUTSIDE the window; a fridge dumps heat INSIDE the room.',
        },
      ],
      answerKey: 'WARMER',
      explanation: 'By the First Law, the wall outlet feeds electrical power W into the sealed room — so leaving the fridge open turns it into an expensive room heater!',
      closingFact: 'You just completed Physics Tier 4: Thermodynamics, Heat Engines & Entropy!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-out',
          label: 'Outdoor Temp',
          min: -20,
          max: 16,
          step: 2,
          value: 4,
          unit: '°C',
          onChange: (v) => c.stage.setPumpTemps(v, 21),
        },
        {
          id: 'sb-in',
          label: 'Indoor Temp',
          min: 18,
          max: 30,
          step: 1,
          value: 21,
          unit: '°C',
          onChange: (v) => c.stage.setPumpTemps(4, v),
        },
      ],
      'Free Explore — Tune outdoor/indoor temperatures & inspect heat pump COP',
    );
    c.offerNext('Restart Thermodynamics Chapter ↺');
  },
};

export const THERMO_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'entropy', code: 'Playlist 01', title: 'Entropy & Work', color: '#6366f1', episodeIds: ['microstate-entropy', 'pv-heat-engine'] },
  { id: 'cycles', code: 'Playlist 02', title: 'Limits & Heat Pumps', color: '#f97316', episodeIds: ['carnot-limit', 'heat-pump-cop'] },
];

export const THERMO_EPISODES: Array<ChapterEpisode<ThermoActors>> = [ep1, ep2, ep3, ep4];

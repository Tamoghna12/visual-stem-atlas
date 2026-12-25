import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { AtpSynthaseStage } from './stage';

export interface AtpActors {
  stage: AtpSynthaseStage;
}

const ep1: ChapterEpisode<AtpActors> = {
  id: 'electron-chain',
  number: 1,
  playlistId: 'respiration',
  playlistTitle: '01 · Charging the Membrane',
  title: 'Electron Transport & O₂ Sink',
  subtitle: 'High-energy electrons from food power proton pumps — only if O₂ clears the exit',
  artCode: 'NADH → e⁻ → O₂',
  async run(c) {
    c.stage.setMode('etc');
    c.stage.setUncoupler(0);
    c.stage.setElectronFlow(0.1);
    c.stage.setProtonGradient(0.15);

    c.shot({ target: c.V3(-0.65, 0.08, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.12 }, 1.2);
    c.showLabels([
      { id: 'c1', text: 'Complex I → III → IV', pos: c.V3(-0.75, 0.62, 0), color: '#6366f1' },
      { id: 'o2', text: () => `O₂ Acceptor · ${Math.round(c.stage.getRpm() / 90)}% flow`, pos: c.V3(-0.18, -0.58, 0.2), color: '#ef4444' },
    ]);

    await c.caption('Inside every mitochondrion, NADH and FADH₂ drop off high-energy electrons extracted from glucose.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Why do you need to breathe oxygen (O₂) every single second just to stay alive?',
      [
        { key: 'SINK', label: 'O₂ acts as the final electron acceptor at Complex IV, pulling electrons through the chain so proton pumping never jams', color: '#ef4444' },
        { key: 'BURN', label: 'O₂ directly snaps onto ADP molecules to turn them into ATP', color: '#64748b' },
      ],
      'SINK',
      'Spot on! Without O₂ draining electrons at the end, the entire assembly line backs up instantly. Test low vs. high O₂ below!',
      'Not quite — ATP synthase does not touch O₂! Oxygen’s sole job is catching spent electrons at Complex IV so the chain keeps moving.',
    );

    await c.experiment({
      title: 'Drive the Electron Transport Chain with O₂',
      instruction: 'Observe hypoxia (O₂ Supply < 20% — electron traffic jam & zero proton pumping), then raise O₂ supply past 80% to power Complexes I, III, and IV.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Aerobic Electron Flow',
      sliders: [
        {
          id: 'o2',
          label: 'O₂ Availability & Electron Flow',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => {
            c.stage.setElectronFlow(v / 100);
            c.stage.setProtonGradient(0.15 + (v / 100) * 0.8);
          },
        },
      ],
      evaluate: ({ o2 }) => {
        if (o2 < 25) {
          return {
            status: 'fail',
            zoneId: 'hypoxia',
            headline: 'Hypoxic Stall — Electron Traffic Jam!',
            detail: 'With no O₂ waiting at Complex IV, electrons back up through Complexes III and I. Proton pumping halts within seconds.',
          };
        }
        if (o2 < 80) {
          return {
            status: 'fail',
            zoneId: 'throttled',
            headline: 'Partial Flow — Sluggish Proton Pumping',
            detail: 'Electrons trickle through, but H⁺ pumping is too weak to sustain full cellular ATP demand. Raise O₂ availability!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'aerobic-full',
          headline: 'Full Aerobic Flow — O₂ Reduced to H₂O!',
          detail: 'Electrons cascade down Complexes I → III → IV to O₂, releasing free energy that pumps H⁺ protons continuously into the intermembrane space.',
        };
      },
    });

    await c.caption('Every pair of electrons from NADH reaching O₂ forms water (H₂O) while pumping ~10 H⁺ protons across the membrane (6 H⁺ from FADH₂)!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Cyanide (CN⁻) is a fast-acting metabolic poison that binds tightly to the iron center of Complex IV (cytochrome c oxidase), even while the patient’s blood is 100% saturated with oxygen.',
      prompt: 'Why does blocking Complex IV halt ATP synthesis in seconds even though glucose and oxygen are still abundant?',
      options: [
        {
          key: 'BACKUP',
          label: 'Electrons cannot transfer to O₂, so the entire electron transport chain backs up, proton pumping stops, and the proton gradient collapses',
          color: '#ef4444',
        },
        {
          key: 'DIRECT-ATP',
          label: 'Complex IV is the exact enzyme that attaches phosphate to ADP',
          color: '#64748b',
          whyWrong: 'ATP Synthase (Complex V) makes ATP — Complex IV only transfers electrons to O₂ and pumps protons to charge the membrane.',
        },
        {
          key: 'NO-GLUCOSE',
          label: 'Cyanide destroys all glucose molecules in the bloodstream before glycolysis',
          color: '#f59e0b',
          whyWrong: 'Blood glucose remains normal; cyanide selectively plugs Complex IV in mitochondria.',
        },
        {
          key: 'O2-GAS',
          label: 'Complex IV normally manufactures O₂ gas for the lungs',
          color: '#0ea5e9',
          whyWrong: 'Complex IV consumes O₂ (reducing it to H₂O); plants produce O₂ during photosynthesis.',
        },
      ],
      answerKey: 'BACKUP',
      explanation: 'Cellular respiration is a coupled redox relay: plugging the final exit (Complex IV) stops every upstream pump and starves ATP synthase of protons.',
      closingFact: 'Mitochondria in a single human heart muscle cell occupy ~35% of the cell’s entire volume just to keep this chain running 24/7.',
    });
    c.offerNext('Next: Building the Proton Dam →');
  },
};

const ep2: ChapterEpisode<AtpActors> = {
  id: 'proton-dam',
  number: 2,
  playlistId: 'respiration',
  playlistTitle: '01 · Charging the Membrane',
  title: 'The Proton Dam (ΔpH & Voltage)',
  subtitle: 'Charge the inner mitochondrial membrane like a hydroelectric reservoir',
  artCode: 'Δp = Δψ − 60·ΔpH',
  async run(c) {
    c.stage.setMode('gradient');
    c.stage.setUncoupler(0);
    c.stage.setElectronFlow(0.85);
    let grad = 0.15;
    c.stage.setProtonGradient(grad);

    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.06, 0.18, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'ims', text: () => `Intermembrane Space · pH ${(7.8 - grad * 1.0).toFixed(1)} (High H⁺)`, pos: c.V3(0, 0.72, 0), color: '#38bdf8' },
      { id: 'mat', text: 'Mitochondrial Matrix · pH 7.8 (Low H⁺)', pos: c.V3(0, -0.78, 0), color: '#14b8a6' },
    ]);

    await c.caption('The inner mitochondrial membrane is tightly sealed against H⁺ ions — just like a concrete hydroelectric dam.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Charge the Chemiosmotic Proton-Motive Force',
      instruction: 'Compare an uncharged membrane (ΔpH ≈ 0 — no driving force) against a fully charged proton reservoir (≥80%) creating both a pH gap and ~180 mV voltage.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Charged Proton Dam',
      sliders: [
        {
          id: 'grad',
          label: 'Proton Gradient (Δp)',
          min: 0,
          max: 100,
          step: 5,
          value: 15,
          unit: '%',
          onChange: (v) => {
            grad = v / 100;
            c.stage.setProtonGradient(grad);
          },
        },
      ],
      evaluate: ({ grad: g }) => {
        if (g < 35) {
          return {
            status: 'fail',
            zoneId: 'flat-dam',
            headline: 'Uncharged Reservoir — Zero Chemiosmotic Push',
            detail: 'When H⁺ concentration is equal on both sides (ΔpH ≈ 0), protons have no thermodynamic urge to rush back through ATP synthase.',
          };
        }
        if (g < 80) {
          return {
            status: 'fail',
            zoneId: 'low-head',
            headline: 'Low Pressure Head — Sub-Threshold Torque',
            detail: 'The electrochemical gradient is building, but synthesizing and releasing ATP under cellular conditions requires ~50 kJ/mol (ΔG°′ = +30.5 kJ/mol at standard state). Charge the gradient past 80%!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'charged-dam',
          headline: 'Chemiosmotic Battery Charged (~180 mV + ΔpH)!',
          detail: 'Both chemical crowding (high H⁺ above) and electrical pull (negative matrix below) now exert massive torque on every proton.',
        };
      },
    });

    await c.caption('Peter Mitchell won the 1978 Nobel Prize for realizing this electrochemical proton gradient — not a mystery chemical intermediate — powers ATP!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Under an electron microscope, the inner mitochondrial membrane is folded into hundreds of deep pleats called cristae, whereas the outer membrane is smooth and porous.',
      prompt: 'Why must the INNER membrane be impermeable to H⁺ ions AND heavily folded into cristae?',
      options: [
        {
          key: 'SEAL-AREA',
          label: 'Impermeability traps pumped H⁺ ions so the electrochemical gradient doesn’t leak away, while cristae folds pack vastly more ETC pumps and ATP synthases into each mitochondrion',
          color: '#38bdf8',
        },
        {
          key: 'DIFFUSE-FAST',
          label: 'Folding makes the inner membrane porous so H⁺ ions can freely cross anywhere without using ATP synthase',
          color: '#64748b',
          whyWrong: 'If H⁺ leaked freely across the bilayer, the proton gradient would collapse to zero and ATP synthesis would stop!',
        },
        {
          key: 'STORE-DNA',
          label: 'Cristae exist solely to store nuclear chromosomes inside mitochondria',
          color: '#f59e0b',
          whyWrong: 'Chromosomes live in the nucleus; cristae are specialized bioenergetic surface-area folds for oxidative phosphorylation.',
        },
        {
          key: 'COOL-CELL',
          label: 'Folds act as radiator fins to freeze the matrix below 0°C',
          color: '#ef4444',
          whyWrong: 'Mitochondria operate near ~37°C physiological temperature and cristae maximize bioenergetic throughput.',
        },
      ],
      answerKey: 'SEAL-AREA',
      explanation: 'Every dam needs a watertight wall and enough turbines. Tight lipid sealing preserves the proton-motive force, and cristae multiply membrane area for thousands of parallel turbines.',
      closingFact: 'Across just a 5-nanometer membrane, ~180 mV creates an electric field of ~36 million volts per meter — stronger than a lightning bolt!',
    });
    c.offerNext('Next: The F₀F₁ Rotary ATP Motor →');
  },
};

const ep3: ChapterEpisode<AtpActors> = {
  id: 'rotary-turbine',
  number: 3,
  playlistId: 'turbine',
  playlistTitle: '02 · Rotary Motor & Heat',
  title: 'The F₀F₁ Rotary ATP Motor',
  subtitle: 'Watch protons spin the nanoscale c-ring rotor up to 9,000 RPM to mint ATP',
  artCode: 'ADP + Pᵢ → ATP (3/rev)',
  async run(c) {
    c.stage.setMode('turbine');
    c.stage.setUncoupler(0);
    c.stage.setElectronFlow(0.95);
    c.stage.setProtonGradient(0.15);

    const drawTurbinePlot = (drivePct: number) => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 20; i++) {
        const x = i * 5;
        pts.push([x, Math.round((x / 100) * 450)]);
      }
      const atpRate = Math.round((drivePct / 100) * 450);
      c.showGraph({
        title: 'ATP Synthase Output',
        xLabel: 'Proton Flow (%)',
        yLabel: 'ATP / sec',
        xRange: [0, 100],
        yRange: [0, 480],
        series: [{ points: pts, color: '#f59e0b', width: 2.5 }],
        marker: { x: drivePct, y: atpRate, label: `${atpRate} ATP/s`, color: '#10b981' },
      });
    };

    drawTurbinePlot(15);
    c.shot({ target: c.V3(0.86, -0.18, 0), dir: c.V3(0.14, 0.14, 0.98), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'f0', text: () => `F₀ Rotor · ${c.stage.getRpm()} RPM`, pos: c.V3(0.88, 0.56, 0), color: '#0ea5e9' },
      { id: 'f1', text: () => `F₁ Head · ${c.stage.getAtpPerSec()} ATP/s`, pos: c.V3(0.88, -0.84, 0), color: '#f59e0b' },
    ]);

    await c.caption('ATP Synthase is a true mechanical rotary engine: protons rushing through the F₀ channel spin the c-ring and central γ-shaft!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Spin the F₀F₁ Molecular Turbine',
      instruction: 'Observe the stalled rotor at low proton flow (<25%), then open proton flow past 85% to watch the asymmetric γ-cam squeeze the three β-lobes and fire golden ATP bursts.',
      requireFailureExploration: true,
      commitLabel: 'Lock In High-RPM ATP Synthesis',
      sliders: [
        {
          id: 'flow',
          label: 'H⁺ Turbine Flow',
          min: 0,
          max: 100,
          step: 5,
          value: 15,
          unit: '%',
          onChange: (v) => {
            c.stage.setProtonGradient(v / 100);
            drawTurbinePlot(v);
          },
        },
      ],
      evaluate: ({ flow }) => {
        const rpm = c.stage.getRpm();
        const atp = c.stage.getAtpPerSec();
        if (flow < 25) {
          return {
            status: 'fail',
            zoneId: 'stalled-rotor',
            headline: `Stalled Motor (${rpm} RPM · ${atp} ATP/s)`,
            detail: 'Without proton torque turning the γ-shaft, newly formed ATP stays tightly trapped in the β-lobe and cannot be released.',
          };
        }
        if (flow < 85) {
          return {
            status: 'fail',
            zoneId: 'idle-spin',
            headline: `Low-Speed Spin (${rpm} RPM · ${atp} ATP/s)`,
            detail: 'The turbine is turning, but push proton drive past 85% to reach full physiological ~9,000 RPM synthesis!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'full-rpm',
          headline: `Full Rotary Catalysis (${rpm} RPM · ${atp} ATP/s)!`,
          detail: 'Every 360° turn cycles each of the 3 β-subunits through Open → Loose → Tight conformations, minting 3 fresh ATP molecules per revolution!',
        };
      },
    });

    await c.caption('Mechanical motion directly drives chemistry: the spinning γ-cam pries open the β-lobes to release finished ATP!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'In a famous single-molecule biophysics experiment, scientists glued a microscopic fluorescent actin filament onto the γ-shaft of isolated F₁ heads and added ATP (with NO proton gradient). Under the microscope, the filament spun BACKWARD in crisp 120° steps.',
      prompt: 'What does this reversible 120° stepping prove about ATP Synthase?',
      options: [
        {
          key: 'REVERSIBLE',
          label: 'ATP Synthase is a reversible rotary chemo-mechanical transducer: proton torque spins it forward to synthesize 3 ATP per 360° turn, while hydrolyzing ATP spins it backward as a proton pump',
          color: '#f59e0b',
        },
        {
          key: 'BROKEN',
          label: 'The enzyme is broken — real ATP Synthase never rotates inside living cells',
          color: '#64748b',
          whyWrong: 'Noji, Yasuda, Yoshida & Kinosita (1997) directly filmed the 120° rotary stepping of F₁, confirming Paul Boyer’s Nobel-winning rotary mechanism.',
        },
        {
          key: 'ONE-ATP',
          label: 'Each 120° step takes 100 revolutions to make a single ATP molecule',
          color: '#0ea5e9',
          whyWrong: 'Three catalytic β-subunits sit 120° apart, so each 120° step corresponds to 1 ATP — giving 3 ATP per full 360° revolution.',
        },
        {
          key: 'NO-ENERGY',
          label: 'ATP hydrolysis does not release energy — heat from the microscope lamp spun the shaft',
          color: '#ef4444',
          whyWrong: 'Removing ATP stops the rotation immediately; ATP hydrolysis directly powers the reverse mechanical stroke.',
        },
      ],
      answerKey: 'REVERSIBLE',
      explanation: 'Energy conversion in ATP synthase works near ~90–100% mechanical efficiency — far outperforming any human-made gasoline engine.',
      closingFact: 'Your body recycles roughly your ENTIRE body weight in ATP every single day — each ATP molecule is reused ~1,000 times daily!',
    });
    c.offerNext('Next: Uncouplers & Brown Fat Heat →');
  },
};

const ep4: ChapterEpisode<AtpActors> = {
  id: 'uncouplers-heat',
  number: 4,
  playlistId: 'turbine',
  playlistTitle: '02 · Rotary Motor & Heat',
  title: 'Uncouplers & Brown Fat Heat',
  subtitle: 'Short-circuit the proton dam to convert food energy straight into warmth',
  artCode: 'UCP1 · H⁺ → HEAT',
  async run(c) {
    c.stage.setMode('uncoupler');
    c.hideGraph();
    c.stage.setElectronFlow(0.95);
    c.stage.setProtonGradient(0.95);
    c.stage.setUncoupler(0);

    c.shot({ target: c.V3(0.18, -0.04, 0), dir: c.V3(0.06, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'leak', text: () => `UCP1 Leak · Heat ${c.stage.getHeatPercent()}%`, pos: c.V3(0.18, 0.62, 0), color: '#ef4444' },
      { id: 'atp-out', text: () => `ATP Output: ${c.stage.getAtpPerSec()} /s`, pos: c.V3(0.92, -0.82, 0), color: '#f59e0b' },
    ]);

    await c.caption('Newborn babies and hibernating bears stay warm without shivering by opening a special protein shortcut in brown fat: UCP1 (thermogenin).', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Uncouple the Proton Dam into Pure Heat',
      instruction: 'Observe coupled ATP production (Leak = 0% — zero thermogenesis), then open the crimson UCP1 leak channel past 75% to watch protons bypass the turbine and ignite heat.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Non-Shivering Thermogenesis',
      sliders: [
        {
          id: 'leak',
          label: 'Proton Uncoupler (UCP1 / DNP)',
          min: 0,
          max: 100,
          step: 5,
          value: 0,
          unit: '%',
          onChange: (v) => c.stage.setUncoupler(v / 100),
        },
      ],
      evaluate: ({ leak }) => {
        const heat = c.stage.getHeatPercent();
        const atp = c.stage.getAtpPerSec();
        if (leak < 25) {
          return {
            status: 'fail',
            zoneId: 'fully-coupled',
            headline: `Fully Coupled (${atp} ATP/s · ${heat}% Heat)`,
            detail: 'All protons are funneling through ATP synthase to make chemical fuel — great for muscles, but zero extra non-shivering warmth.',
          };
        }
        if (leak < 75) {
          return {
            status: 'fail',
            zoneId: 'partial-leak',
            headline: `Partial Short-Circuit (${atp} ATP/s · ${heat}% Heat)`,
            detail: 'Protons are splitting between the turbine and the leak channel. Open UCP1 further to shift the brown-fat cell into full heating mode!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'thermogenesis',
          headline: `Uncoupled Thermogenesis (${atp} ATP/s · ${heat}% Heat)!`,
          detail: 'Protons rush straight back into the matrix through UCP1, dissipating the entire proton-motive gradient directly as life-saving body heat!',
        };
      },
    });

    await c.caption('Uncoupled! Notice that electron transport and O₂ consumption actually SPEED UP trying to refill the leaky dam — burning fat rapidly into heat.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'In the 1930s, a chemical proton uncoupler called 2,4-dinitrophenol (DNP) was briefly sold as a rapid weight-loss pill before being banned after fatal overdoses caused extreme 43°C hyperthermia and heart failure.',
      prompt: 'Why did a proton-leaking uncoupler cause rapid fat burning AND lethal overheating at the same time?',
      options: [
        {
          key: 'BURN-HEAT',
          label: 'DNP lets H⁺ leak past ATP synthase so fuel energy turns directly into heat; cells starve for ATP and furiously accelerate fat oxidation and O₂ consumption trying to rebuild the gradient',
          color: '#ef4444',
        },
        {
          key: 'STOP-O2',
          label: 'DNP blocks Complex IV like cyanide, stopping all oxygen consumption and cooling the body down',
          color: '#64748b',
          whyWrong: 'Cyanide stops O₂ consumption; uncouplers do the exact opposite — they make the ETC run at maximum speed while wasting the gradient as heat!',
        },
        {
          key: 'EXTRA-ATP',
          label: 'DNP makes ATP Synthase spin twice as fast, producing too much ATP',
          color: '#f59e0b',
          whyWrong: 'By draining the proton gradient through a bypass leak, uncouplers STARVE ATP Synthase and crash ATP output.',
        },
        {
          key: 'NO-FOOD',
          label: 'DNP coats the stomach lining so zero calories can be absorbed',
          color: '#0ea5e9',
          whyWrong: 'DNP acts inside every mitochondrion as a lipid-soluble proton shuttle across the inner membrane.',
        },
      ],
      answerKey: 'BURN-HEAT',
      explanation: 'Unlike controlled UCP1 in brown fat, chemical uncouplers leak protons in ALL organs (heart, brain, muscles), causing runaway metabolic heat and fatal ATP depletion.',
      closingFact: 'You just completed Biology Tier 4: ATP Synthase & Cellular Respiration — connecting redox chemistry straight to the ATP that powers Action Potentials and DNA repair!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-etc',
          label: 'O₂ & Electron Flow',
          min: 0,
          max: 100,
          step: 5,
          value: 95,
          unit: '%',
          onChange: (v) => c.stage.setElectronFlow(v / 100),
        },
        {
          id: 'sb-grad',
          label: 'Proton Gradient (Δp)',
          min: 0,
          max: 100,
          step: 5,
          value: 95,
          unit: '%',
          onChange: (v) => c.stage.setProtonGradient(v / 100),
        },
        {
          id: 'sb-ucp',
          label: 'UCP1 Leak (Heat)',
          min: 0,
          max: 100,
          step: 5,
          value: 80,
          unit: '%',
          onChange: (v) => c.stage.setUncoupler(v / 100),
        },
      ],
      'Free Explore — Balance O₂, Proton Dam & UCP1 Heat Leak in 3D',
    );
    c.offerNext('Restart ATP Synthase Chapter ↺');
  },
};

export const ATP_SYNTHASE_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'respiration', code: 'Playlist 01', title: 'Charging the Membrane', color: '#0ea5e9', episodeIds: ['electron-chain', 'proton-dam'] },
  { id: 'turbine', code: 'Playlist 02', title: 'Rotary Motor & Heat', color: '#f59e0b', episodeIds: ['rotary-turbine', 'uncouplers-heat'] },
];

export const ATP_SYNTHASE_EPISODES: Array<ChapterEpisode<AtpActors>> = [ep1, ep2, ep3, ep4];

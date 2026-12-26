import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { ChemistryStage } from './stage';

export interface ChemActors {
  stage: ChemistryStage;
}

const ep1: ChapterEpisode<ChemActors> = {
  id: 'valence',
  number: 1,
  playlistId: 'shells',
  playlistTitle: '01 · Atomic Foundations',
  title: 'Valence Shells & Octet',
  subtitle: 'Why outer electrons drive every chemical bond',
  artCode: 'Na (1e⁻) + Cl (7e⁻)',
  async run(c) {
    c.stage.setMode('shells');
    c.shot({ target: c.V3(0, 0.12, 0), dir: c.V3(0.06, 0.14, 0.98), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'na-v', text: 'Na · 1 valence e⁻', pos: c.V3(-0.72, 0.56, 0), color: '#f59e0b' },
      { id: 'cl-v', text: 'Cl · 7 valence e⁻', pos: c.V3(0.72, 0.56, 0), color: '#14b8a6' },
    ]);

    await c.caption('An atom’s chemical personality lives in its outermost valence electron shell.', 0, 3);
    await c.wait(2.2);
    await c.caption('Sodium has 1 loosely held outer electron. Chlorine has 7 — just 1 shy of a stable filled octet.', 1, 3);
    await c.wait(2.3);
    await c.caption('Reaching a full valence shell drives atoms to transfer or share electrons.', 2, 3);
    await c.wait(2.1);

    await c.experiment({
      title: 'Complete the Valence Octet',
      instruction: 'Observe how partial valence shells (1–7 e⁻) stay chemically reactive, then dial to a filled 8-electron octet.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Stable Octet',
      sliders: [
        {
          id: 'valence',
          label: 'Outer-Shell Valence Electrons',
          min: 1,
          max: 8,
          step: 1,
          value: 7,
          unit: ' e⁻',
          onChange: (v) => c.stage.setParam((v - 1) / 7),
        },
      ],
      evaluate: ({ valence }) => {
        if (valence <= 2) {
          return {
            status: 'fail',
            zoneId: 'electron-donor',
            headline: `${valence} Valence e⁻ — Reactive Donor (Unstable)`,
            detail: 'Like Sodium (1 e⁻), loosely held outer electrons are readily surrendered during reactions.',
          };
        }
        if (valence < 8) {
          return {
            status: 'fail',
            zoneId: 'incomplete-octet',
            headline: `${valence}/8 Valence e⁻ — Incomplete Octet`,
            detail: `Still needs ${8 - valence} electron(s) via ionic transfer or covalent sharing to reach a low-energy noble-gas shell.`,
          };
        }
        return {
          status: 'pass',
          zoneId: 'filled-octet',
          headline: '8/8 Filled Octet — Chemically Inert!',
          detail: 'A complete outer valence shell mimics a noble gas (Ar/Ne), leaving no energetic drive to gain, lose, or share electrons.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'A deep-sea diver’s breathing mix replaces nitrogen with Helium (2 valence e⁻, full 1s shell) or Argon (8 valence e⁻, full 3s/3p shell) because they do not react with lung tissue.',
      prompt: 'Why are noble gases chemically inert while neighboring Sodium (1 valence e⁻) explodes on contact with water?',
      options: [
        {
          key: 'FULL',
          label: 'Noble gases already have filled valence shells, while Sodium’s lone outer electron is weakly held and easily lost',
          color: '#f59e0b',
        },
        {
          key: 'CORE',
          label: 'Deep inner-core electrons in Sodium trigger the reaction with water',
          color: '#64748b',
          whyWrong: 'Inner-core electrons are tightly bound close to the nucleus; only outermost valence electrons participate in chemical bonding.',
        },
        {
          key: 'ZERO',
          label: 'Noble gases contain zero electrons so nothing can collide with them',
          color: '#0ea5e9',
          whyWrong: 'Helium has 2 electrons and Argon has 18 — they are unreactive because their outermost shell is already full, not empty.',
        },
        {
          key: 'MASS',
          label: 'Sodium is heavier than Argon, which makes heavy atoms unstable',
          color: '#8b5cf6',
          whyWrong: 'Sodium (23 u) is lighter than Argon (40 u), and chemical reactivity is governed by valence electron configuration rather than atomic mass.',
        },
      ],
      answerKey: 'FULL',
      explanation: 'Chemical bonds form to reach lower-energy filled valence shells. Filled octets (or duplets like He) have no energetic incentive to gain, lose, or share electrons.',
      closingFact: 'Column position on the Periodic Table predicts bonding behavior precisely because elements in the same group share the same valence electron count.',
    });
    c.offerNext('Next: Ionic Transfer →');
  },
};

const ep2: ChapterEpisode<ChemActors> = {
  id: 'ionic',
  number: 2,
  playlistId: 'bonds',
  playlistTitle: '02 · Transfer vs Sharing',
  title: 'Ionic Transfer (NaCl)',
  subtitle: 'Complete electron transfer creates Na⁺ and Cl⁻ ions',
  artCode: 'Na⁺ · Cl⁻',
  async run(c) {
    c.stage.setMode('ionic');
    c.stage.setParam(0.15);
    c.shot({ target: c.V3(0, 0.12, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'na-ion', text: 'Na → Na⁺', pos: c.V3(-0.66, 0.54, 0), color: '#f59e0b' },
      { id: 'cl-ion', text: 'Cl → Cl⁻', pos: c.V3(0.66, 0.54, 0), color: '#14b8a6' },
    ]);

    await c.caption('Chlorine pulls electrons far more strongly than Sodium (ΔEN ≈ 2.2) — an electrostatic tug-of-war Chlorine wins completely.', 0, 3);
    await c.wait(2.2);

    await c.experiment({
      title: 'Trigger Ionic Electron Transfer',
      instruction: 'Compare wide separation (no transfer) with close contact, then lock in the transfer zone where Na⁺ and Cl⁻ form an ionic pair.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Na⁺Cl⁻ Pair',
      sliders: [
        {
          id: 'prox',
          label: 'Ionic Transfer Progress',
          min: 0,
          max: 100,
          step: 2,
          value: 15,
          unit: '%',
          onChange: (v) => c.stage.setParam(v / 100),
        },
      ],
      evaluate: ({ prox }) => {
        if (prox < 45) {
          return {
            status: 'fail',
            zoneId: 'too-far',
            headline: 'Too Far — Neutral Atoms Unbonded',
            detail: 'At wide separation, Chlorine’s nuclear pull cannot overcome Sodium’s ionization energy. No electron hops across.',
          };
        }
        if (prox < 85) {
          return {
            status: 'fail',
            zoneId: 'partial',
            headline: 'Transition Pull — Incomplete Transfer',
            detail: 'Sodium’s outer electron is being stretched toward Chlorine, but full charge separation into Na⁺ and Cl⁻ hasn’t snapped closed yet.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'ionic-pair',
          headline: 'Complete Transfer — Na⁺ and Cl⁻ Locked!',
          detail: 'Chlorine captures the electron to complete its 8-electron shell; opposite +1 / −1 charges now attract strongly in all directions.',
        };
      },
    });

    await c.caption('Transfer complete! Positive Na⁺ and negative Cl⁻ pack into a rigid 3D crystal lattice.', 2, 3);
    await c.wait(2.0);

    await c.transferChallenge({
      scenario: 'A student melts solid table salt (NaCl) in a crucible at 801°C and dissolves another pinch of salt in water. Both liquid samples conduct electricity, whereas solid salt crystals do not.',
      prompt: 'What explains both the high melting point and why NaCl conducts electricity only when melted or dissolved?',
      options: [
        {
          key: 'IONS',
          label: 'Strong electrostatic attraction locks Na⁺ and Cl⁻ ions in a rigid solid lattice; melting or dissolving frees the charged ions to move',
          color: '#f59e0b',
        },
        {
          key: 'FREE-E',
          label: 'Sodium keeps its valence electron as a free metallic sea even inside solid NaCl',
          color: '#64748b',
          whyWrong: 'If solid NaCl had free electrons like a metal, the solid crystal itself would conduct electricity.',
        },
        {
          key: 'NEG-NA',
          label: 'Sodium gains a proton to become Na⁻ while Chlorine becomes neutral gas upon melting',
          color: '#14b8a6',
          whyWrong: 'Losing one negative electron leaves Sodium with one extra positive proton (Na⁺), and melting separates ions without changing atomic nuclei.',
        },
        {
          key: 'WATER-ONLY',
          label: 'Pure water creates the charge — molten salt only conducts because of trapped steam',
          color: '#0ea5e9',
          whyWrong: 'Molten NaCl at 801°C contains zero water; conduction comes directly from mobile Na⁺ cations and Cl⁻ anions.',
        },
      ],
      answerKey: 'IONS',
      explanation: 'Ionic lattices require high thermal energy to break apart, and electrical current requires mobile charge carriers — freed Na⁺ and Cl⁻ ions.',
      closingFact: 'Magnesium oxide (Mg²⁺O²⁻) melts at an astonishing 2,852°C because doubling both ionic charges quadruples electrostatic lattice attraction.',
    });
    c.offerNext('Next: Covalent Sharing →');
  },
};

const ep3: ChapterEpisode<ChemActors> = {
  id: 'covalent',
  number: 3,
  playlistId: 'bonds',
  playlistTitle: '02 · Transfer vs Sharing',
  title: 'Covalent Sharing (H₂O)',
  subtitle: 'Sharing electron pairs builds discrete molecules',
  artCode: 'H—O—H · 104.5°',
  async run(c) {
    c.stage.setMode('covalent');
    c.stage.setParam(0.15);
    c.shot({ target: c.V3(0, 0.1, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'cov-o', text: 'O (2 lone pairs)', pos: c.V3(0, 0.56, 0), color: '#ef4444' },
      { id: 'cov-ang', text: 'Bent · 104.5°', pos: c.V3(0, -0.44, 0), color: '#0ea5e9' },
    ]);

    await c.caption('When neither atom can strip electrons away completely, their orbitals overlap and share electron pairs.', 0, 3);
    await c.wait(2.2);

    await c.experiment({
      title: 'Assemble a Covalent H₂O Molecule',
      instruction: 'Observe separated atoms with no overlap first, then tighten orbital overlap until Oxygen shares two pairs with Hydrogen in a 104.5° bent geometry.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Covalent H₂O',
      sliders: [
        {
          id: 'cov',
          label: 'Orbital Overlap',
          min: 0,
          max: 100,
          step: 2,
          value: 15,
          unit: '%',
          onChange: (v) => c.stage.setParam(v / 100),
        },
      ],
      evaluate: ({ cov }) => {
        if (cov < 45) {
          return {
            status: 'fail',
            zoneId: 'unbonded',
            headline: 'Separated Radicals — Incomplete Octet',
            detail: 'Oxygen has only 6 valence electrons and each Hydrogen has 1. Without orbital overlap, the atoms remain unstable free radicals.',
          };
        }
        if (cov < 85) {
          return {
            status: 'fail',
            zoneId: 'weak-overlap',
            headline: 'Weak Overlap — Stretched Bonds',
            detail: 'Electron density between the nuclei is still too thin to stabilize the equilibrium 0.96 Å O—H bond length.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'covalent-h2o',
          headline: 'Stable Covalent H₂O Formed (104.5°)!',
          detail: 'Both Hydrogens share a pair (full 2e⁻) and Oxygen reaches a full octet (8e⁻), with two lone pairs compressing the H—O—H angle to 104.5°.',
        };
      },
    });

    await c.caption('Oxygen’s two unshared lone pairs push harder than bonding pairs, bending water to 104.5° instead of a straight 180° line.', 2, 3);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Carbon dioxide (O=C=O) has zero lone pairs on the central carbon and is a straight 180° molecule, whereas water (H—O—H) has two lone pairs on oxygen and bends at 104.5°.',
      prompt: 'What both holds each covalent O—H bond together AND forces H₂O into its bent 104.5° shape?',
      options: [
        {
          key: 'SHARED-LONE',
          label: 'Both nuclei attract the shared electron pair between them, while Oxygen’s two lone pairs repel the bonding pairs into a 104.5° angle',
          color: '#ef4444',
        },
        {
          key: 'ION-PULL',
          label: 'Oxygen completely strips electrons to make H⁺ ions that attract each other magnetically',
          color: '#f59e0b',
          whyWrong: 'H—O bonds are covalent (shared pairs), not ionic transfer; two H⁺ ions would repel each other electrostatically anyway.',
        },
        {
          key: 'GRAV',
          label: 'Gravitational attraction pulls the two Hydrogen nuclei downward toward each other',
          color: '#64748b',
          whyWrong: 'At atomic scales, electrostatic forces are ~10³⁶ times stronger than gravity.',
        },
        {
          key: 'STRAIGHT',
          label: 'Water only bends when frozen — liquid H₂O molecules are straight 180° rods',
          color: '#0ea5e9',
          whyWrong: 'VSEPR lone-pair repulsion keeps individual water molecules bent at ~104.5° in gas, liquid, and ice.',
        },
      ],
      answerKey: 'SHARED-LONE',
      explanation: 'Shared valence pairs act as electrostatic glue between nuclei, and VSEPR repulsion from Oxygen’s two lone pairs bends H₂O from 109.5° down to 104.5°.',
      closingFact: 'If water were linear (180°) like CO₂, its bond dipoles would cancel out — oceans would boil into gas at room temperature and life as we know it could not exist.',
    });
    c.offerNext('Next: Polarity & Hydrogen Bonds →');
  },
};

const ep4: ChapterEpisode<ChemActors> = {
  id: 'polarity',
  number: 4,
  playlistId: 'polarity',
  playlistTitle: '03 · Dipoles & Life',
  title: 'Polarity & Hydrogen Bonds',
  subtitle: 'Unequal sharing creates δ⁻/δ⁺ dipoles that link molecules',
  artCode: 'δ⁺H — δ⁻O ··· H',
  async run(c) {
    c.stage.setMode('polarity');
    let pullPct = 15;
    c.stage.setParam(pullPct / 100);
    c.shot({ target: c.V3(0, 0.08, 0), dir: c.V3(0.05, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'oxy', text: () => `O (δ⁻ · ${pullPct}%)`, pos: c.V3(0, 0.56, 0), color: '#ef4444' },
      { id: 'hydL', text: 'H (δ⁺)', pos: c.V3(-0.62, -0.32, 0), color: '#0ea5e9' },
      { id: 'hydR', text: 'H (δ⁺) · 104.5°', pos: c.V3(0.62, -0.32, 0), color: '#0ea5e9' },
    ]);

    await c.caption('Covalent sharing is rarely 50/50. Oxygen (EN = 3.44) pulls shared electrons far harder than Hydrogen (EN = 2.20).', 0, 3);
    await c.wait(2.2);

    await c.predict(
      'Prediction: When Oxygen pulls the shared electron cloud closer to itself, which partial charge builds on the Oxygen end?',
      [
        { key: 'O', label: 'Partially negative (δ⁻) on Oxygen, leaving Hydrogens δ⁺', color: '#ef4444' },
        { key: 'H', label: 'Partially positive (δ⁺) on Oxygen, leaving Hydrogens δ⁻', color: '#0ea5e9' },
      ],
      'O',
      'Spot on — electrons carry negative charge, so hogging them creates a δ⁻ cap on Oxygen. Test nonpolar vs. polar below!',
      'Remember electrons are negative! Test low vs. high ΔEN below and watch where the red δ⁻ cloud accumulates.',
    );

    await c.experiment({
      title: 'Tune Bond Polarity (ΔEN)',
      instruction: 'Inspect a nonpolar molecule (low ΔEN) where hydrogen bonds cannot form, then dial up Oxygen’s pull to establish a strong water dipole.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Polar Dipole',
      sliders: [
        {
          id: 'en',
          label: 'Oxygen Pull (ΔEN)',
          min: 0,
          max: 100,
          step: 2,
          value: 15,
          unit: '%',
          onChange: (v) => {
            pullPct = v;
            c.stage.setParam(v / 100);
          },
        },
      ],
      evaluate: ({ en }) => {
        if (en < 40) {
          return {
            status: 'fail',
            zoneId: 'nonpolar',
            headline: 'Nonpolar Sharing — No Hydrogen Bonds',
            detail: 'With nearly equal sharing (like C—H in oil or methane), no δ⁻/δ⁺ poles exist to link neighboring molecules.',
          };
        }
        if (en < 82) {
          return {
            status: 'fail',
            zoneId: 'weak-dipole',
            headline: 'Weak Dipole — Fragile Intermolecular Pull',
            detail: 'Mild charge asymmetry produces only fleeting attractions — far too weak to explain water’s 100°C boiling point.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'h-bond-ready',
          headline: 'Strong Molecular Dipole (δ⁻ / δ⁺) Active!',
          detail: 'Oxygen’s ΔEN ≈ 1.24 creates a permanent dipole. Each δ⁻ Oxygen can now form directional hydrogen bonds with neighboring δ⁺ Hydrogens.',
        };
      },
    });

    await c.caption('Water becomes a nanoscale magnet — δ⁻ Oxygen attracts neighboring δ⁺ Hydrogens into dynamic networks!', 2, 3);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Methane (CH₄, 16 g/mol) and water (H₂O, 18 g/mol) have almost the exact same molecular mass, yet methane boils at −161°C while water boils at +100°C — a 261°C jump.',
      prompt: 'Why does separating liquid H₂O molecules into steam take vastly more heat than separating CH₄ molecules?',
      options: [
        {
          key: 'HBOND',
          label: 'Water’s bent polar geometry lets δ⁻ Oxygen form strong intermolecular hydrogen bonds with neighboring δ⁺ Hydrogens',
          color: '#0ea5e9',
        },
        {
          key: 'COVALENT-BREAK',
          label: 'Boiling water breaks the strong covalent O—H bonds inside every molecule into H₂ and O₂ gas',
          color: '#ef4444',
          whyWrong: 'Boiling only breaks intermolecular hydrogen bonds between intact H₂O molecules — steam is still H₂O, not explosive H₂ + O₂.',
        },
        {
          key: 'MASS-DIFF',
          label: 'The extra 2 g/mol of mass makes water molecules too heavy to evaporate below 100°C',
          color: '#64748b',
          whyWrong: 'Neon (20 g/mol) and CO₂ (44 g/mol) are heavier than water yet are gases far below 0°C.',
        },
        {
          key: 'ION-SALT',
          label: 'Liquid water is actually a solid ionic lattice of O²⁻ and H⁺ salt crystals',
          color: '#f59e0b',
          whyWrong: 'Water is a covalent molecular liquid; hydrogen bonds are ~20× weaker than full ionic or covalent bonds, allowing molecules to flow.',
        },
      ],
      answerKey: 'HBOND',
      explanation: 'Hydrogen bonds require extra thermal energy to break during evaporation, raising water’s boiling point by over 200°C relative to nonpolar molecules of similar weight.',
      closingFact: 'Those exact reversible hydrogen bonds zip DNA base pairs together and guide proteins to fold in water.',
    });

    c.sandboxSliders(
      [
        {
          id: 'en-free',
          label: 'Sandbox Oxygen Pull (ΔEN)',
          min: 0,
          max: 100,
          step: 2,
          value: pullPct,
          unit: '%',
          onChange: (v) => {
            pullPct = v;
            c.stage.setParam(v / 100);
          },
        },
      ],
      'Free Explore — Adjust ΔEN & drag 3D molecule',
    );
    c.offerNext('Restart Chemistry Chapter ↺');
  },
};

export const CHEM_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'shells', code: 'Playlist 01', title: 'Atomic Foundations', color: '#f59e0b', episodeIds: ['valence'] },
  { id: 'bonds', code: 'Playlist 02', title: 'Transfer vs Sharing', color: '#14b8a6', episodeIds: ['ionic', 'covalent'] },
  { id: 'polarity', code: 'Playlist 03', title: 'Dipoles & Life', color: '#ef4444', episodeIds: ['polarity'] },
];

export const CHEM_EPISODES: Array<ChapterEpisode<ChemActors>> = [ep1, ep2, ep3, ep4];

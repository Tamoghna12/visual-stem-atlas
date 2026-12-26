import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { OrbitalsStage } from './stage';

export interface OrbitalsActors {
  stage: OrbitalsStage;
}

const ep1: ChapterEpisode<OrbitalsActors> = {
  id: 'sigma-bonding',
  number: 1,
  playlistId: 'mos',
  playlistTitle: '01 · Molecular Orbitals',
  title: 'Bonding (σ) vs. Antibonding (σ*)',
  subtitle: 'Flip electron wave phase to watch constructive clouds split across a nodal plane',
  artCode: 'ψ_MO = c₁φ₁ ± c₂φ₂',
  async run(c) {
    c.stage.setMode('sigma');
    let mix = 0.1;
    c.stage.setPhaseMix(mix);

    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.08, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'mo', text: () => (mix > 0.6 ? 'σ* Antibonding (NODE!)' : 'σ Bonding Cloud'), pos: c.V3(0, 0.62, 0), color: '#14b8a6' },
    ]);

    await c.caption('Electrons are standing probability waves. When two atomic orbitals overlap IN PHASE, their waves add constructively into a σ bonding cloud.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Invert Wave Phase from σ to σ*',
      instruction: 'Inspect constructive σ bonding (low mix) first, then push phase inversion past 85% to expose the destructive σ* antibonding nodal plane.',
      requireFailureExploration: true,
      commitLabel: 'Lock In σ* Nodal Plane',
      sliders: [
        {
          id: 'phase',
          label: 'Out-of-Phase Mix (σ → σ*)',
          min: 0,
          max: 100,
          step: 5,
          value: 10,
          unit: '%',
          onChange: (v) => {
            mix = v / 100;
            c.stage.setPhaseMix(mix);
          },
        },
      ],
      evaluate: ({ phase }) => {
        if (phase < 40) {
          return {
            status: 'fail',
            zoneId: 'bonding-sigma',
            headline: 'In-Phase σ Bonding Cloud — Nuclei Glued',
            detail: 'Constructive interference piles negative electron density right between the two positive nuclei, pulling them together.',
          };
        }
        if (phase < 85) {
          return {
            status: 'fail',
            zoneId: 'mixing',
            headline: 'Partial Cancellation — Node Forming',
            detail: 'Electron density between the nuclei is thinning out as opposite phases cancel. Push to full phase inversion!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'antibonding',
          headline: 'Full σ* Antibonding Orbital — Nodal Plane Exposed!',
          detail: 'Destructive interference creates zero electron density between the nuclei; unshielded positive nuclei now repel each other apart.',
        };
      },
    });

    await c.caption('With a nodal plane slicing right between the nuclei, filling an antibonding orbital actively cancels out a bond!', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Hydrogen gas exists stably as H₂ (2 electrons total), whereas two Helium atoms (4 electrons total) bounce apart and refuse to form a stable He₂ molecule.',
      prompt: 'Using Molecular Orbital bond order = ½(N_bonding − N_antibonding), why does H₂ bond while He₂ falls apart?',
      options: [
        {
          key: 'BO-ZERO',
          label: 'H₂ puts 2 electrons in σ (bond order 1), while He₂ must also fill σ* with 2 electrons, giving bond order (2 − 2)/2 = 0',
          color: '#ef4444',
        },
        {
          key: 'NO-E',
          label: 'Helium atoms have zero electrons, so they cannot form any orbitals at all',
          color: '#64748b',
          whyWrong: 'Each Helium atom brings 2 electrons (4 total) — it is the extra electrons forced into the destabilizing σ* orbital that cancel the bond.',
        },
        {
          key: 'HEAVY',
          label: 'Helium nuclei are too heavy for electron waves to reach across',
          color: '#f59e0b',
          whyWrong: 'Much heavier atoms like I₂ (254 u) form strong covalent bonds; He₂ fails because its antibonding population cancels its bonding population.',
        },
        {
          key: 'ONLY-PI',
          label: 'Helium only possesses sideways π orbitals and lacks spherical 1s orbitals',
          color: '#0ea5e9',
          whyWrong: 'Helium’s ground state is 1s² — its electrons occupy spherical s orbitals that combine into σ and σ*.',
        },
      ],
      answerKey: 'BO-ZERO',
      explanation: 'Every electron placed in σ* cancels the stabilizing effect of an electron in σ. Interestingly, stripping one electron to make He₂⁺ gives bond order ½ — and He₂⁺ actually exists!',
      closingFact: 'Molecular orbital theory also explains why liquid oxygen (O₂) is magnetic: its two highest electrons sit unpaired in degenerate π* orbitals.',
    });
    c.offerNext('Next: Sideways π-Bond Lobes →');
  },
};

const ep2: ChapterEpisode<OrbitalsActors> = {
  id: 'pi-overlap',
  number: 2,
  playlistId: 'mos',
  playlistTitle: '01 · Molecular Orbitals',
  title: 'Sideways π-Bond Lobes',
  subtitle: 'Parallel p-orbitals merge above and below the bond axis',
  artCode: 'π · DOUBLE BOND',
  async run(c) {
    c.stage.setMode('pi');
    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.08, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'pi-top', text: '+ Phase Lobe', pos: c.V3(0, 0.65, 0), color: '#14b8a6' },
      { id: 'pi-bot', text: '− Phase Lobe', pos: c.V3(0, -0.65, 0), color: '#ef4444' },
    ]);

    await c.caption('Double bonds combine one head-on σ bond with a sideways π bond built from parallel p-orbitals.', 0, 3);
    await c.wait(2.3);

    await c.caption('Because those electron clouds span ABOVE and BELOW the bond axis, twisting the bond breaks the parallel overlap!', 1, 3);
    await c.wait(2.3);

    await c.experiment({
      title: 'Twist the C=C π-Bond',
      instruction: 'Rotate one carbon’s p-orbital toward 90° to break sideways π overlap, then return near 0° to restore the locked double bond.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Parallel π Bond',
      sliders: [
        {
          id: 'twistDeg',
          label: 'p-Orbital Twist Angle',
          min: 0,
          max: 90,
          step: 5,
          value: 75,
          unit: '°',
          onChange: (v) => c.stage.setRotationDeg(v),
        },
      ],
      evaluate: ({ twistDeg }) => {
        const overlap = Math.cos((twistDeg * Math.PI) / 180);
        if (twistDeg >= 65) {
          return {
            status: 'fail',
            zoneId: 'pi-broken',
            headline: `π Overlap Collapsed (cos θ ≈ ${overlap.toFixed(2)})`,
            detail: 'Orthogonal p-orbitals cannot overlap sideways — breaking the π bond (~260 kJ/mol barrier in C=C).',
          };
        }
        if (twistDeg > 20) {
          return {
            status: 'fail',
            zoneId: 'pi-strained',
            headline: `Strained Twist (${twistDeg}°, overlap ${Math.round(overlap * 100)}%)`,
            detail: 'Partial misalignment weakens π electron sharing and raises potential energy steeply.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'pi-intact',
          headline: `Parallel π Overlap Intact (${Math.round(overlap * 100)}%)!`,
          detail: 'Parallel p-orbitals merge continuously above and below the bond axis, locking cis/trans geometry.',
        };
      },
    });

    await c.transferChallenge({
      scenario: 'In your retina, a molecule called 11-cis-retinal sits locked in a bent shape around a C=C double bond until a single photon of light hits it, snapping it straight into all-trans-retinal and firing a visual nerve signal.',
      prompt: 'Why does retinal stay locked in the bent cis shape in the dark instead of freely spinning into the straight trans shape at body temperature?',
      options: [
        {
          key: 'PI-LOCK',
          label: 'Rotating around a C=C double bond forces the parallel p-orbitals out of alignment, breaking the π bond (~260 kJ/mol energy barrier)',
          color: '#14b8a6',
        },
        {
          key: 'SIGMA-SNAP',
          label: 'Single σ bonds cannot rotate either, so all carbon chains are permanently frozen rigid',
          color: '#64748b',
          whyWrong: 'Head-on σ bonds are cylindrically symmetric and spin freely billions of times per second at room temperature; only π bonds lock rotation.',
        },
        {
          key: 'MAGNET',
          label: 'Carbon atoms in retinal become ferromagnetic in the dark',
          color: '#8b5cf6',
          whyWrong: 'Rotational rigidity comes purely from the directional geometry of sideways p-orbital overlap, not magnetism.',
        },
        {
          key: 'GRAV-EYE',
          label: 'Double bonds are twice as heavy so thermal collisions cannot move them',
          color: '#f59e0b',
          whyWrong: 'A C=C double bond has two fewer hydrogens than C—C, making it slightly lighter; it resists twisting because breaking π overlap costs high energy.',
        },
      ],
      answerKey: 'PI-LOCK',
      explanation: 'Absorbing a photon promotes a π electron into π*, temporarily dropping the π bond order to zero so the double bond can twist — triggering vision.',
      closingFact: 'Trans fats vs. healthy cis unsaturated oils differ solely by whether hydrogens sit on the same or opposite sides of a locked C=C π bond.',
    });
    c.offerNext('Next: Mirror-Image Enantiomers →');
  },
};

const ep3: ChapterEpisode<OrbitalsActors> = {
  id: 'enantiomers',
  number: 3,
  playlistId: 'chiral',
  playlistTitle: '02 · 3D Chirality',
  title: 'Mirror-Image Enantiomers',
  subtitle: 'Spin the mirror twin 360° — can it ever superimpose?',
  artCode: 'R  |  S',
  async run(c) {
    c.stage.setMode('chiral');
    c.stage.setRotationDeg(0);

    c.shot({ target: c.V3(0, 0.06, 0), dir: c.V3(0.06, 0.22, 0.97), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'l', text: 'R-Enantiomer', pos: c.V3(-0.72, 0.64, 0), color: '#14b8a6' },
      { id: 'r', text: 'S-Enantiomer (Mirror)', pos: c.V3(0.72, 0.64, 0), color: '#ef4444' },
    ]);

    await c.caption('Hold your left and right hands up to a mirror — identical parts, yet no 3D rotation can ever make them superimpose.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Test Non-Superimposability in 3D',
      instruction: 'Try rotating the mirror-image S-enantiomer at small angles first, then sweep past 180° to verify that aligning two colored arms ALWAYS swaps the other two.',
      requireFailureExploration: true,
      commitLabel: 'Confirm True Chirality',
      sliders: [
        {
          id: 'rot',
          label: 'Rotate Mirror Twin',
          min: 0,
          max: 360,
          step: 5,
          value: 0,
          unit: '°',
          onChange: (v) => c.stage.setRotationDeg(v),
        },
      ],
      evaluate: ({ rot }) => {
        if (rot < 60) {
          return {
            status: 'fail',
            zoneId: 'unrotated',
            headline: 'Mirror Reflection Only — Not Yet Tested',
            detail: 'At 0°, the two molecules are mirrored across the center plane. Rotate the right-hand twin to test whether it can match the left.',
          };
        }
        if (rot < 175) {
          return {
            status: 'fail',
            zoneId: 'mid-spin',
            headline: 'Still Swapped — Keep Rotating Past 180°',
            detail: 'Notice that as soon as one colored group swings into place, the opposite colors cross over in 3D space.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'proven-chiral',
          headline: 'Chirality Proven — No Rotation Superimposes R onto S!',
          detail: 'Even past 180°, two groups always remain swapped. Four distinct groups on tetrahedral carbon lock in permanent 3D handedness.',
        };
      },
    });

    await c.caption('Whenever a tetrahedral carbon carries 4 different groups, the molecule gains permanent 3D handedness.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Spearmint oil and caraway rye-bread seeds owe their completely different scents to (R)-carvone and (S)-carvone — exact mirror-image enantiomers with identical formula C₁₀H₁₄O.',
      prompt: 'Which molecular feature guarantees that a tetrahedral carbon atom creates a chiral center like the one in carvone?',
      options: [
        {
          key: 'FOUR-DIFF',
          label: 'Four completely different substituent groups attached to that tetrahedral carbon (breaking mirror symmetry)',
          color: '#14b8a6',
        },
        {
          key: 'TWO-SAME',
          label: 'At least two identical hydrogen atoms attached to the carbon',
          color: '#64748b',
          whyWrong: 'Two identical groups on a tetrahedral carbon introduce an internal mirror plane, making the molecule achiral and superimposable on its reflection.',
        },
        {
          key: 'DOUBLE-BOND',
          label: 'Having a flat planar carbon with only three neighbors',
          color: '#f59e0b',
          whyWrong: 'A flat trigonal-planar carbon lies inside its own mirror plane, so it cannot be a tetrahedral stereocenter.',
        },
        {
          key: 'FORMULA-DIFF',
          label: 'Having a different molecular weight from its mirror twin',
          color: '#ef4444',
          whyWrong: 'Enantiomers share the exact same atomic composition, molecular weight, melting point, and boiling point.',
        },
      ],
      answerKey: 'FOUR-DIFF',
      explanation: 'Four distinct attachments eliminate every plane of symmetry. Your nose distinguishes R- and S-carvone because human olfactory receptors are themselves chiral proteins.',
      closingFact: 'Virtually all natural amino acids in terrestrial life are left-handed (L), while natural sugars in DNA and RNA are right-handed (D).',
    });
    c.offerNext('Next: Chiral Receptor Locks →');
  },
};

const ep4: ChapterEpisode<OrbitalsActors> = {
  id: 'receptor-lock',
  number: 4,
  playlistId: 'chiral',
  playlistTitle: '02 · 3D Chirality',
  title: 'Chiral Receptor Locks',
  subtitle: 'See why one handedness locks into 3 pockets while its twin clashes',
  artCode: '3-Point Fit',
  async run(c) {
    c.stage.setMode('receptor');
    c.stage.setReceptorHand(true);
    c.stage.setDock(0.2);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.08, 0.34, 0.94), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'rec', text: '3-Point Chiral Pocket', pos: c.V3(0, -0.56, 0), color: '#f59e0b' },
    ]);

    await c.caption('Because every protein receptor in your body is chiral, docking a drug works like sliding a hand into a tailored glove.', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Test R vs. S Enantiomer in a 3-Point Receptor',
      instruction: 'First try docking the wrong S-enantiomer (Hand = 1) to witness the 3-point steric clash, then switch to the matching R-enantiomer (Hand = 0) and dock it cleanly.',
      requireFailureExploration: true,
      commitLabel: 'Lock In Matching 3-Point Fit',
      sliders: [
        {
          id: 'hand',
          label: 'Enantiomer (0=R, 1=S)',
          min: 0,
          max: 1,
          step: 1,
          value: 1,
          onChange: (v) => c.stage.setReceptorHand(v >= 0.5),
        },
        {
          id: 'dock',
          label: 'Dock Depth',
          min: 0,
          max: 100,
          step: 5,
          value: 20,
          unit: '%',
          onChange: (v) => c.stage.setDock(v / 100),
        },
      ],
      evaluate: ({ hand, dock }) => {
        if (dock < 80) {
          return {
            status: 'fail',
            zoneId: 'undocked',
            headline: 'Floating Above Pocket — Lower to Test Fit',
            detail: 'Lower the ligand into the 3-point chiral binding pocket (≥80% dock depth) to test whether all three contact pads match.',
          };
        }
        if (hand >= 0.5) {
          return {
            status: 'fail',
            zoneId: 'steric-clash',
            headline: 'S-Enantiomer Clashes — 3-Point Mismatch!',
            detail: 'Aligning two pads leaves the third functional group pointing at the wrong pocket — it bounces off or triggers off-target side effects.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'perfect-fit',
          headline: 'R-Enantiomer Locked — Perfect 3/3 Chiral Fit!',
          detail: 'All three functional groups simultaneously contact their complementary receptor sub-pockets with maximum binding affinity.',
        };
      },
    });

    await c.caption('Three-point chiral recognition explains why mirror-image drugs can behave like totally different chemicals inside a living body.', 2, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A pharmaceutical team synthesizes a new painkiller as a 50/50 “racemic” mixture of R and S enantiomers. In lab tests inside an achiral glass beaker both dissolve identically, yet in clinical trials only one enantiomer relieves pain while the other causes liver toxicity.',
      prompt: 'Why did the two mirror twins look identical in glass flasks yet behave completely differently inside patients?',
      options: [
        {
          key: 'CHIRAL-BIO',
          label: 'Glass and water are achiral, whereas human enzymes and cell receptors are chiral proteins that make asymmetric 3-point contacts with R vs. S',
          color: '#10b981',
        },
        {
          key: 'DIFFERENT-BP',
          label: 'The toxic enantiomer has a higher molecular weight and boils away in the lab',
          color: '#64748b',
          whyWrong: 'Enantiomers have identical formula, weight, boiling point, and solubility in achiral solvents.',
        },
        {
          key: 'BODY-HEAT',
          label: 'Body heat turns carbon into nitrogen on one enantiomer only',
          color: '#ef4444',
          whyWrong: 'Chemical elements never transmute at body temperature; the biological difference is pure 3D stereochemical fit.',
        },
        {
          key: 'SIMPLE-FILTER',
          label: 'Standard coffee-filter distillation easily separates R and S because they have different densities',
          color: '#f59e0b',
          whyWrong: 'Because enantiomers share identical density and boiling point, chemists must use chiral catalysts or chiral chromatography to separate them.',
        },
      ],
      answerKey: 'CHIRAL-BIO',
      explanation: 'A chiral molecule only “feels” handedness when interacting with another chiral object — such as a protein receptor or enzyme active site.',
      closingFact: 'You just completed Chemistry Tier 3: Molecular Orbitals & Chirality!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-hand',
          label: 'Swap Hand (0=R, 1=S)',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          onChange: (v) => c.stage.setReceptorHand(v >= 0.5),
        },
        {
          id: 'sb-dock',
          label: 'Dock Height',
          min: 0,
          max: 100,
          step: 5,
          value: 100,
          unit: '%',
          onChange: (v) => c.stage.setDock(v / 100),
        },
      ],
      'Free Explore — Test R vs. S fit inside the 3-point pocket',
    );
    c.offerNext('Restart Orbitals Chapter ↺');
  },
};

export const ORBITALS_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'mos', code: 'Playlist 01', title: 'Molecular Orbitals', color: '#14b8a6', episodeIds: ['sigma-bonding', 'pi-overlap'] },
  { id: 'chiral', code: 'Playlist 02', title: '3D Chirality', color: '#f59e0b', episodeIds: ['enantiomers', 'receptor-lock'] },
];

export const ORBITALS_EPISODES: Array<ChapterEpisode<OrbitalsActors>> = [ep1, ep2, ep3, ep4];

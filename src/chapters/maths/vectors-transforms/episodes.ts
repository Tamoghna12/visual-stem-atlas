import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { MathsStage } from './stage';

export interface MathsActors {
  stage: MathsStage;
}

const ep1: ChapterEpisode<MathsActors> = {
  id: 'vectors',
  number: 1,
  playlistId: 'foundations',
  playlistTitle: '01 · Space & Basis',
  title: 'Vectors & Linear Span',
  subtitle: 'Reach any target point by scaling and adding basis arrows î and ĵ',
  artCode: 'v = x·î + y·ĵ',
  async run(c) {
    c.stage.setMatrix(1, 0, 0, 1);
    let vx = -0.8;
    let vy = -0.4;
    c.stage.setVectorCoords(vx, vy, true);

    c.shot({ target: c.V3(0, 0.25, 0), dir: c.V3(0.04, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    c.showLabels([
      { id: 'v', text: () => `v = (${vx.toFixed(1)}, ${vy.toFixed(1)})`, pos: c.V3(0, 0.88, 0), color: '#f59e0b' },
    ]);
    await c.caption('Every vector is a recipe of scaled steps along î and ĵ. Experiment with negative and positive components to aim into the upper-right target zone.', 0, 3);

    await c.experiment({
      instruction: 'Can you reach any point on the plane using just these two arrows?',
      sliders: [
        {
          id: 'vx',
          label: 'x · î',
          min: -1.5,
          max: 1.6,
          step: 0.1,
          value: -0.8,
          onChange: (v) => {
            vx = v;
            c.stage.setVectorCoords(vx, vy, true);
          },
        },
        {
          id: 'vy',
          label: 'y · ĵ',
          min: -1.0,
          max: 1.4,
          step: 0.1,
          value: -0.4,
          onChange: (v) => {
            vy = v;
            c.stage.setVectorCoords(vx, vy, true);
          },
        },
      ],
      evaluate: ({ vx: x, vy: y }) => {
        if (x < 0 || y < 0) {
          return {
            status: 'fail',
            zoneId: 'vec-reversed',
            headline: 'Negative Component Reverses Direction',
            detail: 'Multiplying a basis vector by a negative scalar flips that step 180° into another quadrant.',
          };
        }
        if (x < 1.3 || y < 1.0) {
          return {
            status: 'fail',
            zoneId: 'vec-short',
            headline: 'Right Quadrant, Too Short',
            detail: 'Increase both x ≥ 1.3 and y ≥ 1.0 to reach the target zone (1.4, 1.1).',
          };
        }
        return {
          status: 'pass',
          zoneId: 'vec-target',
          headline: 'Target Reached via Linear Combination',
          detail: `v = ${x.toFixed(1)}·î + ${y.toFixed(1)}·ĵ hits the exact target coordinate.`,
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Vector v',
    });

    await c.transferChallenge({
      scenario: 'Drone Navigation in Crosswind',
      prompt: 'A delivery drone flies East at velocity (12, 0) m/s while a crosswind blows North at (0, 5) m/s. What is its actual speed over the ground?',
      options: [
        { key: '13', label: '13 m/s (‖v‖ = √(12² + 5²)) angled Northeast', color: '#ef4444' },
        { key: '17', label: '17 m/s straight East (12 + 5)', color: '#64748b', whyWrong: 'Perpendicular vectors combine via Pythagoras (√(12² + 5²) = 13), not scalar addition.' },
        { key: '7', label: '7 m/s (12 − 5)', color: '#f59e0b', whyWrong: 'North and East are orthogonal, not opposite directions.' },
        { key: '12', label: '12 m/s because wind only changes altitude', color: '#14b8a6', whyWrong: 'Horizontal crosswind adds directly to ground velocity as a 2D vector sum.' },
      ],
      answerKey: '13',
      explanation: 'Vector addition combines orthogonal components via √(x² + y²) — the foundation of navigation, robotics, and physics.',
      closingFact: 'Every 3D game engine runs on vector addition and scalar scaling.',
    });
    c.offerNext('Next: Basis Vectors →');
  },
};

const ep2: ChapterEpisode<MathsActors> = {
  id: 'basis',
  number: 2,
  playlistId: 'foundations',
  playlistTitle: '01 · Space & Basis',
  title: 'Basis Vectors (î, ĵ)',
  subtitle: 'Track where î and ĵ land, and you know where every point in space lands',
  artCode: 'î = (1,0) · ĵ = (0,1)',
  async run(c) {
    c.stage.setMatrix(1, 0, 0, 1);
    c.stage.setVectorCoords(1.1, 0.9, true);

    c.shot({ target: c.V3(0, 0.25, 0), dir: c.V3(0.04, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    await c.caption('A linear transform stretches or rotates space while keeping grid lines straight, parallel, and evenly spaced.', 0, 3);
    await c.wait(2.1);

    c.stage.setMatrix(1.25, 0.35, -0.45, 1.05);
    c.audio.keyStrike('C');
    await c.caption('Watch the amber vector v: it stays locked to 1.1·T(î) + 0.9·T(ĵ) automatically!', 1, 3);
    await c.wait(2.2);

    c.stage.setMatrix(1, 0, 0, 1);
    let weightA = 1;
    let weightB = 1;
    const showWeights = () => {
      c.stage.setMatrix(2, 1, -1, 3);
      c.stage.setVectorCoords(weightA, weightB, true);
    };

    await c.experiment({
      title: 'Hit Target (4, 9) via Basis Scaling',
      instruction: 'T sends î to (2, 1) and ĵ to (−1, 3). Which input does T send to (4, 9)?',
      requireFailureExploration: true,
      commitLabel: 'Lock In Linear Combination',
      sliders: [
        {
          id: 'a',
          label: 'Weight on T(î) = (2, 1)',
          min: 0,
          max: 5,
          step: 1,
          value: 1,
          onChange: (v) => {
            weightA = v;
            showWeights();
          },
        },
        {
          id: 'b',
          label: 'Weight on T(ĵ) = (−1, 3)',
          min: 0,
          max: 5,
          step: 1,
          value: 1,
          onChange: (v) => {
            weightB = v;
            showWeights();
          },
        },
      ],
      evaluate: ({ a, b }) => {
        const tx = 2 * a - b;
        const ty = a + 3 * b;
        if (tx !== 4 || ty !== 9) {
          return {
            status: 'fail',
            zoneId: 'off-target',
            headline: `T(v) = (${tx}, ${ty}) ≠ Target (4, 9)`,
            detail: 'Compute a·(2, 1) + b·(−1, 3) component-wise: off-diagonal terms couple both x and y.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'basis-hit',
          headline: 'Exact Hit: 3·T(î) + 2·T(ĵ) = (4, 9)!',
          detail: 'Tracking transformed basis arrows î and ĵ predicts every transformed vector in space linearly.',
        };
      },
    });

    await c.transferChallenge({
      scenario: '3D Game Engine Vertex Shader',
      prompt: 'A linear transform moves î to (2, 1) and ĵ to (−1, 3). Without recalculating the whole grid, where does vector v = (3, 2) land?',
      options: [
        { key: 'A', label: '(4, 9) — computed as 3·(2, 1) + 2·(−1, 3)', color: '#14b8a6', mono: true },
        { key: 'B', label: '(5, 4) — computed by adding coordinates directly', color: '#64748b', mono: true, whyWrong: 'Multiply each component of v by its corresponding transformed basis arrow: 3·T(î) + 2·T(ĵ).' },
        { key: 'C', label: '(4, 6) — adding the two images once each to (3, 2)', color: '#f59e0b', mono: true, whyWrong: 'Each image has to be scaled by its coordinate before adding.' },
        { key: 'D', label: '(8, 3) — using (2, 1) and (−1, 3) as the rows of the matrix', color: '#ef4444', mono: true, whyWrong: 'The images of î and ĵ are the columns, not the rows.' },
      ],
      answerKey: 'A',
      explanation: 'Linearity means T(3î + 2ĵ) = 3T(î) + 2T(ĵ) = (6−2, 3+6) = (4, 9) — why GPUs transform millions of vertices with 4 numbers!',
      closingFact: 'Basis vectors let you compress an infinite plane transformation into a single matrix.',
    });
    c.offerNext('Next: Matrix Shear & Rotation →');
  },
};

const ep3: ChapterEpisode<MathsActors> = {
  id: 'matrices',
  number: 3,
  playlistId: 'transforms',
  playlistTitle: '02 · Matrices & Area',
  title: 'Matrix Shear & Rotation',
  subtitle: 'Combine shear and rotation while inspecting matrix columns',
  artCode: '[î  ĵ] · ROTATE / SHEAR',
  async run(c) {
    c.stage.setMatrix(1, 0, 0, 1);
    c.stage.setVectorCoords(1, 1, true);

    const apply = (shear: number, rotDeg: number) => {
      const a = (rotDeg * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      c.stage.setMatrix(cos, sin, cos * shear - sin, sin * shear + cos);
    };

    c.shot({ target: c.V3(0, 0.25, 0), dir: c.V3(0.04, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    await c.caption('Experiment: Combine horizontal shear (moving ĵ sideways) with rigid rotation to match a tilted camera transform.', 0, 3);

    await c.experiment({
      instruction: 'What can shearing do to a shape that rotating cannot?',
      sliders: [
        { id: 'shear', label: 'Shear (ĵx)', min: 0, max: 1.2, step: 0.05, value: 0, onChange: () => {} },
        { id: 'rot', label: 'Rotate (θ)', min: 0, max: 90, step: 5, value: 0, unit: '°', onChange: () => {} },
      ],
      evaluate: ({ shear, rot }) => {
        apply(shear, rot);
        if (shear < 0.2 && rot < 20) {
          return {
            status: 'fail',
            zoneId: 'mat-identity',
            headline: 'Near Identity Matrix [[1, 0], [0, 1]]',
            detail: 'Space is barely transformed — add both shear and rotation to see composite matrix action.',
          };
        }
        if (shear < 0.6 || rot < 35) {
          return {
            status: 'fail',
            zoneId: 'mat-partial',
            headline: 'Single-Effect Transform',
            detail: 'Dial BOTH Shear ≥ 0.60 and Rotation ≥ 35° to compose a full sheared rotation.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'mat-composed',
          headline: 'Composite Matrix Applied (R · S)',
          detail: 'Column 1 tracks rotated î while Column 2 tracks sheared-then-rotated ĵ.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Transform Matrix',
    });

    await c.transferChallenge({
      scenario: 'Robotics Arm Kinematics',
      prompt: 'Why does applying a horizontal shear FIRST and a 90° rotation SECOND give a different final grid than rotating 90° FIRST and shearing horizontally SECOND?',
      options: [
        {
          key: 'N',
          label: 'Order matters: shearing and then rotating gives a different result from rotating and then shearing',
          color: '#ef4444',
        },
        {
          key: 'E',
          label: 'Both orders give the same areas, so the grids are the same and only labelled differently',
          color: '#64748b',
          whyWrong: 'Equal determinants do not mean equal matrices.',
        },
        {
          key: 'R',
          label: 'Rotation changes lengths, so the shear that follows acts on a stretched grid',
          color: '#f59e0b',
          whyWrong: 'Rotation preserves lengths.',
        },
        {
          key: 'Z',
          label: 'They differ only for large shears; for small ones the order makes no difference',
          color: '#6366f1',
          whyWrong: 'The two products differ for any nonzero shear.',
        },
      ],
      answerKey: 'N',
      explanation: 'In 3D robotics and graphics, applying transforms in the wrong order twists robot joints into completely different poses!',
      closingFact: 'Reading right-to-left (R·S·v) tells you which operation acts on v first.',
    });
    c.offerNext('Next: Determinant as Area →');
  },
};

const ep4: ChapterEpisode<MathsActors> = {
  id: 'determinant',
  number: 4,
  playlistId: 'transforms',
  playlistTitle: '02 · Matrices & Area',
  title: 'Determinant as Area',
  subtitle: 'Explore positive stretch, singular collapse (det = 0), and mirror flip (det < 0)',
  artCode: 'det(M) = ix·jy − iy·jx',
  async run(c) {
    c.stage.setMatrix(1, 0, 0, 1);
    c.stage.setVectorCoords(0, 0, false);

    c.shot({ target: c.V3(0, 0.25, 0), dir: c.V3(0.04, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.05 }, 1.2);
    c.showLabels([
      { id: 'det', text: () => `det(M) = ${c.stage.getDeterminant().toFixed(2)}`, pos: c.V3(0, 0.86, 0), color: '#14b8a6' },
    ]);

    await c.predict(
      'Prediction: What happens to the shaded 2D unit square if basis vector ĵ lands flat on the same line as î?',
      [
        { key: 'Z', label: 'Area collapses flat to 0 (non-invertible)', color: '#14b8a6' },
        { key: 'D', label: 'Area stays 1, since moving a vector does not change the length of either one', color: '#f59e0b' },
      ],
      'Z',
      'Test positive area, negative mirror flip (ĵy < 0), and exact collapse (det ≈ 0)!',
      'Watch the signed determinant readout as you push ĵy past 0 into negative territory!',
    );

    let jx = 0.2;
    let jy = 0.9;
    await c.experiment({
      instruction: 'Can you flip the square inside out, or squash it flat? What number tells you which you did?',
      sliders: [
        { id: 'jx', label: 'ĵx', min: -0.6, max: 1.2, step: 0.05, value: 0.2, onChange: () => {} },
        { id: 'jy', label: 'ĵy', min: -0.8, max: 1.2, step: 0.05, value: 0.9, onChange: () => {} },
      ],
      evaluate: ({ jx: x, jy: y }) => {
        jx = x;
        jy = y;
        c.stage.setMatrix(1, 0, x, y);
        const det = c.stage.getDeterminant();
        if (det < -0.1) {
          return {
            status: 'fail',
            zoneId: 'det-negative',
            headline: `Negative Orientation Flip (det = ${det.toFixed(2)})`,
            detail: 'Space flipped inside out like a mirror reflection! Now ease ĵy back onto 0 to flatten 2D space.',
          };
        }
        if (det > 0.1) {
          return {
            status: 'fail',
            zoneId: 'det-positive',
            headline: `Positive Invertible Area (det = ${det.toFixed(2)})`,
            detail: 'The plane still spans 2D space. Push ĵy down to 0 (or try negative first!) to test singular collapse.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'det-zero',
          headline: `Singular Collapse (det = ${det.toFixed(2)})`,
          detail: 'Both basis arrows lie on one line — 2D area squashes flat into 1D and cannot be inverted.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Singular Matrix',
    });

    await c.transferChallenge({
      scenario: 'Machine Learning Feature Collinearity',
      prompt: 'A data scientist feeds two redundant features into a linear regression with an intercept column — Temperature in °C and Temperature in °F — causing the Gram matrix XᵀX to hit det(XᵀX) = 0. Why does matrix inversion crash?',
      options: [
        {
          key: 'L',
          label: 'Collinear columns make det = 0, flattening a dimension, so there is no unique inverse',
          color: '#f59e0b',
        },
        {
          key: 'B',
          label: 'The fit works, but the coefficients come out large because the features are correlated',
          color: '#64748b',
          whyWrong: 'With perfect collinearity there is no unique solution at all.',
        },
        {
          key: 'N',
          label: 'The fit fails because the two features use different units and cannot be combined',
          color: '#ef4444',
          whyWrong: 'Units do not matter here. Linear dependence does.',
        },
        {
          key: 'R',
          label: 'A model with an intercept can take only one measured feature of the same kind',
          color: '#14b8a6',
          whyWrong: 'Two independent features are perfectly fine.',
        },
      ],
      answerKey: 'L',
      explanation: 'Multicollinearity drops matrix rank so det = 0 — solved in ML by removing duplicate features or adding Ridge regularization (+λI). Many inputs map to the same output.',
      closingFact: 'You completed Maths Tier 1: Vectors & Linear Transforms.',
    });

    c.sandboxSliders([
      { id: 'jx-free', label: 'ĵx', min: -0.6, max: 1.2, step: 0.05, value: jx, onChange: (v) => { jx = v; c.stage.setMatrix(1, 0, jx, jy); } },
      { id: 'jy-free', label: 'ĵy (try < 0!)', min: -1.0, max: 1.2, step: 0.05, value: jy, onChange: (v) => { jy = v; c.stage.setMatrix(1, 0, jx, jy); } },
    ], 'Free Explore — Push ĵy below 0 to flip orientation (det < 0)');
    c.offerNext('Restart Maths Chapter ↺');
  },
};

export const MATHS_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'foundations', code: 'Playlist 01', title: 'Space & Basis', color: '#ef4444', episodeIds: ['vectors', 'basis'] },
  { id: 'transforms', code: 'Playlist 02', title: 'Matrices & Area', color: '#f59e0b', episodeIds: ['matrices', 'determinant'] },
];

export const MATHS_EPISODES: Array<ChapterEpisode<MathsActors>> = [ep1, ep2, ep3, ep4];

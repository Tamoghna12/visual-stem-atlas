import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { EigenStage } from './stage';

export interface EigenActors {
  stage: EigenStage;
}

const ep1: ChapterEpisode<EigenActors> = {
  id: 'span-lock',
  number: 1,
  playlistId: 'geometry',
  playlistTitle: '01 · Eigen Geometry',
  title: 'Lines That Refuse to Turn',
  subtitle: 'Catch the invariant eigen-direction where Av snaps right onto v’s line',
  artCode: 'Av = λv',
  async run(c) {
    c.stage.setMatrix(1.5, 0.5, 0.5, 1.5);
    c.stage.setPowerN(1);
    c.stage.setMorph(1);
    c.stage.setEigenAxesVisible(false);
    let deg = 0;
    c.stage.setThetaDeg(deg);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.05, 0.72, 0.69), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'v', text: () => `θ = ${Math.round(deg)}°`, pos: c.V3(-1.1, 0.35, -0.8), color: '#f59e0b' },
      {
        id: 'err',
        text: () => {
          const info = c.stage.getAlignmentInfo();
          return info.isEigen ? `EIGEN-LOCK! λ = ${info.lambda.toFixed(2)}` : `Off-axis: ${info.angleErrDeg.toFixed(0)}°`;
        },
        pos: c.V3(1.0, 0.4, 0.8),
        color: '#10b981',
      },
    ]);

    await c.predict(
      'Prediction: Under the symmetric matrix [[1.5, 0.5], [0.5, 1.5]], which direction stays on its original line?',
      [
        { key: 'D', label: '45° diagonal (where x = y)', color: '#10b981' },
        { key: 'H', label: '0° horizontal axis (where y = 0)', color: '#64748b' },
      ],
      'D',
      'Sweep θ across ordinary off-axis vectors to see them bend before locking onto 45°.',
      'Sweep θ from 0° upward and compare bent off-axis arrows against the emerald eigen-lock!',
    );

    await c.experiment({
      instruction: 'Most arrows get knocked off their line. Can you find one that stays on it?',
      sliders: [
        {
          id: 'theta',
          label: 'Vector Angle (θ)',
          min: 0,
          max: 180,
          step: 1,
          value: 0,
          unit: '°',
          onChange: (v) => {
            deg = v;
            c.stage.setThetaDeg(v);
          },
        },
      ],
      evaluate: ({ theta }) => {
        const err45 = Math.abs(theta - 45);
        const err135 = Math.abs(theta - 135);
        if (err45 <= 4) {
          return {
            status: 'pass',
            zoneId: 'eigen-45',
            headline: 'Eigenvector Locked at 45° (λ₁ = 2.0)',
            detail: 'Av points directly along v’s span line, doubled cleanly in length.',
          };
        }
        if (err135 <= 4) {
          return {
            status: 'pass',
            zoneId: 'eigen-135',
            headline: 'Second Eigenvector Locked at 135° (λ₂ = 1.0)',
            detail: 'Perpendicular eigen-axis found! Av stays on the line with unchanged length.',
          };
        }
        return {
          status: 'fail',
          zoneId: 'eigen-off-axis',
          headline: 'Knocked Off Span Line',
          detail: 'Matrix A rotates this ordinary vector away from its original amber line — keep sweeping θ.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Lock Eigenvector',
    });

    c.stage.setEigenAxesVisible(true);

    await c.transferChallenge({
      scenario: 'Bridge & Building Structural Vibration',
      prompt: 'Structural engineers compute the eigenvectors of a skyscraper’s stiffness matrix before construction. What do those eigenvectors physically represent?',
      options: [
        {
          key: 'M',
          label: 'The building’s natural sway shapes, which move along fixed axes',
          color: '#10b981',
        },
        {
          key: 'W',
          label: 'The frequencies at which the building sways, one for each floor',
          color: '#64748b',
          whyWrong: 'Frequencies come from eigenvalues. Eigenvectors are the shapes.',
        },
        {
          key: 'Z',
          label: 'The points on the frame that feel no stress during an earthquake',
          color: '#f59e0b',
          whyWrong: 'Eigenvectors describe the shape of the whole structure.',
        },
        {
          key: 'C',
          label: 'The directions in which the building is stiffest and therefore never moves',
          color: '#ef4444',
          whyWrong: 'Eigenvectors are mode shapes, and every mode can move.',
        },
      ],
      answerKey: 'M',
      explanation: 'Matching wind or earthquake frequencies to an eigenmode causes catastrophic resonance — which tuned mass dampers neutralize!',
      closingFact: 'Notice both perpendicular eigen-axes glowing at 45° and 135°.',
    });
    c.offerNext('Next: Scaling Factor λ →');
  },
};

const ep2: ChapterEpisode<EigenActors> = {
  id: 'eigenvalue',
  number: 2,
  playlistId: 'geometry',
  playlistTitle: '01 · Eigen Geometry',
  title: 'Scaling Factor λ',
  subtitle: 'Compare λ₁ = 2.0 along 45° with λ₂ = 1.0 along 135°',
  artCode: 'det(A − λI) = 0',
  async run(c) {
    c.stage.setMatrix(1.5, 0.5, 0.5, 1.5);
    c.stage.setPowerN(1);
    c.stage.setMorph(1);
    c.stage.setEigenAxesVisible(true);
    let deg = 45;
    c.stage.setThetaDeg(deg);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.05, 0.72, 0.69), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'lam', text: () => `λ = ${c.stage.getAlignmentInfo().lambda.toFixed(2)}`, pos: c.V3(0, 0.5, 0), color: '#10b981' },
    ]);

    await c.caption('Experiment: Sweep away from the 45° stretched axis (λ₁ = 2.0) to catch the unstretched second eigen-axis (λ₂ = 1.0).', 0, 3);

    await c.experiment({
      instruction: 'When an arrow stays on its line, how much does it stretch?',
      sliders: [
        {
          id: 'theta2',
          label: 'Vector Angle (θ)',
          min: 45,
          max: 160,
          step: 1,
          value: 45,
          unit: '°',
          onChange: (v) => {
            deg = v;
            c.stage.setThetaDeg(v);
          },
        },
      ],
      evaluate: ({ theta2 }) => {
        if (Math.abs(theta2 - 45) <= 6) {
          return {
            status: 'fail',
            zoneId: 'lam-first',
            headline: 'Still on Axis 1 (λ₁ = 2.0)',
            detail: 'This axis doubles length. Rotate past 90° to discover the perpendicular λ₂ = 1.0 axis.',
          };
        }
        if (Math.abs(theta2 - 135) > 5) {
          return {
            status: 'fail',
            zoneId: 'lam-between',
            headline: 'Between Axes — Not an Eigenvector',
            detail: 'Av tilts off the span line here — zero in near 135°.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'lam-second',
          headline: 'Second Axis Locked (λ₂ = 1.0)',
          detail: 'Along 135°, Av = 1.0·v stays fixed in both direction and length!',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm λ₂ = 1.0',
    });

    await c.transferChallenge({
      scenario: 'Principal Component Analysis (PCA) in Data Science',
      prompt: 'A data covariance matrix has eigenvalues λ₁ = 9.4 and λ₂ = 0.2. What does this tell you about the 2D data cloud?',
      options: [
        {
          key: 'V',
          label: 'Almost all variance lies along v₁, so v₂ can be dropped with little loss',
          color: '#10b981',
        },
        {
          key: 'C',
          label: 'The cloud is circular, because the two eigenvectors are at right angles',
          color: '#64748b',
          whyWrong: 'A circular cloud needs two equal eigenvalues.',
        },
        {
          key: 'D',
          label: 'v₂ matters most, since a small eigenvalue marks the most reliable direction',
          color: '#f59e0b',
          whyWrong: 'v₂ carries only about 2% of the variance.',
        },
        {
          key: 'N',
          label: 'The first variable has variance 9.4 and the second 0.2, so the second can be dropped',
          color: '#ef4444',
          whyWrong: 'Eigenvalues belong to principal directions, which are usually mixtures of variables.',
        },
      ],
      answerKey: 'V',
      explanation: 'PCA ranks eigenvectors by eigenvalue size — keeping the largest λ axes compresses high-dimensional ML datasets cleanly.',
      closingFact: 'Quick sanity check for any matrix: sum of eigenvalues = trace, product = determinant.',
    });
    c.offerNext('Next: Matrix Powers Aⁿ →');
  },
};

const ep3: ChapterEpisode<EigenActors> = {
  id: 'powers',
  number: 3,
  playlistId: 'apps',
  playlistTitle: '02 · Powers & Stability',
  title: 'Repeated Powers Aⁿ',
  subtitle: 'Watch repeated application march every state onto the dominant axis',
  artCode: 'Aⁿv = λⁿv',
  async run(c) {
    c.stage.setMatrix(1.5, 0.5, 0.5, 1.5);
    c.stage.setMorph(1);
    c.stage.setEigenAxesVisible(true);
    let n = 1;
    c.stage.setPowerN(n);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.05, 0.72, 0.69), pts: c.stage.getBounds(), pad: 1.1 }, 1.2);
    c.showLabels([
      { id: 'pwr', text: () => `Power A^${n}`, pos: c.V3(0, 0.52, 0), color: '#6366f1' },
    ]);

    await c.caption('Experiment: Step Power n from 1 up to 5 and watch how repeated multiplication collapses all 12 vectors toward the 45° dominant axis.', 0, 3);

    await c.experiment({
      instruction: 'Apply the same matrix again and again. Which direction takes over?',
      sliders: [
        {
          id: 'powern',
          label: 'Matrix Power (n)',
          min: 1,
          max: 5,
          step: 1,
          value: 1,
          onChange: (v) => {
            n = v;
            c.stage.setPowerN(v);
          },
        },
      ],
      evaluate: ({ powern }) => {
        if (powern < 3) {
          return {
            status: 'fail',
            zoneId: 'pwr-early',
            headline: `Early Iteration (A^${powern})`,
            detail: `Ratio λ₁^n / λ₂^n = ${Math.pow(2, powern)}× — still spread into a wide ellipse. Push n to 5.`,
          };
        }
        if (powern < 5) {
          return {
            status: 'fail',
            zoneId: 'pwr-converging',
            headline: `Converging Toward v₁ (A^${powern})`,
            detail: 'Vectors are swinging steadily toward the 45° dominant line — step all the way to n = 5.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'pwr-dominant',
          headline: 'Dominant Mode Takeover (2⁵ = 32×)',
          detail: 'Nearly every starting vector aligns cleanly with the dominant eigenvector v₁.',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Dominant Mode',
    });

    await c.transferChallenge({
      scenario: 'Google PageRank & Markov Chains',
      prompt: 'A billion-page web link matrix is far too huge to solve det(A − λI) = 0 algebraically. How does PageRank still find the dominant ranking eigenvector quickly?',
      options: [
        {
          key: 'P',
          label: 'Multiply a starting guess by A repeatedly until it stops changing',
          color: '#6366f1',
        },
        {
          key: 'R',
          label: 'It counts each page’s incoming links, which gives the same ordering',
          color: '#64748b',
          whyWrong: 'Counting links ignores the rank of the pages doing the linking.',
        },
        {
          key: 'Z',
          label: 'It solves det(A − λI) = 0 for a random sample of pages and scales the result up',
          color: '#f59e0b',
          whyWrong: 'It uses repeated multiplication on the whole matrix.',
        },
        {
          key: 'I',
          label: 'It inverts the matrix once on a large cluster and reads the ranks from the result',
          color: '#ef4444',
          whyWrong: 'Inverting a matrix that size is not practical.',
        },
      ],
      answerKey: 'P',
      explanation: 'Power iteration turns finding an impossible billion-degree polynomial root into simple repeated matrix multiplications! This is power iteration, which converges on the dominant eigenvector.',
      closingFact: 'Every Markov chain’s steady-state equilibrium is its dominant λ = 1 eigenvector.',
    });
    c.offerNext('Next: Rotations & Complex λ →');
  },
};

const ep4: ChapterEpisode<EigenActors> = {
  id: 'stability',
  number: 4,
  playlistId: 'apps',
  playlistTitle: '02 · Powers & Stability',
  title: 'Rotations & Complex λ',
  subtitle: 'Why a pure rotation leaves NO real vector on its own span line',
  artCode: 'R(90°) → λ = ±i',
  async run(c) {
    c.stage.setPowerN(1);
    c.stage.setMorph(1);
    c.stage.setEigenAxesVisible(false);
    c.stage.setMatrix(0, -1, 1, 0);
    let deg = 20;
    c.stage.setThetaDeg(deg);

    c.shot({ target: c.V3(0, 0.05, 0), dir: c.V3(0.05, 0.72, 0.69), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'rot', text: () => `Angle gap: ${c.stage.getAlignmentInfo().angleErrDeg.toFixed(0)}°`, pos: c.V3(0, 0.5, 0), color: '#ef4444' },
    ]);

    await c.caption('Experiment: Test the 90° rotation matrix [[0, −1], [1, 0]] across angles — notice that the angle gap NEVER drops below 90°!', 0, 3);

    await c.experiment({
      instruction: 'Which starting directions grow, and which fade, as the matrix repeats?',
      sliders: [
        {
          id: 'rot-theta',
          label: 'Test Angle (θ)',
          min: 0,
          max: 200,
          step: 5,
          value: 20,
          unit: '°',
          onChange: (v) => {
            deg = v;
            c.stage.setThetaDeg(v);
          },
        },
      ],
      evaluate: ({ 'rot-theta': ang }) => {
        if (ang < 160) {
          return {
            status: 'fail',
            zoneId: 'rot-testing',
            headline: 'Still 90° Off-Axis — Keep Testing',
            detail: 'No real arrow stays on its line here. Sweep past 160° to verify no real eigenvector exists anywhere.',
          };
        }
        return {
          status: 'pass',
          zoneId: 'rot-proven',
          headline: 'No Real Eigenvector Exists (λ = ±i)',
          detail: 'Every single real direction rotates 90° off-axis — the hallmark of complex eigenvalues!',
        };
      },
      requireFailureExploration: true,
      commitLabel: 'Confirm Complex Eigenvalues',
    });

    await c.transferChallenge({
      scenario: 'Control Theory & Predator-Prey Oscillations',
      prompt: 'An aerospace engineer analyzes a drone’s continuous-time autopilot ODE matrix (dx/dt = Ax, modes evolving as e^(λt)) and finds complex conjugate eigenvalues λ = −0.2 ± 3i. How will the drone respond after a gust of wind?',
      options: [
        {
          key: 'O',
          label: 'It oscillates (because of the ±3i) while steadily dying away (because of the −0.2)',
          color: '#ef4444',
        },
        {
          key: 'S',
          label: 'It grows steadily, because the ±3i part makes the motion build on itself',
          color: '#64748b',
          whyWrong: 'Growth or decay is set by the real part.',
        },
        {
          key: 'E',
          label: 'It settles smoothly without oscillating, because the real part is negative',
          color: '#f59e0b',
          whyWrong: 'The imaginary part produces oscillation.',
        },
        {
          key: 'F',
          label: 'It oscillates forever at a constant size, because complex eigenvalues mean pure rotation',
          color: '#6366f1',
          whyWrong: 'That happens only when the real part is zero.',
        },
      ],
      answerKey: 'O',
      explanation: 'In continuous time (e^(λt)), Re(λ) < 0 means decaying amplitude (vs. |λ| < 1 in discrete time Aⁿ), while Im(λ) ≠ 0 means sinusoidal oscillation — the core equation of control engineering!',
      closingFact: 'You completed Maths Tier 2: Eigenvalues & Eigenvectors.',
    });

    c.stage.setMatrix(1.5, 0.5, 0.5, 1.5);
    c.stage.setEigenAxesVisible(true);
    c.sandboxSliders(
      [
        { id: 'sb-theta', label: 'Vector Angle (θ)', min: 0, max: 180, step: 1, value: 45, unit: '°', onChange: (v) => c.stage.setThetaDeg(v) },
        { id: 'sb-pwr', label: 'Power (Aⁿ)', min: 1, max: 5, step: 1, value: 1, onChange: (v) => c.stage.setPowerN(v) },
      ],
      'Free Explore — Sweep θ & matrix power Aⁿ',
    );
    c.offerNext('Restart Eigenvalues Chapter ↺');
  },
};

export const EIGENVALUES_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'geometry', code: 'Playlist 01', title: 'Eigen Geometry', color: '#ef4444', episodeIds: ['span-lock', 'eigenvalue'] },
  { id: 'apps', code: 'Playlist 02', title: 'Powers & Stability', color: '#6366f1', episodeIds: ['powers', 'stability'] },
];

export const EIGENVALUES_EPISODES: Array<ChapterEpisode<EigenActors>> = [ep1, ep2, ep3, ep4];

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
          label: 'The building’s natural vibration modes (sway shapes that oscillate cleanly along fixed axes without twisting)',
          color: '#10b981',
        },
        {
          key: 'W',
          label: 'The total weight of concrete in kilograms',
          color: '#64748b',
          whyWrong: 'Weight is a single scalar mass, not directional invariant modes of a matrix.',
        },
        {
          key: 'Z',
          label: 'Directions where wind cannot push the building',
          color: '#f59e0b',
          whyWrong: 'Wind pushes along any direction; eigenvectors tell engineers the resonant sway modes to damp.',
        },
        {
          key: 'C',
          label: 'Random coordinates that change every second',
          color: '#ef4444',
          whyWrong: 'Eigenvectors are intrinsic, fixed principal directions of the physical structure.',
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
          label: 'Almost all variance lies along eigenvector v₁, so projecting onto v₁ compresses 2D data to 1D with minimal loss',
          color: '#10b981',
        },
        {
          key: 'C',
          label: 'The data forms a perfectly uniform circle with no dominant direction',
          color: '#64748b',
          whyWrong: 'A uniform circle has equal eigenvalues (λ₁ ≈ λ₂).',
        },
        {
          key: 'D',
          label: 'The second axis v₂ carries 98% of the information',
          color: '#f59e0b',
          whyWrong: 'Eigenvalue magnitude equals variance along that principal axis; 9.4 ≫ 0.2.',
        },
        {
          key: 'N',
          label: 'The dataset has zero correlation between variables',
          color: '#ef4444',
          whyWrong: 'Strong eigenvalue imbalance indicates strong alignment along the tilted principal axis.',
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
          label: 'Power iteration: repeatedly multiplying a starting guess by A automatically converges onto the dominant eigenvector',
          color: '#6366f1',
        },
        {
          key: 'R',
          label: 'It picks pages alphabetically because matrices cannot handle more than 2 rows',
          color: '#64748b',
          whyWrong: 'Sparse matrix-vector products scale to billions of web pages.',
        },
        {
          key: 'Z',
          label: 'It sets all off-diagonal entries to zero',
          color: '#f59e0b',
          whyWrong: 'Off-diagonal entries represent links between different pages — zeroing them destroys the web graph!',
        },
        {
          key: 'I',
          label: 'It inverts the matrix 100 times in a row',
          color: '#ef4444',
          whyWrong: 'Matrix inversion is cubic O(N³) and infeasible at web scale; power iteration uses fast sparse multiplication.',
        },
      ],
      answerKey: 'P',
      explanation: 'Power iteration turns finding an impossible billion-degree polynomial root into simple repeated matrix multiplications!',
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
          label: 'It oscillates back and forth (from ±3i) while smoothly damping out to level flight (from negative real part −0.2)',
          color: '#ef4444',
        },
        {
          key: 'S',
          label: 'It glides smoothly back without ever overshooting or oscillating',
          color: '#64748b',
          whyWrong: 'Pure exponential decay without oscillation only happens when eigenvalues are purely real (zero imaginary part).',
        },
        {
          key: 'E',
          label: 'It explodes to infinity immediately because all imaginary numbers are unstable',
          color: '#f59e0b',
          whyWrong: 'Stability is governed by the sign of the REAL part (−0.2 < 0 decays cleanly); the imaginary part causes oscillation.',
        },
        {
          key: 'F',
          label: 'It freezes motionless because complex numbers don’t exist in reality',
          color: '#6366f1',
          whyWrong: 'Complex eigenvalues encode real physical rotations and oscillations.',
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

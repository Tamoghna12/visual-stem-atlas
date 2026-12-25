import type { ChapterEpisode, ChapterPlaylist } from '../../types';
import type { CalculusStage } from './stage';

export interface CalculusActors {
  stage: CalculusStage;
}

const ep1: ChapterEpisode<CalculusActors> = {
  id: 'derivative-tangent',
  number: 1,
  playlistId: 'rates',
  playlistTitle: '01 · Change & Area',
  title: 'Instantaneous Slope & Derivatives',
  subtitle: 'Shrink the secant step h → 0 to catch the exact tangent slope f′(x)',
  artCode: 'f′(x) = lim Δy/Δx',
  async run(c) {
    c.stage.setMode('tangent');
    c.stage.setXPos(-1.4);
    c.stage.setStepH(0.95);

    c.shot({ target: c.V3(0, 0, 0), dir: c.V3(0.06, 0.14, 0.99), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'c1', text: 'f(x) = 0.35x³ − 1.05x', pos: c.V3(0, 0.92, 0), color: '#ef4444' },
      { id: 'c2', text: 'Tangent Beam (Green = Flat Peak/Valley)', pos: c.V3(0, -0.88, 0), color: '#10b981' },
    ]);

    await c.caption('Speedometers measure your speed at a single instant — yet slope needs two points! Calculus solves that paradox by shrinking step h → 0.', 0, 4);
    await c.wait(2.2);

    await c.predict(
      'Prediction: Right at the very top of a hill (local maximum) or bottom of a valley (local minimum), what must the derivative f′(x) equal?',
      [
        { key: 'ZERO', label: 'Zero (f′(x) = 0) — the tangent line goes completely horizontal at a turning point', color: '#10b981' },
        { key: 'MAX', label: 'Its largest possible positive number because the hill is tallest there', color: '#64748b' },
      ],
      'ZERO',
      'Spot on! At a peak or valley, upward motion pauses for one instant before turning downward — so the slope is exactly 0!',
      'Height f(x) is largest at the peak, NOT slope f′(x)! Right at the crest of a hill, the tangent beam goes perfectly flat (slope = 0).',
    );

    await c.experiment({
      title: 'Shrink Step h → 0 & Catch the Local Minimum (f′(x) = 0)',
      instruction: 'First inspect a coarse secant step (h > 0.5) far from the valley, then shrink h ≤ 0.1 and slide x to the right-hand valley (x ≈ +1.0) where the tangent beam turns emerald green!',
      requireFailureExploration: true,
      commitLabel: 'Lock Stationary Point',
      sliders: [
        {
          id: 'h',
          label: 'Secant Step (h)',
          min: 0.02,
          max: 1.1,
          step: 0.04,
          value: 0.94,
          unit: '',
          onChange: (v) => c.stage.setStepH(v),
        },
        {
          id: 'x',
          label: 'Position (x)',
          min: -1.6,
          max: 1.6,
          step: 0.1,
          value: -1.4,
          unit: '',
          onChange: (v) => c.stage.setXPos(v),
        },
      ],
      evaluate: ({ h, x }) => {
        if (h > 0.15) {
          return {
            status: 'fail',
            zoneId: 'coarse-secant',
            headline: `Coarse Secant Line (h = ${h.toFixed(2)}) — Average Slope Only`,
            detail: 'With a wide gap h between points, you are measuring average slope across the curve, not the instantaneous derivative. Shrink h below 0.12!',
          };
        }
        const slope = c.stage.evalCubicDeriv(x);
        if (Math.abs(x - 1.0) > 0.18) {
          return {
            status: 'fail',
            zoneId: 'non-zero-slope',
            headline: `Tilted Tangent (x = ${x.toFixed(1)}, f′(x) ≈ ${slope.toFixed(2)})`,
            detail: 'Slide x into the right-hand valley near x = +1.0 where f′(x) = 1.05x² − 1.05 vanishes to zero!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'stationary-min',
          headline: `Stationary Minimum Found (x ≈ ${x.toFixed(1)}, f′(x) ≈ 0)!`,
          detail: 'The tangent beam snapped horizontal (emerald)! Finding where f′(x) = 0 is the foundation of optimization across physics, economics, and AI.',
        };
      },
    });

    await c.caption('Setting f′(x) = 0 finds optimal peaks and valleys automatically — whether maximizing bridge strength or minimizing AI error!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A drone flies straight up and its altitude is tracked by h(t). At t = 4.0 seconds, its vertical velocity h′(4) = 0 m/s, while its acceleration h″(4) = −9.8 m/s².',
      prompt: 'What is happening to the drone at the exact instant t = 4.0 seconds?',
      options: [
        {
          key: 'APEX',
          label: 'It has reached its peak altitude (local maximum) and is about to start falling downward',
          color: '#10b981',
        },
        {
          key: 'CRASHED',
          label: 'It is sitting motionless on the ground because h′(4) = 0 means h(4) = 0',
          color: '#64748b',
          whyWrong: 'Zero velocity (h′ = 0) says nothing about altitude h(4) itself — at the apex of a throw, velocity is zero while height is maximum!',
        },
        {
          key: 'RISING-FAST',
          label: 'It is climbing at its fastest upward speed',
          color: '#f59e0b',
          whyWrong: 'Fastest upward speed occurs where h′(t) is maximally POSITIVE, not zero.',
        },
        {
          key: 'VALLEY',
          label: 'It is at the lowest point of a valley (local minimum)',
          color: '#ef4444',
          whyWrong: 'Negative second derivative (h″ < 0) means concave-down (a peak/maximum), whereas a valley has h″ > 0.',
        },
      ],
      answerKey: 'APEX',
      explanation: 'First derivative = 0 locates the turning point; second derivative < 0 confirms the curve bends downward like a hilltop!',
      closingFact: 'Newton and Leibniz invented derivatives to turn static geometry into the physics of motion.',
    });
    c.offerNext('Next: Riemann Sums & Integrals →');
  },
};

const ep2: ChapterEpisode<CalculusActors> = {
  id: 'riemann-integral',
  number: 2,
  playlistId: 'rates',
  playlistTitle: '01 · Change & Area',
  title: 'Riemann Sums & Integrals',
  subtitle: 'Slice curved area into thinner and thinner 3D rectangles until error vanishes',
  artCode: '∫ f(x)dx = lim Σ f·Δx',
  async run(c) {
    c.stage.setMode('riemann');
    c.stage.setRiemannN(3);

    c.shot({ target: c.V3(0, 0.04, 0), dir: c.V3(0.14, 0.2, 0.97), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'r1', text: 'Area = Σ Height × Width (Δx)', pos: c.V3(0, 0.88, 0), color: '#38bdf8' },
    ]);

    await c.caption('How do you find the exact area under a smooth curve with zero straight sides? Pack it with N rectangles and let N → ∞!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Refine the Riemann Partition Until Area Converges',
      instruction: 'First inspect coarse chunky bars (N ≤ 5 — jagged stair-step gaps under the arch), then crank slices up past N ≥ 22 until the 3D bars hug the smooth curve cleanly!',
      requireFailureExploration: true,
      commitLabel: 'Lock Converged Integral',
      sliders: [
        {
          id: 'n',
          label: 'Number of Slices (N)',
          min: 3,
          max: 32,
          step: 1,
          value: 3,
          unit: ' bars',
          onChange: (v) => c.stage.setRiemannN(v),
        },
      ],
      evaluate: ({ n }) => {
        if (n < 10) {
          return {
            status: 'fail',
            zoneId: 'coarse-riemann',
            headline: `Coarse Approximation (N = ${n}) — Large Stair-Step Error!`,
            detail: 'Wide rectangles miss huge wedges under the arch and poke out past the curve. Increase N to shrink Δx!',
          };
        }
        if (n < 22) {
          return {
            status: 'fail',
            zoneId: 'medium-riemann',
            headline: `Getting Closer (N = ${n}) — Keep Refining Δx → 0`,
            detail: 'Notice how the stair-step error shrinks as Δx gets narrower. Push N ≥ 22 for crisp convergence!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'converged-integral',
          headline: `Smooth Integral Convergence (N = ${n} · Δx = ${(3.2 / n).toFixed(2)})!`,
          detail: 'As N → ∞ and Δx → 0, the discrete sum Σ f(xᵢ)Δx converges to the exact continuous definite integral ∫ f(x) dx.',
        };
      },
    });

    await c.caption('Every integral sign ∫ is literally an elongated letter “S” for Sum — adding infinitely many paper-thin slices!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A car’s dashboard logs its velocity v(t) every second during a 10-minute trip, producing a curved velocity-vs-time graph.',
      prompt: 'What physical quantity does the definite integral ∫₀¹⁰ v(t) dt (the area under the velocity curve) represent?',
      options: [
        {
          key: 'DISPLACEMENT',
          label: 'Total net displacement (distance traveled) during those 10 minutes',
          color: '#38bdf8',
        },
        {
          key: 'ACCEL',
          label: 'The car’s instantaneous acceleration at minute 10',
          color: '#f59e0b',
          whyWrong: 'Acceleration is the DERIVATIVE (slope v′(t)), whereas the INTEGRAL (area) accumulates velocity × time = distance.',
        },
        {
          key: 'MAX-SPEED',
          label: 'Only the single highest speed reached on the highway',
          color: '#64748b',
          whyWrong: 'Peak speed is just the maximum height of the graph; the integral sums up v·Δt across the entire trip.',
        },
        {
          key: 'MASS',
          label: 'The mass of the car in kilograms',
          color: '#ef4444',
          whyWrong: 'Multiplying units (m/s) × (s) cancels seconds and yields meters (displacement).',
        },
      ],
      answerKey: 'DISPLACEMENT',
      explanation: 'Each thin rectangle has area (velocity × Δtime) = tiny step of distance; summing all slices gives total displacement!',
      closingFact: 'Rocket fuel burn, battery charge (∫ I dt), and engine PV work (∮ P dV) are all integrals in disguise.',
    });
    c.offerNext('Next: Fundamental Theorem of Calculus →');
  },
};

const ep3: ChapterEpisode<CalculusActors> = {
  id: 'fundamental-theorem',
  number: 3,
  playlistId: 'deep',
  playlistTitle: '02 · Duality & AI Optimization',
  title: 'Fundamental Theorem of Calculus',
  subtitle: 'Derivatives and integrals are exact opposites — rate builds area, area slope gives rate',
  artCode: 'd/dx ∫ f(t)dt = f(x)',
  async run(c) {
    c.stage.setMode('ftc');
    c.stage.setFtcX(-1.3);

    c.shot({ target: c.V3(0.05, 0, 0), dir: c.V3(0.08, 0.16, 0.98), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'f1', text: 'Rate Curve f(x)', pos: c.V3(-0.35, 0.88, 0), color: '#ef4444' },
      { id: 'f2', text: 'Accumulated Area F(x)', pos: c.V3(1.12, 0.88, 0), color: '#10b981' },
    ]);

    await c.caption('Watch the amber cursor on the rate curve f(x) and the green cumulative area tower F(x) on the right — they are linked by the crown jewel of calculus!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Find Where Accumulated Area F(x) Peaks',
      instruction: 'First slide x past the zero-crossing (x > +1.45) where f(x) turns NEGATIVE and the tower turns red and shrinks! Then park x right on the zero-crossing (x ≈ +1.4) where F(x) reaches its exact maximum!',
      requireFailureExploration: true,
      commitLabel: 'Lock Peak Accumulated Area',
      sliders: [
        {
          id: 'x',
          label: 'Upper Limit (x)',
          min: -1.5,
          max: 1.55,
          step: 0.05,
          value: -1.3,
          unit: '',
          onChange: (v) => c.stage.setFtcX(v),
        },
      ],
      evaluate: ({ x }) => {
        if (x < 1.15) {
          return {
            status: 'fail',
            zoneId: 'still-growing',
            headline: `Still Accumulating Positive Area (x = ${x.toFixed(2)})`,
            detail: 'Because f(x) > 0 here, every tiny step right adds MORE green height to F(x). Keep sliding right until f(x) hits zero!',
          };
        }
        if (x > 1.48) {
          return {
            status: 'fail',
            zoneId: 'negative-drain',
            headline: `Negative Rate Zone (x = ${x.toFixed(2)}) — Tower Shrinking!`,
            detail: 'Once f(x) dips below the axis (red), signed area subtracts from F(x) — you passed the maximum!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'ftc-peak',
          headline: `Exact Peak of F(x) Caught Where f(x) = 0 (x ≈ ${x.toFixed(2)})!`,
          detail: 'Because F′(x) = f(x), the cumulative area tower reaches its maximum at the exact instant the rate curve crosses zero!',
        };
      },
    });

    await c.caption('The Fundamental Theorem unifies all of calculus: the rate at which area grows IS the height of the curve itself — F′(x) = f(x)!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'Water flows into a reservoir at rate r(t) liters/hour. From t = 0 to t = 5 hours, r(t) > 0 (positive inflow). At t = 5 hours, r(5) = 0, and after t = 5 hours, r(t) < 0 (net outflow).',
      prompt: 'At what time t does the reservoir hold the MAXIMUM total volume of water?',
      options: [
        {
          key: 'T5',
          label: 'At t = 5 hours — right when inflow rate r(t) crosses from positive to negative (r(5) = 0)',
          color: '#10b981',
        },
        {
          key: 'PEAK-RATE',
          label: 'At the earlier time when inflow rate r(t) was highest',
          color: '#f59e0b',
          whyWrong: 'Even while inflow rate slows down after its peak, it is still POSITIVE — so water is still entering and total volume is still rising until r(t) = 0!',
        },
        {
          key: 'T0',
          label: 'At t = 0 hours before any water entered',
          color: '#64748b',
          whyWrong: 'Positive inflow between t = 0 and t = 5 adds water continuously.',
        },
        {
          key: 'NEVER',
          label: 'Total volume cannot be determined from flow rate without knowing pipe diameter',
          color: '#ef4444',
          whyWrong: 'By the Fundamental Theorem, V′(t) = r(t), so the sign change of r(t) from + to − uniquely identifies the exact maximum of V(t).',
        },
      ],
      answerKey: 'T5',
      explanation: 'Students often confuse "rate is slowing down" with "total is shrinking." Total keeps growing as long as rate > 0, peaking right when rate hits 0!',
      closingFact: 'Now let’s lift derivatives into 3D surfaces — the exact calculus engine that trains every modern AI model!',
    });
    c.offerNext('Next: 3D Loss Landscapes & Gradient Descent →');
  },
};

const ep4: ChapterEpisode<CalculusActors> = {
  id: 'gradient-descent',
  number: 4,
  playlistId: 'deep',
  playlistTitle: '02 · Duality & AI Optimization',
  title: '3D Loss & Gradient Descent',
  subtitle: 'Roll downhill along −∇L to train neural networks — without overshooting into chaos',
  artCode: 'θ ← θ − α∇L(θ)',
  async run(c) {
    c.stage.setMode('gradient');
    c.stage.setLearningRate(0.05);
    c.stage.setGdStep(0);

    c.shot({ target: c.V3(0, -0.1, 0), dir: c.V3(0.28, 0.56, 0.78), pts: c.stage.getBounds(), pad: 1.08 }, 1.2);
    c.showLabels([
      { id: 'g1', text: '3D Loss Bowl L(θ)', pos: c.V3(0, 0.82, 0), color: '#ef4444' },
      { id: 'g2', text: 'Minimum Error Target', pos: c.V3(0, -0.78, 0), color: '#10b981' },
    ]);

    await c.caption('How does an AI model with billions of weights learn? It measures its error on a high-dimensional loss bowl and steps DOWNHILL opposite the gradient: θ ← θ − α∇L!', 0, 4);
    await c.wait(2.2);

    await c.experiment({
      title: 'Tune the Learning Rate (α) for Smooth Convergence',
      instruction: 'First trigger a failure state: too tiny (α ≤ 0.08 — barely crawls!) OR too huge (α ≥ 1.9 — violently overshoots & diverges out of the bowl!). Then dial α into the sweet spot (0.35–1.25) to drop cleanly into the emerald minimum!',
      requireFailureExploration: true,
      commitLabel: 'Lock Trained Model',
      sliders: [
        {
          id: 'alpha',
          label: 'Learning Rate (α)',
          min: 0.04,
          max: 2.15,
          step: 0.05,
          value: 0.04,
          unit: '',
          onChange: (v) => c.stage.setLearningRate(v),
        },
      ],
      evaluate: ({ alpha }) => {
        c.stage.setLearningRate(alpha);
        const loss = c.stage.getFinalGdLoss();
        if (alpha >= 2.0) {
          return {
            status: 'fail',
            zoneId: 'diverged',
            headline: `Exploding Divergence (α = ${alpha.toFixed(2)} · Loss = ${loss})!`,
            detail: 'For L = ½x², α ≥ 2/curvature breaks convergence — steps leap onto an equal or higher wall every iteration!',
          };
        }
        if (alpha > 1.5) {
          return {
            status: 'fail',
            zoneId: 'overshooting',
            headline: `Damped Overshooting (α = ${alpha.toFixed(2)} · Loss = ${loss})`,
            detail: 'Still mathematically convergent (α < 2.0), but bouncing violently back and forth across the valley! Lower α below 1.5 for smooth descent.',
          };
        }
        if (alpha < 0.25) {
          return {
            status: 'fail',
            zoneId: 'too-slow',
            headline: `Crawling Convergence (α = ${alpha.toFixed(2)} · Loss = ${loss})`,
            detail: 'Steps are too timid — after 10 updates the ball is still stranded high on the rim. Increase α to descend briskly!',
          };
        }
        return {
          status: 'pass',
          zoneId: 'converged-gd',
          headline: `Clean Convergence (α = ${alpha.toFixed(2)} · Final Loss ≈ ${loss})!`,
          detail: 'Every step follows the negative gradient −∇L straight into the emerald minimum in just a handful of iterations!',
        };
      },
    });

    await c.caption('Too small crawls; too big explodes. Every modern AI training run — from image classifiers to LLMs — is an artful dance along −α∇L!', 3, 4);
    await c.wait(2.1);

    await c.transferChallenge({
      scenario: 'A machine learning engineer starts training a neural network with learning rate α = 0.5, and watches the training loss spike from 1.2 → 4.8 → 39.5 → NaN within 5 steps.',
      prompt: 'What is the most direct diagnosis and fix for this exploding loss curve?',
      options: [
        {
          key: 'LOWER-LR',
          label: 'The learning rate α is too large for the steep curvature of the loss bowl — reduce α (e.g., 10× smaller) so steps descend smoothly instead of overshooting',
          color: '#10b981',
        },
        {
          key: 'RAISE-LR',
          label: 'Increase α to 5.0 so the optimizer jumps to the bottom faster',
          color: '#ef4444',
          whyWrong: 'Increasing α makes overshooting exponentially worse!',
        },
        {
          key: 'ADD-GRAD',
          label: 'Switch the minus sign to a plus sign (θ ← θ + α∇L) to go downhill',
          color: '#f59e0b',
          whyWrong: 'The gradient +∇L points UPHILL toward steeper error; you must subtract −α∇L to descend.',
        },
        {
          key: 'STOP-CALC',
          label: 'Replace derivatives with random guessing because gradients never point downhill',
          color: '#64748b',
          whyWrong: 'The negative gradient −∇L is guaranteed locally to be the steepest downhill direction — it only diverges when step size α is too large.',
        },
      ],
      answerKey: 'LOWER-LR',
      explanation: 'On a quadratic bowl L = ½kx², gradient descent diverges whenever α > 2/k. Cutting α immediately restores smooth descent into the minimum!',
      closingFact: 'You just completed Mathematics Tier 4 in the 26-chapter Visual STEM Atlas!',
    });

    c.sandboxSliders(
      [
        {
          id: 'sb-alpha',
          label: 'Learning Rate (α)',
          min: 0.04,
          max: 2.15,
          step: 0.05,
          value: 0.65,
          unit: '',
          onChange: (v) => c.stage.setLearningRate(v),
        },
      ],
      'Free Explore — Watch gradient descent converge, oscillate, or explode as α changes',
    );
    c.offerNext('Restart Calculus Chapter ↺');
  },
};

export const CALCULUS_PLAYLISTS: ChapterPlaylist[] = [
  { id: 'rates', code: 'Playlist 01', title: 'Change & Area', color: '#ef4444', episodeIds: ['derivative-tangent', 'riemann-integral'] },
  { id: 'deep', code: 'Playlist 02', title: 'Duality & AI Optimization', color: '#10b981', episodeIds: ['fundamental-theorem', 'gradient-descent'] },
];

export const CALCULUS_EPISODES: Array<ChapterEpisode<CalculusActors>> = [ep1, ep2, ep3, ep4];

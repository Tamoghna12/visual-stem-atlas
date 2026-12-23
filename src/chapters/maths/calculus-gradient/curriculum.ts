import type { ChapterGuide } from '../../types';

export const CALCULUS_GUIDE: ChapterGuide = {
  audience: 'High school AP Calculus AB/BC, introductory university calculus, and machine learning learners',
  totalMinutes: 28,
  prerequisites: 'Functions, slopes, and basic 3D coordinates.',
  standards: 'AP Calculus AB/BC Units 2, 5, 6 · Multivariable Optimization & Machine Learning Foundations',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'derivative-tangent',
      minutes: 7,
      objectives: [
        'Visualize the derivative f′(x) as the limit of secant slopes as step h → 0.',
        'Locate stationary maxima and minima where f′(x) = 0 and distinguish them via concavity.',
      ],
      terms: ['derivative f′(x)', 'tangent vs. secant', 'stationary point'],
    },
    {
      episodeId: 'riemann-integral',
      minutes: 7,
      objectives: [
        'Approximate curved area with N Riemann rectangles and observe convergence as Δx → 0.',
        'Interpret definite integrals physically as accumulated change (e.g., displacement from velocity).',
      ],
      terms: ['Riemann sum', 'definite integral (∫)', 'partition width (Δx)'],
    },
    {
      episodeId: 'fundamental-theorem',
      minutes: 7,
      objectives: [
        'Explain why differentiation and integration are inverse operations (F′(x) = f(x)).',
        'Predict that accumulated quantity F(x) peaks where rate f(x) crosses from positive to negative.',
      ],
      terms: ['Fundamental Theorem of Calculus', 'signed area', 'accumulation function'],
    },
    {
      episodeId: 'gradient-descent',
      minutes: 7,
      objectives: [
        'Explain why stepping opposite the gradient (θ ← θ − α∇L) minimizes multi-variable loss surfaces.',
        'Diagnose slow crawling vs. exploding divergence caused by poor learning-rate selection.',
      ],
      terms: ['gradient (∇L)', 'gradient descent', 'learning rate (α)'],
    },
  ],
  glossary: [
    { term: 'Derivative (f′(x))', def: 'Instantaneous rate of change of a function, geometrically equal to the slope of the tangent line as secant width h → 0.' },
    { term: 'Riemann Integral (∫ f(x) dx)', def: 'Exact signed area under a curve obtained as the limit of summing N thin rectangles of width Δx as N → ∞.' },
    { term: 'Fundamental Theorem of Calculus', def: 'Core theorem proving differentiation and integration are exact inverses: d/dx ∫ₐˣ f(t) dt = f(x).' },
    { term: 'Gradient Descent', def: 'Iterative optimization algorithm (θ ← θ − α∇L) that steps opposite the steepest uphill slope to minimize error in AI models.' },
  ],
  classroomUse: [
    { when: 'AP Calculus Unit 6', what: 'Use Episode 3 to cure the #1 AP exam confusion between where f(x) is decreasing vs. where accumulated area F(x) is decreasing.' },
    { when: 'AI / CS bridge', what: 'Let students blow up gradient descent with α = 2.1 in Episode 4 so they feel why learning-rate tuning matters in real ML.' },
  ],
  misconceptions: [
    { myth: 'When the rate of inflow starts slowing down, total accumulated amount immediately starts decreasing.', fact: 'Total keeps rising as long as the rate is still positive (f(x) > 0); it only starts decreasing once f(x) crosses below zero.' },
    { myth: 'A larger learning rate always makes gradient descent reach the minimum faster.', fact: 'If learning rate α exceeds 2/curvature, each update overshoots the valley and loss diverges explosively to infinity.' },
  ],
  simplifications: [
    'Episode 4 uses a clean convex paraboloid bowl L(x, z) = 0.5(x² + z²) so the stability boundary α = 2.0 is crisp and unmistakable.',
    'Episode 2 uses midpoint Riemann bars over [−1.6, 1.6] to show rapid visual convergence from N = 3 to N = 32.',
  ],
};

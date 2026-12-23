import type { ChapterGuide } from '../../types';

export const EIGENVALUES_GUIDE: ChapterGuide = {
  audience: 'High school linear algebra, undergraduate mathematics, physics, and machine learning learners',
  totalMinutes: 28,
  prerequisites: '2×2 matrices, basis vectors î and ĵ, and determinants.',
  standards: 'AP Calculus / Linear Algebra Foundations · Data Science & Physics Prep',
  requirements: 'A modern desktop or mobile browser. No install required.',
  episodes: [
    {
      episodeId: 'span-lock',
      minutes: 7,
      objectives: [
        'Define an eigenvector geometrically as a nonzero vector that stays on its own span line under A.',
        'Distinguish ordinary rotated vectors from locked eigen-directions.',
      ],
      terms: ['eigenvector', 'span line', 'collinear'],
    },
    {
      episodeId: 'eigenvalue',
      minutes: 7,
      objectives: [
        'Interpret the eigenvalue λ as the scaling factor along its eigenvector (Av = λv).',
        'Connect trace and determinant to the sum (λ₁ + λ₂) and product (λ₁ · λ₂) of eigenvalues.',
      ],
      terms: ['eigenvalue', 'characteristic equation', 'trace'],
    },
    {
      episodeId: 'powers',
      minutes: 7,
      objectives: [
        'Explain why repeated applications Aⁿ align nearly any vector with the dominant eigenvector.',
        'Describe how eigen-decomposition simplifies matrix powers Aⁿv = λⁿv.',
      ],
      terms: ['dominant eigenvalue', 'power iteration', 'eigen-basis'],
    },
    {
      episodeId: 'stability',
      minutes: 7,
      objectives: [
        'Contrast real eigenvectors of symmetric stretch/shear matrices with pure rotations that lack real eigenvectors.',
        'Relate eigenvalues to PCA principal axes and dynamical system stability.',
      ],
      terms: ['rotation matrix', 'complex eigenvalues', 'principal axes'],
    },
  ],
  glossary: [
    { term: 'Eigenvector', def: 'A nonzero vector v whose direction stays on its original line after transformation by matrix A (Av = λv).' },
    { term: 'Eigenvalue (λ)', def: 'The scalar stretch or flip factor by which matrix A scales its corresponding eigenvector.' },
    { term: 'Span Line', def: 'All scalar multiples of a vector v extending straight through the origin.' },
    { term: 'Characteristic Equation', def: 'det(A − λI) = 0, solved to find every eigenvalue of matrix A.' },
    { term: 'Dominant Eigenvalue', def: 'The eigenvalue with the largest magnitude |λ|, controlling long-term behavior under repeated Aⁿ.' },
    { term: 'Principal Axes', def: 'Orthogonal eigenvector directions along which a symmetric transformation stretches a circle into an ellipse.' },
  ],
  classroomUse: [
    { when: 'Intuition opener', what: 'Let students sweep the test vector angle θ in Episode 1 before ever writing det(A − λI) = 0.' },
    { when: 'ML connection', what: 'Link Episode 4 directly to Principal Component Analysis (PCA) covariance ellipses.' },
  ],
  misconceptions: [
    { myth: 'Every real 2×2 matrix has real eigenvectors.', fact: 'A pure rotation (like 90°) turns every real vector off its line — its eigenvalues are complex (±i).' },
    { myth: 'An eigenvector cannot reverse direction.', fact: 'Flipping 180° stays on the exact same span line; that just means its eigenvalue λ is negative.' },
  ],
  simplifications: [
    'Vectors are visualized in the horizontal 2D plane inside 3D space for crisp perspective and depth.',
    'Matrix A defaults to [[1.5, 0.5], [0.5, 1.5]] whose clean eigenvectors lie at 45° (λ₁ = 2) and 135° (λ₂ = 1).',
  ],
};

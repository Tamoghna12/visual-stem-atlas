import type { ChapterGuide } from '../../types';

export const MATHS_GUIDE: ChapterGuide = {
  audience: 'High school (grades 10–12), Linear Algebra, AP Precalculus & computer graphics',
  totalMinutes: 26,
  prerequisites: '2D coordinate plane (x, y) and basic multiplication.',
  standards: 'Common Core HSN-VM · Intro Linear Algebra',
  requirements: 'A modern browser. No install required.',
  episodes: [
    {
      episodeId: 'vectors',
      minutes: 6,
      objectives: [
        'Represent a vector as a scaled combination of horizontal and vertical steps.',
        'Describe linear span as every point reachable by scaling and adding vectors.',
      ],
      terms: ['vector', 'scalar', 'linear combination'],
    },
    {
      episodeId: 'basis',
      minutes: 6,
      objectives: [
        'Identify î = (1, 0) and ĵ = (0, 1) as the standard basis vectors.',
        'Explain why any linear transformation is completely defined by where î and ĵ land.',
      ],
      terms: ['basis vector', 'linear transformation', 'coordinate grid'],
    },
    {
      episodeId: 'matrices',
      minutes: 7,
      objectives: [
        'Read the two columns of a 2×2 matrix as the landing positions of î and ĵ.',
        'Create rotation and shear transformations directly from matrix entries.',
      ],
      terms: ['2×2 matrix', 'shear', 'rotation'],
    },
    {
      episodeId: 'determinant',
      minutes: 7,
      objectives: [
        'Interpret the determinant geometrically as the signed area scaling factor.',
        'Explain why det(M) = 0 collapses 2D space onto a 1D line.',
      ],
      terms: ['determinant', 'area scaling', 'singular matrix'],
    },
  ],
  glossary: [
    { term: 'Basis vector', def: 'A unit building-block vector (î, ĵ) used to construct all other vectors in space.' },
    { term: 'Determinant', def: 'The factor by which a linear transformation scales area (2D) or volume (3D).' },
    { term: 'Linear transformation', def: 'A mapping of space that keeps grid lines parallel, evenly spaced, and the origin fixed.' },
    { term: 'Matrix', def: 'A grid of numbers whose columns record where the basis vectors land after a transform.' },
    { term: 'Shear', def: 'A transformation that tilts one basis axis while keeping the other fixed, preserving area.' },
    { term: 'Singular matrix', def: 'A matrix with determinant 0 that squashes space into a lower dimension.' },
  ],
  classroomUse: [
    { when: 'Intro', what: 'Use Episodes 2–3 before teaching matrix multiplication so students see columns as basis targets first.' },
    { when: 'Concept check', what: 'Ask students to predict when the shaded parallelogram turns amber (det = 0) before sliding jx.' },
  ],
  misconceptions: [
    { myth: 'A matrix is just an arbitrary table of numbers to multiply.', fact: 'Each column is literally the transformed coordinate of a basis vector.' },
    { myth: 'Shearing changes the area of a shape.', fact: 'Horizontal shear tilts the parallelogram while keeping base × height (determinant = 1) unchanged.' },
  ],
  simplifications: [
    'Visualizes 2D transforms embedded in 3D space so basis vectors and area remain unobstructed.',
    'Shows the transformed unit square rather than infinitely many grid lines for visual clarity.',
  ],
};

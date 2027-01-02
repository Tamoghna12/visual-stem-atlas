/** Pure 2×2 matrix maths for the free-play simulator. No DOM. */
export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
} // [[a, b], [c, d]]

export type Vec2 = [number, number];

export type Eigen =
  | { kind: 'real'; values: [number, number]; vectors: [Vec2, Vec2] } // values descending
  | { kind: 'defective'; value: number; vector: Vec2 }
  | { kind: 'all'; value: number }
  | { kind: 'complex'; re: number; im: number }; // im > 0

const EPS = 1e-9;
const zero = (x: number) => Math.abs(x) < EPS;

/** Unit vector with its first non-zero component positive. */
function unit([x, y]: Vec2): Vec2 {
  const sign = zero(x) ? Math.sign(y) : Math.sign(x);
  const len = sign * Math.hypot(x, y);
  return [zero(x) ? 0 : x / len, zero(y) ? 0 : y / len];
}

/** A direction in the null space of (M − λI), for a matrix that is not λI. */
function direction({ a, b, c, d }: Mat2, lambda: number): Vec2 {
  if (!zero(b) || !zero(a - lambda)) return unit([b, lambda - a]);
  return unit([lambda - d, c]);
}

export const det = ({ a, b, c, d }: Mat2): number => a * d - b * c;
export const trace = ({ a, d }: Mat2): number => a + d;

export function eigen(m: Mat2): Eigen {
  const half = trace(m) / 2;
  const disc = (m.a - m.d) ** 2 + 4 * m.b * m.c;
  if (disc < -EPS) return { kind: 'complex', re: half, im: Math.sqrt(-disc) / 2 };
  if (disc <= EPS) {
    if (zero(m.b) && zero(m.c)) return { kind: 'all', value: half };
    return { kind: 'defective', value: half, vector: direction(m, half) };
  }
  const root = Math.sqrt(disc) / 2;
  const values: [number, number] = [half + root, half - root];
  return { kind: 'real', values, vectors: [direction(m, values[0]), direction(m, values[1])] };
}

export function matPow(m: Mat2, n: number): Mat2 {
  let out: Mat2 = { a: 1, b: 0, c: 0, d: 1 };
  for (let i = 0; i < n; i++) {
    out = {
      a: out.a * m.a + out.b * m.c,
      b: out.a * m.b + out.b * m.d,
      c: out.c * m.a + out.d * m.c,
      d: out.c * m.b + out.d * m.d,
    };
  }
  return out;
}

export const applyMat = ({ a, b, c, d }: Mat2, [x, y]: Vec2): Vec2 => [a * x + b * y, c * x + d * y];

/** Factor that brings the longest point inside maxRadius, never enlarging. */
export function fitScale(points: Vec2[], maxRadius: number): number {
  const longest = Math.max(0, ...points.map((p) => Math.hypot(...p)));
  return longest > maxRadius ? maxRadius / longest : 1;
}

export const PRESETS: Record<'stretch' | 'shear' | 'rotation' | 'reflection' | 'collapse', Mat2> = {
  stretch: { a: 1.5, b: 0.5, c: 0.5, d: 1.5 },
  shear: { a: 1, b: 1, c: 0, d: 1 },
  rotation: { a: 0, b: -1, c: 1, d: 0 },
  reflection: { a: 1, b: 0, c: 0, d: -1 },
  collapse: { a: 1, b: 1, c: 1, d: 1 },
};

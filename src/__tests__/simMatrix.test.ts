import { describe, expect, it } from 'vitest';
import { applyMat, det, eigen, fitScale, matPow, PRESETS, trace, type Mat2 } from '../sim/matrix';

const m = (a: number, b: number, c: number, d: number): Mat2 => ({ a, b, c, d });
const close = (got: number[], want: number[]) => got.forEach((x, i) => expect(x).toBeCloseTo(want[i], 3));

describe('2x2 matrix model', () => {
  it('finds two real eigen-directions, largest value first', () => {
    const r = eigen(m(1.5, 0.5, 0.5, 1.5));
    if (r.kind !== 'real') throw new Error(r.kind);
    close(r.values, [2, 1]);
    close(r.vectors[0], [0.7071, 0.7071]);
    close(r.vectors[1], [0.7071, -0.7071]);
  });
  it('reports a shear as having one direction only', () => {
    const upper = eigen(m(1, 1, 0, 1));
    const lower = eigen(m(1, 0, 1, 1));
    if (upper.kind !== 'defective' || lower.kind !== 'defective') throw new Error('not defective');
    expect(upper.value).toBeCloseTo(1);
    close(upper.vector, [1, 0]);
    close(lower.vector, [0, 1]);
  });
  it('reports every direction for a multiple of the identity', () => {
    expect(eigen(m(2, 0, 0, 2))).toEqual({ kind: 'all', value: 2 });
  });
  it('reports a complex pair for a rotation', () => {
    expect(eigen(m(0, -1, 1, 0))).toEqual({ kind: 'complex', re: 0, im: 1 });
  });
  it('handles a collapse to a line', () => {
    const r = eigen(m(1, 0, 0, 0));
    if (r.kind !== 'real') throw new Error(r.kind);
    close(r.values, [1, 0]);
    expect(det(m(1, 0, 0, 0))).toBe(0);
    expect(trace(m(1, 0, 0, 0))).toBe(1);
  });
  it('treats slider float error as a repeated value, not a complex pair', () => {
    expect(eigen(m(0.1 + 0.2, 1, 0, 0.3)).kind).toBe('defective');
  });
  it('raises to a power and fits large results in view', () => {
    const big = matPow(m(2, 2, 2, 2), 5);
    expect(big).toEqual(m(512, 512, 512, 512));
    const v = applyMat(big, [1, 0]);
    expect(fitScale([v], 1.7) * Math.hypot(...v)).toBeCloseTo(1.7);
    expect(fitScale([[0, 0]], 1.7)).toBe(1);
  });
  it('offers presets whose kinds match their names', () => {
    expect(eigen(PRESETS.rotation).kind).toBe('complex');
    expect(eigen(PRESETS.shear).kind).toBe('defective');
    expect(det(PRESETS.collapse)).toBe(0);
    expect(det(PRESETS.reflection)).toBe(-1);
  });
});

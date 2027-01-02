import { escapeHtml as esc } from '../core/html';
import { mean, median, variance } from './twoGroups';
import type { Group, TestResult } from './types';

export interface FigureOptions { yLabel: string; paired: boolean; logScale?: boolean }

/** Okabe-Ito colours: still distinct with colour blindness. */
const COLOURS = ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9'];

const stars = (p: number) => (p < 0.0001 ? '****' : p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : '');

function ticks(lo: number, hi: number): number[] {
  const step0 = (hi - lo) / 5;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

export function figureSvg(groups: Group[], r: TestResult | null, opts: FigureOptions): string {
  const ranked = r !== null && ['mann-whitney', 'wilcoxon', 'kruskal'].includes(r.test);
  const log = !!opts.logScale && groups.every((g) => g.values.every((v) => v > 0));
  const to = (v: number) => (log ? Math.log10(v) : v);
  const data = groups.map((g) => g.values.map(to));

  const marks = (r?.comparisons ?? [])
    .map((c) => ({ i: groups.findIndex((g) => g.name === c.a), j: groups.findIndex((g) => g.name === c.b), s: stars(c.p) }))
    .filter((c) => c.s && c.i >= 0 && c.j >= 0)
    .sort((a, b) => Math.abs(a.j - a.i) - Math.abs(b.j - b.i));

  const W = Math.max(420, 110 + groups.length * 120);
  const top = 24 + marks.length * 22;
  const H = top + 360;
  const base = H - 48;
  const left = 78;
  const slot = (W - left - 16) / Math.max(1, groups.length);
  const cx = (i: number) => left + slot * (i + 0.5);

  const all = data.flat();
  let lo = all.length ? Math.min(...all) : 0;
  let hi = all.length ? Math.max(...all) : 1;
  data.forEach((v) => {
    if (v.length > 1 && !ranked) {
      const sd = Math.sqrt(variance(v));
      lo = Math.min(lo, mean(v) - sd);
      hi = Math.max(hi, mean(v) + sd);
    }
  });
  if (!log && lo > 0 && lo < hi * 0.5) lo = 0;
  const pad = (hi - lo) * 0.06 || Math.abs(hi) * 0.1 || 1;
  if (lo !== 0) lo -= pad;
  hi += pad;
  const y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
  const label = (v: number) => {
    const real = log ? 10 ** v : v;
    return esc(String(Number(real.toPrecision(3))));
  };
  const line = (x1: number, y1: number, x2: number, y2: number, extra = '') =>
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#000" stroke-width="1.5" ${extra}/>`;

  const parts: string[] = [line(left, top, left, base), line(left, base, W - 12, base)];
  for (const t of ticks(lo, hi)) {
    parts.push(line(left - 5, y(t), left, y(t)), `<text x="${left - 9}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${label(t)}</text>`);
  }
  parts.push(`<text transform="translate(18 ${(top + base) / 2}) rotate(-90)" text-anchor="middle">${esc(opts.yLabel)}</text>`);

  const dotX = (i: number, k: number, n: number) => cx(i) + (n > 1 ? ((k % 5) - Math.min(4, n - 1) / 2) * 7 : 0);
  if (opts.paired && data.length === 2) {
    data[0].forEach((v, k) => {
      if (data[1][k] === undefined) return;
      parts.push(line(dotX(0, k, data[0].length), y(v), dotX(1, k, data[1].length), y(data[1][k]), 'class="pair" opacity="0.35"'));
    });
  }
  data.forEach((v, i) => {
    const colour = COLOURS[i % COLOURS.length];
    v.forEach((value, k) => parts.push(
      `<circle cx="${dotX(i, k, v.length).toFixed(1)}" cy="${y(value).toFixed(1)}" r="5" fill="${colour}" fill-opacity="0.8"/>`));
    if (v.length) {
      const mid = ranked ? median(v) : mean(v);
      parts.push(line(cx(i) - 28, y(mid), cx(i) + 28, y(mid), 'class="centre"'));
      if (v.length > 1 && !ranked) {
        const sd = Math.sqrt(variance(v));
        parts.push(line(cx(i), y(mid - sd), cx(i), y(mid + sd)),
          line(cx(i) - 9, y(mid - sd), cx(i) + 9, y(mid - sd)), line(cx(i) - 9, y(mid + sd), cx(i) + 9, y(mid + sd)));
      }
    }
    parts.push(`<text x="${cx(i).toFixed(1)}" y="${base + 20}" text-anchor="middle">${esc(groups[i].name)}</text>`);
  });

  marks.forEach((m, k) => {
    const level = top - 10 - k * 22;
    parts.push(line(cx(m.i), level, cx(m.j), level), line(cx(m.i), level, cx(m.i), level + 5), line(cx(m.j), level, cx(m.j), level + 5),
      `<text class="stars" x="${((cx(m.i) + cx(m.j)) / 2).toFixed(1)}" y="${level - 2}" text-anchor="middle">${m.s}</text>`);
  });
  parts.push(`<text x="${W - 12}" y="${H - 8}" text-anchor="end" font-size="11">${ranked ? 'Line: median' : log ? 'Line: geometric mean. Bars: geometric standard deviation' : 'Line: mean. Bars: standard deviation'}</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opts.yLabel)} by group" font-family="Arial, Helvetica, sans-serif" font-size="13"><rect width="${W}" height="${H}" fill="#fff"/>${parts.join('')}</svg>`;
}

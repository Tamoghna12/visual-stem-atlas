import type { Group } from './types';

export interface PasteProblem { row: number; column: number; text: string }
export interface Pasted { headers: string[]; columns: (number | null)[][]; problems: PasteProblem[] }

/** Reads a number as people type it: decimal point or comma, thousands separators, Unicode minus. */
export function parseNumber(cell: string): number | null {
  let s = cell.trim().replace(/\u2212/g, '-');
  // Only a non-breaking or narrow space groups thousands. An ordinary space may separate two numbers.
  if (/^[+-]?\d{1,3}([\u00a0\u202f]\d{3})+([.,]\d+)?$/.test(s)) s = s.replace(/[\u00a0\u202f]/g, '');
  if (/^[+-]?\d{1,3}(,\d{3})+\.\d+$/.test(s)) s = s.replace(/,/g, '');
  else if (/^[+-]?[1-9]\d{0,2},\d{3}$/.test(s)) return null; // thousand or decimal? ask, do not guess
  else if (/^[+-]?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parsePaste(text: string): Pasted {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  // A blank first line is a blank first cell, so it stays.
  if (!lines.length) return { headers: [], columns: [], problems: [] };
  // A single column whose commas are decimal or thousands marks: no line is split on them.
  const noComma = (l: string) => !l.includes(',');
  const singleColumn = lines.every((l) => noComma(l) || /^\s*[+-]?\d+,\d+\s*$/.test(l))
    || lines.every((l) => noComma(l) || /^\s*[+-]?\d{1,3}(,\d{3})+\.\d+\s*$/.test(l));
  const delim = lines.some((l) => l.includes('\t')) || singleColumn
    ? '\t' : lines.some((l) => l.includes(';')) ? ';' : ',';
  const rows = lines.map((l) => l.split(delim).map((c) => c.trim().replace(/^"(.*)"$/, '$1')));
  const width = Math.max(...rows.map((r) => r.length));
  // A badly written number is still data, not a column name.
  const headed = rows[0].some((c) =>
    parseNumber(c) === null && /[^\d\s.,+\u2212-]/.test(c) && !/^(na|n\/a|nd|nan)$/i.test(c));
  const body = headed ? rows.slice(1) : rows;
  const headers = Array.from({ length: width }, (_, i) => (headed && rows[0][i]) || `Group ${i + 1}`);
  const problems: PasteProblem[] = [];
  const columns = headers.map((_, column) =>
    body.map((r, row) => {
      const cell = r[column] ?? '';
      if (cell === '') return null;
      const n = parseNumber(cell);
      if (n === null) problems.push({ row: row + 1, column: column + 1, text: cell });
      return n;
    }));
  return { headers, columns, problems };
}

export function toGroups(
  headers: string[], columns: (number | null)[][], paired: boolean,
): { groups: Group[]; dropped: number[] } {
  const dropped: number[] = [];
  const rows = Math.max(0, ...columns.map((c) => c.length));
  const complete: number[] = [];
  for (let r = 0; paired && r < rows; r++) {
    const filled = columns.filter((c) => (c[r] ?? null) !== null).length;
    if (filled === columns.length) complete.push(r);
    else if (filled > 0) dropped.push(r + 1);
  }
  const groups = columns.map((c, i) => ({
    name: headers[i],
    values: (paired ? complete.map((r) => c[r]) : c).filter((v): v is number => v !== null && v !== undefined),
  }));
  return { groups, dropped };
}

/** One value per independent experiment: the mean of its technical replicates. */
export function averageReplicates(cells: number[][]): number[] {
  return cells.filter((c) => c.length > 0).map((c) => c.reduce((a, b) => a + b, 0) / c.length);
}

export function logTransform(groups: Group[]): { ok: true; groups: Group[] } | { ok: false; reason: string } {
  if (groups.some((g) => g.values.some((v) => v <= 0))) {
    return { ok: false, reason: 'A logarithm only exists for values above zero, and some values here are zero or negative.' };
  }
  return { ok: true, groups: groups.map((g) => ({ name: g.name, values: g.values.map(Math.log) })) };
}

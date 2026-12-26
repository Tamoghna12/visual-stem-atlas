import type { SubjectId } from '../chapters/types';
import { SUBJECTS } from '../registry/subjects';

export interface CustomLabSlider {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
}

export interface CustomLabRule {
  comparator: '<' | '<=' | '>' | '>=';
  threshold: number;
  status: 'fail' | 'pass';
  zoneId: string;
  headline: string;
  detail: string;
}

export interface CustomLabZone {
  status: 'fail' | 'pass';
  zoneId: string;
  headline: string;
  detail: string;
}

export interface CustomLabSpecV1 {
  v: 1;
  id: string;
  title: string;
  subject: SubjectId;
  subtitle: string;
  equation: string;
  metricName: string;
  metricUnit: string;
  metricExpr: string;
  goal: string;
  sliders: CustomLabSlider[];
  rules: CustomLabRule[];
  defaultZone: CustomLabZone;
  predict?: {
    prompt: string;
    options: Array<{ key: string; label: string }>;
    answerKey: string;
    revealRight: string;
    revealTwist: string;
  };
}

const MAX_EXPR_LEN = 240;

const SAFE_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  abs: Math.abs,
  sqrt: Math.sqrt,
  log: Math.log,
  log10: Math.log10,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
  round: Math.round,
};

const SAFE_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  if (expr.length > MAX_EXPR_LEN) {
    throw new Error(`Formula exceeds max length of ${MAX_EXPR_LEN} characters.`);
  }
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let start = i;
      let dotSeen = false;
      while (i < expr.length && (/[0-9]/.test(expr[i]) || expr[i] === '.')) {
        if (expr[i] === '.') {
          if (dotSeen) throw new Error('Invalid numeric literal.');
          dotSeen = true;
        }
        i++;
      }
      const raw = expr.slice(start, i);
      const num = Number(raw);
      if (!Number.isFinite(num)) throw new Error(`Invalid number "${raw}".`);
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let start = i;
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) i++;
      const id = expr.slice(start, i);
      if (id === '__proto__' || id === 'constructor' || id === 'prototype' || id === 'window' || id === 'process') {
        throw new Error(`Forbidden identifier "${id}".`);
      }
      tokens.push({ type: 'id', value: id });
      continue;
    }
    throw new Error(`Unexpected character "${ch}" at position ${i}.`);
  }
  return tokens;
}

/**
 * Pure recursive-descent arithmetic evaluator — strictly ZERO eval() / new Function().
 */
export function evaluateSafeFormula(expr: string, vars: Record<string, number>): number {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('Formula cannot be empty.');
  const tokens = tokenize(trimmed);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
      const right = parseUnary();
      if (op === '/') {
        if (Math.abs(right) < 1e-15) throw new Error('Division by zero.');
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePower();
  }

  function parsePower(): number {
    const base = parsePrimary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      // Right-associative: 2^3^2 = 2^(3^2)
      const exp = parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of formula.');
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseExpr();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis ")".');
      consume();
      return val;
    }
    if (tok.type === 'id') {
      consume();
      const name = tok.value;
      if (peek()?.type === 'lparen') {
        const fn = Object.prototype.hasOwnProperty.call(SAFE_FUNCTIONS, name) ? SAFE_FUNCTIONS[name] : undefined;
        if (!fn) throw new Error(`Unknown function "${name}".`);
        consume(); // '('
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpr());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpr());
          }
        }
        if (peek()?.type !== 'rparen') throw new Error(`Missing ")" after function "${name}".`);
        consume();
        return fn(...args);
      }
      if (Object.prototype.hasOwnProperty.call(vars, name)) {
        const v = vars[name];
        if (!Number.isFinite(v)) throw new Error(`Variable "${name}" is not finite.`);
        return v;
      }
      if (Object.prototype.hasOwnProperty.call(SAFE_CONSTANTS, name)) {
        return SAFE_CONSTANTS[name];
      }
      throw new Error(`Unknown variable "${name}".`);
    }
    throw new Error('Unexpected token in formula.');
  }

  const result = parseExpr();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in formula.');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Formula evaluated to NaN or Infinity.');
  }
  return result;
}

export function tryEvaluateSafeFormula(
  expr: string,
  vars: Record<string, number>,
): { ok: true; value: number } | { ok: false; error: string } {
  try {
    return { ok: true, value: evaluateSafeFormula(expr, vars) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export const AUTHOR_STARTER_TEMPLATES: CustomLabSpecV1[] = [
  {
    v: 1,
    id: 'enzyme-inhibition',
    title: 'Competitive Enzyme Inhibition',
    subject: 'chemistry',
    subtitle: 'See why competitive inhibitors raise apparent Kₘ without changing Vₘₐₓ when substrate floods the active site.',
    equation: 'v = (Vmax · [S]) / (Km · (1 + [I]/Ki) + [S])',
    metricName: 'Reaction Velocity v',
    metricUnit: ' μM/s',
    metricExpr: '(vmax * s) / (km * (1 + i / ki) + s)',
    goal: 'Overcome the competitive inhibitor by increasing [S] until v exceeds 70 μM/s.',
    sliders: [
      { id: 's', label: 'Substrate [S]', min: 1, max: 100, step: 1, value: 12, unit: ' μM' },
      { id: 'i', label: 'Inhibitor [I]', min: 0, max: 40, step: 1, value: 18, unit: ' μM' },
      { id: 'vmax', label: 'Vmax', min: 20, max: 120, step: 5, value: 100, unit: ' μM/s' },
      { id: 'km', label: 'Km', min: 2, max: 30, step: 1, value: 10, unit: ' μM' },
      { id: 'ki', label: 'Ki', min: 2, max: 30, step: 1, value: 6, unit: ' μM' },
    ].slice(0, 4).map((x, idx) => (idx === 3 ? { id: 'ki', label: 'Ki', min: 2, max: 30, step: 1, value: 6, unit: ' μM' } : x)),
    rules: [
      {
        comparator: '<',
        threshold: 35,
        status: 'fail',
        zoneId: 'severely-blocked',
        headline: 'Active site crowded out by inhibitor',
        detail: 'Low [S] cannot out-compete [I] at the active site. Flood the reaction with substrate to recover velocity.',
      },
      {
        comparator: '>=',
        threshold: 70,
        status: 'pass',
        zoneId: 'high-turnover',
        headline: 'Competitive inhibition overcome!',
        detail: 'At high [S], substrate outnumbers inhibitor molecules and approaches the uninhibited Vmax ceiling.',
      },
    ],
    defaultZone: {
      status: 'fail',
      zoneId: 'partial-inhibition',
      headline: 'Partially inhibited',
      detail: 'Velocity is suppressed below half-target; raise [S] or lower [I] to break past 70 μM/s.',
    },
  },
  {
    v: 1,
    id: 'pcr-annealing',
    title: 'PCR Primer Annealing Window',
    subject: 'biotech',
    subtitle: 'Balance non-specific binding (too cool) against primer melting-off (too hot) around Tₘ.',
    equation: 'Specificity = 100 · exp(−(T − Tm)² / 28)',
    metricName: 'Specificity Index',
    metricUnit: '%',
    metricExpr: '100 * exp(-((temp - tm) ^ 2) / 28)',
    goal: 'Find the tight annealing window around Tₘ where specificity exceeds 80%.',
    sliders: [
      { id: 'temp', label: 'Annealing Temp', min: 45, max: 75, step: 0.5, value: 50, unit: '°C' },
      { id: 'tm', label: 'Primer Tm', min: 52, max: 68, step: 0.5, value: 60, unit: '°C' },
    ],
    rules: [
      {
        comparator: '<',
        threshold: 40,
        status: 'fail',
        zoneId: 'off-target-or-melted',
        headline: 'Outside annealing window',
        detail: 'Too far from Tₘ: either off-target hairpins/mispriming dominate (cool) or primers fail to bind (hot).',
      },
      {
        comparator: '>=',
        threshold: 80,
        status: 'pass',
        zoneId: 'optimal-anneal',
        headline: 'Optimal specific annealing!',
        detail: 'Primers hybridize cleanly at their exact target locus without widespread off-target binding.',
      },
    ],
    defaultZone: {
      status: 'fail',
      zoneId: 'suboptimal',
      headline: 'Suboptimal yield / specificity',
      detail: 'Tune Annealing Temp closer to Primer Tₘ to push Specificity ≥ 80%.',
    },
  },
  {
    v: 1,
    id: 'rare-disease-ppv',
    title: 'Bayes Rare-Disease PPV Explorer',
    subject: 'bio-ai',
    subtitle: 'Watch precision (PPV) collapse on rare conditions even when sensitivity and specificity look impressive.',
    equation: 'PPV = (sens·prev) / (sens·prev + (1−spec)·(1−prev))',
    metricName: 'Precision (PPV)',
    metricUnit: '%',
    metricExpr: '100 * (sens * prev) / (sens * prev + (1 - spec) * (1 - prev))',
    goal: 'See how high specificity (≥ 0.995) is required to achieve PPV ≥ 50% at 1% prevalence.',
    sliders: [
      { id: 'prev', label: 'Prevalence π', min: 0.002, max: 0.2, step: 0.002, value: 0.01 },
      { id: 'sens', label: 'Sensitivity', min: 0.5, max: 0.99, step: 0.01, value: 0.92 },
      { id: 'spec', label: 'Specificity', min: 0.85, max: 0.999, step: 0.001, value: 0.95 },
    ],
    rules: [
      {
        comparator: '<',
        threshold: 25,
        status: 'fail',
        zoneId: 'false-alarm-flood',
        headline: 'False-positive flood!',
        detail: 'Less than 1 in 4 flagged cases is actually positive. Raise specificity drastically or screen a higher-risk cohort.',
      },
      {
        comparator: '>=',
        threshold: 50,
        status: 'pass',
        zoneId: 'actionable-ppv',
        headline: 'Actionable positive predictive value',
        detail: 'Over half of flagged alerts are true positives — far fewer wasted downstream tests.',
      },
    ],
    defaultZone: {
      status: 'fail',
      zoneId: 'moderate-ppv',
      headline: 'Borderline precision',
      detail: 'Over half of flagged hits are still false alarms; push PPV ≥ 50% by boosting specificity.',
    },
  },
];

// Ensure competitive enzyme starter equation matches its 4 sliders cleanly (fix km constant inside expr)
AUTHOR_STARTER_TEMPLATES[0].metricExpr = '(vmax * s) / (10 * (1 + i / ki) + s)';
AUTHOR_STARTER_TEMPLATES[0].equation = 'v = (Vmax · [S]) / (10 · (1 + [I]/Ki) + [S])';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 =
    typeof btoa === 'function'
      ? btoa(bin)
      : (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer!.from(
          bin,
          'binary',
        ).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const bin =
    typeof atob === 'function'
      ? atob(padded)
      : (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer!.from(
          padded,
          'base64',
        ).toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function validateCustomLabSpec(
  raw: unknown,
): { valid: true; spec: CustomLabSpecV1 } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Spec must be a JSON object.'] };
  }
  const o = raw as Partial<CustomLabSpecV1>;
  const validComparators = new Set(['<', '<=', '>', '>=']);
  const validStatuses = new Set(['fail', 'pass']);

  if (o.v !== 1) errors.push('Spec version "v" must equal 1.');
  if (typeof o.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(o.id)) {
    errors.push('Spec "id" must be 1–80 alphanumeric, hyphen, or underscore characters.');
  }
  if (!o.title || typeof o.title !== 'string' || o.title.length > 160) {
    errors.push('Missing or invalid title (1–160 chars).');
  }
  if (!o.subject || !SUBJECTS.some((s) => s.id === o.subject)) errors.push('Invalid subject id.');
  if (typeof o.subtitle !== 'string' || o.subtitle.length > 240) {
    errors.push('Invalid subtitle (must be a string <= 240 chars).');
  }
  if (typeof o.equation !== 'string' || o.equation.length > 240) {
    errors.push('Invalid equation (must be a string <= 240 chars).');
  }
  if (!o.metricName || typeof o.metricName !== 'string' || o.metricName.length > 80) {
    errors.push('Missing or invalid metricName (1–80 chars).');
  }
  if (typeof o.metricUnit !== 'string' || o.metricUnit.length > 24) {
    errors.push('Invalid metricUnit (must be a string <= 24 chars).');
  }
  if (!o.metricExpr || typeof o.metricExpr !== 'string' || o.metricExpr.length > MAX_EXPR_LEN) {
    errors.push('Missing or invalid metricExpr formula.');
  }
  if (typeof o.goal !== 'string' || o.goal.length > 300) {
    errors.push('Invalid goal (must be a string <= 300 chars).');
  }
  if (!Array.isArray(o.sliders) || o.sliders.length === 0 || o.sliders.length > 4) {
    errors.push('Sliders must be an array of 1 to 4 entries.');
  }
  if (!Array.isArray(o.rules) || o.rules.length === 0 || o.rules.length > 12) {
    errors.push('Rules must contain 1 to 12 pass/fail threshold rules.');
  }
  if (
    !o.defaultZone ||
    typeof o.defaultZone !== 'object' ||
    Array.isArray(o.defaultZone) ||
    !validStatuses.has(o.defaultZone.status) ||
    typeof o.defaultZone.zoneId !== 'string' ||
    !o.defaultZone.zoneId ||
    o.defaultZone.zoneId.length > 80 ||
    typeof o.defaultZone.headline !== 'string' ||
    o.defaultZone.headline.length > 160 ||
    typeof o.defaultZone.detail !== 'string' ||
    o.defaultZone.detail.length > 400
  ) {
    errors.push('Missing or invalid defaultZone.');
  }
  if (errors.length > 0) return { valid: false, errors };

  const defaultVars: Record<string, number> = {};
  for (const s of o.sliders!) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      errors.push('Each slider must be an object.');
      continue;
    }
    if (!s.id || typeof s.id !== 'string' || !/^[a-zA-Z_][a-zA-Z0-9_]{0,31}$/.test(s.id)) {
      errors.push(`Slider id "${String(s.id)}" must be alphanumeric/underscore.`);
      continue;
    }
    if (typeof s.label !== 'string' || !s.label.trim() || s.label.length > 80) {
      errors.push(`Slider "${s.id}" requires a label (1–80 chars).`);
    }
    if (!Number.isFinite(s.min) || !Number.isFinite(s.max) || s.min >= s.max) {
      errors.push(`Slider "${s.id}" requires finite min < max.`);
    }
    if (!Number.isFinite(s.step) || s.step <= 0) {
      errors.push(`Slider "${s.id}" requires finite step > 0.`);
    }
    if (!Number.isFinite(s.value)) {
      errors.push(`Slider "${s.id}" requires a finite default value.`);
    }
    if (s.unit !== undefined && (typeof s.unit !== 'string' || s.unit.length > 24)) {
      errors.push(`Slider "${s.id}" unit must be a string <= 24 chars.`);
    }
    defaultVars[s.id] = Number.isFinite(s.value) ? s.value : (s.min + s.max) / 2;
  }

  for (const r of o.rules!) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      errors.push('Each rule must be an object.');
      continue;
    }
    if (!validComparators.has(r.comparator)) {
      errors.push(`Invalid rule comparator "${String(r.comparator)}".`);
    }
    if (!Number.isFinite(r.threshold)) {
      errors.push('Rule threshold must be a finite number.');
    }
    if (!validStatuses.has(r.status)) {
      errors.push(`Invalid rule status "${String(r.status)}".`);
    }
    if (typeof r.zoneId !== 'string' || !r.zoneId || r.zoneId.length > 80) {
      errors.push('Rule requires a zoneId (1–80 chars).');
    }
    if (typeof r.headline !== 'string' || r.headline.length > 160) {
      errors.push('Rule requires a headline string (<= 160 chars).');
    }
    if (typeof r.detail !== 'string' || r.detail.length > 400) {
      errors.push('Rule requires a detail string (<= 400 chars).');
    }
  }

  if (errors.length > 0) return { valid: false, errors };

  const testEval = tryEvaluateSafeFormula(o.metricExpr!, defaultVars);
  if (!testEval.ok) errors.push(`Formula error: ${testEval.error}`);

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, spec: o as CustomLabSpecV1 };
}

function ruleMatches(val: number, r: CustomLabRule): boolean {
  switch (r.comparator) {
    case '<':
      return val < r.threshold;
    case '<=':
      return val <= r.threshold;
    case '>':
      return val > r.threshold;
    case '>=':
      return val >= r.threshold;
  }
}

export function evaluateCustomLab(
  spec: CustomLabSpecV1,
  values: Record<string, number>,
): { metricValue: number; zone: CustomLabZone; clampedValues: Record<string, number> } {
  const clampedValues: Record<string, number> = {};
  for (const s of spec.sliders) {
    const raw = values[s.id] ?? s.value;
    clampedValues[s.id] = Math.max(s.min, Math.min(s.max, Number.isFinite(raw) ? raw : s.value));
  }
  const metricValue = evaluateSafeFormula(spec.metricExpr, clampedValues);
  const matched = spec.rules.find((r) => ruleMatches(metricValue, r));
  const zone: CustomLabZone = matched
    ? { status: matched.status, zoneId: matched.zoneId, headline: matched.headline, detail: matched.detail }
    : spec.defaultZone;
  return { metricValue, zone, clampedValues };
}

function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderCustomLabCurveSvg(
  spec: CustomLabSpecV1,
  values: Record<string, number>,
  sweepSliderId: string,
): string {
  const slider = spec.sliders.find((s) => s.id === sweepSliderId) ?? spec.sliders[0];
  const w = 720;
  const h = 300;
  const padL = 62;
  const padR = 26;
  const padT = 36;
  const padB = 46;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const samples = 60;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= samples; i++) {
    const x = slider.min + ((slider.max - slider.min) * i) / samples;
    const vars = { ...values, [slider.id]: x };
    const ev = tryEvaluateSafeFormula(spec.metricExpr, vars);
    if (ev.ok) pts.push({ x, y: ev.value });
  }

  const curEval = evaluateCustomLab(spec, values);
  const curX = curEval.clampedValues[slider.id];
  const curY = curEval.metricValue;

  const allYs = [...pts.map((p) => p.y), curY, ...spec.rules.map((r) => r.threshold)];
  let yMin = Math.min(...allYs);
  let yMax = Math.max(...allYs);
  if (Math.abs(yMax - yMin) < 1e-9) {
    yMin -= 1;
    yMax += 1;
  }
  const yPad = (yMax - yMin) * 0.1;
  yMin -= yPad;
  yMax += yPad;

  const mapX = (x: number) => padL + ((x - slider.min) / (slider.max - slider.min)) * pw;
  const mapY = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * ph;

  const pathD = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
    .join(' ');

  const thresholdsMarkup = spec.rules
    .map((r) => {
      const ty = mapY(r.threshold);
      const col = r.status === 'pass' ? '#059669' : '#dc2626';
      return `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="${col}" stroke-dasharray="5 4" stroke-width="1.4" opacity="0.85" />
      <text x="${w - padR - 4}" y="${(ty - 4).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" fill="${col}">${escXml(r.status.toUpperCase())} ${escXml(r.comparator)} ${r.threshold}</text>`;
    })
    .join('');

  const dotColor = curEval.zone.status === 'pass' ? '#059669' : '#dc2626';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Custom lab response curve">
  <rect width="${w}" height="${h}" rx="12" fill="#fffdf8" stroke="#cbd5e1" stroke-width="1.5" />
  <text x="${padL}" y="22" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="#0f202e">${escXml(spec.metricName)} vs. ${escXml(slider.label)}</text>
  <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="#94a3b8" stroke-width="1.2" />
  <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="#94a3b8" stroke-width="1.2" />
  ${thresholdsMarkup}
  <path d="${pathD}" fill="none" stroke="#0e7490" stroke-width="2.6" stroke-linejoin="round" />
  <circle cx="${mapX(curX).toFixed(1)}" cy="${mapY(curY).toFixed(1)}" r="6" fill="${dotColor}" stroke="#fff" stroke-width="2" />
  <text x="${padL - 8}" y="${padT + 8}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#475569">${yMax.toFixed(1)}</text>
  <text x="${padL - 8}" y="${h - padB}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#475569">${yMin.toFixed(1)}</text>
  <text x="${padL}" y="${h - 16}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#475569">${slider.min}${escXml(slider.unit ?? '')}</text>
  <text x="${w - padR}" y="${h - 16}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#475569">${slider.max}${escXml(slider.unit ?? '')}</text>
  <text x="${padL + pw / 2}" y="${h - 16}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600" fill="#0f202e">${escXml(slider.label)}</text>
</svg>`;
}

export function encodeCustomLabToken(spec: CustomLabSpecV1): string {
  return `c1.${toBase64Url(JSON.stringify(spec))}`;
}

export function decodeCustomLabToken(token: string): CustomLabSpecV1 | null {
  try {
    const trimmed = token.trim();
    if (!trimmed.startsWith('c1.')) return null;
    const parsed = JSON.parse(fromBase64Url(trimmed.slice(3)));
    const check = validateCustomLabSpec(parsed);
    return check.valid ? check.spec : null;
  } catch {
    return null;
  }
}

export function generateChapterEpisodeTs(spec: CustomLabSpecV1): string {
  const slidersTs = spec.sliders
    .map(
      (s) => `      {
        id: ${JSON.stringify(s.id)},
        label: ${JSON.stringify(s.label)},
        min: ${s.min},
        max: ${s.max},
        step: ${s.step},
        value: ${s.value},${s.unit ? `\n        unit: ${JSON.stringify(s.unit)},` : ''}
        onChange: (v) => { /* Update your 3D stage with v */ },
      },`,
    )
    .join('\n');

  const rulesTs = spec.rules
    .map(
      (r) =>
        `        if (metric ${r.comparator} ${r.threshold}) return { status: '${r.status}', zoneId: ${JSON.stringify(r.zoneId)}, headline: ${JSON.stringify(r.headline)}, detail: ${JSON.stringify(r.detail)} };`,
    )
    .join('\n');

  return `import type { ExperimentSpec } from '../../types';
import { evaluateSafeFormula } from '../../../core/authorKit';

// Generated by Visual STEM Atlas Custom Lab Authoring Kit
export function build${spec.id
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')}Experiment(): ExperimentSpec {
  return {
    title: ${JSON.stringify(spec.title)},
    instruction: ${JSON.stringify(spec.goal)},
    requireFailureExploration: true,
    sliders: [
${slidersTs}
    ],
    evaluate: (values) => {
      const metric = evaluateSafeFormula(${JSON.stringify(spec.metricExpr)}, values);
${rulesTs}
      return {
        status: '${spec.defaultZone.status}',
        zoneId: ${JSON.stringify(spec.defaultZone.zoneId)},
        headline: ${JSON.stringify(spec.defaultZone.headline)},
        detail: ${JSON.stringify(spec.defaultZone.detail)},
      };
    },
  };
}
`;
}

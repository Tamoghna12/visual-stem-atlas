import { describe, expect, it } from 'vitest';
import { decodeAssignment, encodeAssignment } from '../core/assignment';
import { AUTHOR_STARTER_TEMPLATES, decodeCustomLabToken, encodeCustomLabToken } from '../core/authorKit';
import { decodePassportToken, encodePassportToken } from '../core/passport';
import {
  createDiagnosticSession,
  decodeDiagnosticReportToken,
  encodeDiagnosticReportToken,
  recordDiagnosticAnswer,
  selectNextDiagnosticItem,
} from '../diagnostic/diagnosticEngine';

function b64url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Stateless URL Token Adversarial & Fuzz Suite (v1.*, p1.*, d1.*, c1.*)', () => {
  const validAssign = encodeAssignment({
    v: 1,
    id: 'LAB-FUZZ',
    title: 'Fuzz Test',
    chapterId: 'ml-leakage-overfitting',
    episodes: [1, 2],
    variantSeed: 'S1',
  });
  const validPassport = encodePassportToken(
    {
      version: 2,
      completedEpisodes: { 'pcr-amplification/denaturation': true },
      debugAiSolved: { 'ai-haber-heat': true },
      episodeRecords: {},
      quizScores: {},
      dailySparks: { '2026-12-26': { attempts: 1, solvedAt: '2026-12-26T00:00:00.000Z' } },
    },
    'Ada',
  );
  const diagSession = createDiagnosticSession('full-stem');
  const diagItem = selectNextDiagnosticItem(diagSession)!;
  const { nextState: diagAnswered } = recordDiagnosticAnswer(diagSession, diagItem.id, diagItem.answerKey, 'high');
  const validDiag = encodeDiagnosticReportToken(diagAnswered);
  const validCustom = encodeCustomLabToken(AUTHOR_STARTER_TEMPLATES[0]);

  const decoders = [
    { name: 'v1 assignment', prefix: 'v1.', valid: validAssign, decode: decodeAssignment },
    { name: 'p1 passport', prefix: 'p1.', valid: validPassport, decode: decodePassportToken },
    { name: 'd1 diagnostic', prefix: 'd1.', valid: validDiag, decode: decodeDiagnosticReportToken },
    { name: 'c1 custom lab', prefix: 'c1.', valid: validCustom, decode: decodeCustomLabToken },
  ] as const;

  it('rejects shared malformed, truncated, oversized, and prototype-pollution payloads without throwing', () => {
    const oversized = 'a'.repeat(128 * 1024);
    const protoJson = '{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}';

    for (const d of decoders) {
      const corpus = [
        '',
        '   ',
        'v2.abc',
        'x1.abc',
        `${d.prefix}!!!@@@###`,
        d.valid.slice(0, Math.floor(d.valid.length * 0.25)),
        d.valid.slice(0, Math.floor(d.valid.length * 0.5)),
        d.valid.slice(0, Math.floor(d.valid.length * 0.75)),
        d.valid.slice(0, d.valid.length - 1),
        `${d.prefix}${b64url('')}`,
        `${d.prefix}${b64url('{bad')}`,
        `${d.prefix}${b64url('null')}`,
        `${d.prefix}${b64url('[]')}`,
        `${d.prefix}${b64url('123')}`,
        `${d.prefix}${b64url('true')}`,
        `${d.prefix}${b64url('{"v":999}')}`,
        `${d.prefix}${b64url('{"v":0}')}`,
        `${d.prefix}${b64url(protoJson)}`,
        `${d.prefix}${b64url(oversized)}`,
      ];

      for (const bad of corpus) {
        let threw = false;
        let out: unknown = undefined;
        try {
          out = d.decode(bad);
        } catch {
          threw = true;
        }
        expect(threw, `${d.name} threw on payload prefix=${bad.slice(0, 24)}`).toBe(false);
        expect(out === null || typeof out === 'object').toBe(true);
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      }
    }
  });

  it('enforces codec-specific bounds and rejects adversarial v1.*, p1.*, d1.*, and c1.* payloads', () => {
    // v1 assignment (compact wire keys: v, id, t, c, e, s)
    expect(
      decodeAssignment(`v1.${b64url(JSON.stringify({ v: 1, id: '1', t: 'T', c: 'nope', e: [1] }))}`),
    ).toBeNull();
    expect(
      decodeAssignment(`v1.${b64url(JSON.stringify({ v: 1, id: '1', t: 'T', c: 'bio-ai-frontiers', e: [1] }))}`),
    ).toBeNull();
    expect(
      decodeAssignment(`v1.${b64url(JSON.stringify({ v: 1, id: '1', t: 'T', c: 'pcr-amplification', e: [0, 99, 1.5] }))}`),
    ).toBeNull();
    const cappedAssign = decodeAssignment(
      `v1.${b64url(
        JSON.stringify({
          v: 1,
          id: 'I'.repeat(80),
          t: `<script>${'T'.repeat(120)}`,
          c: 'pcr-amplification',
          e: [1],
          s: 'S'.repeat(60),
        }),
      )}`,
    );
    expect(cappedAssign?.id.length).toBeLessThanOrEqual(24);
    expect(cappedAssign?.title.length).toBeLessThanOrEqual(64);
    expect(cappedAssign?.variantSeed!.length).toBeLessThanOrEqual(16);

    // p1 passport (legacy v1 array payload & compact v2 bitmask adversarial payloads)
    const dirtyPassport = decodePassportToken(
      `p1.${b64url(
        JSON.stringify({
          v: 1,
          name: 'N'.repeat(150),
          completed: [123, 'noslash', 'pcr-amplification/denaturation'],
          debugAi: [null, 'ai-haber-heat'],
          sparks: -50,
        }),
      )}`,
    );
    expect(dirtyPassport?.name?.length).toBeLessThanOrEqual(64);
    expect(dirtyPassport?.completed).toEqual(['pcr-amplification/denaturation']);
    expect(dirtyPassport?.debugAi).toEqual(['ai-haber-heat']);
    expect(dirtyPassport?.sparks).toBe(0);

    expect(decodePassportToken(`p1.${b64url(JSON.stringify({ v: 2, c: '!!!', d: '', s: 1 }))}`)).toBeNull();
    expect(decodePassportToken(`p1.${b64url(JSON.stringify({ v: 2, c: 'A'.repeat(300), d: '', s: 1 }))}`)).toBeNull();
    const dirtyV2 = decodePassportToken(
      `p1.${b64url(
        JSON.stringify({
          v: 2,
          c: 'AQ',
          d: '',
          s: -9,
          n: 'Z'.repeat(120),
          xe: ['noslash', 42, 'ch/ep'],
        }),
      )}`,
    );
    expect(dirtyV2?.sparks).toBe(0);
    expect(dirtyV2?.name?.length).toBeLessThanOrEqual(64);
    expect(dirtyV2?.completed).toContain('ch/ep');

    // d1 diagnostic
    expect(
      decodeDiagnosticReportToken(
        `d1.${b64url(JSON.stringify({ v: 1, t: 'full-stem', a: [['unknown-item', 'A', 'x', 'bad']] }))}`,
      ),
    ).toBeNull();

    // c1 custom lab
    const makeCustom = (mutate: (o: Record<string, unknown>) => void) => {
      const o = structuredClone(AUTHOR_STARTER_TEMPLATES[0]) as unknown as Record<string, unknown>;
      mutate(o);
      return decodeCustomLabToken(`c1.${b64url(JSON.stringify(o))}`);
    };
    for (const badExpr of [
      'eval(1)',
      'Function("alert(1)")()',
      'window.alert(1)',
      'globalThis.process',
      'x.__proto__',
    ]) {
      expect(makeCustom((o) => (o.metricExpr = badExpr)), `Accepted ${badExpr}`).toBeNull();
    }
    expect(makeCustom((o) => ((o.sliders as Array<Record<string, unknown>>)[0].id = 'x"><img'))).toBeNull();
    expect(makeCustom((o) => ((o.sliders as Array<Record<string, unknown>>)[0].step = 0))).toBeNull();
    expect(makeCustom((o) => ((o.sliders as Array<Record<string, unknown>>)[0].step = -1))).toBeNull();
    expect(
      makeCustom((o) => {
        const s = (o.sliders as Array<Record<string, unknown>>)[0];
        s.min = 10;
        s.max = 5;
      }),
    ).toBeNull();
    expect(makeCustom((o) => ((o.rules as Array<Record<string, unknown>>)[0].comparator = '!='))).toBeNull();
    expect(makeCustom((o) => delete o.defaultZone)).toBeNull();
    expect(makeCustom((o) => (o.title = 'a'.repeat(161)))).toBeNull();
  });

  it('survives 200+ deterministic mutated fuzz payloads per codec without uncaught throws', () => {
    const rng = mulberry32(1337);
    const junk = ['<', '>', '"', "'", '&', '\0', '🚀', '{', '}', '.'];

    for (const d of decoders) {
      for (let i = 0; i < 200; i++) {
        let mutated = d.valid;
        const mode = i % 3;
        if (mode === 0) {
          const idx = Math.floor(rng() * mutated.length);
          const ch = junk[Math.floor(rng() * junk.length)];
          mutated = mutated.slice(0, idx) + ch + mutated.slice(idx + 1);
        } else if (mode === 1) {
          const cut = Math.floor(rng() * mutated.length);
          mutated = mutated.slice(0, cut);
        } else {
          const idx = Math.floor(rng() * mutated.length);
          const ins = junk[Math.floor(rng() * junk.length)].repeat(1 + Math.floor(rng() * 4));
          mutated = mutated.slice(0, idx) + ins + mutated.slice(idx);
        }

        expect(() => d.decode(mutated)).not.toThrow();
      }
    }
  });
});

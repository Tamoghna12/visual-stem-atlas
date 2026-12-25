import type { ProgressStateV2, ProgressTracker } from './progress';
import { CHAPTER_CATALOG, SUBJECTS } from '../registry/subjects';
import { TOTAL_EPISODES_COUNT } from '../registry/curriculumIndex';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';

export interface PortablePassportV1 {
  v: 1;
  name?: string;
  completed: string[];
  debugAi: string[];
  sparks: number;
  issuedAt: string;
}

export interface MasteryCertificateData {
  code: string;
  learnerName: string;
  completedLabs: number;
  totalLabs: number;
  disciplinesTouched: number;
  totalDisciplines: number;
  debugAiSolved: number;
  totalDebugAi: number;
  sparksSolved: number;
  issuedAt: string;
}

const CERT_SALT = 'STEM_ATLAS_CERT_V1_2026';
const BASE32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function hashToCode6(canonical: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const combined = ((h1 ^ (h2 >>> 1)) >>> 0) & 0x3fffffff;
  let out = '';
  for (let i = 5; i >= 0; i -= 1) {
    out += BASE32[(combined >>> (i * 5)) & 31];
  }
  return `CERT-${out}`;
}

function escXml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildPassportPayload(
  state: ProgressStateV2,
  learnerName?: string,
): PortablePassportV1 {
  const completed = Object.entries(state.completedEpisodes ?? {})
    .filter(([, ok]) => Boolean(ok))
    .map(([k]) => k)
    .sort();
  const debugAi = Object.entries(state.debugAiSolved ?? {})
    .filter(([, ok]) => Boolean(ok))
    .map(([k]) => k)
    .sort();
  const name = learnerName?.trim().slice(0, 64);

  return {
    v: 1,
    ...(name ? { name } : {}),
    completed,
    debugAi,
    sparks: Object.keys(state.dailySparks ?? {}).length,
    issuedAt: new Date().toISOString().slice(0, 10),
  };
}

export function encodePassportToken(state: ProgressStateV2, learnerName?: string): string {
  const payload = buildPassportPayload(state, learnerName);
  return `p1.${toBase64Url(JSON.stringify(payload))}`;
}

export function decodePassportToken(raw: string | null | undefined): PortablePassportV1 | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('p1.')) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(trimmed.slice(3))) as Partial<PortablePassportV1>;
    if (parsed.v !== 1 || !Array.isArray(parsed.completed) || !Array.isArray(parsed.debugAi)) {
      return null;
    }
    return {
      v: 1,
      ...(typeof parsed.name === 'string' && parsed.name.trim() ? { name: parsed.name.trim().slice(0, 64) } : {}),
      completed: parsed.completed.filter((x): x is string => typeof x === 'string' && x.includes('/')),
      debugAi: parsed.debugAi.filter((x): x is string => typeof x === 'string' && x.length > 0),
      sparks: typeof parsed.sparks === 'number' && Number.isFinite(parsed.sparks) ? Math.max(0, Math.floor(parsed.sparks)) : 0,
      issuedAt: typeof parsed.issuedAt === 'string' ? parsed.issuedAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

export function applyPassportToTracker(
  tracker: ProgressTracker,
  passport: PortablePassportV1,
): { addedEpisodes: number; addedDebugAi: number; addedSparks: number } {
  const completedEpisodes: Record<string, boolean> = {};
  for (const key of passport.completed) completedEpisodes[key] = true;
  const debugAiSolved: Record<string, boolean> = {};
  for (const id of passport.debugAi) debugAiSolved[id] = true;
  return tracker.mergeState({ completedEpisodes, debugAiSolved });
}

export function exportPassportJson(state: ProgressStateV2, learnerName?: string): string {
  const payload = {
    schema: 'visual-stem-atlas-passport-v1',
    ...buildPassportPayload(state, learnerName),
    fullState: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function importPassportJson(
  tracker: ProgressTracker,
  rawJson: string,
): { ok: boolean; addedEpisodes: number; addedDebugAi: number; addedSparks: number; name?: string; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as {
      v?: number;
      name?: string;
      completed?: unknown;
      debugAi?: unknown;
      fullState?: Partial<ProgressStateV2>;
    };
    if (parsed.fullState && typeof parsed.fullState === 'object') {
      const merged = tracker.mergeState(parsed.fullState);
      return { ok: true, ...merged, name: typeof parsed.name === 'string' ? parsed.name : undefined };
    }
    if (parsed.v === 1 && Array.isArray(parsed.completed)) {
      const passport: PortablePassportV1 = {
        v: 1,
        completed: parsed.completed.filter((x): x is string => typeof x === 'string'),
        debugAi: Array.isArray(parsed.debugAi) ? parsed.debugAi.filter((x): x is string => typeof x === 'string') : [],
        sparks: 0,
        issuedAt: new Date().toISOString().slice(0, 10),
      };
      const merged = applyPassportToTracker(tracker, passport);
      return { ok: true, ...merged, name: typeof parsed.name === 'string' ? parsed.name : undefined };
    }
    return { ok: false, addedEpisodes: 0, addedDebugAi: 0, addedSparks: 0, error: 'Unrecognized passport file format.' };
  } catch {
    return { ok: false, addedEpisodes: 0, addedDebugAi: 0, addedSparks: 0, error: 'File is not valid JSON.' };
  }
}

export function computeCertificateCode(data: Omit<MasteryCertificateData, 'code'>): string {
  const canonical = [
    CERT_SALT,
    data.learnerName.trim().toLowerCase(),
    data.completedLabs,
    data.disciplinesTouched,
    data.debugAiSolved,
    data.sparksSolved,
    data.issuedAt,
  ].join('|');
  return hashToCode6(canonical);
}

export function buildMasteryCertificate(
  state: ProgressStateV2,
  learnerName?: string,
  issuedAt = new Date().toISOString().slice(0, 10),
): MasteryCertificateData {
  const completedKeys = Object.entries(state.completedEpisodes ?? {})
    .filter(([, ok]) => Boolean(ok))
    .map(([k]) => k);
  const subjects = new Set<string>();
  for (const k of completedKeys) {
    const chId = k.split('/')[0];
    const ch = CHAPTER_CATALOG.find((c) => c.id === chId);
    if (ch) subjects.add(ch.subject);
  }
  const base: Omit<MasteryCertificateData, 'code'> = {
    learnerName: (learnerName?.trim() || 'Independent STEM Learner').slice(0, 64),
    completedLabs: completedKeys.length,
    totalLabs: TOTAL_EPISODES_COUNT,
    disciplinesTouched: subjects.size,
    totalDisciplines: SUBJECTS.length,
    debugAiSolved: Object.values(state.debugAiSolved ?? {}).filter(Boolean).length,
    totalDebugAi: DEBUG_AI_CASES.length,
    sparksSolved: Object.keys(state.dailySparks ?? {}).length,
    issuedAt,
  };
  return { ...base, code: computeCertificateCode(base) };
}

export function verifyMasteryCertificate(cert: MasteryCertificateData): boolean {
  const { code, ...rest } = cert;
  return computeCertificateCode(rest) === code;
}

export function renderMasteryCertificateSvg(cert: MasteryCertificateData): string {
  const pct = cert.totalLabs > 0 ? Math.round((cert.completedLabs / cert.totalLabs) * 100) : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" width="1200" height="760">
  <rect width="1200" height="760" fill="#f4f1ea"/>
  <rect x="28" y="28" width="1144" height="704" rx="22" fill="#fffdf8" stroke="#141413" stroke-width="5"/>
  <rect x="46" y="46" width="1108" height="668" rx="14" fill="none" stroke="#0e7490" stroke-width="2" stroke-dasharray="8 6"/>

  <text x="600" y="128" text-anchor="middle" font-family="ui-monospace, monospace" font-size="20" font-weight="700" letter-spacing="4" fill="#ea580c">VISUAL STEM ATLAS · VERIFIABLE MASTERY RECORD</text>
  <text x="600" y="198" text-anchor="middle" font-family="Georgia, serif" font-size="56" font-weight="700" fill="#141413">Certificate of First-Principles Practice</text>
  <text x="600" y="264" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#5a5850">This certifies that</text>
  <text x="600" y="336" text-anchor="middle" font-family="Georgia, serif" font-size="48" font-weight="700" fill="#0f202e">${escXml(cert.learnerName)}</text>
  <line x1="280" y1="360" x2="920" y2="360" stroke="#141413" stroke-width="2"/>

  <g transform="translate(120, 410)">
    <rect x="0" y="0" width="220" height="128" rx="14" fill="#f4f1ea" stroke="#141413" stroke-width="2.5"/>
    <text x="110" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#0e7490">${cert.completedLabs}/${cert.totalLabs}</text>
    <text x="110" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="#43423d">3D LABS (${pct}%)</text>
  </g>
  <g transform="translate(370, 410)">
    <rect x="0" y="0" width="220" height="128" rx="14" fill="#f4f1ea" stroke="#141413" stroke-width="2.5"/>
    <text x="110" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#14b8a6">${cert.disciplinesTouched}/${cert.totalDisciplines}</text>
    <text x="110" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="#43423d">DISCIPLINES</text>
  </g>
  <g transform="translate(620, 410)">
    <rect x="0" y="0" width="220" height="128" rx="14" fill="#f4f1ea" stroke="#141413" stroke-width="2.5"/>
    <text x="110" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#ea580c">${cert.debugAiSolved}/${cert.totalDebugAi}</text>
    <text x="110" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="#43423d">DEBUG THE AI</text>
  </g>
  <g transform="translate(870, 410)">
    <rect x="0" y="0" width="210" height="128" rx="14" fill="#f4f1ea" stroke="#141413" stroke-width="2.5"/>
    <text x="105" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#d97706">${cert.sparksSolved}</text>
    <text x="105" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="700" fill="#43423d">DAILY SPARKS</text>
  </g>

  <text x="120" y="628" font-family="ui-monospace, monospace" font-size="16" font-weight="700" fill="#43423d">ISSUED: ${escXml(cert.issuedAt)}</text>
  <text x="120" y="656" font-family="sans-serif" font-size="15" fill="#6e6c64">visual-stem-atlas.vercel.app · Zero-login client-side record</text>

  <rect x="810" y="592" width="270" height="72" rx="12" fill="#0f202e"/>
  <text x="945" y="622" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#94a3b8">VERIFICATION CHECKSUM</text>
  <text x="945" y="650" text-anchor="middle" font-family="ui-monospace, monospace" font-size="22" font-weight="700" fill="#38bdf8">${escXml(cert.code)}</text>
</svg>`;
}

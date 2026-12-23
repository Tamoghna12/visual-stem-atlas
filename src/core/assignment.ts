import { CHAPTER_CATALOG } from '../registry/subjects';

export interface AssignmentSpec {
  v: 1;
  id: string;
  title: string;
  chapterId: string;
  /** 1-based episode numbers assigned from chapterId */
  episodes: number[];
  /** Optional teacher-generated variant seed for individualized classroom sessions */
  variantSeed?: string;
}

export interface AssignmentSessionState {
  assignmentId: string;
  chapterId: string;
  completedEpisodes: number[];
  failureStatesTested: string[];
  firstTry: number;
  totalChecks: number;
  activeSeconds: number;
  startedAt: string;
}

export interface ProofCardData {
  assignmentId: string;
  title: string;
  studentName: string;
  chapterId: string;
  episodesDone: number[];
  failureStatesCount: number;
  firstTry: number;
  totalChecks: number;
  activeMinutes: number;
  variantSeed?: string;
  explainBack?: string;
  checksum: string;
}

const APP_SALT = 'STEM3D_V1_FORMATIVE_SALT_2026';
const BASE32_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Omits 0,1,O,I for clean reading
const SESSION_KEY_PREFIX = 'stem3d_assign_session_v1_';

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
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Deterministic 30-bit dual FNV-1a digest encoded as 6 readable Base32 chars */
function hashToBase32Six(canonical: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i++) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const combined = ((h1 ^ (h2 >>> 1)) >>> 0) & 0x3fffffff; // 30 bits = 6 × 5-bit Base32 chars
  let out = '';
  for (let i = 5; i >= 0; i--) {
    const idx = (combined >>> (i * 5)) & 31;
    out += BASE32_ALPHABET[idx];
  }
  return out;
}

export function generateAssignmentId(chapterId: string, episodes: number[]): string {
  const raw = `${chapterId}|${episodes.join(',')}|${Date.now().toString(36)}`;
  return `LAB-${hashToBase32Six(raw).slice(0, 4)}`;
}

export function encodeAssignment(spec: AssignmentSpec): string {
  const compact: { v: 1; id: string; t: string; c: string; e: number[]; s?: string } = {
    v: 1,
    id: spec.id.trim().slice(0, 24) || 'LAB-01',
    t: spec.title.trim().slice(0, 64) || 'Assigned Lab',
    c: spec.chapterId,
    e: [...new Set(spec.episodes.filter((n) => Number.isInteger(n) && n >= 1))].sort((a, b) => a - b),
  };
  if (spec.variantSeed?.trim()) {
    compact.s = spec.variantSeed.trim().slice(0, 16);
  }
  return `v1.${toBase64Url(JSON.stringify(compact))}`;
}

export function decodeAssignment(raw: string): AssignmentSpec | null {
  try {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('v1.')) return null;
    const json = fromBase64Url(trimmed.slice(3));
    const parsed = JSON.parse(json) as { v?: number; id?: string; t?: string; c?: string; e?: number[]; s?: string };
    if (parsed.v !== 1 || typeof parsed.c !== 'string' || !Array.isArray(parsed.e)) return null;

    const ch = CHAPTER_CATALOG.find((c) => c.id === parsed.c && c.status === 'live');
    if (!ch) return null;

    const validEps = [...new Set(parsed.e.filter((n) => Number.isInteger(n) && n >= 1 && n <= ch.episodeCount))].sort(
      (a, b) => a - b,
    );
    if (validEps.length === 0) return null;

    const spec: AssignmentSpec = {
      v: 1,
      id: String(parsed.id || 'LAB-01').slice(0, 24),
      title: String(parsed.t || ch.title).slice(0, 64),
      chapterId: ch.id,
      episodes: validEps,
    };
    if (typeof parsed.s === 'string' && parsed.s.trim()) {
      spec.variantSeed = parsed.s.trim().slice(0, 16);
    }
    return spec;
  } catch {
    return null;
  }
}

export function computeProofChecksum(card: Omit<ProofCardData, 'checksum'>): string {
  const cleanName = card.studentName.trim().toLowerCase().replace(/\s+/g, ' ');
  const eps = [...new Set(card.episodesDone)].sort((a, b) => a - b).join(',');
  const parts = [
    'v1',
    card.assignmentId.trim().toUpperCase(),
    cleanName,
    card.chapterId.trim(),
    eps,
    String(Math.max(0, Math.round(card.failureStatesCount))),
    `${Math.max(0, Math.round(card.firstTry))}/${Math.max(0, Math.round(card.totalChecks))}`,
    String(Math.max(1, Math.round(card.activeMinutes))),
  ];
  if (card.variantSeed?.trim()) {
    parts.push(`seed:${card.variantSeed.trim().toUpperCase()}`);
  }
  if (card.explainBack?.trim()) {
    parts.push(`exp:${card.explainBack.trim().toLowerCase().replace(/\s+/g, ' ')}`);
  }
  parts.push(APP_SALT);
  return `STEM-${hashToBase32Six(parts.join('|'))}`;
}

export function buildProofCard(
  spec: AssignmentSpec,
  session: AssignmentSessionState,
  studentName: string,
  explainBack?: string,
): ProofCardData {
  const cleanStudent = studentName.trim().slice(0, 48) || 'Student';
  const cleanExplain = explainBack ? explainBack.replace(/[\r\n]+/g, ' ').trim().slice(0, 220) : undefined;
  const base: Omit<ProofCardData, 'checksum'> = {
    assignmentId: spec.id,
    title: spec.title,
    studentName: cleanStudent,
    chapterId: spec.chapterId,
    episodesDone: [...new Set(session.completedEpisodes)].sort((a, b) => a - b),
    failureStatesCount: session.failureStatesTested.length,
    firstTry: session.firstTry,
    totalChecks: session.totalChecks,
    activeMinutes: Math.max(1, Math.round(session.activeSeconds / 60)),
    ...(spec.variantSeed ? { variantSeed: spec.variantSeed } : {}),
    ...(cleanExplain ? { explainBack: cleanExplain } : {}),
  };
  return {
    ...base,
    checksum: computeProofChecksum(base),
  };
}

export function formatProofCardText(card: ProofCardData): string {
  const lines = [
    '=== stem·3d Completion Proof Card ===',
    `Assignment: ${card.title} (${card.assignmentId})`,
    `Student: ${card.studentName}`,
    `Chapter: ${card.chapterId}`,
    `Episodes: ${card.episodesDone.join(',')}`,
    `Failure States Tested: ${card.failureStatesCount}`,
    `Transfer Score: ${card.firstTry}/${card.totalChecks}`,
    `Active Time: ${card.activeMinutes} min`,
  ];
  if (card.variantSeed) lines.push(`Variant Seed: ${card.variantSeed}`);
  if (card.explainBack) lines.push(`Explain-Back: ${card.explainBack}`);
  lines.push(`Code: ${card.checksum}`);
  return lines.join('\n');
}

export function verifyProofCardText(rawText: string): {
  valid: boolean;
  parsed?: ProofCardData;
  reason?: string;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const pick = (prefix: string): string | null => {
    const line = lines.find((l) => l.toLowerCase().startsWith(prefix.toLowerCase()));
    return line ? line.slice(prefix.length).trim() : null;
  };

  const assignLine = pick('Assignment:');
  const studentName = pick('Student:');
  const chapterId = pick('Chapter:');
  const epsRaw = pick('Episodes:');
  const failRaw = pick('Failure States Tested:');
  const scoreRaw = pick('Transfer Score:');
  const timeRaw = pick('Active Time:');
  const variantSeed = pick('Variant Seed:') ?? undefined;
  const explainBack = pick('Explain-Back:') ?? undefined;
  const code = pick('Code:');

  if (!assignLine || !studentName || !chapterId || !epsRaw || !failRaw || !scoreRaw || !timeRaw || !code) {
    return { valid: false, reason: 'Missing one or more required Proof Card lines.' };
  }

  const idMatch = assignLine.match(/\(([^)]+)\)\s*$/);
  const assignmentId = idMatch ? idMatch[1].trim() : '';
  const title = idMatch ? assignLine.slice(0, idMatch.index).trim() : assignLine;
  const episodesDone = epsRaw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1);
  const failureStatesCount = Number(failRaw);
  const scoreMatch = scoreRaw.match(/^(\d+)\s*\/\s*(\d+)$/);
  const timeMatch = timeRaw.match(/^(\d+)/);

  if (!assignmentId || episodesDone.length === 0 || !Number.isFinite(failureStatesCount) || !scoreMatch || !timeMatch) {
    return { valid: false, reason: 'Could not parse numeric fields in Proof Card.' };
  }

  const parsed: ProofCardData = {
    assignmentId,
    title,
    studentName,
    chapterId,
    episodesDone,
    failureStatesCount,
    firstTry: Number(scoreMatch[1]),
    totalChecks: Number(scoreMatch[2]),
    activeMinutes: Number(timeMatch[1]),
    ...(variantSeed ? { variantSeed } : {}),
    ...(explainBack ? { explainBack } : {}),
    checksum: code.toUpperCase(),
  };

  const expected = computeProofChecksum(parsed);
  if (expected !== parsed.checksum) {
    return {
      valid: false,
      parsed,
      reason: `Checksum mismatch (expected ${expected}, found ${parsed.checksum}). One or more fields were edited.`,
    };
  }
  return { valid: true, parsed };
}

/** Single-session classroom tracker (memory + sessionStorage mirror; never requires localStorage) */
export class AssignmentSession {
  public state: AssignmentSessionState;

  constructor(public readonly spec: AssignmentSpec) {
    this.state = this.loadFromSession() ?? {
      assignmentId: spec.id,
      chapterId: spec.chapterId,
      completedEpisodes: [],
      failureStatesTested: [],
      firstTry: 0,
      totalChecks: 0,
      activeSeconds: 0,
      startedAt: new Date().toISOString(),
    };
  }

  private storageKey(): string {
    return `${SESSION_KEY_PREFIX}${this.spec.id}_${this.spec.chapterId}`;
  }

  private loadFromSession(): AssignmentSessionState | null {
    try {
      if (typeof sessionStorage === 'undefined') return null;
      const raw = sessionStorage.getItem(this.storageKey());
      if (!raw) return null;
      return JSON.parse(raw) as AssignmentSessionState;
    } catch {
      return null;
    }
  }

  private persist(): void {
    try {
      if (typeof sessionStorage === 'undefined') return;
      sessionStorage.setItem(this.storageKey(), JSON.stringify(this.state));
    } catch {
      // Ignore restricted sessionStorage environments
    }
  }

  public addActiveTime(dtSeconds: number): void {
    if (dtSeconds <= 0 || dtSeconds > 5) return;
    this.state.activeSeconds += dtSeconds;
  }

  public recordFailureState(zoneId: string): void {
    if (!this.state.failureStatesTested.includes(zoneId)) {
      this.state.failureStatesTested.push(zoneId);
      this.persist();
    }
  }

  public recordCheck(firstTry: boolean): void {
    this.state.totalChecks += 1;
    if (firstTry) this.state.firstTry += 1;
    this.persist();
  }

  public markEpisodeDone(epNumber: number): void {
    if (!this.state.completedEpisodes.includes(epNumber)) {
      this.state.completedEpisodes.push(epNumber);
      this.state.completedEpisodes.sort((a, b) => a - b);
      this.persist();
    }
  }

  public isEpisodeDone(epNumber: number): boolean {
    return this.state.completedEpisodes.includes(epNumber);
  }

  public isAllComplete(): boolean {
    return this.spec.episodes.every((ep) => this.state.completedEpisodes.includes(ep));
  }
}

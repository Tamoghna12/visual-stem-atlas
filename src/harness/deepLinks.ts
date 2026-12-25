/**
 * Compact URL parameter codec for parameterized 3D lab deep-links and AI handoff goals.
 * Supports `k:v,k2:v2` (primary compact format) and JSON `{"k":0}` fallback.
 */
export function parseLabParams(raw: string | null | undefined): Record<string, number> | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const out: Record<string, number> = {};

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed)) {
          const key = k.trim();
          const num = typeof v === 'number' ? v : Number(v);
          if (key && Number.isFinite(num)) out[key] = num;
        }
      }
    } catch {
      return undefined;
    }
  } else {
    for (const pair of trimmed.split(',')) {
      const colonIdx = pair.indexOf(':');
      if (colonIdx <= 0) continue;
      const key = pair.slice(0, colonIdx).trim();
      const valStr = pair.slice(colonIdx + 1).trim();
      if (!key || !valStr) continue;
      const num = Number(valStr);
      if (Number.isFinite(num)) out[key] = num;
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export function serializeLabParams(params: Record<string, number> | undefined): string | undefined {
  if (!params) return undefined;
  const entries = Object.entries(params)
    .filter(([k, v]) => k.trim().length > 0 && Number.isFinite(v))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k.trim()}:${Number(v.toFixed(4))}`);
  return entries.length > 0 ? entries.join(',') : undefined;
}

/**
 * Sanitizes an optional AI-handoff goal/prompt string carried via `&goal=`.
 * Strips angle brackets, collapses whitespace, and caps length at 180 chars.
 */
export function sanitizeGoalText(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return undefined;
  return cleaned.length > 180 ? `${cleaned.slice(0, 177).trimEnd()}...` : cleaned;
}

function cleanOrigin(origin: string): string {
  return (origin || 'https://visual-stem-atlas.vercel.app').replace(/\/+$/, '');
}

export function buildSandboxDeepLink(
  origin: string,
  chapterId: string,
  episodeId?: string,
  params?: Record<string, number>,
  goal?: string,
): string {
  const qs = new URLSearchParams();
  qs.set('sandbox', '1');
  qs.set('model', chapterId);
  if (episodeId) qs.set('ep', episodeId);
  const serialized = serializeLabParams(params);
  if (serialized) qs.set('params', serialized);
  const cleanGoal = sanitizeGoalText(goal);
  if (cleanGoal) qs.set('goal', cleanGoal);
  return `${cleanOrigin(origin)}/?${qs.toString()}`;
}

export function buildEmbedDeepLink(
  origin: string,
  chapterId: string,
  episodeId?: string,
  params?: Record<string, number>,
  goal?: string,
): string {
  const qs = new URLSearchParams();
  qs.set('embed', '1');
  qs.set('model', chapterId);
  if (episodeId) qs.set('ep', episodeId);
  const serialized = serializeLabParams(params);
  if (serialized) qs.set('params', serialized);
  const cleanGoal = sanitizeGoalText(goal);
  if (cleanGoal) qs.set('goal', cleanGoal);
  return `${cleanOrigin(origin)}/?${qs.toString()}`;
}

export function buildGuidedDeepLink(
  origin: string,
  chapterId: string,
  episodeNumber?: number,
): string {
  const qs = new URLSearchParams();
  qs.set('model', chapterId);
  if (typeof episodeNumber === 'number' && episodeNumber >= 1) {
    qs.set('ep', String(Math.floor(episodeNumber)));
  }
  return `${cleanOrigin(origin)}/?${qs.toString()}`;
}

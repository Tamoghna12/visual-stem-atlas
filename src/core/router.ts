import { CHAPTER_GUIDES } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG } from '../registry/subjects';
import { parseLabParams, sanitizeGoalText, serializeLabParams } from '../harness/deepLinks';
import { decodeAssignment, encodeAssignment, type AssignmentSpec } from './assignment';

export type ReferenceViewName = 'subjects' | 'episodes' | 'learn' | 'glossary' | 'teach' | 'about' | 'tools' | 'diagnostic';

export type AppRoute =
  | { mode: 'embed'; chapterId: string; episodeIndex?: number; params?: Record<string, number>; goal?: string }
  | { mode: 'sandbox'; chapterId: string; episodeIndex?: number; freePlay?: boolean; params?: Record<string, number>; goal?: string }
  | { mode: 'assign'; assignment: AssignmentSpec; rawToken: string; episodeIndex: number }
  | { mode: 'episode'; chapterId: string; episodeIndex: number; eq?: boolean; labels?: boolean }
  | { mode: 'spark' }
  | { mode: 'debug-ai' }
  | { mode: 'reference'; view: ReferenceViewName }
  | { mode: 'home'; notice?: string }
  | { mode: 'atlas'; view: '3d' | '2d'; focusChapterId?: string; notice?: string };

const REFERENCE_VIEWS = new Set<ReferenceViewName>([
  'subjects',
  'episodes',
  'learn',
  'glossary',
  'teach',
  'about',
  'tools',
  'diagnostic',
]);

function isValidChapterId(id: string | null | undefined): id is string {
  return Boolean(id && CHAPTER_CATALOG.some((c) => c.id === id && c.status === 'live'));
}

function resolveEpisodeIndex(chapterId: string, token: string | null | undefined): number {
  if (!token) return 0;
  const trimmed = token.trim().toLowerCase();
  const guide = CHAPTER_GUIDES[chapterId];
  if (guide) {
    const byId = guide.episodes.findIndex((e) => e.episodeId.toLowerCase() === trimmed);
    if (byId >= 0) return byId;
  }
  const asNum = Number(trimmed);
  if (Number.isFinite(asNum) && asNum >= 1) {
    const maxIdx = guide ? Math.max(0, guide.episodes.length - 1) : 99;
    return Math.max(0, Math.min(maxIdx, Math.floor(asNum) - 1));
  }
  return 0;
}

/**
 * Single canonical URL parser enforcing strict precedence:
 * ?embed=1 > ?sandbox=1 > ?assign=v1.<payload> > ?model=<id>&ep=<n> / #/chapter/<id>/ep/<n> / /chapters/<id>/<ep>
 * > #/spark or /spark > #/debug-ai or /debug-ai > reference views > / or #/home (Editorial Study Portal),
 * while #/map, /map, and ?view=2d route to AtlasRoute.
 */
export function parseRoute(urlStr: string): AppRoute {
  let url: URL;
  try {
    url = new URL(urlStr, 'http://localhost/');
  } catch {
    return { mode: 'atlas', view: '3d' };
  }

  const sp = url.searchParams;
  const rawHash = url.hash.replace(/^#\/?/, '');
  const hashParts = rawHash.split('/').filter(Boolean);
  const pathParts = url.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);

  // 1. Clean iframe embed mode
  if (sp.get('embed') === '1') {
    const model = sp.get('model');
    const chapterId = isValidChapterId(model) ? model : 'central-dogma';
    const epIdx = sp.has('ep') ? resolveEpisodeIndex(chapterId, sp.get('ep')) : undefined;
    const params = parseLabParams(sp.get('params'));
    const goal = sanitizeGoalText(sp.get('goal') ?? sp.get('prompt'));
    return {
      mode: 'embed',
      chapterId,
      ...(typeof epIdx === 'number' ? { episodeIndex: epIdx } : {}),
      ...(params ? { params } : {}),
      ...(goal ? { goal } : {}),
    };
  }

  // 1b. Direct 3D Formula Sandbox (homework sanity-check & parameterized agent deep-link mode)
  if (sp.get('sandbox') === '1') {
    const model = sp.get('model');
    const chapterId = isValidChapterId(model) ? model : 'central-dogma';
    const freePlay = sp.get('ep') === 'free';
    const epIdx = !freePlay && sp.has('ep') ? resolveEpisodeIndex(chapterId, sp.get('ep')) : undefined;
    const params = parseLabParams(sp.get('params'));
    const goal = sanitizeGoalText(sp.get('goal') ?? sp.get('prompt'));
    return {
      mode: 'sandbox',
      chapterId,
      ...(typeof epIdx === 'number' ? { episodeIndex: epIdx } : {}),
      ...(freePlay ? { freePlay } : {}),
      ...(params ? { params } : {}),
      ...(goal ? { goal } : {}),
    };
  }

  // 2. Stateless Classroom Focus Mode (?assign=v1.<payload>)
  const assignRaw = sp.get('assign');
  if (assignRaw) {
    const decoded = decodeAssignment(assignRaw);
    if (decoded) {
      const epParam = Number(sp.get('ep') ?? '1');
      const epIdx = Number.isFinite(epParam) ? Math.max(0, Math.min(decoded.episodes.length - 1, epParam - 1)) : 0;
      return { mode: 'assign', assignment: decoded, rawToken: assignRaw, episodeIndex: epIdx };
    }
    return {
      mode: 'home',
      notice: 'Assignment link could not be decoded. Showing the Study Portal instead.',
    };
  }

  // 3. Direct episode deep links (?model=..., #/chapter/:id/ep/:slug, or /chapters/:id/:slug)
  const modelParam = sp.get('model');
  if (isValidChapterId(modelParam)) {
    const epIdx = resolveEpisodeIndex(modelParam, sp.get('ep'));
    const eq = sp.has('eq') ? sp.get('eq') !== '0' : undefined;
    const labels = sp.has('labels') ? sp.get('labels') !== '0' : undefined;
    return { mode: 'episode', chapterId: modelParam, episodeIndex: epIdx, eq, labels };
  }

  if (hashParts[0]?.toLowerCase() === 'chapter' && isValidChapterId(hashParts[1])) {
    const epToken = hashParts[2]?.toLowerCase() === 'ep' ? hashParts[3] : hashParts[2];
    const epIdx = resolveEpisodeIndex(hashParts[1], epToken);
    return { mode: 'episode', chapterId: hashParts[1], episodeIndex: epIdx };
  }

  if (hashParts[0]?.toLowerCase() === 'sandbox' && isValidChapterId(hashParts[1])) {
    const freePlay = sp.get('ep') === 'free';
    const epIdx = !freePlay && sp.has('ep') ? resolveEpisodeIndex(hashParts[1], sp.get('ep')) : undefined;
    const params = parseLabParams(sp.get('params'));
    const goal = sanitizeGoalText(sp.get('goal') ?? sp.get('prompt'));
    return {
      mode: 'sandbox',
      chapterId: hashParts[1],
      ...(typeof epIdx === 'number' ? { episodeIndex: epIdx } : {}),
      ...(freePlay ? { freePlay } : {}),
      ...(params ? { params } : {}),
      ...(goal ? { goal } : {}),
    };
  }

  // 4. Hash-based Spark, Debug-AI & Reference views
  if (hashParts[0]?.toLowerCase() === 'spark') {
    return { mode: 'spark' };
  }
  const debugHash = hashParts[0]?.toLowerCase().split('?')[0];
  if (debugHash === 'debug-ai') {
    return { mode: 'debug-ai' };
  }

  const firstHashRaw = hashParts[0]?.toLowerCase().split('?')[0] as ReferenceViewName | undefined;
  if (firstHashRaw && REFERENCE_VIEWS.has(firstHashRaw)) {
    return { mode: 'reference', view: firstHashRaw };
  }

  // 5. Clean canonical static paths (/chapters/:id/:ep?, /spark, /glossary, /learn, /teach, /subjects, /about)
  if (hashParts.length === 0 && pathParts.length > 0) {
    const p0 = pathParts[0].toLowerCase();
    if ((p0 === 'chapters' || p0 === 'chapter') && isValidChapterId(pathParts[1])) {
      const epIdx = resolveEpisodeIndex(pathParts[1], pathParts[2]);
      return { mode: 'episode', chapterId: pathParts[1], episodeIndex: epIdx };
    }
    if (p0 === 'spark') {
      return { mode: 'spark' };
    }
    if (p0 === 'debug-ai') {
      return { mode: 'debug-ai' };
    }
    if (p0 === 'privacy' || p0 === 'contact') {
      return { mode: 'reference', view: 'about' };
    }
    if (p0 === 'docs') {
      return { mode: 'reference', view: 'teach' };
    }
    if (REFERENCE_VIEWS.has(p0 as ReferenceViewName)) {
      return { mode: 'reference', view: p0 as ReferenceViewName };
    }
  }

  // 6. Explicit 3D/2D Knowledge Map route (#/map, /map, ?view=2d, ?focus=...)
  const focus = sp.get('focus') ?? (hashParts[0]?.toLowerCase() === 'map' ? hashParts[1] : undefined);
  if (
    hashParts[0]?.toLowerCase() === 'map' ||
    pathParts[0]?.toLowerCase() === 'map' ||
    sp.get('view') === '2d' ||
    sp.get('view') === '3d' ||
    isValidChapterId(focus)
  ) {
    return {
      mode: 'atlas',
      view: sp.get('view') === '2d' ? '2d' : '3d',
      focusChapterId: isValidChapterId(focus) ? focus : undefined,
    };
  }

  // 7. Default landing: Clean editorial Study Platform homepage (/, #/home)
  return { mode: 'home' };
}

function normalizeRootBase(pathname = '/'): string {
  const clean = pathname || '/';
  const parts = clean.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const first = parts[0]?.toLowerCase();
  if (
    first === 'chapters' ||
    first === 'chapter' ||
    first === 'spark' ||
    first === 'debug-ai' ||
    first === 'docs' ||
    first === 'privacy' ||
    first === 'contact' ||
    first === 'map' ||
    (first && REFERENCE_VIEWS.has(first as ReferenceViewName))
  ) {
    return '/';
  }
  return clean;
}

/** Serialize an AppRoute into a clean path + query + hash URL relative to origin/pathname */
export function serializeRoute(route: AppRoute, pathname = '/'): string {
  const base = normalizeRootBase(pathname);
  switch (route.mode) {
    case 'embed': {
      const qs = new URLSearchParams();
      qs.set('embed', '1');
      qs.set('model', route.chapterId);
      if (typeof route.episodeIndex === 'number' && route.episodeIndex > 0) {
        qs.set('ep', String(route.episodeIndex + 1));
      }
      const p = serializeLabParams(route.params);
      if (p) qs.set('params', p);
      const g = sanitizeGoalText(route.goal);
      if (g) qs.set('goal', g);
      return `${base}?${qs.toString()}`;
    }
    case 'sandbox': {
      const qs = new URLSearchParams();
      qs.set('sandbox', '1');
      qs.set('model', route.chapterId);
      if (route.freePlay) qs.set('ep', 'free');
      else if (typeof route.episodeIndex === 'number' && route.episodeIndex > 0) {
        qs.set('ep', String(route.episodeIndex + 1));
      }
      const p = serializeLabParams(route.params);
      if (p) qs.set('params', p);
      const g = sanitizeGoalText(route.goal);
      if (g) qs.set('goal', g);
      return `${base}?${qs.toString()}`;
    }
    case 'assign': {
      const token = route.rawToken || encodeAssignment(route.assignment);
      const ep = route.episodeIndex > 0 ? `&ep=${route.episodeIndex + 1}` : '';
      return `${base}?assign=${encodeURIComponent(token)}${ep}`;
    }
    case 'episode': {
      const qs = new URLSearchParams();
      qs.set('model', route.chapterId);
      qs.set('ep', String(route.episodeIndex + 1));
      if (typeof route.eq === 'boolean') qs.set('eq', route.eq ? '1' : '0');
      if (typeof route.labels === 'boolean') qs.set('labels', route.labels ? '1' : '0');
      return `${base}?${qs.toString()}`;
    }
    case 'spark':
      return `${base}#/spark`;
    case 'debug-ai':
      return `${base}#/debug-ai`;
    case 'reference':
      return `${base}#/${route.view}`;
    case 'home':
      return base;
    case 'atlas': {
      const qs = new URLSearchParams();
      if (route.view === '2d') qs.set('view', '2d');
      if (route.focusChapterId) qs.set('focus', route.focusChapterId);
      const q = qs.toString();
      return `${base}${q ? `?${q}` : ''}#/map`;
    }
  }
}

export function applyRouteToHistory(route: AppRoute, replace = true): void {
  if (typeof window === 'undefined') return;
  const target = serializeRoute(route, window.location.pathname);
  if (replace) {
    window.history.replaceState(null, '', target);
  } else {
    window.history.pushState(null, '', target);
  }
}

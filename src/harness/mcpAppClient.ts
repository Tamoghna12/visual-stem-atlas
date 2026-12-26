import { escapeHtml } from '../core/html';
import { APP_VERSION } from '../registry/version';

interface SliderMeta {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

interface LabPayload {
  chapterId?: string;
  episodeId?: string;
  episodeTitle?: string;
  title?: string;
  goal?: string;
  params?: Record<string, number>;
  resolvedParams?: Record<string, number>;
  sliders?: SliderMeta[];
  evaluation?: { status: 'pass' | 'fail'; zoneId: string; headline: string; detail: string } | null;
  equation?: { formula?: string } | null;
  simplifications?: string[];
  deepLinks?: { sandboxUrl?: string; embedUrl?: string; guidedUrl?: string };
  sandboxUrl?: string;
  guidedUrl?: string;
}

export interface McpAppMountOptions {
  targetWindow?: Window;
  requestTimeoutMs?: number;
}

export interface McpAppHandle {
  destroy(): void;
  initialized: Promise<void>;
}

const N = 'ui/notifications/';
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const docEl = () => document.documentElement;
const link = (p: LabPayload, k: 'sandboxUrl' | 'guidedUrl') => p.deepLinks?.[k] ?? p[k];
const fmt = (v: number, u = '') => +v.toFixed(3) + u;
const div = (c: string, b: string) => `<div class=${c}>${b}</div>`;
const B = (id: string, c: string, u: string, t: string) =>
  `<button id=open${id}Btn class=btn-${c} data-url="${escapeHtml(u)}">${t} ↗</button>`;

export const applyDocumentTheme = (t: unknown): void => {
  if (t === 'light' || t === 'dark') {
    const d = docEl();
    d.dataset.theme = d.style.colorScheme = t;
  }
};

export const applyHostStyleVariables = (v?: Record<string, string | undefined>): void => {
  if (isObj(v))
    for (const k in v) if (/^--/.test(k) && typeof v[k] === 'string') docEl().style.setProperty(k, v[k]!);
};

export const isSafeHttpUrl = (url: string): boolean => /^https?:\/\//i.test(url.trim());

const extract = (r: unknown): LabPayload | undefined => {
  try {
    const x = r as { structuredContent?: unknown; content?: Array<{ type?: string; text?: string }> };
    const p = isObj(x.structuredContent)
      ? x.structuredContent
      : JSON.parse(x.content!.find((b) => b?.type === 'text')!.text!);
    if (isObj(p)) return p as LabPayload;
  } catch {}
};

export const mountMcpLabApp = (
  root: HTMLElement,
  { targetWindow: target = window.parent, requestTimeoutMs: timeoutMs = 15000 }: McpAppMountOptions = {},
): McpAppHandle => {
  const W = window;
  const qa = <T extends Element>(s: string) => root.querySelectorAll<T>(s);
  const q = <T extends Element>(s: string) => qa<T>(s)[0];
  const post = (m: Record<string, unknown>) => target.postMessage({ jsonrpc: '2.0', ...m }, '*');
  const ct = clearTimeout;
  const st = setTimeout;
  const show = (tag: string, head: string, body = '') => {
    rendered = 1;
    root.innerHTML = div(
      'card',
      div('top', `<span class=badge>Lab</span><span id=syncStatus class=muted>${escapeHtml(tag)}</span>`) +
        `<h2>${escapeHtml(head)}</h2>` +
        body,
    );
  };
  const applyCtx = (c: unknown) => {
    const ctx = c as { theme?: unknown; styles?: { variables?: Record<string, string | undefined> } } | undefined;
    applyDocumentTheme(ctx?.theme);
    applyHostStyleVariables(ctx?.styles?.variables);
  };

  let cur: LabPayload = {};
  let vals: Record<string, number> = {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy = 0;
  let conn = 0;
  let dead = 0;
  let rendered = 0;
  let nextId = 1;
  const pend: Record<
    number,
    [(v: Record<string, unknown>) => void, (e: Error) => void, ReturnType<typeof setTimeout>]
  > = {};

  const pop = (id: unknown) => {
    const e = typeof id === 'number' ? pend[id] : undefined;
    if (e) {
      ct(e[2]);
      delete pend[id as number];
    }
    return e;
  };

  const req = (method: string, params: Record<string, unknown>): Promise<Record<string, unknown>> =>
    new Promise((res, rej) => {
      const id = nextId++;
      post({ id, method, params });
      pend[id] = [res, rej, st(() => pop(id)?.[1](Error()), timeoutMs)];
    });

  const openLink = (u: string) => {
    if (!dead && isSafeHttpUrl(u)) {
      const fb = () => W.open(u, '_blank', 'noopener,noreferrer');
      conn ? req('ui/open-link', { url: u }).then((r) => r.isError && fb(), fb) : fb();
    }
  };

  const setDiag = (p: LabPayload) => {
    const d = q('#diagBox');
    const ev = p.evaluation;
    if (d && ev) {
      d.className = 'diag is-' + (ev.status === 'pass' ? 'pass' : 'fail');
      d.innerHTML = `<strong>${escapeHtml(ev.headline)}</strong><span>${escapeHtml(ev.detail)}</span>`;
    }
    const b = q<HTMLButtonElement>('#openSandboxBtn');
    const u = link(p, 'sandboxUrl');
    if (b && u) b.dataset.url = u;
  };

  const step = () => {
    const { chapterId, episodeId, goal } = cur;
    if (dead || busy || !chapterId || !episodeId) return;
    busy = 1;
    const el = q('#syncStatus');
    const done = (msg: string, r?: Record<string, unknown>) => {
      busy = 0;
      if (!dead) {
        const n = r && extract(r);
        if (n) setDiag((cur = { ...cur, ...n, goal: n.goal ?? goal }));
        if (el) el.textContent = msg;
      }
    };
    if (el) el.textContent = 'Updating…';
    void req('tools/call', {
      name: 'atlas_step_lab',
      arguments: { chapterId, episodeId, params: { ...vals }, ...(goal && { goal }) },
    }).then(
      (r) => done('Synced', r),
      () => done('Preview only'),
    );
  };

  const render = (p: LabPayload) => {
    const { sliders = [], simplifications = [], goal, equation } = (cur = p);
    const init = p.resolvedParams ?? p.params ?? {};
    const sbx = link(p, 'sandboxUrl') ?? 'https://visual-stem-atlas.vercel.app';
    vals = {};

    show(
      p.chapterId ?? 'stem·3d',
      p.episodeTitle ?? p.title ?? p.chapterId ?? 'Lab',
      (goal ? div('goal', `<strong>Goal:</strong> ${escapeHtml(goal)}`) : '') +
        `<div id=diagBox class="diag is-neutral"><strong>Ready</strong></div>` +
        (equation?.formula ? `<code class=eq>${escapeHtml(equation.formula)}</code>` : '') +
        (sliders.length
          ? div(
              'sliders',
              sliders
                .map((s) => {
                  const iv = init[s.id];
                  const v = (vals[s.id] = Number.isFinite(iv) ? iv : s.defaultValue);
                  const k = escapeHtml(s.id);
                  return `<label class=slider-row>${div('slider-top', `<span>${escapeHtml(s.label)}</span><output data-out="${k}">${escapeHtml(fmt(v, s.unit))}</output>`)}<input type=range data-id="${k}" min=${+s.min} max=${+s.max} step=${+s.step} value=${+v}></label>`;
                })
                .join(''),
            )
          : '') +
        (simplifications.length
          ? `<details class=notes><summary>Notes (${simplifications.length})</summary><ul>${simplifications.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul></details>`
          : '') +
        div('actions', B('Sandbox', 'primary', sbx, 'Open 3D') + B('Guided', 'line', link(p, 'guidedUrl') ?? sbx, 'Lesson')),
    );
    setDiag(p);

    const outs = qa('output');
    qa<HTMLInputElement>('input').forEach((el, i) => {
      el.oninput = () => {
        const s = sliders[i];
        outs[i].textContent = fmt((vals[s.id] = +el.value), s.unit);
        ct(timer);
        timer = st(step, 140);
      };
    });
    qa<HTMLButtonElement>('button').forEach((b) => {
      b.onclick = () => openLink(b.dataset.url!);
    });
  };

  const onMsg = ({ source, data: d }: MessageEvent) => {
    if (source !== target || d?.jsonrpc !== '2.0') return;
    const m = d.method;
    if (!m) {
      const e = pop(d.id);
      if (e) d.error ? e[1](Error()) : e[0](isObj(d.result) ? d.result : {});
    } else if (m === 'ping' && 'id' in d) {
      post({ id: d.id, result: {} });
    } else if (m === N + 'tool-input') {
      const a = d.params?.arguments;
      const ch = typeof a?.chapterId === 'string' ? a.chapterId : 'Atlas';
      show(ch, `Loading ${typeof a?.episodeId === 'string' ? a.episodeId : ch}…`);
    } else if (m === N + 'tool-result') {
      render(extract(d.params) ?? {});
    } else if (m === N + 'host-context-changed') {
      applyCtx(d.params);
    }
  };

  W.addEventListener('message', onMsg);

  const initialized = req('ui/initialize', {
    appInfo: { name: 'Visual STEM Atlas Lab', version: APP_VERSION },
    appCapabilities: {},
    protocolVersion: '2026-01-26',
  }).then(
    (r) => {
      if (!dead) {
        applyCtx(r.hostContext);
        conn = 1;
        post({ method: N + 'initialized', params: {} });
      }
    },
    () => {
      if (!dead && !rendered) render({});
    },
  );

  return {
    destroy() {
      dead = 1;
      W.removeEventListener('message', onMsg);
      ct(timer);
      for (const k in pend) pop(+k)?.[1](Error());
    },
    initialized,
  };
};

if (typeof document !== 'undefined') {
  const r = document.getElementById('app');
  if (r) mountMcpLabApp(r);
}

import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { APP_VERSION } from '../registry/routeManifest';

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
  episodeNumber?: number;
  episodeTitle?: string;
  title?: string;
  goal?: string;
  params?: Record<string, number>;
  resolvedParams?: Record<string, number>;
  sliders?: SliderMeta[];
  evaluation?: {
    status: 'pass' | 'fail';
    zoneId: string;
    headline: string;
    detail: string;
  } | null;
  equation?: { formula?: string } | null;
  simplifications?: string[];
  deepLinks?: {
    sandboxUrl?: string;
    embedUrl?: string;
    guidedUrl?: string;
  };
  sandboxUrl?: string;
  guidedUrl?: string;
}

const root = document.getElementById('app')!;
const app = new App({ name: 'Visual STEM Atlas Lab', version: APP_VERSION }, {});

let currentPayload: LabPayload = {};
let currentValues: Record<string, number> = {};
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtVal(v: number, unit?: string): string {
  const num = Number.isInteger(v) ? String(v) : Number(v.toFixed(3)).toString();
  return `${num}${unit ?? ''}`;
}

function openExternal(url: string): void {
  if (!url) return;
  try {
    void app.openLink({ url });
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

function renderLoading(args: Record<string, unknown> | undefined): void {
  const ch = typeof args?.chapterId === 'string' ? args.chapterId : 'Visual STEM Atlas';
  const ep = typeof args?.episodeId === 'string' ? args.episodeId : '';
  root.innerHTML = `
    <div class="card">
      <div class="top">
        <span class="badge">Pedagogical Simulation</span>
        <span class="muted">${esc(ch)}</span>
      </div>
      <h2>Loading ${esc(ep || ch)}…</h2>
      <p class="detail">Preparing interactive sliders and model diagnostics.</p>
    </div>
  `;
}

function updateDiagOnly(payload: LabPayload): void {
  const diagEl = document.getElementById('diagBox');
  if (diagEl && payload.evaluation) {
    const safeStatus = payload.evaluation.status === 'pass' ? 'pass' : 'fail';
    diagEl.className = `diag is-${safeStatus}`;
    diagEl.innerHTML = `<strong>${esc(payload.evaluation.headline)}</strong><span>${esc(payload.evaluation.detail)}</span>`;
  }
  const sbxBtn = document.getElementById('openSandboxBtn') as HTMLButtonElement | null;
  const url = payload.deepLinks?.sandboxUrl ?? payload.sandboxUrl;
  if (sbxBtn && url) {
    sbxBtn.dataset.url = url;
  }
}

async function stepServer(): Promise<void> {
  if (!currentPayload.chapterId || !currentPayload.episodeId) return;
  if (inFlight) return;
  inFlight = true;
  const statusEl = document.getElementById('syncStatus');
  if (statusEl) statusEl.textContent = 'Updating…';
  try {
    const res = await app.callServerTool({
      name: 'atlas_step_lab',
      arguments: {
        chapterId: currentPayload.chapterId,
        episodeId: currentPayload.episodeId,
        params: { ...currentValues },
        ...(currentPayload.goal ? { goal: currentPayload.goal } : {}),
      },
    });
    const nextData = (res.structuredContent ?? null) as LabPayload | null;
    if (nextData && typeof nextData === 'object') {
      currentPayload = {
        ...currentPayload,
        ...nextData,
        goal: nextData.goal ?? currentPayload.goal,
      };
      updateDiagOnly(currentPayload);
    }
    if (statusEl) statusEl.textContent = 'Synced';
  } catch {
    if (statusEl) statusEl.textContent = 'Preview only';
  } finally {
    inFlight = false;
  }
}

function scheduleStep(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void stepServer();
  }, 140);
}

function render(payload: LabPayload): void {
  currentPayload = payload;
  const sliders = payload.sliders ?? [];
  const initMap = payload.resolvedParams ?? payload.params ?? {};
  currentValues = {};
  for (const s of sliders) {
    const val = initMap[s.id];
    currentValues[s.id] = typeof val === 'number' && Number.isFinite(val) ? val : s.defaultValue;
  }

  const title = payload.episodeTitle ?? payload.title ?? payload.chapterId ?? 'Interactive 3D Lab';
  const sandboxUrl = payload.deepLinks?.sandboxUrl ?? payload.sandboxUrl ?? 'https://visual-stem-atlas.vercel.app';
  const guidedUrl = payload.deepLinks?.guidedUrl ?? payload.guidedUrl ?? sandboxUrl;
  const ev = payload.evaluation;
  const eq = payload.equation?.formula;
  const simplifications = payload.simplifications ?? [];

  root.innerHTML = `
    <div class="card">
      <div class="top">
        <span class="badge">Pedagogical Simulation</span>
        <span id="syncStatus" class="muted">${esc(payload.chapterId ?? 'stem·3d')}</span>
      </div>
      <h2>${esc(title)}</h2>
      ${payload.goal ? `<div class="goal"><strong>Goal:</strong> ${esc(payload.goal)}</div>` : ''}
      ${
        ev
          ? `<div id="diagBox" class="diag is-${ev.status === 'pass' ? 'pass' : 'fail'}">
              <strong>${esc(ev.headline)}</strong>
              <span>${esc(ev.detail)}</span>
            </div>`
          : `<div id="diagBox" class="diag is-neutral">
              <strong>Interactive 3D Sandbox Ready</strong>
              <span>Open the full 3D view below to drag, orbit, and explore failure states.</span>
            </div>`
      }
      ${eq ? `<code class="eq">${esc(eq)}</code>` : ''}
      ${
        sliders.length > 0
          ? `<div class="sliders">
              ${sliders
                .map(
                  (s) => `
                <label class="slider-row">
                  <div class="slider-top">
                    <span>${esc(s.label)}</span>
                    <output data-out="${esc(s.id)}">${esc(fmtVal(currentValues[s.id], s.unit))}</output>
                  </div>
                  <input type="range" data-id="${esc(s.id)}" min="${s.min}" max="${s.max}" step="${s.step}" value="${currentValues[s.id]}" />
                </label>`,
                )
                .join('')}
            </div>`
          : ''
      }
      ${
        simplifications.length > 0
          ? `<details class="notes">
              <summary>Model simplifications (${simplifications.length})</summary>
              <ul>${simplifications.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
            </details>`
          : ''
      }
      <div class="actions">
        <button id="openSandboxBtn" class="btn-primary" data-url="${esc(sandboxUrl)}" type="button">Open Full 3D Simulation ↗</button>
        <button id="openGuidedBtn" class="btn-line" data-url="${esc(guidedUrl)}" type="button">Guided Lesson ↗</button>
      </div>
    </div>
  `;

  root.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((input) => {
    input.addEventListener('input', () => {
      const id = input.dataset.id ?? '';
      const meta = sliders.find((s) => s.id === id);
      const v = Number(input.value);
      currentValues[id] = v;
      const out = root.querySelector<HTMLOutputElement>(`output[data-out="${id}"]`);
      if (out) out.textContent = fmtVal(v, meta?.unit);
      scheduleStep();
    });
  });

  root.querySelector<HTMLButtonElement>('#openSandboxBtn')?.addEventListener('click', (e) => {
    openExternal((e.currentTarget as HTMLButtonElement).dataset.url ?? sandboxUrl);
  });
  root.querySelector<HTMLButtonElement>('#openGuidedBtn')?.addEventListener('click', (e) => {
    openExternal((e.currentTarget as HTMLButtonElement).dataset.url ?? guidedUrl);
  });
}

// Register handlers BEFORE connecting so no host notification is missed
app.ontoolinput = ({ arguments: args }) => {
  renderLoading(args as Record<string, unknown> | undefined);
};

app.ontoolresult = (result) => {
  const sc = result.structuredContent as LabPayload | undefined;
  if (sc && typeof sc === 'object') {
    render(sc);
    return;
  }
  const textBlock = result.content?.find((b): b is { type: 'text'; text: string } => b.type === 'text');
  if (textBlock) {
    try {
      render(JSON.parse(textBlock.text) as LabPayload);
      return;
    } catch {
      // fall through
    }
  }
  render({});
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

void (async () => {
  try {
    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  } catch {
    render({});
  }
})();

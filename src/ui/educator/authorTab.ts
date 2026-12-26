import {
  AUTHOR_STARTER_TEMPLATES,
  encodeCustomLabToken,
  evaluateCustomLab,
  generateChapterEpisodeTs,
  renderCustomLabCurveSvg,
  tryEvaluateSafeFormula,
  validateCustomLabSpec,
  type CustomLabRule,
  type CustomLabSlider,
  type CustomLabSpecV1,
} from '../../core/authorKit';
import { escapeHtml as esc } from '../../core/html';
import { SUBJECTS } from '../../registry/subjects';

export interface AuthorTabState {
  authorSpec: CustomLabSpecV1;
  authorValues: Record<string, number>;
  authorSweepSliderId: string;
  authorError: string | null;
}

export function cloneLabSpec(spec: CustomLabSpecV1): CustomLabSpecV1 {
  return JSON.parse(JSON.stringify(spec)) as CustomLabSpecV1;
}

function resetValues(state: AuthorTabState): void {
  state.authorValues = {};
  for (const s of state.authorSpec.sliders) {
    state.authorValues[s.id] = s.value;
  }
  state.authorSweepSliderId = state.authorSpec.sliders[0]?.id ?? '';
}

function updateAuthorPreview(container: HTMLElement, state: AuthorTabState): void {
  const spec = state.authorSpec;
  const exprCheck = tryEvaluateSafeFormula(spec.metricExpr, state.authorValues);
  const metricValEl = container.querySelector<HTMLElement>('#authMetricVal');
  const zoneWrapEl = container.querySelector<HTMLElement>('#authZoneWrap');
  const svgWrapEl = container.querySelector<HTMLElement>('#authSvgWrap');

  for (const s of spec.sliders) {
    const valEl = container.querySelector<HTMLElement>(`[data-run-val="${s.id}"]`);
    if (valEl) {
      valEl.textContent = `${Number((state.authorValues[s.id] ?? s.value).toFixed(3))}${s.unit ?? ''}`;
    }
  }

  if (exprCheck.ok) {
    const ev = evaluateCustomLab(spec, state.authorValues);
    if (metricValEl) metricValEl.textContent = `${ev.metricValue.toFixed(2)}${spec.metricUnit}`;
    if (zoneWrapEl) {
      zoneWrapEl.innerHTML = `<div class="auth-zone ${ev.zone.status === 'pass' ? 'is-pass' : 'is-fail'}">
        <strong>${ev.zone.status === 'pass' ? '✓ PASS' : '⚠ FAILURE ZONE'} · ${esc(ev.zone.headline)}</strong>
        <p>${esc(ev.zone.detail)}</p>
      </div>`;
    }
    if (svgWrapEl) {
      svgWrapEl.innerHTML = renderCustomLabCurveSvg(spec, state.authorValues, state.authorSweepSliderId);
    }
  } else {
    if (metricValEl) metricValEl.textContent = 'Error';
    if (zoneWrapEl) {
      zoneWrapEl.innerHTML = `<div class="auth-zone is-fail"><strong>Formula Error</strong><p>${esc(exprCheck.error)}</p></div>`;
    }
    if (svgWrapEl) svgWrapEl.innerHTML = '';
  }
}

export function renderAuthorTab(
  container: HTMLElement,
  state: AuthorTabState,
  downloadFile: (content: string, filename: string, mime: string) => void,
): void {
  const spec = state.authorSpec;
  const exprCheck = tryEvaluateSafeFormula(spec.metricExpr, state.authorValues);
  let metricDisplay = 'Error';
  let zoneHtml = '';
  let svgHtml = '';

  if (exprCheck.ok) {
    const ev = evaluateCustomLab(spec, state.authorValues);
    metricDisplay = `${ev.metricValue.toFixed(2)}${spec.metricUnit}`;
    zoneHtml = `<div class="auth-zone ${ev.zone.status === 'pass' ? 'is-pass' : 'is-fail'}">
      <strong>${ev.zone.status === 'pass' ? '✓ PASS' : '⚠ FAILURE ZONE'} · ${esc(ev.zone.headline)}</strong>
      <p>${esc(ev.zone.detail)}</p>
    </div>`;
    svgHtml = renderCustomLabCurveSvg(spec, state.authorValues, state.authorSweepSliderId);
  } else {
    zoneHtml = `<div class="auth-zone is-fail"><strong>Formula Error</strong><p>${esc(exprCheck.error)}</p></div>`;
  }

  container.innerHTML = `
    <div class="auth-grid">
      <div class="auth-editor teach-tool-card">
        <div class="auth-tpl-row">
          <span class="tt-kicker">Safe Zero-Eval Lab Authoring Kit</span>
          <div class="auth-tpl-btns">
            ${AUTHOR_STARTER_TEMPLATES.map(
              (t) => `<button type="button" class="btn-line sm" data-load-tpl="${esc(t.id)}">${esc(t.title.split(' ')[0])}</button>`,
            ).join('')}
          </div>
        </div>

        <label class="tt-field">
          <span>Lab Title</span>
          <input id="authTitle" type="text" value="${esc(spec.title)}" />
        </label>
        <div class="auth-2col">
          <label class="tt-field">
            <span>Discipline</span>
            <select id="authSubject">
              ${SUBJECTS.map((s) => `<option value="${s.id}"${spec.subject === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </label>
          <label class="tt-field">
            <span>Metric Name</span>
            <input id="authMetricName" type="text" value="${esc(spec.metricName)}" />
          </label>
        </div>
        <label class="tt-field">
          <span>Display Equation</span>
          <input id="authEq" type="text" value="${esc(spec.equation)}" />
        </label>
        <label class="tt-field">
          <span>Safe Formula Expression (supports + - * / ^, sqrt, log, exp, sin, cos, min, max, pi, e)</span>
          <input id="authExpr" class="auth-mono-input" type="text" value="${esc(spec.metricExpr)}" />
        </label>
        ${state.authorError ? `<p class="auth-err">${esc(state.authorError)}</p>` : ''}

        <div class="auth-sec-head">
          <span>Sliders (${spec.sliders.length}/4)</span>
          ${spec.sliders.length < 4 ? '<button type="button" class="btn-line sm" id="authAddSlider">+ Slider</button>' : ''}
        </div>
        <div class="auth-list">
          ${spec.sliders
            .map(
              (s, idx) => `
            <div class="auth-item-row">
              <input data-sl-idx="${idx}" data-sl-k="id" value="${esc(s.id)}" title="Variable ID" style="width:68px" />
              <input data-sl-idx="${idx}" data-sl-k="label" value="${esc(s.label)}" title="Label" style="flex:1" />
              <input data-sl-idx="${idx}" data-sl-k="min" type="number" step="any" value="${s.min}" title="Min" style="width:64px" />
              <input data-sl-idx="${idx}" data-sl-k="max" type="number" step="any" value="${s.max}" title="Max" style="width:64px" />
              ${spec.sliders.length > 1 ? `<button type="button" class="auth-del" data-del-sl="${idx}" aria-label="Remove slider">×</button>` : ''}
            </div>`,
            )
            .join('')}
        </div>

        <div class="auth-sec-head">
          <span>Threshold Rules</span>
          <button type="button" class="btn-line sm" id="authAddRule">+ Rule</button>
        </div>
        <div class="auth-list">
          ${spec.rules
            .map(
              (r, idx) => `
            <div class="auth-item-row">
              <select data-rl-idx="${idx}" data-rl-k="status">
                <option value="fail"${r.status === 'fail' ? ' selected' : ''}>FAIL</option>
                <option value="pass"${r.status === 'pass' ? ' selected' : ''}>PASS</option>
              </select>
              <select data-rl-idx="${idx}" data-rl-k="comparator">
                ${(['<', '<=', '>', '>='] as const).map((op) => `<option value="${op}"${r.comparator === op ? ' selected' : ''}>${op}</option>`).join('')}
              </select>
              <input data-rl-idx="${idx}" data-rl-k="threshold" type="number" step="any" value="${r.threshold}" style="width:68px" />
              <input data-rl-idx="${idx}" data-rl-k="headline" value="${esc(r.headline)}" style="flex:1" />
              ${spec.rules.length > 1 ? `<button type="button" class="auth-del" data-del-rl="${idx}" aria-label="Remove rule">×</button>` : ''}
            </div>`,
            )
            .join('')}
        </div>

        <div class="edu-btn-row">
          <label class="btn-line sm edu-file-btn">Import JSON<input type="file" id="authImportJson" accept=".json" hidden /></label>
          <button type="button" class="btn-line sm" id="authDownloadJson">Download JSON Spec</button>
          <button type="button" class="btn-line sm" id="authCopyTsBtn">Copy TypeScript PR Boilerplate</button>
        </div>
      </div>

      <div class="auth-preview teach-tool-card">
        <div class="auth-preview-head">
          <div>
            <span class="tt-kicker">Live Interactive Runner</span>
            <h3>${esc(spec.title)}</h3>
          </div>
          <div class="auth-metric-box">
            <span>${esc(spec.metricName)}</span>
            <strong id="authMetricVal">${esc(metricDisplay)}</strong>
          </div>
        </div>
        <code class="da-eq">${esc(spec.equation)}</code>
        <p class="auth-goal">${esc(spec.goal)}</p>

        <div class="auth-sliders">
          ${spec.sliders
            .map(
              (s) => `
            <label class="auth-slider-row">
              <div><span>${esc(s.label)} (<code>${esc(s.id)}</code>)</span><strong data-run-val="${esc(s.id)}">${Number((state.authorValues[s.id] ?? s.value).toFixed(3))}${esc(s.unit ?? '')}</strong></div>
              <input type="range" data-run-sl="${esc(s.id)}" min="${s.min}" max="${s.max}" step="${s.step}" value="${state.authorValues[s.id] ?? s.value}" />
            </label>`,
            )
            .join('')}
        </div>

        <div id="authZoneWrap">${zoneHtml}</div>

        <div class="auth-sweep-row">
          <label for="authSweepSel">X-Axis Sweep Variable:</label>
          <select id="authSweepSel">
            ${spec.sliders.map((s) => `<option value="${esc(s.id)}"${s.id === state.authorSweepSliderId ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
        </div>
        <div class="auth-svg-wrap" id="authSvgWrap">${svgHtml}</div>

        <div class="edu-btn-row">
          <button type="button" class="btn-ink sm" id="authCopyLinkBtn">Copy Shareable Lab Link</button>
          <button type="button" class="btn-line sm" id="authPrintBtn">Print Lab Sheet</button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-load-tpl]').forEach((btn) => {
    btn.onclick = () => {
      const tpl = AUTHOR_STARTER_TEMPLATES.find((t) => t.id === btn.dataset.loadTpl);
      if (!tpl) return;
      state.authorSpec = cloneLabSpec(tpl);
      state.authorError = null;
      resetValues(state);
      renderAuthorTab(container, state, downloadFile);
    };
  });

  container.querySelector<HTMLInputElement>('#authTitle')!.onchange = (e) => {
    state.authorSpec.title = (e.target as HTMLInputElement).value.trim() || 'Untitled Lab';
    renderAuthorTab(container, state, downloadFile);
  };
  container.querySelector<HTMLSelectElement>('#authSubject')!.onchange = (e) => {
    state.authorSpec.subject = (e.target as HTMLSelectElement).value as CustomLabSpecV1['subject'];
    renderAuthorTab(container, state, downloadFile);
  };
  container.querySelector<HTMLInputElement>('#authMetricName')!.onchange = (e) => {
    state.authorSpec.metricName = (e.target as HTMLInputElement).value.trim() || 'Metric';
    renderAuthorTab(container, state, downloadFile);
  };
  container.querySelector<HTMLInputElement>('#authEq')!.onchange = (e) => {
    state.authorSpec.equation = (e.target as HTMLInputElement).value;
    renderAuthorTab(container, state, downloadFile);
  };
  container.querySelector<HTMLInputElement>('#authExpr')!.onchange = (e) => {
    state.authorSpec.metricExpr = (e.target as HTMLInputElement).value;
    renderAuthorTab(container, state, downloadFile);
  };

  container.querySelector('#authAddSlider')?.addEventListener('click', () => {
    if (state.authorSpec.sliders.length >= 4) return;
    const n = state.authorSpec.sliders.length + 1;
    const newSl: CustomLabSlider = { id: `x${n}`, label: `Param ${n}`, min: 0, max: 10, step: 0.5, value: 5 };
    state.authorSpec.sliders.push(newSl);
    state.authorValues[newSl.id] = newSl.value;
    renderAuthorTab(container, state, downloadFile);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-del-sl]').forEach((btn) => {
    btn.onclick = () => {
      state.authorSpec.sliders.splice(Number(btn.dataset.delSl), 1);
      resetValues(state);
      renderAuthorTab(container, state, downloadFile);
    };
  });
  container.querySelectorAll<HTMLInputElement>('[data-sl-idx]').forEach((inp) => {
    inp.onchange = () => {
      const idx = Number(inp.dataset.slIdx);
      const k = inp.dataset.slK as keyof CustomLabSlider;
      const sl = state.authorSpec.sliders[idx];
      if (!sl) return;
      if (k === 'min' || k === 'max') {
        const val = Number(inp.value);
        if (Number.isFinite(val)) sl[k] = val;
      } else if (k === 'id') {
        const clean = inp.value.replace(/[^a-zA-Z0-9_]/g, '') || `x${idx + 1}`;
        sl.id = clean;
        resetValues(state);
      } else if (k === 'label') {
        sl.label = inp.value;
      }
      renderAuthorTab(container, state, downloadFile);
    };
  });

  container.querySelector('#authAddRule')?.addEventListener('click', () => {
    const rule: CustomLabRule = {
      comparator: '>=',
      threshold: 50,
      status: 'pass',
      zoneId: `rule-${state.authorSpec.rules.length + 1}`,
      headline: 'Target zone reached',
      detail: 'Condition met.',
    };
    state.authorSpec.rules.push(rule);
    renderAuthorTab(container, state, downloadFile);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-del-rl]').forEach((btn) => {
    btn.onclick = () => {
      state.authorSpec.rules.splice(Number(btn.dataset.delRl), 1);
      renderAuthorTab(container, state, downloadFile);
    };
  });
  container.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-rl-idx]').forEach((el) => {
    el.onchange = () => {
      const idx = Number(el.dataset.rlIdx);
      const k = el.dataset.rlK as keyof CustomLabRule;
      const rl = state.authorSpec.rules[idx];
      if (!rl) return;
      if (k === 'threshold') {
        const v = Number(el.value);
        if (Number.isFinite(v)) rl.threshold = v;
      } else if (k === 'status') {
        rl.status = el.value as 'fail' | 'pass';
      } else if (k === 'comparator') {
        rl.comparator = el.value as CustomLabRule['comparator'];
      } else if (k === 'headline') {
        rl.headline = el.value;
      }
      renderAuthorTab(container, state, downloadFile);
    };
  });

  container.querySelectorAll<HTMLInputElement>('[data-run-sl]').forEach((rng) => {
    rng.oninput = () => {
      state.authorValues[rng.dataset.runSl!] = Number(rng.value);
      updateAuthorPreview(container, state);
    };
  });

  container.querySelector<HTMLSelectElement>('#authSweepSel')!.onchange = (e) => {
    state.authorSweepSliderId = (e.target as HTMLSelectElement).value;
    updateAuthorPreview(container, state);
  };

  container.querySelector<HTMLInputElement>('#authImportJson')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    void file.text().then((txt) => {
      try {
        const parsed = JSON.parse(txt);
        const check = validateCustomLabSpec(parsed);
        if (!check.valid) {
          state.authorError = check.errors.join(' ');
        } else {
          state.authorError = null;
          state.authorSpec = check.spec;
          resetValues(state);
        }
      } catch {
        state.authorError = 'Invalid JSON file.';
      }
      renderAuthorTab(container, state, downloadFile);
    });
  });

  container.querySelector('#authDownloadJson')?.addEventListener('click', () => {
    downloadFile(
      JSON.stringify(state.authorSpec, null, 2),
      `${state.authorSpec.id || 'custom-lab'}.json`,
      'application/json',
    );
  });

  const copyTsBtn = container.querySelector<HTMLButtonElement>('#authCopyTsBtn')!;
  copyTsBtn.onclick = () => {
    void navigator.clipboard?.writeText(generateChapterEpisodeTs(state.authorSpec));
    copyTsBtn.textContent = 'Copied TS ✓';
    setTimeout(() => (copyTsBtn.textContent = 'Copy TypeScript PR Boilerplate'), 1600);
  };

  const copyLinkBtn = container.querySelector<HTMLButtonElement>('#authCopyLinkBtn')!;
  copyLinkBtn.onclick = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
    const token = encodeCustomLabToken(state.authorSpec);
    void navigator.clipboard?.writeText(`${origin}/#/teach?tab=author&lab=${encodeURIComponent(token)}`);
    copyLinkBtn.textContent = 'Copied Lab Link ✓';
    setTimeout(() => (copyLinkBtn.textContent = 'Copy Shareable Lab Link'), 1600);
  };

  container.querySelector('#authPrintBtn')?.addEventListener('click', () => window.print());
}

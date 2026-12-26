import { encodeAssignment, generateAssignmentId, type AssignmentSpec } from '../../core/assignment';
import { EDUCATOR_COURSE_PACKS, buildLmsAssignmentMarkdown } from '../../core/educatorKit';
import { escapeHtml as esc } from '../../core/html';
import { CHAPTER_CATALOG, SUBJECT_MAP } from '../../registry/subjects';
import { buildEmbedSnippet } from '../../spark/dailySparkData';

export interface AssignTabState {
  activeChapterId: string;
  assignTitle: string;
  assignSeed: string;
  assignEpisodes: number[];
  embedGoal: string;
  embedEp: string;
}

export function renderAssignTab(container: HTMLElement, state: AssignTabState): void {
  const chEntry = CHAPTER_CATALOG.find((c) => c.id === state.activeChapterId) ?? CHAPTER_CATALOG[0];
  const epNums = Array.from({ length: chEntry.episodeCount }, (_, i) => i + 1);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

  const computeAssignOutputs = () => {
    const validEps = state.assignEpisodes.filter((n) => n >= 1 && n <= chEntry.episodeCount);
    const currentEps = validEps.length ? validEps : [1];
    const currentTitle = state.assignTitle.trim() || `${chEntry.title} Lab`;
    const currentSpec: AssignmentSpec = {
      v: 1,
      id: generateAssignmentId(chEntry.id, currentEps),
      title: currentTitle,
      chapterId: chEntry.id,
      episodes: currentEps,
      ...(state.assignSeed.trim() ? { variantSeed: state.assignSeed.trim() } : {}),
    };
    const token = encodeAssignment(currentSpec);
    const url = `${origin}/?assign=${encodeURIComponent(token)}`;
    return { spec: currentSpec, assignUrl: url, lmsMd: buildLmsAssignmentMarkdown(currentSpec, url) };
  };

  const computeEmbedHtml = () => {
    if (state.embedEp || state.embedGoal.trim()) {
      const qs = new URLSearchParams({ embed: '1', model: chEntry.id });
      if (state.embedEp) qs.set('ep', state.embedEp);
      if (state.embedGoal.trim()) qs.set('goal', state.embedGoal.trim());
      return `<iframe src="${origin}/?${qs.toString()}" title="${esc(chEntry.title)} — Visual STEM Atlas" width="100%" height="480" style="border:0;border-radius:12px;" loading="lazy" allow="fullscreen"></iframe>`;
    }
    return buildEmbedSnippet(origin, pathname, chEntry.id);
  };

  const initialAssign = computeAssignOutputs();
  const eps = initialAssign.spec.episodes;
  const title = initialAssign.spec.title;
  const assignUrl = initialAssign.assignUrl;
  const embedHtml = computeEmbedHtml();

  container.innerHTML = `
    <div class="edu-assign-grid">
      <div class="teach-tool-card">
        <span class="tt-kicker">Focus Mode · Zero Sign-Up</span>
        <h3>Assignment Link Builder</h3>
        <label class="tt-field">
          <span>Course Chapter</span>
          <select id="eduChSelect">
            ${CHAPTER_CATALOG.map((c) => `<option value="${esc(c.id)}"${c.id === chEntry.id ? ' selected' : ''}>${esc(SUBJECT_MAP[c.subject].name)} · ${esc(c.title)}</option>`).join('')}
          </select>
        </label>
        <label class="tt-field">
          <span>Assignment Label</span>
          <input id="eduTitleIn" type="text" maxlength="60" value="${esc(title)}" />
        </label>
        <label class="tt-field">
          <span>Variant Seed (optional — unique option shuffling per section)</span>
          <div class="ab-seed-row">
            <input id="eduSeedIn" type="text" maxlength="16" placeholder="e.g. SEC-A" value="${esc(state.assignSeed)}" />
            <button id="eduRandSeed" class="btn-line sm" type="button">Randomize</button>
          </div>
        </label>
        <div class="tt-field">
          <span>Assigned Episodes</span>
          <div class="ab-eps">
            ${epNums.map((n) => `<label class="ab-ep-chk"><input type="checkbox" value="${n}"${eps.includes(n) ? ' checked' : ''} /> Ep ${n}</label>`).join('')}
          </div>
        </div>
        <div class="ek-row">
          <code class="ek-code" id="eduAssignUrl">${esc(assignUrl)}</code>
          <button id="eduCopyAssignBtn" class="btn-ink sm" type="button">Copy Link</button>
        </div>
        <div class="edu-btn-row">
          <a class="btn-line sm" id="eduPreviewLink" href="${esc(assignUrl)}" target="_blank" rel="noopener">Open Student Preview ↗</a>
          <button id="eduCopyLmsBtn" class="btn-line sm" type="button">Copy LMS Markdown + Rubric</button>
        </div>
      </div>

      <div class="teach-tool-card">
        <span class="tt-kicker">Canvas · Notion · Google Sites</span>
        <h3>Parameterized Iframe Embed</h3>
        <p class="tt-sub">Embed any episode with an optional <code>&amp;goal=</code> prompt banner for students.</p>
        <label class="tt-field">
          <span>Episode (optional)</span>
          <select id="eduEmbedEp">
            <option value="">Default Preview</option>
            ${epNums.map((n) => `<option value="${n}"${state.embedEp === String(n) ? ' selected' : ''}>Episode ${n}</option>`).join('')}
          </select>
        </label>
        <label class="tt-field">
          <span>Optional Handoff Goal Banner</span>
          <input id="eduEmbedGoal" type="text" maxlength="100" placeholder="e.g. Test failure state first!" value="${esc(state.embedGoal)}" />
        </label>
        <div class="ek-row">
          <code class="ek-code" id="eduEmbedCode">${esc(embedHtml)}</code>
          <button id="eduCopyEmbedBtn" class="btn-ink sm" type="button">Copy Embed</button>
        </div>
      </div>
    </div>

    <h3 class="edu-sec-title">Pre-Built Classroom Course Packs (${EDUCATOR_COURSE_PACKS.length} Curated Syllabi)</h3>
    <div class="edu-packs-grid">
      ${EDUCATOR_COURSE_PACKS.map(
        (p) => `
        <article class="edu-pack-card">
          <div class="edu-pack-top">
            <strong>${esc(p.title)}</strong>
            <span class="edu-pack-meta">${p.items.length} chapters · ~${p.totalMinutes} min</span>
          </div>
          <p class="edu-pack-aud">${esc(p.audience)}</p>
          <ul class="edu-pack-list">
            ${p.items.map((it) => `<li>${esc(it.label)}</li>`).join('')}
          </ul>
          <div class="edu-btn-row">
            <button type="button" class="btn-ink sm" data-pack-copy="${esc(p.id)}">Copy Pack Syllabus Markdown</button>
            <button type="button" class="btn-line sm" data-pack-first="${esc(p.id)}">Load 1st Chapter</button>
          </div>
        </article>`,
      ).join('')}
    </div>
  `;

  const syncAssignOutputs = () => {
    const out = computeAssignOutputs();
    const urlEl = container.querySelector<HTMLElement>('#eduAssignUrl');
    const previewEl = container.querySelector<HTMLAnchorElement>('#eduPreviewLink');
    if (urlEl) urlEl.textContent = out.assignUrl;
    if (previewEl) previewEl.href = out.assignUrl;
  };
  const syncEmbedOutput = () => {
    const embedEl = container.querySelector<HTMLElement>('#eduEmbedCode');
    if (embedEl) embedEl.textContent = computeEmbedHtml();
  };

  container.querySelector<HTMLSelectElement>('#eduChSelect')!.onchange = (e) => {
    const id = (e.target as HTMLSelectElement).value;
    const ch = CHAPTER_CATALOG.find((c) => c.id === id);
    state.activeChapterId = id;
    state.assignTitle = ch ? `${ch.title} Lab` : id;
    state.assignEpisodes = ch ? Array.from({ length: ch.episodeCount }, (_, i) => i + 1) : [1];
    state.embedEp = '';
    renderAssignTab(container, state);
  };
  container.querySelector<HTMLInputElement>('#eduTitleIn')!.oninput = (e) => {
    state.assignTitle = (e.target as HTMLInputElement).value;
    syncAssignOutputs();
  };
  container.querySelector<HTMLInputElement>('#eduSeedIn')!.oninput = (e) => {
    state.assignSeed = (e.target as HTMLInputElement).value;
    syncAssignOutputs();
  };
  container.querySelector<HTMLButtonElement>('#eduRandSeed')!.onclick = () => {
    state.assignSeed = `S-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    renderAssignTab(container, state);
  };
  container.querySelectorAll<HTMLInputElement>('.ab-ep-chk input').forEach((chk) => {
    chk.onchange = () => {
      const checked = [...container.querySelectorAll<HTMLInputElement>('.ab-ep-chk input:checked')].map((x) =>
        Number(x.value),
      );
      state.assignEpisodes = checked.length ? checked : [1];
      renderAssignTab(container, state);
    };
  });
  const copyAssignBtn = container.querySelector<HTMLButtonElement>('#eduCopyAssignBtn')!;
  copyAssignBtn.onclick = () => {
    void navigator.clipboard?.writeText(computeAssignOutputs().assignUrl);
    copyAssignBtn.textContent = 'Copied ✓';
    setTimeout(() => (copyAssignBtn.textContent = 'Copy Link'), 1500);
  };
  const copyLmsBtn = container.querySelector<HTMLButtonElement>('#eduCopyLmsBtn')!;
  copyLmsBtn.onclick = () => {
    void navigator.clipboard?.writeText(computeAssignOutputs().lmsMd);
    copyLmsBtn.textContent = 'Copied LMS MD ✓';
    setTimeout(() => (copyLmsBtn.textContent = 'Copy LMS Markdown + Rubric'), 1500);
  };
  container.querySelector<HTMLSelectElement>('#eduEmbedEp')!.onchange = (e) => {
    state.embedEp = (e.target as HTMLSelectElement).value;
    syncEmbedOutput();
  };
  container.querySelector<HTMLInputElement>('#eduEmbedGoal')!.oninput = (e) => {
    state.embedGoal = (e.target as HTMLInputElement).value;
    syncEmbedOutput();
  };
  const copyEmbedBtn = container.querySelector<HTMLButtonElement>('#eduCopyEmbedBtn')!;
  copyEmbedBtn.onclick = () => {
    void navigator.clipboard?.writeText(computeEmbedHtml());
    copyEmbedBtn.textContent = 'Copied ✓';
    setTimeout(() => (copyEmbedBtn.textContent = 'Copy Embed'), 1500);
  };

  container.querySelectorAll<HTMLButtonElement>('[data-pack-copy]').forEach((btn) => {
    btn.onclick = () => {
      const pack = EDUCATOR_COURSE_PACKS.find((p) => p.id === btn.dataset.packCopy);
      if (!pack) return;
      const lines = [
        `# ${pack.title}`,
        `*Audience: ${pack.audience} · Total Runtime: ~${pack.totalMinutes} min*`,
        '',
        ...pack.items.map((it, idx) => {
          const pSpec: AssignmentSpec = {
            v: 1,
            id: generateAssignmentId(it.chapterId, it.episodes),
            title: it.label,
            chapterId: it.chapterId,
            episodes: it.episodes,
          };
          const url = `${origin}/?assign=${encodeURIComponent(encodeAssignment(pSpec))}`;
          return `${idx + 1}. **${it.label}** — [Assign Focus Link](${url})`;
        }),
      ];
      void navigator.clipboard?.writeText(lines.join('\n'));
      btn.textContent = 'Copied Pack ✓';
      setTimeout(() => (btn.textContent = 'Copy Pack Syllabus Markdown'), 1600);
    };
  });
  container.querySelectorAll<HTMLButtonElement>('[data-pack-first]').forEach((btn) => {
    btn.onclick = () => {
      const pack = EDUCATOR_COURSE_PACKS.find((p) => p.id === btn.dataset.packFirst);
      if (!pack || !pack.items[0]) return;
      const first = pack.items[0];
      state.activeChapterId = first.chapterId;
      state.assignEpisodes = [...first.episodes];
      state.assignTitle = first.label;
      renderAssignTab(container, state);
    };
  });
}

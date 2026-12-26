import {
  buildProofCard,
  encodeAssignment,
  formatProofCardText,
  generateAssignmentId,
  type AssignmentSpec,
} from '../core/assignment';
import {
  AUTHOR_STARTER_TEMPLATES,
  decodeCustomLabToken,
  encodeCustomLabToken,
  evaluateCustomLab,
  generateChapterEpisodeTs,
  renderCustomLabCurveSvg,
  tryEvaluateSafeFormula,
  validateCustomLabSpec,
  type CustomLabRule,
  type CustomLabSlider,
  type CustomLabSpecV1,
} from '../core/authorKit';
import {
  EDUCATOR_COURSE_PACKS,
  buildLmsAssignmentMarkdown,
  exportBatchGradebookCsv,
  parseBatchProofCards,
} from '../core/educatorKit';
import { buildEmbedSnippet } from '../spark/dailySparkData';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG, SUBJECTS, SUBJECT_MAP } from '../registry/subjects';

type StudioTab = 'assign' | 'grader' | 'author' | 'guides';

import { escapeHtml as esc } from '../core/html';

function cloneSpec(spec: CustomLabSpecV1): CustomLabSpecV1 {
  return JSON.parse(JSON.stringify(spec)) as CustomLabSpecV1;
}

export class EducatorStudioView {
  private activeTab: StudioTab = 'assign';
  private activeChapterId = 'ml-leakage-overfitting';
  private assignTitle = '';
  private assignSeed = '';
  private assignEpisodes: number[] = [1, 2, 3, 4];
  private embedGoal = '';
  private embedEp = '';

  // Batch grader state
  private graderText = '';
  private graderExpAssign = '';
  private graderExpSeed = '';

  // Custom lab author state
  private authorSpec: CustomLabSpecV1 = cloneSpec(AUTHOR_STARTER_TEMPLATES[0]);
  private authorValues: Record<string, number> = {};
  private authorSweepSliderId = AUTHOR_STARTER_TEMPLATES[0].sliders[0].id;
  private authorError: string | null = null;

  // Guides filter
  private guidesFilter = 'all';

  constructor(private root: HTMLElement) {
    this.resetAuthorValues();
    this.syncFromHash();
    this.render();
  }

  public setChapterId(chapterId: string): void {
    const ch = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.status === 'live');
    if (!ch) return;
    if (this.activeChapterId !== chapterId) {
      this.activeChapterId = chapterId;
      this.assignTitle = `${ch.title} Lab`;
      this.assignEpisodes = Array.from({ length: ch.episodeCount }, (_, i) => i + 1);
      if (this.activeTab === 'assign') this.render();
    }
  }

  public syncFromHash(): void {
    try {
      const q = window.location.hash.split('?')[1];
      if (!q) return;
      const sp = new URLSearchParams(q);
      const tab = sp.get('tab') as StudioTab | null;
      if (tab && ['assign', 'grader', 'author', 'guides'].includes(tab)) {
        this.activeTab = tab;
      }
      const labToken = sp.get('lab');
      if (labToken) {
        const decoded = decodeCustomLabToken(labToken);
        if (decoded) {
          this.authorSpec = decoded;
          this.resetAuthorValues();
          this.activeTab = 'author';
        }
      }
      this.render();
    } catch {
      // ignore
    }
  }

  private resetAuthorValues(): void {
    this.authorValues = {};
    for (const s of this.authorSpec.sliders) {
      this.authorValues[s.id] = s.value;
    }
    this.authorSweepSliderId = this.authorSpec.sliders[0]?.id ?? '';
  }

  private downloadFile(content: string, filename: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  private render(): void {
    const tabs: Array<{ id: StudioTab; label: string }> = [
      { id: 'assign', label: 'Assignments & Course Packs' },
      { id: 'grader', label: 'Batch Proof Card Grader' },
      { id: 'author', label: 'Custom Lab Authoring Kit' },
      { id: 'guides', label: 'Classroom Guides & Myths' },
    ];

    this.root.innerHTML = `
      <div class="edu-shell">
        <header class="edu-head">
          <div>
            <span class="edu-kicker">Educator Studio · 100% Client-Side · Zero Student Accounts</span>
            <h1>Classroom Teaching &amp; Lab Authoring Studio</h1>
            <p class="edu-sub">Assign distraction-free Focus Mode labs, batch-grade Proof Cards locally using formative integrity checksums (deters casual edits; not cryptographic proctoring), or author your own safe custom interactive lab with zero <code>eval()</code>.</p>
          </div>
          <button type="button" class="btn-line sm" id="eduPrintBtn">Print Kit</button>
        </header>

        <div class="edu-tabs" role="tablist" aria-label="Educator Studio sections">
          ${tabs
            .map(
              (t) =>
                `<button type="button" class="edu-tab${this.activeTab === t.id ? ' is-active' : ''}" data-edu-tab="${t.id}" role="tab" aria-selected="${this.activeTab === t.id}">${esc(t.label)}</button>`,
            )
            .join('')}
        </div>

        <div class="edu-body" id="eduBody"></div>
      </div>
    `;

    this.root.querySelector('#eduPrintBtn')?.addEventListener('click', () => window.print());
    this.root.querySelectorAll<HTMLButtonElement>('[data-edu-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.eduTab as StudioTab;
        this.render();
      });
    });

    const body = this.root.querySelector<HTMLElement>('#eduBody')!;
    if (this.activeTab === 'assign') this.renderAssignTab(body);
    else if (this.activeTab === 'grader') this.renderGraderTab(body);
    else if (this.activeTab === 'author') this.renderAuthorTab(body);
    else this.renderGuidesTab(body);
  }

  private renderAssignTab(container: HTMLElement): void {
    const chEntry = CHAPTER_CATALOG.find((c) => c.id === this.activeChapterId) ?? CHAPTER_CATALOG[0];
    const epNums = Array.from({ length: chEntry.episodeCount }, (_, i) => i + 1);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

    const computeAssignOutputs = () => {
      const validEps = this.assignEpisodes.filter((n) => n >= 1 && n <= chEntry.episodeCount);
      const currentEps = validEps.length ? validEps : [1];
      const currentTitle = this.assignTitle.trim() || `${chEntry.title} Lab`;
      const currentSpec: AssignmentSpec = {
        v: 1,
        id: generateAssignmentId(chEntry.id, currentEps),
        title: currentTitle,
        chapterId: chEntry.id,
        episodes: currentEps,
        ...(this.assignSeed.trim() ? { variantSeed: this.assignSeed.trim() } : {}),
      };
      const token = encodeAssignment(currentSpec);
      const url = `${origin}/?assign=${encodeURIComponent(token)}`;
      return { spec: currentSpec, assignUrl: url, lmsMd: buildLmsAssignmentMarkdown(currentSpec, url) };
    };

    const computeEmbedHtml = () => {
      if (this.embedEp || this.embedGoal.trim()) {
        const qs = new URLSearchParams({ embed: '1', model: chEntry.id });
        if (this.embedEp) qs.set('ep', this.embedEp);
        if (this.embedGoal.trim()) qs.set('goal', this.embedGoal.trim());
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
              <input id="eduSeedIn" type="text" maxlength="16" placeholder="e.g. SEC-A" value="${esc(this.assignSeed)}" />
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
              ${epNums.map((n) => `<option value="${n}"${this.embedEp === String(n) ? ' selected' : ''}>Episode ${n}</option>`).join('')}
            </select>
          </label>
          <label class="tt-field">
            <span>Optional Handoff Goal Banner</span>
            <input id="eduEmbedGoal" type="text" maxlength="100" placeholder="e.g. Test failure state first!" value="${esc(this.embedGoal)}" />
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
      this.activeChapterId = id;
      this.assignTitle = ch ? `${ch.title} Lab` : id;
      this.assignEpisodes = ch ? Array.from({ length: ch.episodeCount }, (_, i) => i + 1) : [1];
      this.embedEp = '';
      this.renderAssignTab(container);
    };
    container.querySelector<HTMLInputElement>('#eduTitleIn')!.oninput = (e) => {
      this.assignTitle = (e.target as HTMLInputElement).value;
      syncAssignOutputs();
    };
    container.querySelector<HTMLInputElement>('#eduSeedIn')!.oninput = (e) => {
      this.assignSeed = (e.target as HTMLInputElement).value;
      syncAssignOutputs();
    };
    container.querySelector<HTMLButtonElement>('#eduRandSeed')!.onclick = () => {
      this.assignSeed = `S-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      this.renderAssignTab(container);
    };
    container.querySelectorAll<HTMLInputElement>('.ab-ep-chk input').forEach((chk) => {
      chk.onchange = () => {
        const checked = [...container.querySelectorAll<HTMLInputElement>('.ab-ep-chk input:checked')].map((x) =>
          Number(x.value),
        );
        this.assignEpisodes = checked.length ? checked : [1];
        this.renderAssignTab(container);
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
      this.embedEp = (e.target as HTMLSelectElement).value;
      syncEmbedOutput();
    };
    container.querySelector<HTMLInputElement>('#eduEmbedGoal')!.oninput = (e) => {
      this.embedGoal = (e.target as HTMLInputElement).value;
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
        this.activeChapterId = first.chapterId;
        this.assignEpisodes = [...first.episodes];
        this.assignTitle = first.label;
        this.renderAssignTab(container);
      };
    });
  }

  private renderGraderTab(container: HTMLElement): void {
    const summary = parseBatchProofCards(this.graderText, this.graderExpAssign, this.graderExpSeed);

    container.innerHTML = `
      <div class="edu-grader-wrap">
        <div class="teach-tool-card">
          <div class="edu-grader-top">
            <div>
              <span class="tt-kicker">Formative Cohort Verification · 100% Local</span>
              <h3>Batch Proof Card Grader</h3>
            </div>
            <div class="edu-btn-row">
              <button type="button" class="btn-line sm" id="eduLoadSampleBtn">Load Sample 4-Student Cohort</button>
              <label class="btn-line sm edu-file-btn">
                Upload .txt / .csv
                <input type="file" id="eduGraderFile" accept=".txt,.csv,.md" hidden />
              </label>
            </div>
          </div>
          <div class="edu-filter-row">
            <label class="tt-field">
              <span>Expected Assignment ID (optional)</span>
              <input id="eduExpAssign" type="text" placeholder="e.g. LAB-AB12" value="${esc(this.graderExpAssign)}" />
            </label>
            <label class="tt-field">
              <span>Expected Variant Seed (optional)</span>
              <input id="eduExpSeed" type="text" placeholder="e.g. SEC-A" value="${esc(this.graderExpSeed)}" />
            </label>
          </div>
          <textarea id="eduGraderText" class="tt-textarea" rows="8" placeholder="Paste one or many student Proof Cards here (separated by blank lines or === stem·3d Completion Proof Card === headers)…">${esc(this.graderText)}</textarea>
          <div class="edu-btn-row">
            <button type="button" class="btn-ink sm" id="eduRunGradeBtn">Verify &amp; Grade Batch</button>
            <button type="button" class="btn-line sm" id="eduExportCsvBtn" ${summary.totalCards === 0 ? 'disabled' : ''}>Export Gradebook CSV</button>
            <button type="button" class="btn-line sm" id="eduClearGradeBtn">Clear</button>
          </div>
        </div>

        ${
          summary.totalCards > 0
            ? `
          <div class="diag-kpis">
            <div class="diag-kpi ok"><strong>${summary.validCount}</strong><span>Valid Checksums</span></div>
            <div class="diag-kpi ${summary.invalidCount > 0 ? 'warn' : ''}"><strong>${summary.invalidCount}</strong><span>Tampered / Invalid</span></div>
            <div class="diag-kpi"><strong>${summary.meanTransferPct}%</strong><span>Mean Transfer Score</span></div>
            <div class="diag-kpi"><strong>${summary.meanFailureStates}</strong><span>Avg Failure States</span></div>
          </div>
          <div class="edu-table-wrap">
            <table class="edu-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Assignment</th>
                  <th>Score</th>
                  <th>Fails</th>
                  <th>Min</th>
                  <th>Explain-Back / Notes</th>
                </tr>
              </thead>
              <tbody>
                ${summary.rows
                  .map((r) => {
                    const statusBadge = !r.valid
                      ? '<span class="edu-badge bad">TAMPERED</span>'
                      : r.mismatchWarning
                        ? '<span class="edu-badge warn">WARNING</span>'
                        : '<span class="edu-badge ok">VALID</span>';
                    const p = r.parsed;
                    return `<tr>
                      <td>${r.index}</td>
                      <td><strong>${esc(p?.studentName ?? 'Unknown')}</strong></td>
                      <td>${statusBadge}</td>
                      <td><code>${esc(p?.assignmentId ?? '—')}</code></td>
                      <td>${p ? `${p.firstTry}/${p.totalChecks}` : '—'}</td>
                      <td>${p ? p.failureStatesCount : '—'}</td>
                      <td>${p ? p.activeMinutes : '—'}</td>
                      <td>${esc(!r.valid ? (r.reason ?? '') : r.mismatchWarning || p?.explainBack || '—')}</td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>`
            : '<p class="edu-empty">Paste Proof Cards above or click <strong>Load Sample 4-Student Cohort</strong> to preview cohort verification &amp; CSV export.</p>'
        }
      </div>
    `;

    container.querySelector('#eduLoadSampleBtn')?.addEventListener('click', () => {
      const spec: AssignmentSpec = {
        v: 1,
        id: 'LAB-BIO4',
        title: 'Donor Leakage Audit Lab',
        chapterId: 'ml-leakage-overfitting',
        episodes: [1, 2],
        variantSeed: 'SEC-A',
      };
      const c1 = buildProofCard(
        spec,
        {
          assignmentId: spec.id,
          chapterId: spec.chapterId,
          completedEpisodes: [1, 2],
          failureStatesTested: ['donor-leak', 'homology-leak'],
          firstTry: 4,
          totalChecks: 4,
          activeSeconds: 780,
          startedAt: new Date().toISOString(),
        },
        'Aarav Mehta',
        'Splitting by cells lets the same patient appear in train and test, so the model memorizes donor artifacts.',
      );
      const c2 = buildProofCard(
        spec,
        {
          assignmentId: spec.id,
          chapterId: spec.chapterId,
          completedEpisodes: [1, 2],
          failureStatesTested: ['donor-leak'],
          firstTry: 3,
          totalChecks: 4,
          activeSeconds: 610,
          startedAt: new Date().toISOString(),
        },
        'Maya Lin',
        'GroupKFold by donor prevents patient memorization and reveals true generalization AUROC.',
      );
      const c3 = buildProofCard(
        spec,
        {
          assignmentId: spec.id,
          chapterId: spec.chapterId,
          completedEpisodes: [1, 2],
          failureStatesTested: ['donor-leak', 'homology-leak'],
          firstTry: 4,
          totalChecks: 4,
          activeSeconds: 920,
          startedAt: new Date().toISOString(),
        },
        'Samira Patel',
        'Sequence homology clustering removes near-identical paralogs across train and validation splits.',
      );
      const c4Tampered = formatProofCardText(
        buildProofCard(
          spec,
          {
            assignmentId: spec.id,
            chapterId: spec.chapterId,
            completedEpisodes: [1, 2],
            failureStatesTested: ['donor-leak'],
            firstTry: 1,
            totalChecks: 4,
            activeSeconds: 180,
            startedAt: new Date().toISOString(),
          },
          'Chris Jordan',
          'Random split is fine for testing.',
        ),
      ).replace('Transfer Score: 1/4', 'Transfer Score: 4/4');

      this.graderExpAssign = 'LAB-BIO4';
      this.graderExpSeed = 'SEC-A';
      this.graderText = [formatProofCardText(c1), formatProofCardText(c2), formatProofCardText(c3), c4Tampered].join('\n\n');
      this.renderGraderTab(container);
    });

    container.querySelector<HTMLInputElement>('#eduGraderFile')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      void file.text().then((txt) => {
        this.graderText = txt;
        this.renderGraderTab(container);
      });
    });
    container.querySelector<HTMLInputElement>('#eduExpAssign')!.oninput = (e) => {
      this.graderExpAssign = (e.target as HTMLInputElement).value;
    };
    container.querySelector<HTMLInputElement>('#eduExpSeed')!.oninput = (e) => {
      this.graderExpSeed = (e.target as HTMLInputElement).value;
    };
    container.querySelector<HTMLTextAreaElement>('#eduGraderText')!.oninput = (e) => {
      this.graderText = (e.target as HTMLTextAreaElement).value;
    };
    container.querySelector('#eduRunGradeBtn')?.addEventListener('click', () => this.renderGraderTab(container));
    container.querySelector('#eduClearGradeBtn')?.addEventListener('click', () => {
      this.graderText = '';
      this.renderGraderTab(container);
    });
    container.querySelector('#eduExportCsvBtn')?.addEventListener('click', () => {
      this.downloadFile(exportBatchGradebookCsv(summary), 'stem-atlas-gradebook.csv', 'text/csv');
    });
  }

  private updateAuthorPreview(container: HTMLElement): void {
    const spec = this.authorSpec;
    const exprCheck = tryEvaluateSafeFormula(spec.metricExpr, this.authorValues);
    const metricValEl = container.querySelector<HTMLElement>('#authMetricVal');
    const zoneWrapEl = container.querySelector<HTMLElement>('#authZoneWrap');
    const svgWrapEl = container.querySelector<HTMLElement>('#authSvgWrap');

    for (const s of spec.sliders) {
      const valEl = container.querySelector<HTMLElement>(`[data-run-val="${s.id}"]`);
      if (valEl) {
        valEl.textContent = `${Number((this.authorValues[s.id] ?? s.value).toFixed(3))}${s.unit ?? ''}`;
      }
    }

    if (exprCheck.ok) {
      const ev = evaluateCustomLab(spec, this.authorValues);
      if (metricValEl) metricValEl.textContent = `${ev.metricValue.toFixed(2)}${spec.metricUnit}`;
      if (zoneWrapEl) {
        zoneWrapEl.innerHTML = `<div class="auth-zone ${ev.zone.status === 'pass' ? 'is-pass' : 'is-fail'}">
        <strong>${ev.zone.status === 'pass' ? '✓ PASS' : '⚠ FAILURE ZONE'} · ${esc(ev.zone.headline)}</strong>
        <p>${esc(ev.zone.detail)}</p>
      </div>`;
      }
      if (svgWrapEl) {
        svgWrapEl.innerHTML = renderCustomLabCurveSvg(spec, this.authorValues, this.authorSweepSliderId);
      }
    } else {
      if (metricValEl) metricValEl.textContent = 'Error';
      if (zoneWrapEl) {
        zoneWrapEl.innerHTML = `<div class="auth-zone is-fail"><strong>Formula Error</strong><p>${esc(exprCheck.error)}</p></div>`;
      }
      if (svgWrapEl) svgWrapEl.innerHTML = '';
    }
  }

  private renderAuthorTab(container: HTMLElement): void {
    const spec = this.authorSpec;
    const exprCheck = tryEvaluateSafeFormula(spec.metricExpr, this.authorValues);
    let metricDisplay = 'Error';
    let zoneHtml = '';
    let svgHtml = '';

    if (exprCheck.ok) {
      const ev = evaluateCustomLab(spec, this.authorValues);
      metricDisplay = `${ev.metricValue.toFixed(2)}${spec.metricUnit}`;
      zoneHtml = `<div class="auth-zone ${ev.zone.status === 'pass' ? 'is-pass' : 'is-fail'}">
        <strong>${ev.zone.status === 'pass' ? '✓ PASS' : '⚠ FAILURE ZONE'} · ${esc(ev.zone.headline)}</strong>
        <p>${esc(ev.zone.detail)}</p>
      </div>`;
      svgHtml = renderCustomLabCurveSvg(spec, this.authorValues, this.authorSweepSliderId);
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
          ${this.authorError ? `<p class="auth-err">${esc(this.authorError)}</p>` : ''}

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
                <div><span>${esc(s.label)} (<code>${esc(s.id)}</code>)</span><strong data-run-val="${esc(s.id)}">${Number((this.authorValues[s.id] ?? s.value).toFixed(3))}${esc(s.unit ?? '')}</strong></div>
                <input type="range" data-run-sl="${esc(s.id)}" min="${s.min}" max="${s.max}" step="${s.step}" value="${this.authorValues[s.id] ?? s.value}" />
              </label>`,
              )
              .join('')}
          </div>

          <div id="authZoneWrap">${zoneHtml}</div>

          <div class="auth-sweep-row">
            <label for="authSweepSel">X-Axis Sweep Variable:</label>
            <select id="authSweepSel">
              ${spec.sliders.map((s) => `<option value="${esc(s.id)}"${s.id === this.authorSweepSliderId ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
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
        this.authorSpec = cloneSpec(tpl);
        this.authorError = null;
        this.resetAuthorValues();
        this.renderAuthorTab(container);
      };
    });

    container.querySelector<HTMLInputElement>('#authTitle')!.onchange = (e) => {
      this.authorSpec.title = (e.target as HTMLInputElement).value.trim() || 'Untitled Lab';
      this.renderAuthorTab(container);
    };
    container.querySelector<HTMLSelectElement>('#authSubject')!.onchange = (e) => {
      this.authorSpec.subject = (e.target as HTMLSelectElement).value as CustomLabSpecV1['subject'];
      this.renderAuthorTab(container);
    };
    container.querySelector<HTMLInputElement>('#authMetricName')!.onchange = (e) => {
      this.authorSpec.metricName = (e.target as HTMLInputElement).value.trim() || 'Metric';
      this.renderAuthorTab(container);
    };
    container.querySelector<HTMLInputElement>('#authEq')!.onchange = (e) => {
      this.authorSpec.equation = (e.target as HTMLInputElement).value;
      this.renderAuthorTab(container);
    };
    container.querySelector<HTMLInputElement>('#authExpr')!.onchange = (e) => {
      this.authorSpec.metricExpr = (e.target as HTMLInputElement).value;
      this.renderAuthorTab(container);
    };

    container.querySelector('#authAddSlider')?.addEventListener('click', () => {
      if (this.authorSpec.sliders.length >= 4) return;
      const n = this.authorSpec.sliders.length + 1;
      const newSl: CustomLabSlider = { id: `x${n}`, label: `Param ${n}`, min: 0, max: 10, step: 0.5, value: 5 };
      this.authorSpec.sliders.push(newSl);
      this.authorValues[newSl.id] = newSl.value;
      this.renderAuthorTab(container);
    });
    container.querySelectorAll<HTMLButtonElement>('[data-del-sl]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.delSl);
        this.authorSpec.sliders.splice(idx, 1);
        this.resetAuthorValues();
        this.renderAuthorTab(container);
      };
    });
    container.querySelectorAll<HTMLInputElement>('[data-sl-idx]').forEach((inp) => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.slIdx);
        const k = inp.dataset.slK as keyof CustomLabSlider;
        const sl = this.authorSpec.sliders[idx];
        if (!sl) return;
        if (k === 'min' || k === 'max') {
          const val = Number(inp.value);
          if (Number.isFinite(val)) sl[k] = val;
        } else if (k === 'id') {
          const clean = inp.value.replace(/[^a-zA-Z0-9_]/g, '') || `x${idx + 1}`;
          sl.id = clean;
          this.resetAuthorValues();
        } else if (k === 'label') {
          sl.label = inp.value;
        }
        this.renderAuthorTab(container);
      };
    });

    container.querySelector('#authAddRule')?.addEventListener('click', () => {
      const rule: CustomLabRule = {
        comparator: '>=',
        threshold: 50,
        status: 'pass',
        zoneId: `rule-${this.authorSpec.rules.length + 1}`,
        headline: 'Target zone reached',
        detail: 'Condition met.',
      };
      this.authorSpec.rules.push(rule);
      this.renderAuthorTab(container);
    });
    container.querySelectorAll<HTMLButtonElement>('[data-del-rl]').forEach((btn) => {
      btn.onclick = () => {
        this.authorSpec.rules.splice(Number(btn.dataset.delRl), 1);
        this.renderAuthorTab(container);
      };
    });
    container.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-rl-idx]').forEach((el) => {
      el.onchange = () => {
        const idx = Number(el.dataset.rlIdx);
        const k = el.dataset.rlK as keyof CustomLabRule;
        const rl = this.authorSpec.rules[idx];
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
        this.renderAuthorTab(container);
      };
    });

    container.querySelectorAll<HTMLInputElement>('[data-run-sl]').forEach((rng) => {
      rng.oninput = () => {
        this.authorValues[rng.dataset.runSl!] = Number(rng.value);
        this.updateAuthorPreview(container);
      };
    });

    container.querySelector<HTMLSelectElement>('#authSweepSel')!.onchange = (e) => {
      this.authorSweepSliderId = (e.target as HTMLSelectElement).value;
      this.updateAuthorPreview(container);
    };

    container.querySelector<HTMLInputElement>('#authImportJson')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      void file.text().then((txt) => {
        try {
          const parsed = JSON.parse(txt);
          const check = validateCustomLabSpec(parsed);
          if (!check.valid) {
            this.authorError = check.errors.join(' ');
          } else {
            this.authorError = null;
            this.authorSpec = check.spec;
            this.resetAuthorValues();
          }
        } catch {
          this.authorError = 'Invalid JSON file.';
        }
        this.renderAuthorTab(container);
      });
    });

    container.querySelector('#authDownloadJson')?.addEventListener('click', () => {
      this.downloadFile(JSON.stringify(this.authorSpec, null, 2), `${this.authorSpec.id || 'custom-lab'}.json`, 'application/json');
    });

    const copyTsBtn = container.querySelector<HTMLButtonElement>('#authCopyTsBtn')!;
    copyTsBtn.onclick = () => {
      void navigator.clipboard?.writeText(generateChapterEpisodeTs(this.authorSpec));
      copyTsBtn.textContent = 'Copied TS ✓';
      setTimeout(() => (copyTsBtn.textContent = 'Copy TypeScript PR Boilerplate'), 1600);
    };

    const copyLinkBtn = container.querySelector<HTMLButtonElement>('#authCopyLinkBtn')!;
    copyLinkBtn.onclick = () => {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://visual-stem-atlas.vercel.app';
      const token = encodeCustomLabToken(this.authorSpec);
      void navigator.clipboard?.writeText(`${origin}/#/teach?tab=author&lab=${encodeURIComponent(token)}`);
      copyLinkBtn.textContent = 'Copied Lab Link ✓';
      setTimeout(() => (copyLinkBtn.textContent = 'Copy Shareable Lab Link'), 1600);
    };

    container.querySelector('#authPrintBtn')?.addEventListener('click', () => window.print());
  }

  private renderGuidesTab(container: HTMLElement): void {
    const targets =
      this.guidesFilter === 'all'
        ? CHAPTER_CATALOG.filter((c) => CHAPTER_GUIDES[c.id])
        : CHAPTER_CATALOG.filter((c) => c.id === this.guidesFilter && CHAPTER_GUIDES[c.id]);

    let idx = 1;
    const classroomCards = targets
      .flatMap((chEntry) =>
        (CHAPTER_GUIDES[chEntry.id]?.classroomUse ?? []).map(
          (c) => `<div class="use-item"><span class="use-n">${idx++}</span>${this.guidesFilter === 'all' ? `<span class="use-ch-tag">${esc(SUBJECT_MAP[chEntry.subject].name)} · ${esc(chEntry.title)}</span>` : ''}<h4>${esc(c.when)}</h4><p>${esc(c.what)}</p></div>`,
        ),
      )
      .join('');

    const mythCards = targets
      .flatMap((chEntry) =>
        (CHAPTER_GUIDES[chEntry.id]?.misconceptions ?? []).map(
          (m) => `<div class="myth">${this.guidesFilter === 'all' ? `<span class="myth-ch-tag">${esc(SUBJECT_MAP[chEntry.subject].name)} · ${esc(chEntry.title)}</span>` : ''}<p class="m"><span>Misconception</span>${esc(m.myth)}</p><p class="f"><span>Actually</span>${esc(m.fact)}</p></div>`,
        ),
      )
      .join('');

    container.innerHTML = `
      <div class="teach-ch-picker">
        <label for="eduGuideSel">Filter Classroom Tips &amp; Misconceptions</label>
        <select id="eduGuideSel">
          <option value="all"${this.guidesFilter === 'all' ? ' selected' : ''}>All ${CHAPTER_CATALOG.length} Chapters (${SUBJECTS.length} Subjects)</option>
          ${CHAPTER_CATALOG.map((c) => `<option value="${esc(c.id)}"${this.guidesFilter === c.id ? ' selected' : ''}>${esc(SUBJECT_MAP[c.subject].name)} · ${esc(c.title)}</option>`).join('')}
        </select>
      </div>
      <h3 class="sub">Suggested classroom use</h3>
      <div class="use-grid">${classroomCards}</div>
      <h3 class="sub">Common misconceptions</h3>
      <div class="myth-list">${mythCards}</div>
    `;

    container.querySelector<HTMLSelectElement>('#eduGuideSel')!.onchange = (e) => {
      this.guidesFilter = (e.target as HTMLSelectElement).value;
      this.renderGuidesTab(container);
    };
  }
}

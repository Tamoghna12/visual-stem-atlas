import { buildProofCard, formatProofCardText, type AssignmentSpec } from '../../core/assignment';
import { exportBatchGradebookCsv, parseBatchProofCards } from '../../core/educatorKit';
import { escapeHtml as esc } from '../../core/html';

export interface GraderTabState {
  graderText: string;
  graderExpAssign: string;
  graderExpSeed: string;
}

export function renderGraderTab(
  container: HTMLElement,
  state: GraderTabState,
  downloadFile: (content: string, filename: string, mime: string) => void,
): void {
  const summary = parseBatchProofCards(state.graderText, state.graderExpAssign, state.graderExpSeed);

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
            <input id="eduExpAssign" type="text" placeholder="e.g. LAB-AB12" value="${esc(state.graderExpAssign)}" />
          </label>
          <label class="tt-field">
            <span>Expected Variant Seed (optional)</span>
            <input id="eduExpSeed" type="text" placeholder="e.g. SEC-A" value="${esc(state.graderExpSeed)}" />
          </label>
        </div>
        <textarea id="eduGraderText" class="tt-textarea" rows="8" placeholder="Paste one or many student Proof Cards here (separated by blank lines or === stem·3d Completion Proof Card === headers)…">${esc(state.graderText)}</textarea>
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

    state.graderExpAssign = 'LAB-BIO4';
    state.graderExpSeed = 'SEC-A';
    state.graderText = [formatProofCardText(c1), formatProofCardText(c2), formatProofCardText(c3), c4Tampered].join('\n\n');
    renderGraderTab(container, state, downloadFile);
  });

  container.querySelector<HTMLInputElement>('#eduGraderFile')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    void file.text().then((txt) => {
      state.graderText = txt;
      renderGraderTab(container, state, downloadFile);
    });
  });
  container.querySelector<HTMLInputElement>('#eduExpAssign')!.oninput = (e) => {
    state.graderExpAssign = (e.target as HTMLInputElement).value;
  };
  container.querySelector<HTMLInputElement>('#eduExpSeed')!.oninput = (e) => {
    state.graderExpSeed = (e.target as HTMLInputElement).value;
  };
  container.querySelector<HTMLTextAreaElement>('#eduGraderText')!.oninput = (e) => {
    state.graderText = (e.target as HTMLTextAreaElement).value;
  };
  container.querySelector('#eduRunGradeBtn')?.addEventListener('click', () =>
    renderGraderTab(container, state, downloadFile),
  );
  container.querySelector('#eduClearGradeBtn')?.addEventListener('click', () => {
    state.graderText = '';
    renderGraderTab(container, state, downloadFile);
  });
  container.querySelector('#eduExportCsvBtn')?.addEventListener('click', () => {
    downloadFile(exportBatchGradebookCsv(summary), 'stem-atlas-gradebook.csv', 'text/csv');
  });
}

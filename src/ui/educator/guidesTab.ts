import { escapeHtml as esc } from '../../core/html';
import { CHAPTER_GUIDES } from '../../registry/curriculumIndex';
import { CHAPTER_CATALOG, SUBJECTS, SUBJECT_MAP } from '../../registry/subjects';

export interface GuidesTabState {
  guidesFilter: string;
}

export function renderGuidesTab(container: HTMLElement, state: GuidesTabState): void {
  const targets =
    state.guidesFilter === 'all'
      ? CHAPTER_CATALOG.filter((c) => CHAPTER_GUIDES[c.id])
      : CHAPTER_CATALOG.filter((c) => c.id === state.guidesFilter && CHAPTER_GUIDES[c.id]);

  let idx = 1;
  const classroomCards = targets
    .flatMap((chEntry) =>
      (CHAPTER_GUIDES[chEntry.id]?.classroomUse ?? []).map(
        (c) =>
          `<div class="use-item"><span class="use-n">${idx++}</span>${state.guidesFilter === 'all' ? `<span class="use-ch-tag">${esc(SUBJECT_MAP[chEntry.subject].name)} · ${esc(chEntry.title)}</span>` : ''}<h4>${esc(c.when)}</h4><p>${esc(c.what)}</p></div>`,
      ),
    )
    .join('');

  const mythCards = targets
    .flatMap((chEntry) =>
      (CHAPTER_GUIDES[chEntry.id]?.misconceptions ?? []).map(
        (m) =>
          `<div class="myth">${state.guidesFilter === 'all' ? `<span class="myth-ch-tag">${esc(SUBJECT_MAP[chEntry.subject].name)} · ${esc(chEntry.title)}</span>` : ''}<p class="m"><span>Misconception</span>${esc(m.myth)}</p><p class="f"><span>Actually</span>${esc(m.fact)}</p></div>`,
      ),
    )
    .join('');

  container.innerHTML = `
    <div class="teach-ch-picker">
      <label for="eduGuideSel">Filter Classroom Tips &amp; Misconceptions</label>
      <select id="eduGuideSel">
        <option value="all"${state.guidesFilter === 'all' ? ' selected' : ''}>All ${CHAPTER_CATALOG.length} Chapters (${SUBJECTS.length} Subjects)</option>
        ${CHAPTER_CATALOG.map((c) => `<option value="${esc(c.id)}"${state.guidesFilter === c.id ? ' selected' : ''}>${esc(SUBJECT_MAP[c.subject].name)} · ${esc(c.title)}</option>`).join('')}
      </select>
    </div>
    <h3 class="sub">Suggested classroom use</h3>
    <div class="use-grid">${classroomCards}</div>
    <h3 class="sub">Common misconceptions</h3>
    <div class="myth-list">${mythCards}</div>
  `;

  container.querySelector<HTMLSelectElement>('#eduGuideSel')!.onchange = (e) => {
    state.guidesFilter = (e.target as HTMLSelectElement).value;
    renderGuidesTab(container, state);
  };
}

import { AUTHOR_STARTER_TEMPLATES, decodeCustomLabToken } from '../core/authorKit';
import { escapeHtml as esc } from '../core/html';
import { CHAPTER_CATALOG } from '../registry/subjects';
import { renderAssignTab, type AssignTabState } from './educator/assignTab';
import { cloneLabSpec, renderAuthorTab, type AuthorTabState } from './educator/authorTab';
import { renderGraderTab, type GraderTabState } from './educator/graderTab';
import { renderGuidesTab, type GuidesTabState } from './educator/guidesTab';

type StudioTab = 'assign' | 'grader' | 'author' | 'guides';

export class EducatorStudioView {
  private activeTab: StudioTab = 'assign';
  private assignState: AssignTabState = {
    activeChapterId: 'ml-leakage-overfitting',
    assignTitle: '',
    assignSeed: '',
    assignEpisodes: [1, 2, 3, 4],
    embedGoal: '',
    embedEp: '',
  };
  private graderState: GraderTabState = {
    graderText: '',
    graderExpAssign: '',
    graderExpSeed: '',
  };
  private authorState: AuthorTabState = {
    authorSpec: cloneLabSpec(AUTHOR_STARTER_TEMPLATES[0]),
    authorValues: {},
    authorSweepSliderId: AUTHOR_STARTER_TEMPLATES[0].sliders[0].id,
    authorError: null,
  };
  private guidesState: GuidesTabState = {
    guidesFilter: 'all',
  };

  constructor(private root: HTMLElement) {
    this.resetAuthorValues();
    this.syncFromHash();
    this.render();
  }

  public setChapterId(chapterId: string): void {
    const ch = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.status === 'live');
    if (!ch) return;
    if (this.assignState.activeChapterId !== chapterId) {
      this.assignState.activeChapterId = chapterId;
      this.assignState.assignTitle = `${ch.title} Lab`;
      this.assignState.assignEpisodes = Array.from({ length: ch.episodeCount }, (_, i) => i + 1);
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
          this.authorState.authorSpec = decoded;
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
    this.authorState.authorValues = {};
    for (const s of this.authorState.authorSpec.sliders) {
      this.authorState.authorValues[s.id] = s.value;
    }
    this.authorState.authorSweepSliderId = this.authorState.authorSpec.sliders[0]?.id ?? '';
  }

  private downloadFile = (content: string, filename: string, mime: string): void => {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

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
    if (this.activeTab === 'assign') renderAssignTab(body, this.assignState);
    else if (this.activeTab === 'grader') renderGraderTab(body, this.graderState, this.downloadFile);
    else if (this.activeTab === 'author') renderAuthorTab(body, this.authorState, this.downloadFile);
    else renderGuidesTab(body, this.guidesState);
  }
}

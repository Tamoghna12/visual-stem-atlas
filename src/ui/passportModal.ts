import type { ProgressTracker } from '../core/progress';
import {
  buildMasteryCertificate,
  encodePassportToken,
  exportPassportJson,
  importPassportJson,
  renderMasteryCertificateSvg,
} from '../core/passport';

const LEARNER_NAME_KEY = 'stem_atlas_learner_name_v1';

import { escapeHtml as esc } from '../core/html';

/**
 * Zero-login Portable Learning Passport modal:
 * - Magic Sync Link (?passport=p1.*)
 * - JSON backup export & union-merge import
 * - Downloadable formative SVG Mastery Certificate (CERT-XXXXXX checksum)
 */
export class PassportModal {
  private overlay: HTMLDivElement | null = null;
  private previousFocus: HTMLElement | null = null;

  constructor(
    private progress: ProgressTracker,
    private onProgressChanged: () => void,
  ) {}

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.overlay) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
      return;
    }
    if (e.key === 'Tab') {
      const card = this.overlay.querySelector<HTMLElement>('.pp-card');
      if (!card) return;
      const focusables = [
        ...card.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !card.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !card.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  private getName(): string {
    try {
      return localStorage.getItem(LEARNER_NAME_KEY) ?? '';
    } catch {
      return '';
    }
  }

  private setName(name: string): void {
    try {
      localStorage.setItem(LEARNER_NAME_KEY, name.trim().slice(0, 64));
    } catch {
      // ignore
    }
  }

  public open(): void {
    const opener = document.activeElement as HTMLElement | null;
    this.close();
    this.previousFocus = opener;
    const state = this.progress.exportState();
    const name = this.getName();
    const cert = buildMasteryCertificate(state, name);

    const overlay = document.createElement('div');
    overlay.className = 'pp-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Learning Passport and Mastery Certificate');

    overlay.innerHTML = `
      <div class="pp-card">
        <div class="pp-head">
          <div>
            <span class="pp-badge">Zero-Login · Local-First</span>
            <h2>Learning Passport &amp; Certificate</h2>
          </div>
          <button type="button" class="pp-close" id="ppCloseBtn" aria-label="Close passport">&times;</button>
        </div>

        <div class="pp-stats">
          <div><strong>${cert.completedLabs}/${cert.totalLabs}</strong><span>3D Labs</span></div>
          <div><strong>${cert.disciplinesTouched}/${cert.totalDisciplines}</strong><span>Disciplines</span></div>
          <div><strong>${cert.debugAiSolved}/${cert.totalDebugAi}</strong><span>Debug the AI</span></div>
          <div><strong>${cert.sparksSolved}</strong><span>Daily Sparks</span></div>
        </div>

        <label class="pp-field">
          <span>Learner name (for certificate &amp; sync)</span>
          <input id="ppNameInput" type="text" maxlength="64" placeholder="e.g. Alex Chen" value="${esc(name)}" />
        </label>

        <div class="pp-cert-bar">
          <div>
            <small>Formative Integrity Checksum (deters casual edits; not cryptographic proctoring)</small>
            <code id="ppCertCode">${esc(cert.code)}</code>
          </div>
          <button id="ppDownloadCertBtn" class="btn-ink sm" type="button">Download Cert (.svg)</button>
        </div>

        <div class="pp-actions">
          <button id="ppCopySyncBtn" class="btn-line sm" type="button">Copy Magic Sync Link</button>
          <button id="ppExportBtn" class="btn-line sm" type="button">Export JSON Backup</button>
          <label class="btn-line sm pp-file-lbl" tabindex="0">
            Import JSON
            <input id="ppImportInput" type="file" accept=".json,application/json" hidden />
          </label>
        </div>

        <p id="ppStatus" class="pp-status" role="status" aria-live="polite">
          Your progress stays in your browser unless you copy a sync link or export a backup.
        </p>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });
    document.body.appendChild(overlay);
    this.overlay = overlay;
    document.addEventListener('keydown', this.handleKeyDown);

    const nameInput = overlay.querySelector<HTMLInputElement>('#ppNameInput')!;
    nameInput.value = name;
    const codeEl = overlay.querySelector<HTMLElement>('#ppCertCode')!;
    const statusEl = overlay.querySelector<HTMLElement>('#ppStatus')!;
    const importLabel = overlay.querySelector<HTMLLabelElement>('.pp-file-lbl');
    const importInput = overlay.querySelector<HTMLInputElement>('#ppImportInput');
    importLabel?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        importInput?.click();
      }
    });
    requestAnimationFrame(() => nameInput.focus());

    nameInput.addEventListener('input', () => {
      this.setName(nameInput.value);
      const updated = buildMasteryCertificate(this.progress.exportState(), nameInput.value);
      codeEl.textContent = updated.code;
    });

    overlay.querySelector('#ppCloseBtn')?.addEventListener('click', () => this.close());

    overlay.querySelector('#ppCopySyncBtn')?.addEventListener('click', (e) => {
      const token = encodePassportToken(this.progress.exportState(), nameInput.value);
      const url = `${location.origin}/?passport=${encodeURIComponent(token)}`;
      void navigator.clipboard?.writeText(url);
      const btn = e.currentTarget as HTMLButtonElement;
      btn.textContent = 'Sync Link Copied ✓';
      statusEl.textContent = 'Open that link on any device to non-destructively merge your progress.';
      setTimeout(() => {
        btn.textContent = 'Copy Magic Sync Link';
      }, 1800);
    });

    overlay.querySelector('#ppExportBtn')?.addEventListener('click', () => {
      const json = exportPassportJson(this.progress.exportState(), nameInput.value);
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `visual-stem-atlas-passport-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      statusEl.textContent = 'JSON backup downloaded.';
    });

    overlay.querySelector<HTMLInputElement>('#ppImportInput')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const res = importPassportJson(this.progress, text);
      if (res.ok) {
        if (res.name) {
          this.setName(res.name);
          nameInput.value = res.name;
        }
        this.onProgressChanged();
        const refreshed = buildMasteryCertificate(this.progress.exportState(), nameInput.value);
        codeEl.textContent = refreshed.code;
        statusEl.textContent = `Merged +${res.addedEpisodes} labs, +${res.addedDebugAi} Debug-AI, +${res.addedSparks} sparks.`;
      } else {
        statusEl.textContent = res.error ?? 'Could not import passport JSON.';
      }
    });

    overlay.querySelector('#ppDownloadCertBtn')?.addEventListener('click', () => {
      const latest = buildMasteryCertificate(this.progress.exportState(), nameInput.value);
      const svg = renderMasteryCertificateSvg(latest);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `visual-stem-atlas-certificate-${latest.code}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      statusEl.textContent = `Certificate ${latest.code} downloaded.`;
    });
  }

  public close(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    const hadOverlay = Boolean(this.overlay);
    this.overlay?.remove();
    this.overlay = null;
    if (hadOverlay && this.previousFocus && this.previousFocus.isConnected) {
      this.previousFocus.focus();
    }
    this.previousFocus = null;
  }
}

import type { ProgressTracker } from '../core/progress';
import { getDueReviews } from '../core/spacedReview';
import { EPISODE_EQUATIONS } from '../registry/equations';
import { EPISODE_HOOKS } from '../registry/hooks';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * Spaced-review reminder on the home page: recall first, reveal, then rate.
 * Rating records the outcome, which moves or resets the review schedule.
 */
export function renderHomeReview(
  root: HTMLElement,
  progress: ProgressTracker,
  onOpenLab: (chapterId: string, episodeIndex: number) => void,
): void {
  const due = getDueReviews(progress);
  const item = due[0];
  root.hidden = !item;
  if (!item) {
    root.innerHTML = '';
    return;
  }
  const key = `${item.chapterId}/${item.episodeId}`;
  const eq = EPISODE_EQUATIONS[key];
  const hook = EPISODE_HOOKS[key];
  root.innerHTML = `
    <strong>${due.length} lesson${due.length === 1 ? '' : 's'} ready to review</strong>
    <p>${esc(item.chapterTitle)}, episode ${item.episodeNumber}: ${esc(hook?.headline ?? 'Explain the main idea to yourself before you check.')}</p>
    <div class="hr-answer" hidden>
      ${eq ? `<code>${esc(eq.formula)}</code>` : ''}
      <p>${esc(hook?.application ?? '')}</p>
    </div>
    <div class="hr-actions">
      <button type="button" class="btn-ink sm" data-review="reveal">Check my recall</button>
      <button type="button" class="btn-line sm" data-review="yes" hidden>I remembered it</button>
      <button type="button" class="btn-line sm" data-review="no" hidden>Practise in 3D</button>
    </div>
  `;
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`[data-review="${name}"]`)!;
  button('reveal').onclick = () => {
    root.querySelector<HTMLElement>('.hr-answer')!.hidden = false;
    button('reveal').hidden = true;
    button('yes').hidden = false;
    button('no').hidden = false;
  };
  button('yes').onclick = () => {
    progress.recordReviewOutcome(item.chapterId, item.episodeId, true);
    renderHomeReview(root, progress, onOpenLab);
  };
  button('no').onclick = () => {
    progress.recordReviewOutcome(item.chapterId, item.episodeId, false);
    renderHomeReview(root, progress, onOpenLab);
    onOpenLab(item.chapterId, item.episodeIndex);
  };
}

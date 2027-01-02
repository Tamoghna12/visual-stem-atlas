// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { ProgressTracker } from '../core/progress';
import { renderHomeReview } from '../ui/homeReview';

describe('home review reminder', () => {
  beforeEach(() => localStorage.clear());

  it('stays hidden until a lesson is due, then clears once rated', () => {
    const root = document.createElement('div');
    const progress = new ProgressTracker();
    renderHomeReview(root, progress, () => {});
    expect(root.hidden).toBe(true);

    progress.markCompleted('central-dogma', 'blueprint', Date.now() - 2 * 86_400_000);
    renderHomeReview(root, progress, () => {});
    expect(root.hidden).toBe(false);

    root.querySelector<HTMLButtonElement>('[data-review="reveal"]')!.click();
    root.querySelector<HTMLButtonElement>('[data-review="yes"]')!.click();
    expect(root.hidden).toBe(true);
    expect(progress.getEpisodeRecord('central-dogma', 'blueprint')?.reviewStage).toBe(1);
  });
});

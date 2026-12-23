import type { ProgressTracker } from './progress';
import { CHAPTER_CATALOG } from '../registry/subjects';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 21] as const;
const DAY_MS = 86_400_000;

export interface DueReviewItem {
  chapterId: string;
  chapterTitle: string;
  episodeId: string;
  episodeIndex: number;
  episodeNumber: number;
  reviewStage: number;
  nextReviewAt: string;
}

/**
 * Compute next fixed 4-step review schedule (1d -> 3d -> 7d -> 21d -> mastered).
 * Missing a review resets stage back to 0 (+1 day).
 */
export function computeNextReview(
  currentStage: number,
  passedFirstTry: boolean,
  nowMs: number = Date.now(),
): { nextStage: number; nextReviewAt: string | null } {
  if (!passedFirstTry) {
    return {
      nextStage: 0,
      nextReviewAt: new Date(nowMs + REVIEW_INTERVAL_DAYS[0] * DAY_MS).toISOString(),
    };
  }
  const nextStage = Math.min(REVIEW_INTERVAL_DAYS.length, Math.max(0, currentStage) + 1);
  if (nextStage >= REVIEW_INTERVAL_DAYS.length) {
    return { nextStage: REVIEW_INTERVAL_DAYS.length, nextReviewAt: null };
  }
  const days = REVIEW_INTERVAL_DAYS[nextStage];
  return {
    nextStage,
    nextReviewAt: new Date(nowMs + days * DAY_MS).toISOString(),
  };
}

/** Return all episodes due for a 30-second transfer review at nowMs (Explore mode only) */
export function getDueReviews(progress: ProgressTracker, nowMs: number = Date.now()): DueReviewItem[] {
  const due: DueReviewItem[] = [];
  for (const ch of CHAPTER_CATALOG) {
    const guide = CHAPTER_GUIDES[ch.id];
    if (!guide) continue;
    guide.episodes.forEach((ep, idx) => {
      const rec = progress.getEpisodeRecord(ch.id, ep.episodeId);
      if (!rec || !rec.nextReviewAt) return;
      const dueMs = Date.parse(rec.nextReviewAt);
      if (Number.isFinite(dueMs) && dueMs <= nowMs) {
        due.push({
          chapterId: ch.id,
          chapterTitle: ch.title,
          episodeId: ep.episodeId,
          episodeIndex: idx,
          episodeNumber: idx + 1,
          reviewStage: rec.reviewStage,
          nextReviewAt: rec.nextReviewAt,
        });
      }
    });
  }
  return due.sort((a, b) => Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt));
}

export function getDueChapterIds(progress: ProgressTracker, nowMs: number = Date.now()): Set<string> {
  return new Set(getDueReviews(progress, nowMs).map((d) => d.chapterId));
}

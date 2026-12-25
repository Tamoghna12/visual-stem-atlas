import { computeNextReview, REVIEW_INTERVAL_DAYS } from './spacedReview';

const STORAGE_KEY_V1 = 'stem_visual_progress_v1';
const STORAGE_KEY_V2 = 'stem_visual_progress_v2';
const DAY_MS = 86_400_000;

export interface EpisodeProgressRecord {
  completedAt: string;
  firstTry: number;
  totalChecks: number;
  failureStatesExplored: number;
  reviewStage: number; // 0..4 (4 = mastered)
  nextReviewAt: string | null;
}

interface ProgressStateV1 {
  completedEpisodes: Record<string, boolean>;
  quizScores?: Record<string, { firstTry: number; total: number }>;
  dailySparks?: Record<string, { attempts: number; solvedAt: string }>;
  lastVisited?: { chapterId: string; episodeId: string };
}

export interface DiagnosticHistoryEntry {
  track: string;
  completedAt: string;
  accuracyPct: number;
  blindspotsCount: number;
  topChapterId?: string;
}

export interface ProgressStateV2 {
  version: 2;
  completedEpisodes: Record<string, boolean>;
  episodeRecords: Record<string, EpisodeProgressRecord>;
  quizScores: Record<string, { firstTry: number; total: number }>;
  dailySparks: Record<string, { attempts: number; solvedAt: string }>;
  debugAiSolved?: Record<string, boolean>;
  diagnosticHistory?: DiagnosticHistoryEntry[];
  lastVisited?: { chapterId: string; episodeId: string };
}

export class ProgressTracker {
  private state: ProgressStateV2;

  constructor() {
    this.state = this.load();
  }

  private emptyState(): ProgressStateV2 {
    return {
      version: 2,
      completedEpisodes: {},
      episodeRecords: {},
      quizScores: {},
      dailySparks: {},
    };
  }

  private load(): ProgressStateV2 {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<ProgressStateV2>;
        return {
          version: 2,
          completedEpisodes: parsed.completedEpisodes ?? {},
          episodeRecords: parsed.episodeRecords ?? {},
          quizScores: parsed.quizScores ?? {},
          dailySparks: parsed.dailySparks ?? {},
          debugAiSolved: parsed.debugAiSolved ?? {},
          diagnosticHistory: Array.isArray(parsed.diagnosticHistory) ? parsed.diagnosticHistory.slice(-10) : [],
          lastVisited: parsed.lastVisited,
        };
      }

      // Non-destructive migration from v1 -> v2 (keeps v1 key intact for rollback)
      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const v1 = JSON.parse(rawV1) as Partial<ProgressStateV1>;
        const now = Date.now();
        const nowIso = new Date(now).toISOString();
        const nextIso = new Date(now + REVIEW_INTERVAL_DAYS[0] * DAY_MS).toISOString();
        const completed = v1.completedEpisodes ?? {};
        const scores = v1.quizScores ?? {};
        const episodeRecords: Record<string, EpisodeProgressRecord> = {};

        for (const [key, isDone] of Object.entries(completed)) {
          if (!isDone) continue;
          const sc = scores[key];
          episodeRecords[key] = {
            completedAt: nowIso,
            firstTry: sc?.firstTry ?? 0,
            totalChecks: sc?.total ?? 0,
            failureStatesExplored: 0,
            reviewStage: 0,
            nextReviewAt: nextIso,
          };
        }

        const migrated: ProgressStateV2 = {
          version: 2,
          completedEpisodes: completed,
          episodeRecords,
          quizScores: scores,
          dailySparks: v1.dailySparks ?? {},
          lastVisited: v1.lastVisited,
        };
        this.state = migrated;
        this.save();
        return migrated;
      }

      return this.emptyState();
    } catch {
      return this.emptyState();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors in private/restricted mode
    }
  }

  public markCompleted(chapterId: string, episodeId: string, nowMs: number = Date.now()): void {
    const key = `${chapterId}/${episodeId}`;
    this.state.completedEpisodes[key] = true;
    this.state.lastVisited = { chapterId, episodeId };

    const existing = this.state.episodeRecords[key];
    if (!existing) {
      const sc = this.state.quizScores[key];
      this.state.episodeRecords[key] = {
        completedAt: new Date(nowMs).toISOString(),
        firstTry: sc?.firstTry ?? 0,
        totalChecks: sc?.total ?? 0,
        failureStatesExplored: 0,
        reviewStage: 0,
        nextReviewAt: new Date(nowMs + REVIEW_INTERVAL_DAYS[0] * DAY_MS).toISOString(),
      };
    }
    this.save();
  }

  public recordEpisodeAttempt(
    chapterId: string,
    episodeId: string,
    telemetry: { firstTry?: number; totalChecks?: number; failureStatesExplored?: number },
    nowMs: number = Date.now(),
  ): void {
    const key = `${chapterId}/${episodeId}`;
    const existing = this.state.episodeRecords[key] ?? {
      completedAt: new Date(nowMs).toISOString(),
      firstTry: 0,
      totalChecks: 0,
      failureStatesExplored: 0,
      reviewStage: 0,
      nextReviewAt: new Date(nowMs + REVIEW_INTERVAL_DAYS[0] * DAY_MS).toISOString(),
    };
    this.state.episodeRecords[key] = {
      ...existing,
      firstTry: Math.max(existing.firstTry, telemetry.firstTry ?? existing.firstTry),
      totalChecks: Math.max(existing.totalChecks, telemetry.totalChecks ?? existing.totalChecks),
      failureStatesExplored: Math.max(
        existing.failureStatesExplored,
        telemetry.failureStatesExplored ?? existing.failureStatesExplored,
      ),
    };
    this.save();
  }

  public recordReviewOutcome(
    chapterId: string,
    episodeId: string,
    passedFirstTry: boolean,
    nowMs: number = Date.now(),
  ): void {
    const key = `${chapterId}/${episodeId}`;
    const existing = this.state.episodeRecords[key];
    if (!existing) return;
    const { nextStage, nextReviewAt } = computeNextReview(existing.reviewStage, passedFirstTry, nowMs);
    this.state.episodeRecords[key] = {
      ...existing,
      reviewStage: nextStage,
      nextReviewAt,
    };
    this.save();
  }

  public getEpisodeRecord(chapterId: string, episodeId: string): EpisodeProgressRecord | undefined {
    return this.state.episodeRecords[`${chapterId}/${episodeId}`];
  }

  public recordDebugAiSolved(caseId: string): void {
    if (!this.state.debugAiSolved) this.state.debugAiSolved = {};
    this.state.debugAiSolved[caseId] = true;
    this.save();
  }

  public isDebugAiSolved(caseId: string): boolean {
    return Boolean(this.state.debugAiSolved?.[caseId]);
  }

  public getDebugAiSolvedCount(): number {
    return Object.values(this.state.debugAiSolved ?? {}).filter(Boolean).length;
  }

  public isCompleted(chapterId: string, episodeId: string): boolean {
    return Boolean(this.state.completedEpisodes[`${chapterId}/${episodeId}`]);
  }

  public getChapterCompletedCount(chapterId: string, episodeIds: string[]): number {
    return episodeIds.filter((ep) => this.isCompleted(chapterId, ep)).length;
  }

  public getTotalCompletedCount(): number {
    return Object.values(this.state.completedEpisodes).filter(Boolean).length;
  }

  public recordQuizScore(chapterId: string, episodeId: string, firstTry: number, total: number): void {
    const key = `${chapterId}/${episodeId}`;
    this.state.quizScores[key] = { firstTry, total };
    if (this.state.episodeRecords[key]) {
      this.state.episodeRecords[key].firstTry = firstTry;
      this.state.episodeRecords[key].totalChecks = total;
    }
    this.save();
  }

  public getQuizScore(chapterId: string, episodeId: string): { firstTry: number; total: number } | undefined {
    return this.state.quizScores[keyOf(chapterId, episodeId)];
  }

  public recordSparkSolved(dayKey: string, attempts: number): void {
    if (!this.state.dailySparks[dayKey]) {
      this.state.dailySparks[dayKey] = { attempts, solvedAt: new Date().toISOString() };
      this.save();
    }
  }

  public getSparkRecord(dayKey: string): { attempts: number; solvedAt: string } | undefined {
    return this.state.dailySparks[dayKey];
  }

  public getSparkStreak(todayKey: string): number {
    const map = this.state.dailySparks;
    const parts = todayKey.split('-').map(Number);
    if (parts.length !== 3) return 0;
    let cur = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    let streak = 0;

    const toKey = (ms: number) => {
      const d = new Date(ms);
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    };
    if (!map[toKey(cur)]) {
      cur -= DAY_MS;
    }
    while (map[toKey(cur)]) {
      streak += 1;
      cur -= DAY_MS;
    }
    return streak;
  }

  public setLastVisited(chapterId: string, episodeId: string): void {
    this.state.lastVisited = { chapterId, episodeId };
    this.save();
  }

  public getLastVisited(): { chapterId: string; episodeId: string } | undefined {
    return this.state.lastVisited;
  }

  public getSparkCount(): number {
    return Object.keys(this.state.dailySparks).length;
  }

  public recordDiagnosticResult(entry: Omit<DiagnosticHistoryEntry, 'completedAt'> & { completedAt?: string }): void {
    const history = Array.isArray(this.state.diagnosticHistory) ? [...this.state.diagnosticHistory] : [];
    history.push({
      track: entry.track,
      completedAt: entry.completedAt ?? new Date().toISOString(),
      accuracyPct: entry.accuracyPct,
      blindspotsCount: entry.blindspotsCount,
      ...(entry.topChapterId ? { topChapterId: entry.topChapterId } : {}),
    });
    this.state.diagnosticHistory = history.slice(-10);
    this.save();
  }

  public getLatestDiagnostic(): DiagnosticHistoryEntry | undefined {
    const history = this.state.diagnosticHistory;
    if (!history || history.length === 0) return undefined;
    return history[history.length - 1];
  }

  public exportState(): ProgressStateV2 {
    return JSON.parse(JSON.stringify(this.state)) as ProgressStateV2;
  }

  /**
   * Non-destructive union merge used by Portable Learning Passport sync links & JSON imports.
   * Never deletes locally completed episodes or lowers recorded scores.
   */
  public mergeState(incoming: Partial<ProgressStateV2>): {
    addedEpisodes: number;
    addedDebugAi: number;
    addedSparks: number;
  } {
    let addedEpisodes = 0;
    let addedDebugAi = 0;
    let addedSparks = 0;

    for (const [key, isDone] of Object.entries(incoming.completedEpisodes ?? {})) {
      if (!isDone) continue;
      if (!this.state.completedEpisodes[key]) {
        this.state.completedEpisodes[key] = true;
        addedEpisodes += 1;
      }
    }

    for (const [key, rec] of Object.entries(incoming.episodeRecords ?? {})) {
      const existing = this.state.episodeRecords[key];
      if (!existing) {
        this.state.episodeRecords[key] = { ...rec };
      } else {
        this.state.episodeRecords[key] = {
          completedAt: existing.completedAt < rec.completedAt ? existing.completedAt : rec.completedAt,
          firstTry: Math.max(existing.firstTry, rec.firstTry),
          totalChecks: Math.max(existing.totalChecks, rec.totalChecks),
          failureStatesExplored: Math.max(existing.failureStatesExplored, rec.failureStatesExplored),
          reviewStage: Math.max(existing.reviewStage, rec.reviewStage),
          nextReviewAt: existing.nextReviewAt ?? rec.nextReviewAt,
        };
      }
    }

    for (const [key, sc] of Object.entries(incoming.quizScores ?? {})) {
      const existing = this.state.quizScores[key];
      if (!existing || sc.firstTry > existing.firstTry || sc.total > existing.total) {
        this.state.quizScores[key] = {
          firstTry: Math.max(existing?.firstTry ?? 0, sc.firstTry),
          total: Math.max(existing?.total ?? 0, sc.total),
        };
      }
    }

    if (!this.state.debugAiSolved) this.state.debugAiSolved = {};
    for (const [caseId, solved] of Object.entries(incoming.debugAiSolved ?? {})) {
      if (!solved) continue;
      if (!this.state.debugAiSolved[caseId]) {
        this.state.debugAiSolved[caseId] = true;
        addedDebugAi += 1;
      }
    }

    for (const [dayKey, rec] of Object.entries(incoming.dailySparks ?? {})) {
      if (!this.state.dailySparks[dayKey]) {
        this.state.dailySparks[dayKey] = { ...rec };
        addedSparks += 1;
      }
    }

    if (Array.isArray(incoming.diagnosticHistory) && incoming.diagnosticHistory.length > 0) {
      const merged = [...(this.state.diagnosticHistory ?? [])];
      const seen = new Set(merged.map((x) => x.completedAt));
      for (const h of incoming.diagnosticHistory) {
        if (h && typeof h.completedAt === 'string' && !seen.has(h.completedAt)) {
          merged.push({ ...h });
          seen.add(h.completedAt);
        }
      }
      merged.sort((a, b) => a.completedAt.localeCompare(b.completedAt));
      this.state.diagnosticHistory = merged.slice(-10);
    }

    if (!this.state.lastVisited && incoming.lastVisited) {
      this.state.lastVisited = { ...incoming.lastVisited };
    }

    this.save();
    return { addedEpisodes, addedDebugAi, addedSparks };
  }
}

function keyOf(chapterId: string, episodeId: string): string {
  return `${chapterId}/${episodeId}`;
}

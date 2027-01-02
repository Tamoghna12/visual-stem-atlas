import { describe, expect, it } from 'vitest';
import {
  DIAGNOSTIC_ITEMS,
  DIAGNOSTIC_TRACKS,
  buildDiagnosticReport,
  createDiagnosticSession,
  decodeDiagnosticReportToken,
  recordDiagnosticAnswer,
  renderDiagnosticProfileSvg,
  selectNextDiagnosticItem,
} from '../diagnostic/diagnosticEngine';
import { ProgressTracker } from '../core/progress';
import { handleMcpMessage } from '../harness/mcpServer';
import { CHAPTER_GUIDES } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG, SUBJECTS } from '../registry/subjects';

const itemById = (id: string) => DIAGNOSTIC_ITEMS.find((i) => i.id === id)!;
const rightKey = (id: string) => itemById(id).answerKey;
const wrongKey = (id: string) => itemById(id).options.find((o) => o.key !== rightKey(id))!.key;

describe('Wave 3: Adaptive 5-Min Diagnostic', () => {
  it('validates all 32 diagnostic items map cleanly to live chapters and episodes', () => {
    expect(DIAGNOSTIC_ITEMS).toHaveLength(32);
    expect(DIAGNOSTIC_TRACKS).toHaveLength(10);

    const liveIds = new Set(CHAPTER_CATALOG.filter((c) => c.status === 'live').map((c) => c.id));
    for (const s of SUBJECTS) {
      const items = DIAGNOSTIC_ITEMS.filter((i) => i.subject === s.id);
      expect(items, `Expected 4 items for ${s.id}`).toHaveLength(4);
      expect(items.map((i) => i.tier).sort()).toEqual([1, 2, 3, 4]);
    }

    const ids = new Set<string>();
    for (const item of DIAGNOSTIC_ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(liveIds.has(item.chapterId), `Invalid chapterId ${item.chapterId}`).toBe(true);
      const guide = CHAPTER_GUIDES[item.chapterId];
      expect(guide.episodes[item.episodeIndex]?.episodeId).toBe(item.episodeId);
      expect(item.options.some((o) => o.key === item.answerKey)).toBe(true);
      for (const opt of item.options) {
        if (opt.key !== item.answerKey) {
          expect(opt.whyWrong?.length ?? 0).toBeGreaterThan(5);
        }
      }
    }
  });

  it('adapts theta, respects maxQuestions, detects overconfident blindspots, and round-trips d2 token', () => {
    let st = createDiagnosticSession('phd-bio-ai');
    expect(st.maxQuestions).toBe(8);

    const first = selectNextDiagnosticItem(st)!;
    expect(first).not.toBeNull();
    // Answer correctly with high confidence -> theta increases
    st = recordDiagnosticAnswer(st, first.id, first.answerKey, 'high').nextState;
    expect(st.globalTheta).toBeGreaterThan(0);

    const second = selectNextDiagnosticItem(st)!;
    const wrongOpt = second.options.find((o) => o.key !== second.answerKey)!;
    // Answer wrong with high confidence -> blindspot recorded
    st = recordDiagnosticAnswer(st, second.id, wrongOpt.key, 'high').nextState;

    while (selectNextDiagnosticItem(st)) {
      const nxt = selectNextDiagnosticItem(st)!;
      st = recordDiagnosticAnswer(st, nxt.id, nxt.answerKey, 'medium').nextState;
    }
    expect(st.answers).toHaveLength(8);
    expect(selectNextDiagnosticItem(st)).toBeNull();

    const report = buildDiagnosticReport(st, 'https://visual-stem-atlas.vercel.app');
    expect(report.blindspotsCount).toBe(1);
    expect(report.prescriptions[0].overconfidentBlindspot).toBe(true);
    expect(report.markdownPlan).toContain('&goal=');
    expect(report.shareToken.startsWith('d2.')).toBe(true);

    const decoded = decodeDiagnosticReportToken(report.shareToken);
    expect(decoded?.answers).toHaveLength(8);

    const svg = renderDiagnosticProfileSvg(report);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Blindspots 1');
  });

  it('persists diagnosticHistory in ProgressTracker and merges cleanly', () => {
    const t = new ProgressTracker();
    t.recordDiagnosticResult({
      track: 'phd-bio-ai',
      completedAt: '2026-12-25T18:00:00.000Z',
      accuracyPct: 75,
      blindspotsCount: 1,
      topChapterId: 'ml-leakage-overfitting',
    });
    expect(t.getLatestDiagnostic()?.accuracyPct).toBe(75);

    const other = new ProgressTracker();
    const res = other.mergeState({
      diagnosticHistory: [
        {
          track: 'full-stem',
          completedAt: '2026-12-25T18:05:00.000Z',
          accuracyPct: 80,
          blindspotsCount: 0,
        },
      ],
    });
    expect(res).toBeDefined();
    expect(other.getLatestDiagnostic()?.track).toBe('full-stem');
  });

  it('serves MCP tool atlas_diagnose_gaps in both starter and scored modes', async () => {
    const qResp = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 21,
      method: 'tools/call',
      params: { name: 'atlas_diagnose_gaps', arguments: { track: 'phd-bio-ai' } },
    });
    const qPayload = JSON.parse((qResp?.result as any).content[0].text);
    expect(qPayload.mode).toBe('questions');
    expect(qPayload.questions[0].answerKey).toBeUndefined();
    expect(qPayload.diagnosticUrl).toContain('#/diagnostic?track=phd-bio-ai');

    const sResp = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 22,
      method: 'tools/call',
      params: {
        name: 'atlas_diagnose_gaps',
        arguments: {
          track: 'bio-ai',
          answers: [
            { itemId: 'diag-bioai-1', chosenKey: wrongKey('diag-bioai-1'), confidence: 'high' },
            { itemId: 'diag-bioai-2', chosenKey: rightKey('diag-bioai-2'), confidence: 'high' },
          ],
        },
      },
    });
    const sPayload = JSON.parse((sResp?.result as any).content[0].text);
    expect(sPayload.mode).toBe('report');
    expect(sPayload.blindspotsCount).toBe(1);
    expect(sPayload.prescriptions[0].sandboxUrl).toContain('goal=');
    expect(sPayload.prescriptions[0].calculatorUrl).toContain('#/tools?tool=leakage');
  });
});

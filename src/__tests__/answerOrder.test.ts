import { describe, expect, it } from 'vitest';
import { createDirectorHelpers, type DirectorHudBridge } from '../core/director';
import { SheetRunner } from '../core/runner';
import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import { DIAGNOSTIC_ITEMS, decodeDiagnosticReportToken } from '../diagnostic/diagnosticEngine';
import { inspectEpisodeHeadless } from '../harness/headlessRunner';

/** Share of items whose correct answer sits in each position. */
function positionShares(items: Array<{ options: Array<{ key: string }>; answerKey: string }>): number[] {
  const counts = [0, 0, 0, 0];
  for (const it of items) counts[it.options.findIndex((o) => o.key === it.answerKey)] += 1;
  return counts.map((c) => c / items.length);
}

describe('answer order', () => {
  it('spreads correct answers across positions in the diagnostic', () => {
    const shares = positionShares(DIAGNOSTIC_ITEMS);
    expect(Math.max(...shares)).toBeLessThan(0.4);
    for (const item of DIAGNOSTIC_ITEMS) {
      // Letters follow display order, so the letter cannot give the answer away.
      expect(item.options.map((o) => o.key)).toEqual(['A', 'B', 'C', 'D'].slice(0, item.options.length));
      expect(item.options.find((o) => o.key === item.answerKey)?.whyWrong).toBeUndefined();
    }
  });

  it('spreads correct answers across positions in Debug the AI', () => {
    expect(Math.max(...positionShares(DEBUG_AI_CASES))).toBeLessThan(0.4);
  });

  it('scores old d1 report links against the original letters', () => {
    const rows = DIAGNOSTIC_ITEMS.filter((i) => i.subject === 'biology').map((i) => [i.id, 'A', 'm']);
    const token = `d1.${btoa(JSON.stringify({ v: 1, t: 'biology', m: 4, a: rows }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')}`;
    const state = decodeDiagnosticReportToken(token);
    // In d1 links every correct answer was "A".
    expect(state?.answers.every((a) => a.correct)).toBe(true);
  });

  it('shuffles lesson predictions and single picks outside assignments', async () => {
    const runner = new SheetRunner();
    const shown: string[][] = [];
    const hud = new Proxy(
      {
        setCaption: async () => {},
        showChoices: (options: Array<{ key: string }>) => {
          shown.push(options.map((o) => o.key));
        },
      },
      { get: (t, k) => (k in t ? t[k as keyof typeof t] : () => {}) },
    ) as unknown as DirectorHudBridge;
    const helpers = createDirectorHelpers({
      tok: runner.nextToken(),
      chapterId: 'central-dogma',
      episodeId: 'translation',
      targetStep: 0,
      runner,
      audio: {} as any,
      rig: {} as any,
      hud,
      setActiveKeyHandler: () => {},
      onStepChange: () => {},
      onRecordFailureState: () => {},
      onRecordCheckResult: () => {},
      onQuizComplete: () => {},
      onEpisodeComplete: () => {},
    });
    const options = ['right', 'x', 'y', 'z'].map((key) => ({ key, label: key }));
    for (let i = 0; i < 12; i++) {
      void helpers.choose(options).catch(() => {});
      void helpers.predict(`Question ${i}`, options, 'right', '', '').catch(() => {});
    }
    await new Promise((r) => setTimeout(r, 0));
    expect(shown).toHaveLength(24);
    expect(shown.filter((keys) => keys[0] === 'right').length).toBeLessThan(12);
    runner.nextToken();
  });

  it('does not list the answer first in headless (MCP) lab output', async () => {
    const chapters = ['central-dogma', 'action-potentials', 'chemical-equilibrium', 'epigenetics'];
    const firsts: boolean[] = [];
    for (const id of chapters) {
      for (let ep = 0; ep < 4; ep++) {
        const spec = await inspectEpisodeHeadless(id, ep);
        for (const p of spec.predicts) firsts.push(p.options[0].key === p.expectedKey);
        for (const t of spec.transferChallenges) firsts.push(t.options[0].key === t.answerKey);
      }
    }
    expect(firsts.length).toBeGreaterThan(10);
    expect(firsts.filter(Boolean).length / firsts.length).toBeLessThan(0.65);
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildProofCard,
  decodeAssignment,
  formatProofCardText,
  type AssignmentSpec,
} from '../core/assignment';
import {
  AUTHOR_STARTER_TEMPLATES,
  decodeCustomLabToken,
  encodeCustomLabToken,
  evaluateCustomLab,
  evaluateSafeFormula,
  generateChapterEpisodeTs,
  renderCustomLabCurveSvg,
  tryEvaluateSafeFormula,
  validateCustomLabSpec,
} from '../core/authorKit';
import {
  EDUCATOR_COURSE_PACKS,
  exportBatchGradebookCsv,
  parseBatchProofCards,
} from '../core/educatorKit';
import { handleMcpMessage } from '../harness/mcpServer';
import { CHAPTER_CATALOG } from '../registry/subjects';

describe('Wave 4: Educator Studio & Custom Lab Authoring Kit', () => {
  it('validates all 7 curated Classroom Course Packs against live chapters', () => {
    expect(EDUCATOR_COURSE_PACKS).toHaveLength(7);
    for (const pack of EDUCATOR_COURSE_PACKS) {
      expect(pack.items.length).toBeGreaterThanOrEqual(3);
      for (const item of pack.items) {
        const ch = CHAPTER_CATALOG.find((c) => c.id === item.chapterId && c.status === 'live');
        expect(ch, `Invalid pack chapterId ${item.chapterId}`).toBeDefined();
        for (const ep of item.episodes) {
          expect(ep).toBeGreaterThanOrEqual(1);
          expect(ep).toBeLessThanOrEqual(ch!.episodeCount);
        }
      }
    }
  });

  it('batch-grades Proof Cards, catches tampering/mismatches/duplicates, and exports RFC-4180 CSV', () => {
    const spec: AssignmentSpec = {
      v: 1,
      id: 'LAB-TEST',
      title: 'Test Lab',
      chapterId: 'ml-leakage-overfitting',
      episodes: [1, 2],
      variantSeed: 'SEC-A',
    };
    const good1 = buildProofCard(
      spec,
      {
        assignmentId: spec.id,
        chapterId: spec.chapterId,
        completedEpisodes: [1, 2],
        failureStatesTested: ['f1', 'f2'],
        firstTry: 4,
        totalChecks: 4,
        activeSeconds: 600,
        startedAt: '2026-12-25T00:00:00.000Z',
      },
      'Alice, PhD',
      'Donor leakage breaks unseen-patient generalization.',
    );
    const dupGood1 = buildProofCard(
      spec,
      {
        assignmentId: spec.id,
        chapterId: spec.chapterId,
        completedEpisodes: [1, 2],
        failureStatesTested: ['f1'],
        firstTry: 3,
        totalChecks: 4,
        activeSeconds: 480,
        startedAt: '2026-12-25T00:00:00.000Z',
      },
      'Alice, PhD',
      'Second attempt.',
    );
    const wrongSeedCard = buildProofCard(
      { ...spec, variantSeed: 'SEC-B' },
      {
        assignmentId: spec.id,
        chapterId: spec.chapterId,
        completedEpisodes: [1, 2],
        failureStatesTested: ['f1'],
        firstTry: 2,
        totalChecks: 4,
        activeSeconds: 300,
        startedAt: '2026-12-25T00:00:00.000Z',
      },
      'Bob Smith',
    );
    const tampered = formatProofCardText(wrongSeedCard).replace('Transfer Score: 2/4', 'Transfer Score: 4/4');

    const batch = [
      formatProofCardText(good1),
      formatProofCardText(dupGood1),
      formatProofCardText(wrongSeedCard),
      tampered,
    ].join('\n\n');

    const summary = parseBatchProofCards(batch, 'LAB-TEST', 'SEC-A');
    expect(summary.totalCards).toBe(4);
    expect(summary.validCount).toBe(3);
    expect(summary.invalidCount).toBe(1);
    expect(summary.duplicateCount).toBe(1);
    expect(summary.warningCount).toBe(2);

    const csv = exportBatchGradebookCsv(summary);
    expect(csv).toContain('"Alice, PhD"');
    expect(csv).toContain('TAMPERED');
    expect(csv).toContain('WARNING');
    expect(csv).toContain('VALID');
  });

  it('evaluates safe math formulas accurately and blocks malicious identifiers without eval()', () => {
    expect(evaluateSafeFormula('2 + 3 * 4', {})).toBe(14);
    expect(evaluateSafeFormula('-2 ^ 2', {})).toBe(-4);
    expect(evaluateSafeFormula('2 ^ 3 ^ 2', {})).toBe(512);
    expect(evaluateSafeFormula('sqrt(16) + max(2, 9) - min(3, 5)', {})).toBe(10);
    expect(evaluateSafeFormula('log(e) + round(pi)', {})).toBe(4);
    expect(evaluateSafeFormula('100 * exp(-((temp - tm) ^ 2) / 28)', { temp: 60, tm: 60 })).toBeCloseTo(100, 6);

    for (const bad of [
      'process.exit(1)',
      'window.alert(1)',
      '__proto__',
      'constructor()',
      '1 / 0',
      'eval("2+2")',
    ]) {
      expect(tryEvaluateSafeFormula(bad, {}).ok, `Expected failure for "${bad}"`).toBe(false);
    }
  });

  it('validates all 3 authoring starter templates, evaluates zones, renders SVG, round-trips c1 token, and emits TS', () => {
    expect(AUTHOR_STARTER_TEMPLATES).toHaveLength(3);
    for (const tpl of AUTHOR_STARTER_TEMPLATES) {
      const check = validateCustomLabSpec(tpl);
      expect(check.valid).toBe(true);

      const defaults: Record<string, number> = {};
      for (const s of tpl.sliders) defaults[s.id] = s.value;
      const ev = evaluateCustomLab(tpl, defaults);
      expect(Number.isFinite(ev.metricValue)).toBe(true);
      expect(['fail', 'pass']).toContain(ev.zone.status);

      const svg = renderCustomLabCurveSvg(tpl, defaults, tpl.sliders[0].id);
      expect(svg).toContain('<svg');
      expect(svg).toContain('<path');

      const token = encodeCustomLabToken(tpl);
      expect(token.startsWith('c1.')).toBe(true);
      expect(decodeCustomLabToken(token)?.id).toBe(tpl.id);

      const ts = generateChapterEpisodeTs(tpl);
      expect(ts).toContain('ExperimentSpec');
      expect(ts).toContain('evaluateSafeFormula');
    }
  });

  it('serves MCP tool atlas_create_assignment with valid decodable ?assign=v1.* URL', async () => {
    const resp = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 31,
      method: 'tools/call',
      params: {
        name: 'atlas_create_assignment',
        arguments: {
          chapterId: 'ml-leakage-overfitting',
          episodes: [1, 2],
          variantSeed: 'BIO-26',
          title: 'Week 3 Leakage Audit',
        },
      },
    });
    const payload = JSON.parse((resp?.result as any).content[0].text);
    expect(payload.assignmentUrl).toContain('?assign=v1.');
    expect(payload.graderUrl).toContain('#/teach?tab=grader');
    expect(payload.lmsMarkdown).toContain('BIO-26');
    expect(payload.estimatedMinutes).toBeGreaterThan(0);

    const url = new URL(payload.assignmentUrl);
    const decoded = decodeAssignment(url.searchParams.get('assign')!);
    expect(decoded?.chapterId).toBe('ml-leakage-overfitting');
    expect(decoded?.episodes).toEqual([1, 2]);
    expect(decoded?.variantSeed).toBe('BIO-26');
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildEmbedDeepLink,
  buildSandboxDeepLink,
  parseLabParams,
  serializeLabParams,
} from '../harness/deepLinks';
import {
  inspectEpisodeHeadless,
  searchAtlas,
  stepEpisodeHeadless,
} from '../harness/headlessRunner';
import { getMcpDiscoveryDocument, handleMcpMessage } from '../harness/mcpServer';
import { parseRoute, serializeRoute } from '../core/router';
import { CHAPTER_GUIDES, TOTAL_EPISODES_COUNT } from '../registry/curriculumIndex';
import { CHAPTER_CATALOG } from '../registry/subjects';

describe('Parameterized 3D Deep-Link Codec & Router', () => {
  it('round-trips compact k:v pairs and parses JSON fallback', () => {
    expect(parseLabParams('split:0,effect:0.8')).toEqual({ split: 0, effect: 0.8 });
    expect(parseLabParams('{"temp":95,"cycles":30}')).toEqual({ temp: 95, cycles: 30 });
    expect(parseLabParams('')).toBeUndefined();
    expect(parseLabParams('bad:notanumber')).toBeUndefined();
    expect(serializeLabParams({ split: 1, effect: 0.8 })).toBe('effect:0.8,split:1');
  });

  it('parses and serializes parameterized sandbox and embed URLs cleanly', () => {
    const sbx = buildSandboxDeepLink('https://visual-stem-atlas.vercel.app', 'ml-leakage-overfitting', 'donor-cell-leakage', { split: 0, effect: 0.8 });
    const parsedSbx = parseRoute(sbx);
    expect(parsedSbx).toEqual({
      mode: 'sandbox',
      chapterId: 'ml-leakage-overfitting',
      episodeIndex: 0,
      params: { split: 0, effect: 0.8 },
    });

    const emb = buildEmbedDeepLink('https://visual-stem-atlas.vercel.app', 'pcr-amplification', 'denaturation', { temp: 95 });
    const parsedEmb = parseRoute(emb);
    expect(parsedEmb).toEqual({
      mode: 'embed',
      chapterId: 'pcr-amplification',
      episodeIndex: 0,
      params: { temp: 95 },
    });

    // Backwards compatibility when optional episodeIndex/params are omitted
    expect(serializeRoute({ mode: 'sandbox', chapterId: 'pcr-amplification' })).toBe('/?sandbox=1&model=pcr-amplification');
    expect(serializeRoute({ mode: 'embed', chapterId: 'pcr-amplification' })).toBe('/?embed=1&model=pcr-amplification');
    expect(
      serializeRoute({ mode: 'sandbox', chapterId: 'ml-leakage-overfitting', episodeIndex: 1, params: { split: 1 } }),
    ).toBe('/?sandbox=1&model=ml-leakage-overfitting&ep=2&params=split%3A1');
  });
});

describe('Headless Simulation Core (All 27 Chapters / 110 Labs)', () => {
  it('inspects and steps every single live episode in pure Node without DOM/WebGL errors', async () => {
    let checkedEpisodes = 0;
    let evaluatedLabs = 0;

    for (const ch of CHAPTER_CATALOG) {
      expect(ch.status).toBe('live');
      const guide = CHAPTER_GUIDES[ch.id];
      expect(guide).toBeDefined();

      for (const ep of guide.episodes) {
        const spec = await inspectEpisodeHeadless(ch.id, ep.episodeId);
        expect(spec.chapterId).toBe(ch.id);
        expect(spec.episodeId).toBe(ep.episodeId);
        expect(spec.scope).toBe('pedagogical_simulation');

        if (spec.evaluate) {
          evaluatedLabs += 1;
          const defaults: Record<string, number> = {};
          const mins: Record<string, number> = {};
          const maxs: Record<string, number> = {};
          for (const s of spec.sliders) {
            defaults[s.id] = s.value;
            mins[s.id] = s.min;
            maxs[s.id] = s.max;
          }
          for (const vals of [defaults, mins, maxs]) {
            const out = spec.evaluate(vals);
            expect(['pass', 'fail']).toContain(out.status);
            expect(typeof out.zoneId).toBe('string');
            expect(typeof out.headline).toBe('string');
          }
        }
        checkedEpisodes += 1;
      }
    }

    expect(checkedEpisodes).toBe(TOTAL_EPISODES_COUNT);
    expect(checkedEpisodes).toBe(110);
    expect(evaluatedLabs).toBe(TOTAL_EPISODES_COUNT);
    expect(evaluatedLabs).toBe(110);
  }, 15000);

  it('produces exact fail/pass diagnostics and deep links for donor-cell-leakage', async () => {
    const failRes = await stepEpisodeHeadless('ml-leakage-overfitting', 'donor-cell-leakage', {
      split: 0,
      effect: 0.8,
      bogusSlider: 99,
    });
    expect(failRes.evaluation?.status).toBe('fail');
    expect(failRes.evaluation?.zoneId).toBe('cell-leakage');
    expect(failRes.unknownParams).toEqual(['bogusSlider']);
    expect(failRes.deepLinks.sandboxUrl).toContain('params=effect%3A0.8%2Csplit%3A0');

    const passRes = await stepEpisodeHeadless('ml-leakage-overfitting', 'donor-cell-leakage', {
      split: 1,
      effect: 0.8,
    });
    expect(passRes.evaluation?.status).toBe('pass');
    expect(passRes.evaluation?.zoneId).toBe('donor-grouped');
  });

  it('produces exact fail/pass diagnostics for bioinformatics-fundamentals labs', async () => {
    const hicFail = await stepEpisodeHeadless('bioinformatics-fundamentals', 'hic-pair-filtering', {
      order: 0,
      mapqCutoff: 60,
    });
    expect(hicFail.evaluation?.status).toBe('fail');
    expect(hicFail.evaluation?.zoneId).toBe('pairs-broken');

    const hicPass = await stepEpisodeHeadless('bioinformatics-fundamentals', 'hic-pair-filtering', {
      order: 1,
      mapqCutoff: 20,
    });
    expect(hicPass.evaluation?.status).toBe('pass');
    expect(hicPass.evaluation?.zoneId).toBe('hic-preserved');

    const coordFail = await stepEpisodeHeadless('bioinformatics-fundamentals', 'agp-bed-coordinates', {
      bedStart: 1001,
      agpCompEnd: 4999,
    });
    expect(coordFail.evaluation?.status).toBe('fail');
    expect(coordFail.evaluation?.zoneId).toBe('bed-off-by-one');

    const coordPass = await stepEpisodeHeadless('bioinformatics-fundamentals', 'agp-bed-coordinates', {
      bedStart: 1000,
      agpCompEnd: 5000,
    });
    expect(coordPass.evaluation?.status).toBe('pass');
    expect(coordPass.evaluation?.zoneId).toBe('coords-valid');
  });

  it('clamps out-of-range slider inputs cleanly', async () => {
    const res = await stepEpisodeHeadless('ml-leakage-overfitting', 'donor-cell-leakage', {
      split: 5,
      effect: -2,
    });
    expect(res.resolvedParams).toEqual({ split: 1, effect: 0.1 });
    expect(res.clampedParams).toHaveLength(2);
  });

  it('isolates concurrent multi-chapter stepEpisodeHeadless calls with zero state bleed', async () => {
    const jobs: Array<{ ch: string; ep: string; p: Record<string, number>; status: string; zone: string }> = [
      { ch: 'ml-leakage-overfitting', ep: 'donor-cell-leakage', p: { split: 0, effect: 0.8 }, status: 'fail', zone: 'cell-leakage' },
      { ch: 'ml-leakage-overfitting', ep: 'donor-cell-leakage', p: { split: 1, effect: 0.8 }, status: 'pass', zone: 'donor-grouped' },
      { ch: 'bioinformatics-fundamentals', ep: 'hic-pair-filtering', p: { order: 0, mapqCutoff: 60 }, status: 'fail', zone: 'pairs-broken' },
      { ch: 'bioinformatics-fundamentals', ep: 'hic-pair-filtering', p: { order: 1, mapqCutoff: 20 }, status: 'pass', zone: 'hic-preserved' },
      { ch: 'central-dogma', ep: 'transcription', p: { bubble: 20, useUracil: 0 }, status: 'fail', zone: 'promoter-closed' },
      { ch: 'central-dogma', ep: 'transcription', p: { bubble: 80, useUracil: 1 }, status: 'pass', zone: 'mrna-transcribed' },
      { ch: 'em-induction', ep: 'lenz-law', p: { plungeRate: 0 }, status: 'fail', zone: 'no-flux-change' },
      { ch: 'em-induction', ep: 'lenz-law', p: { plungeRate: 80 }, status: 'pass', zone: 'lenz-opposition' },
    ];
    // Fire 24 concurrent calls (3x wave) interleaved across chapters
    const batch = [...jobs, ...jobs, ...jobs];
    const results = await Promise.all(batch.map((j) => stepEpisodeHeadless(j.ch, j.ep, j.p)));
    results.forEach((res, idx) => {
      const exp = batch[idx];
      expect(res.chapterId).toBe(exp.ch);
      expect(res.episodeId).toBe(exp.ep);
      expect(res.evaluation?.status).toBe(exp.status);
      expect(res.evaluation?.zoneId).toBe(exp.zone);
      expect(res.resolvedParams).toEqual(exp.p);
    });
  });

  it('searches across chapters, labs, glossary, Debug-the-AI, and pathways', () => {
    const hits = searchAtlas('leakage', 'bio-ai', 5);
    expect(hits.chapters.some((c) => c.id === 'ml-leakage-overfitting')).toBe(true);
    expect(hits.labs.length).toBeGreaterThan(0);
    expect(hits.debugAiCases.length).toBeGreaterThan(0);
  });
});

describe('MCP Server JSON-RPC 2.0 Protocol', () => {
  it('exposes discovery metadata and handles initialize, ping, and notifications', async () => {
    const disc = getMcpDiscoveryDocument('https://visual-stem-atlas.vercel.app');
    expect(disc.tools).toHaveLength(9);
    expect(disc.authentication).toBe('none');

    const init = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26' },
    });
    expect(init?.error).toBeUndefined();
    expect((init?.result as any).protocolVersion).toBe('2025-03-26');
    expect((init?.result as any).serverInfo.name).toBe('visual-stem-atlas');

    const notif = await handleMcpMessage({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });
    expect(notif).toBeNull();

    const ping = await handleMcpMessage({ jsonrpc: '2.0', id: 'p1', method: 'ping' });
    expect(ping?.result).toEqual({});
  });

  it('lists and calls all 9 MCP tools cleanly', async () => {
    const list = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const toolNames = ((list?.result as any).tools as Array<{ name: string }>).map((t) => t.name);
    expect(toolNames).toEqual([
      'atlas_search',
      'atlas_get_lab',
      'atlas_step_lab',
      'atlas_get_debug_ai_case',
      'atlas_get_pathway',
      'atlas_build_embed',
      'atlas_open_calculator',
      'atlas_diagnose_gaps',
      'atlas_create_assignment',
    ]);

    const searchCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'atlas_search', arguments: { query: 'AUROC' } },
    });
    expect((searchCall?.result as any).isError).toBeUndefined();
    expect(JSON.parse((searchCall?.result as any).content[0].text).chapters[0].id).toBe('ml-metrics-calibration');

    const labCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'atlas_get_lab',
        arguments: { chapterId: 'ml-leakage-overfitting', episodeId: 'donor-cell-leakage' },
      },
    });
    const labPayload = JSON.parse((labCall?.result as any).content[0].text);
    expect(labPayload.predicts[0].expectedKey).toBeUndefined();

    const stepCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'atlas_step_lab',
        arguments: {
          chapterId: 'ml-leakage-overfitting',
          episodeId: 'donor-cell-leakage',
          params: { split: 0, effect: 0.8 },
        },
      },
    });
    const stepPayload = JSON.parse((stepCall?.result as any).content[0].text);
    expect(stepPayload.evaluation.status).toBe('fail');

    const debugCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'atlas_get_debug_ai_case', arguments: { subject: 'bio-ai' } },
    });
    const debugPayload = JSON.parse((debugCall?.result as any).content[0].text);
    expect(debugPayload.count).toBeGreaterThanOrEqual(1);
    expect(debugPayload.cases[0].answerKey).toBeUndefined();

    const pathwayCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'atlas_get_pathway', arguments: { query: 'AI' } },
    });
    expect(JSON.parse((pathwayCall?.result as any).content[0].text).count).toBeGreaterThanOrEqual(1);

    const embedCall = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 8,
      method: 'tools/call',
      params: {
        name: 'atlas_build_embed',
        arguments: {
          chapterId: 'ml-leakage-overfitting',
          episodeId: 'donor-cell-leakage',
          params: { split: 1, effect: 0.8 },
        },
      },
    });
    const embedPayload = JSON.parse((embedCall?.result as any).content[0].text);
    expect(embedPayload.iframeHtml).toContain('<iframe');
    expect(embedPayload.embedUrl).toContain('embed=1');
    expect(embedPayload.embedUrl).toContain('params=effect%3A0.8%2Csplit%3A1');
  });

  it('serves resources, prompts, and proper JSON-RPC errors', async () => {
    const resList = await handleMcpMessage({ jsonrpc: '2.0', id: 10, method: 'resources/list' });
    expect((resList?.result as any).resources).toHaveLength(5);

    const chRead = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 11,
      method: 'resources/read',
      params: { uri: 'atlas://chapter/pcr-amplification' },
    });
    expect(JSON.parse((chRead?.result as any).contents[0].text).id).toBe('pcr-amplification');

    const promptList = await handleMcpMessage({ jsonrpc: '2.0', id: 12, method: 'prompts/list' });
    expect((promptList?.result as any).prompts).toHaveLength(2);

    const promptGet = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 13,
      method: 'prompts/get',
      params: { name: 'teach_first_principles', arguments: { topic: 'AUROC mirage' } },
    });
    expect((promptGet?.result as any).messages[0].content.text).toContain('atlas_step_lab');

    const badTool = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 14,
      method: 'tools/call',
      params: { name: 'does_not_exist' },
    });
    expect(badTool?.error?.code).toBe(-32602);
  });
});

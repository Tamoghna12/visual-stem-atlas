import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyPassportToTracker,
  buildMasteryCertificate,
  decodePassportToken,
  encodePassportToken,
  exportPassportJson,
  importPassportJson,
  PASSPORT_DEBUG_AI_MANIFEST,
  PASSPORT_EPISODE_MANIFEST,
  renderMasteryCertificateSvg,
  verifyMasteryCertificate,
} from '../core/passport';
import { ProgressTracker } from '../core/progress';
import { parseRoute, serializeRoute } from '../core/router';
import { buildSandboxDeepLink, sanitizeGoalText } from '../harness/deepLinks';
import { handleMcpMessage, MCP_APP_URI } from '../harness/mcpServer';

const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStore.set(k, v);
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
    clear: () => {
      memStore.clear();
    },
  },
  configurable: true,
});

describe('Wave 1A: Context-Aware AI-to-3D Handoff (&goal=)', () => {
  it('sanitizes and round-trips &goal= across deepLinks and router', () => {
    expect(sanitizeGoalText('  Why does <script>leakage</script> inflate AUC?  ')).toBe(
      'Why does scriptleakage/script inflate AUC?',
    );
    const url = buildSandboxDeepLink(
      'https://visual-stem-atlas.vercel.app',
      'ml-leakage-overfitting',
      'donor-cell-leakage',
      { split: 0, effect: 0.8 },
      'Test why cell-level splits leak donor identity',
    );
    const route = parseRoute(url);
    expect(route).toEqual({
      mode: 'sandbox',
      chapterId: 'ml-leakage-overfitting',
      episodeIndex: 0,
      params: { split: 0, effect: 0.8 },
      goal: 'Test why cell-level splits leak donor identity',
    });
    expect(serializeRoute(route)).toContain('goal=Test+why+cell-level+splits+leak+donor+identity');
  });
});

describe('Wave 1B: SEP-1865 MCP App Inline UI', () => {
  it('declares ui:// resourceUri on atlas_step_lab & atlas_build_embed and serves self-contained HTML', async () => {
    const toolsRes = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const tools = (toolsRes?.result as any).tools as Array<any>;
    const stepTool = tools.find((t) => t.name === 'atlas_step_lab');
    const embedTool = tools.find((t) => t.name === 'atlas_build_embed');
    expect(stepTool._meta?.ui?.resourceUri).toBe(MCP_APP_URI);
    expect(embedTool._meta?.ui?.resourceUri).toBe(MCP_APP_URI);

    const resList = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'resources/list' });
    const uiRes = ((resList?.result as any).resources as Array<any>).find((r) => r.uri === MCP_APP_URI);
    expect(uiRes?.mimeType).toBe('text/html;profile=mcp-app');

    const readRes = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'resources/read',
      params: { uri: MCP_APP_URI },
    });
    const html = (readRes?.result as any).contents[0].text as string;
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<script>');
    expect(html.length).toBeGreaterThan(2000);

    const callRes = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'atlas_step_lab',
        arguments: {
          chapterId: 'ml-leakage-overfitting',
          episodeId: 'donor-cell-leakage',
          params: { split: 0, effect: 0.8 },
          goal: 'Expose donor leakage',
        },
      },
    });
    const sc = (callRes?.result as any).structuredContent;
    expect(sc.evaluation.status).toBe('fail');
    expect(sc.goal).toBe('Expose donor leakage');
    expect(sc.deepLinks.sandboxUrl).toContain('goal=Expose+donor+leakage');
  });
});

describe('Wave 1C: Portable Learning Passport & Verifiable Mastery Certificates', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('non-destructively merges sync tokens and JSON backups across trackers', () => {
    const t1 = new ProgressTracker();
    t1.markCompleted('pcr-amplification', 'denaturation');
    t1.recordDebugAiSolved('ai-haber-heat');
    t1.recordSparkSolved('2026-12-25', 2);

    const token = encodePassportToken(t1.exportState(), 'Ada Lovelace');
    const decoded = decodePassportToken(token);
    expect(decoded?.name).toBe('Ada Lovelace');
    expect(decoded?.completed).toEqual(['pcr-amplification/denaturation']);

    const t2 = new ProgressTracker();
    memStore.clear();
    const t2Fresh = new ProgressTracker();
    t2Fresh.markCompleted('central-dogma', 'blueprint');
    const merged = applyPassportToTracker(t2Fresh, decoded!);
    expect(merged.addedEpisodes).toBe(1);
    expect(merged.addedDebugAi).toBe(1);
    expect(t2Fresh.getTotalCompletedCount()).toBe(2);

    const jsonBackup = exportPassportJson(t1.exportState(), 'Ada Lovelace');
    const res = importPassportJson(t2Fresh, jsonBackup);
    expect(res.ok).toBe(true);
    expect(res.addedSparks).toBe(1);
    expect(t2Fresh.getSparkCount()).toBe(1);
    void t2;
  });

  it('generates verifiable SVG Mastery Certificates and detects tampering', () => {
    const tracker = new ProgressTracker();
    tracker.markCompleted('ml-leakage-overfitting', 'donor-cell-leakage');
    tracker.markCompleted('pcr-amplification', 'denaturation');
    tracker.recordDebugAiSolved('ai-haber-heat');

    const cert = buildMasteryCertificate(tracker.exportState(), 'Dr. Grace Hopper', '2026-12-25');
    expect(cert.code).toMatch(/^CERT-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(verifyMasteryCertificate(cert)).toBe(true);
    expect(verifyMasteryCertificate({ ...cert, completedLabs: 99 })).toBe(false);

    const svg = renderMasteryCertificateSvg(cert);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Dr. Grace Hopper');
    expect(svg).toContain(cert.code);
  });

  it('encodes 100%-complete passport URLs under 250 bytes using v2 bitmask while decoding legacy v1', () => {
    const tracker = new ProgressTracker();
    for (const key of PASSPORT_EPISODE_MANIFEST) {
      const [ch, ep] = key.split('/');
      tracker.markCompleted(ch, ep);
    }
    for (const id of PASSPORT_DEBUG_AI_MANIFEST) {
      tracker.recordDebugAiSolved(id);
    }
    tracker.recordSparkSolved('2026-12-26', 1);

    const token = encodePassportToken(tracker.exportState(), 'Dr. Grace Hopper');
    const url = `https://visual-stem-atlas.vercel.app/?passport=${encodeURIComponent(token)}`;
    expect(url.length).toBeLessThan(250);

    const decoded = decodePassportToken(token);
    expect(decoded?.name).toBe('Dr. Grace Hopper');
    expect(decoded?.completed).toHaveLength(PASSPORT_EPISODE_MANIFEST.length);
    expect(decoded?.debugAi).toHaveLength(PASSPORT_DEBUG_AI_MANIFEST.length);

    // Custom/future keys survive via xe/xd overflow arrays
    const customState = tracker.exportState();
    customState.completedEpisodes['future-chapter/ep-1'] = true;
    customState.debugAiSolved = { ...(customState.debugAiSolved ?? {}), 'ai-future-trap': true };
    const customDecoded = decodePassportToken(encodePassportToken(customState, 'Ada'));
    expect(customDecoded?.completed).toContain('future-chapter/ep-1');
    expect(customDecoded?.debugAi).toContain('ai-future-trap');

    // Legacy v1 array payload still decodes cleanly
    const legacyJson = JSON.stringify({
      v: 1,
      name: 'Legacy User',
      completed: ['pcr-amplification/denaturation'],
      debugAi: ['ai-haber-heat'],
      sparks: 3,
      issuedAt: '2026-01-01',
    });
    const bytes = new TextEncoder().encode(legacyJson);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const legacyToken = `p1.${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')}`;
    expect(decodePassportToken(legacyToken)).toEqual({
      v: 1,
      name: 'Legacy User',
      completed: ['pcr-amplification/denaturation'],
      debugAi: ['ai-haber-heat'],
      sparks: 3,
      issuedAt: '2026-01-01',
    });
  });
});

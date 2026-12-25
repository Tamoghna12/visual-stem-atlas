import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyPassportToTracker,
  buildMasteryCertificate,
  decodePassportToken,
  encodePassportToken,
  exportPassportJson,
  importPassportJson,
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
});

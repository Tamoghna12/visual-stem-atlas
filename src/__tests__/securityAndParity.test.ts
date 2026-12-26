import { describe, expect, it } from 'vitest';
import {
  AUTHOR_STARTER_TEMPLATES,
  renderCustomLabCurveSvg,
  validateCustomLabSpec,
} from '../core/authorKit';
import { exportBatchGradebookCsv, parseBatchProofCards } from '../core/educatorKit';
import { buildProofCard, formatProofCardText, type AssignmentSpec } from '../core/assignment';
import { escapeHtml } from '../core/html';
import { MCP_SERVER_INFO, handleMcpMessage } from '../harness/mcpServer';
import {
  APP_VERSION,
  CHAPTER_EPISODE_MANIFEST,
  STATIC_PAGE_PATHS,
} from '../registry/routeManifest';

describe('Security, Sanitization & XML Integrity Regressions', () => {
  it('escapes all five HTML/attribute metacharacters including quotes', () => {
    const payload = `" onfocus="alert('xss')" <script>&</script>`;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain('"');
    expect(escaped).not.toContain("'");
    expect(escaped).not.toContain('<');
    expect(escaped).not.toContain('>');
    expect(escaped).toBe('&quot; onfocus=&quot;alert(&#39;xss&#39;)&quot; &lt;script&gt;&amp;&lt;/script&gt;');
  });

  it('rejects malformed or injection-bearing CustomLabSpec payloads in validateCustomLabSpec', () => {
    const base = structuredClone(AUTHOR_STARTER_TEMPLATES[0]);
    expect(validateCustomLabSpec(base).valid).toBe(true);

    // Non-numeric step / threshold / invalid comparator / missing defaultZone
    const badStep = structuredClone(base);
    (badStep.sliders[0] as unknown as { step: unknown }).step = '1" onfocus="alert(1)';
    expect(validateCustomLabSpec(badStep).valid).toBe(false);

    const zeroStep = structuredClone(base);
    zeroStep.sliders[0].step = 0;
    expect(validateCustomLabSpec(zeroStep).valid).toBe(false);

    const badThreshold = structuredClone(base);
    (badThreshold.rules[0] as unknown as { threshold: unknown }).threshold = '10" onclick="alert(1)';
    expect(validateCustomLabSpec(badThreshold).valid).toBe(false);

    const badComp = structuredClone(base);
    (badComp.rules[0] as unknown as { comparator: unknown }).comparator = '<script>';
    expect(validateCustomLabSpec(badComp).valid).toBe(false);

    const missingDefault = structuredClone(base);
    delete (missingDefault as unknown as { defaultZone?: unknown }).defaultZone;
    expect(validateCustomLabSpec(missingDefault).valid).toBe(false);
  });

  it('produces valid XML in renderCustomLabCurveSvg with escaped < and <= comparators', () => {
    for (const tpl of AUTHOR_STARTER_TEMPLATES) {
      const defaults = Object.fromEntries(tpl.sliders.map((s) => [s.id, s.value]));
      const svg = renderCustomLabCurveSvg(tpl, defaults, tpl.sliders[0].id);
      const textContents = [...svg.matchAll(/<text[^>]*>([^]*?)<\/text>/g)].map((m) => m[1]);
      expect(textContents.length).toBeGreaterThan(0);
      for (const content of textContents) {
        expect(content, `Unescaped < inside SVG <text>: ${content}`).not.toContain('<');
      }
      if (tpl.rules.some((r) => r.comparator === '<' || r.comparator === '<=')) {
        expect(svg).toContain('&lt;');
      }
    }
  });

  it('neutralizes CSV formula injection prefixes in exportBatchGradebookCsv', () => {
    const spec: AssignmentSpec = {
      v: 1,
      id: 'LAB-CSV',
      title: 'CSV Safety',
      chapterId: 'ml-leakage-overfitting',
      episodes: [1],
    };
    const card = buildProofCard(
      spec,
      {
        assignmentId: spec.id,
        chapterId: spec.chapterId,
        completedEpisodes: [1],
        failureStatesTested: ['cell-leakage'],
        firstTry: 2,
        totalChecks: 2,
        activeSeconds: 180,
        startedAt: '2026-12-26T00:00:00.000Z',
      },
      '=HYPERLINK("https://evil.example","Click")',
      '+CMD|"/C calc"!A0',
    );
    const summary = parseBatchProofCards(formatProofCardText(card), 'LAB-CSV');
    const csv = exportBatchGradebookCsv(summary);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain(`"'=HYPERLINK(""https://evil.example"",""Click"")"`);
    expect(lines[1]).toContain(`'+CMD|`);
  });

  it('sanitizes malicious width/height attributes in MCP atlas_build_embed', async () => {
    const resp = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 99,
      method: 'tools/call',
      params: {
        name: 'atlas_build_embed',
        arguments: {
          chapterId: 'ml-leakage-overfitting',
          width: '100%" onload="alert(1)',
          height: '480"><script>alert(1)</script>',
        },
      },
    });
    const payload = JSON.parse((resp?.result as { content: Array<{ text: string }> }).content[0].text);
    expect(payload.iframeHtml).toContain('width="100%"');
    expect(payload.iframeHtml).toContain('height="480"');
    expect(payload.iframeHtml).not.toContain('onload=');
    expect(payload.iframeHtml).not.toContain('<script>');
  });
});

async function readRepoFile(relPath: string): Promise<string> {
  const fsMod: string = 'node:fs';
  const pathMod: string = 'node:path';
  const fs = (await import(fsMod)) as { readFileSync: (p: string, enc: string) => string };
  const path = (await import(pathMod)) as { resolve: (...parts: string[]) => string };
  const cwd = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();
  return fs.readFileSync(path.resolve(cwd, relPath), 'utf8');
}

describe('Route Manifest Parity & Unified Version Invariants', () => {
  it('keeps package.json, MCP_SERVER_INFO, and initialize instructions aligned to APP_VERSION', async () => {
    const pkg = JSON.parse(await readRepoFile('package.json')) as {
      version: string;
    };
    expect(pkg.version).toBe(APP_VERSION);
    expect(MCP_SERVER_INFO.version).toBe(APP_VERSION);

    const init = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 100,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26' },
    });
    const res = init?.result as { serverInfo: { version: string }; instructions: string };
    expect(res.serverInfo.version).toBe(APP_VERSION);
    expect(res.instructions).toContain(`v${APP_VERSION}`);
  });

  it('keeps middleware.ts STATIC_PAGE_PATHS and CHAPTER_EPISODE_MANIFEST strictly identical to routeManifest.ts', async () => {
    const mwSource = await readRepoFile('middleware.ts');

    const staticBlockMatch = mwSource.match(/const STATIC_PAGE_PATHS:\s*readonly string\[\]\s*=\s*(\[[\s\S]*?\]);/);
    expect(staticBlockMatch, 'STATIC_PAGE_PATHS not found in middleware.ts').not.toBeNull();
    const mwStaticPaths = [...staticBlockMatch![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(mwStaticPaths).toEqual([...STATIC_PAGE_PATHS]);

    const manifestBlockMatch = mwSource.match(
      /const CHAPTER_EPISODE_MANIFEST:\s*Readonly<Record<string,\s*readonly string\[\]>>\s*=\s*\{([\s\S]*?)\};/,
    );
    expect(manifestBlockMatch, 'CHAPTER_EPISODE_MANIFEST not found in middleware.ts').not.toBeNull();
    const mwManifest: Record<string, string[]> = {};
    for (const line of manifestBlockMatch![1].split('\n')) {
      const m = line.match(/^\s*'?([a-z0-9-]+)'?:\s*\[([^\]]+)\]/);
      if (!m) continue;
      mwManifest[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    }
    expect(mwManifest).toEqual(CHAPTER_EPISODE_MANIFEST);
  });
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ResolvedConfig } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { geoStaticPlugin } from '../../../scripts/geoPlugin';
import {
  APP_VERSION,
  CHAPTER_EPISODE_MANIFEST,
  STATIC_PAGE_PATHS,
} from '../../registry/routeManifest';

const CANONICAL_ORIGIN = 'https://visual-stem-atlas.vercel.app';
const BAD_ORIGIN_RE = /https?:\/\/visual-stem-atlas\.org/i;

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

describe('Static GEO & API Build Plugin (scripts/geoPlugin.ts)', () => {
  let tmpDir = '';
  let allFiles: string[] = [];
  const expectedChapters = Object.keys(CHAPTER_EPISODE_MANIFEST).length;
  const expectedEpisodes = Object.values(CHAPTER_EPISODE_MANIFEST).reduce((s, a) => s + a.length, 0);
  const expectedHtmlCount = STATIC_PAGE_PATHS.length + expectedChapters + expectedEpisodes;
  const expectedApiJsonCount = 2 + expectedChapters;

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stem-geo-test-'));
    fs.copyFileSync(path.resolve(process.cwd(), 'index.html'), path.join(tmpDir, 'index.html'));

    const envKeys = ['VITE_SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_URL'] as const;
    const saved: Record<string, string | undefined> = {};
    for (const k of envKeys) {
      saved[k] = process.env[k];
      delete process.env[k];
    }

    try {
      const plugin = geoStaticPlugin();
      const configHook = plugin.configResolved;
      const cfg = { root: tmpDir, build: { outDir: '.' } } as ResolvedConfig;
      if (typeof configHook === 'function') {
        configHook.call({} as never, cfg);
      } else if (configHook && typeof configHook === 'object' && 'handler' in configHook) {
        configHook.handler.call({} as never, cfg);
      }

      const closeHook = plugin.closeBundle;
      if (typeof closeHook === 'function') {
        await closeHook.call({} as never);
      } else if (closeHook && typeof closeHook === 'object' && 'handler' in closeHook) {
        await closeHook.handler.call({} as never);
      }
    } finally {
      for (const k of envKeys) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }

    allFiles = walkFiles(tmpDir);
  });

  afterAll(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('generates exact counts of static HTML pages (151) and JSON API files (29)', () => {
    const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
    expect(expectedHtmlCount).toBe(151);
    expect(htmlFiles).toHaveLength(151);

    const apiDir = path.join(tmpDir, 'api');
    const apiJsonFiles = walkFiles(apiDir).filter((f) => f.endsWith('.json'));
    expect(expectedApiJsonCount).toBe(29);
    expect(apiJsonFiles).toHaveLength(29);
    for (const file of apiJsonFiles) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      expect(parsed).toBeTruthy();
    }
  });

  it('emits valid OpenAPI 3.1.0, RFC 9727 api-catalog, llms*.txt, robots.txt, and sitemap.xml', () => {
    const openApiRaw = fs.readFileSync(path.join(tmpDir, 'openapi.json'), 'utf8');
    expect(openApiRaw).not.toMatch(BAD_ORIGIN_RE);
    const openApi = JSON.parse(openApiRaw) as {
      openapi: string;
      info: { version: string };
      servers: Array<{ url: string }>;
    };
    expect(openApi.openapi).toBe('3.1.0');
    expect(openApi.info.version).toBe(APP_VERSION);
    expect(openApi.servers[0].url).toBe(CANONICAL_ORIGIN);

    const catalogRaw = fs.readFileSync(path.join(tmpDir, '.well-known', 'api-catalog'), 'utf8');
    expect(catalogRaw).toContain(CANONICAL_ORIGIN);
    const catalog = JSON.parse(catalogRaw) as { linkset: unknown[] };
    expect(Array.isArray(catalog.linkset)).toBe(true);
    expect(catalog.linkset.length).toBeGreaterThan(0);

    for (const doc of ['llms.txt', 'llms-full.txt', 'robots.txt']) {
      const content = fs.readFileSync(path.join(tmpDir, doc), 'utf8');
      expect(content.length).toBeGreaterThan(0);
      expect(content).toContain(CANONICAL_ORIGIN);
      expect(content).not.toMatch(BAD_ORIGIN_RE);
    }

    const sitemap = fs.readFileSync(path.join(tmpDir, 'sitemap.xml'), 'utf8');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toHaveLength(151);
    for (const loc of locs) {
      expect(loc.startsWith(`${CANONICAL_ORIGIN}/`)).toBe(true);
    }
  });

  it('gives every generated HTML page parseable JSON-LD, canonical .vercel.app URL, and no .org URLs', () => {
    const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
    expect(htmlFiles).toHaveLength(151);

    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      expect(html, `Bad .org URL in ${file}`).not.toMatch(BAD_ORIGIN_RE);
      expect(html, `Missing canonical link in ${file}`).toMatch(
        new RegExp(`<link\\s+rel="canonical"\\s+href="${CANONICAL_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^"]*"`),
      );

      const ldBlocks = [
        ...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
      ].map((m) => m[1]);
      expect(ldBlocks.length, `Missing JSON-LD in ${file}`).toBeGreaterThanOrEqual(1);
      for (const block of ldBlocks) {
        expect(() => JSON.parse(block), `Invalid JSON-LD in ${file}`).not.toThrow();
      }
    }
  });
});

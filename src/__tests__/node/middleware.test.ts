import { describe, expect, it } from 'vitest';
import middleware from '../../../middleware';
import { CHAPTER_EPISODE_MANIFEST } from '../../registry/routeManifest';

const ORIGIN = 'https://visual-stem-atlas.vercel.app';
const CHAPTER_COUNT = Object.keys(CHAPTER_EPISODE_MANIFEST).length;

function req(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${path}`, { headers });
}

describe('Vercel Routing Middleware (middleware.ts)', () => {
  it('returns RFC 9457 404 application/problem+json for unknown /api/* and bare /api paths', async () => {
    for (const p of ['/api/does-not-exist', '/api']) {
      const res = middleware(req(p));
      expect(res.status).toBe(404);
      expect(res.headers.get('content-type')).toContain('application/problem+json');
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
      expect(res.headers.get('vary')).toBe('Accept');

      const body = (await res.json()) as Record<string, unknown>;
      expect(body.type).toBe(`${ORIGIN}/docs/#errors`);
      expect(typeof body.title).toBe('string');
      expect(body.status).toBe(404);
      expect(body.code).toBe('endpoint_not_found');
      expect(typeof body.detail).toBe('string');
      expect(body.path).toBe(p);
      expect(typeof body.resolution).toBe('string');
    }
  });

  it('returns escaped 404 HTML referencing live chapter count for unknown non-API routes', async () => {
    const res = middleware(req('/does-not-exist/<script>"&', { accept: 'text/html' }));
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('vary')).toBe('Accept');

    const html = await res.text();
    expect(html).toContain(`All ${CHAPTER_COUNT} Courses`);
    expect(html).not.toContain('<script>');
    expect(html).toContain('<code>');
  });

  it('returns 404 Markdown for unknown routes when Accept prefers text/markdown', async () => {
    const res = middleware(req('/missing-page', { accept: 'text/markdown' }));
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(res.headers.get('vary')).toBe('Accept');

    const md = await res.text();
    expect(md).toContain('# 404');
    expect(md).toContain('/llms.txt');
    expect(md).toContain('/openapi.json');
  });

  it('returns 404 RFC 9457 Problem JSON for unknown routes when Accept is application/json without text/html', async () => {
    const res = middleware(req('/missing-json', { accept: 'application/json' }));
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    expect(res.headers.get('vary')).toBe('Accept');

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.code).toBe('not_found');
    expect(body.status).toBe(404);
    expect(body.path).toBe('/missing-json');
  });

  it('rewrites valid routes to /llms.txt when Accept prefers text/markdown', () => {
    const validRoutes = [
      '/',
      '/subjects',
      '/chapters/ml-leakage-overfitting',
      '/chapters/bioinformatics-fundamentals/sam-flags-mapq',
    ];
    for (const p of validRoutes) {
      for (const accept of ['text/markdown', 'text/markdown, text/html;q=0.8']) {
        const res = middleware(req(p, { accept }));
        expect(res.headers.get('x-middleware-rewrite')).toBe(`${ORIGIN}/llms.txt`);
        expect(res.headers.get('vary')).toBe('Accept');
        expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
      }
    }
  });

  it('passes through valid routes and trailing-slash variants when HTML is preferred or Accept is omitted', () => {
    const cases: Array<[string, Record<string, string>]> = [
      ['/', {}],
      ['/', { accept: 'text/html, text/markdown;q=0.5' }],
      ['/subjects/', { accept: 'text/html' }],
      ['/chapters/ml-leakage-overfitting/', {}],
      ['/chapters/bioinformatics-fundamentals/agp-bed-coordinates', { accept: '*/*' }],
    ];
    for (const [p, headers] of cases) {
      const res = middleware(req(p, headers));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
      expect(res.headers.get('vary')).toBe('Accept');
    }
  });

  it('passes through valid public API routes including /api/mcp and bioinformatics chapter JSON', () => {
    const apiRoutes = [
      '/api/catalog.json',
      '/api/glossary.json',
      '/api/chapters/bioinformatics-fundamentals.json',
      '/api/mcp',
    ];
    for (const p of apiRoutes) {
      const res = middleware(req(p));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
      expect(res.headers.get('vary')).toBe('Accept');
    }
  });
});

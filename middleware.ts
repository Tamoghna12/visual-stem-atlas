import { next, rewrite } from '@vercel/functions';

export const config = {
  matcher: [
    '/((?!assets/|api/mcp(?:/.*)?$|favicon\\.svg|og-image\\.png|robots\\.txt|sitemap\\.xml|openapi\\.json|llms\\.txt|llms-full\\.txt|\\.well-known/|google[a-z0-9]+\\.html).*)',
  ],
};

const STATIC_PAGE_PATHS: readonly string[] = [
  '/',
  '/map',
  '/subjects',
  '/glossary',
  '/learn',
  '/teach',
  '/about',
  '/spark',
  '/debug-ai',
  '/tools',
  '/diagnostic',
  '/docs',
  '/privacy',
  '/contact',
];

const CHAPTER_EPISODE_MANIFEST: Readonly<Record<string, readonly string[]>> = {
  'central-dogma': ['blueprint', 'transcription', 'splicing', 'codons', 'translation', 'folding'],
  'action-potentials': ['resting-battery', 'threshold-spike', 'repolarization', 'myelin-leap'],
  epigenetics: ['chromatin-switch', 'methylation', 'toggle-switch', 'repressilator'],
  'atp-synthase': ['electron-chain', 'proton-dam', 'rotary-turbine', 'uncouplers-heat'],
  'pcr-amplification': ['denaturation', 'annealing', 'extension', 'amplification'],
  'crispr-cas9': ['pam-scan', 'r-loop', 'cleavage', 'repair'],
  'mrna-vaccines': ['mrna-armor', 'lnp-shell', 'ph-escape', 'immune-memory'],
  'dna-sequencing': ['gel-sieving', 'band-sizing', 'sanger-ddntp', 'next-gen-illumina'],
  'bonding-orbitals': ['valence', 'ionic', 'covalent', 'polarity'],
  'enzyme-catalysis': ['energy-hill', 'induced-fit', 'michaelis', 'inhibition'],
  'orbitals-chirality': ['sigma-bonding', 'pi-overlap', 'enantiomers', 'receptor-lock'],
  'chemical-equilibrium': ['dynamic-rates', 'le-chatelier', 'reaction-quotient', 'haber-bosch'],
  'waves-optics': ['wave-types', 'wave-params', 'superposition', 'refraction'],
  'quantum-duality': ['double-slit', 'which-path', 'wavepacket', 'tunneling'],
  'em-induction': ['flux-loop', 'faraday-coil', 'lenz-law', 'em-wave'],
  'thermodynamics-entropy': ['microstate-entropy', 'pv-heat-engine', 'carnot-limit', 'heat-pump-cop'],
  'vectors-transforms': ['vectors', 'basis', 'matrices', 'determinant'],
  eigenvalues: ['span-lock', 'eigenvalue', 'powers', 'stability'],
  'fourier-transforms': ['winding-machine', 'harmonics', 'spectrum', 'filtering'],
  'calculus-gradient': ['derivative-tangent', 'riemann-integral', 'fundamental-theorem', 'gradient-descent'],
  'sampling-pvalues': ['clt-sampling', 'pvalues-phacking', 'sd-sem-ci', 'power-winners-curse'],
  'linear-models-design': ['linear-model-springs', 'anova-f-ratio', 'pseudoreplication-mixed', 'confounding-simpson'],
  'high-dim-fdr-pca': ['multiple-testing-wall', 'fdr-volcano-plot', 'pca-cloud-rotation', 'bayes-base-rate'],
  'survival-causal-bio': ['kaplan-meier-censoring', 'logistic-glm-curve', 'bootstrap-permutation', 'causal-dags-collider'],
  'ml-leakage-overfitting': ['donor-cell-leakage', 'sequence-homology-leakage', 'p-greater-than-n-overfitting', 'shortcut-batch-artifacts'],
  'ml-metrics-calibration': ['auroc-vs-auprc', 'asymmetric-threshold-cost', 'softmax-calibration-temp', 'label-noise-bayes-ceiling'],
  'bioinformatics-fundamentals': ['sam-flags-mapq', 'hic-pair-filtering', 'seq-tech-depth', 'agp-bed-coordinates'],
};

const VALID_STATIC_PATHS = new Set<string>([
  ...STATIC_PAGE_PATHS,
  ...Object.entries(CHAPTER_EPISODE_MANIFEST).flatMap(([chId, eps]) => [
    `/chapters/${chId}`,
    ...eps.map((epId) => `/chapters/${chId}/${epId}`),
  ]),
]);

const VALID_API_PATHS = new Set<string>([
  '/api/mcp',
  '/api/catalog.json',
  '/api/glossary.json',
  ...Object.keys(CHAPTER_EPISODE_MANIFEST).map((chId) => `/api/chapters/${chId}.json`),
]);

function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  const lower = acceptHeader.toLowerCase();
  if (!lower.includes('text/markdown')) return false;
  if (!lower.includes('text/html')) return true;
  return lower.indexOf('text/markdown') < lower.indexOf('text/html');
}

function problemJsonResponse(origin: string, pathname: string, code: string, title: string, detail: string): Response {
  return new Response(
    JSON.stringify(
      {
        type: `${origin}/docs/#errors`,
        title,
        status: 404,
        code,
        detail,
        path: pathname,
        resolution: `Fetch ${origin}/openapi.json or ${origin}/api/catalog.json to list all valid endpoints.`,
      },
      null,
      2,
    ),
    {
      status: 404,
      headers: {
        'Content-Type': 'application/problem+json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        Vary: 'Accept',
      },
    },
  );
}

export default function middleware(request: Request): Response {
  const url = new URL(request.url);
  const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
  const accept = request.headers.get('accept');
  const wantsMarkdown = prefersMarkdown(accept);

  // 1. Public JSON API surface (real 404 problem+json for unknown API paths)
  if (cleanPath === '/api' || cleanPath.startsWith('/api/')) {
    if (!VALID_API_PATHS.has(cleanPath)) {
      return problemJsonResponse(
        url.origin,
        url.pathname,
        'endpoint_not_found',
        'API Endpoint Not Found',
        `No public API resource exists at ${url.pathname}.`,
      );
    }
    return next({ headers: { Vary: 'Accept' } });
  }

  // 2. Real HTTP 404 for unknown paths (eliminates soft-404s for crawlers & agents)
  if (!VALID_STATIC_PATHS.has(cleanPath)) {
    if (wantsMarkdown) {
      return new Response(
        [
          '# 404 — Page Not Found',
          '',
          `No resource exists at \`${url.pathname}\` on Visual STEM Atlas.`,
          '',
          `- LLM Discovery Index: [${url.origin}/llms.txt](${url.origin}/llms.txt)`,
          `- OpenAPI 3.1 Spec: [${url.origin}/openapi.json](${url.origin}/openapi.json)`,
          `- Developer & Agent Docs: [${url.origin}/docs/](${url.origin}/docs/)`,
          `- Full Sitemap: [${url.origin}/sitemap.xml](${url.origin}/sitemap.xml)`,
          '',
        ].join('\n'),
        {
          status: 404,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            Vary: 'Accept',
          },
        },
      );
    }

    if (accept?.toLowerCase().includes('application/json') && !accept.toLowerCase().includes('text/html')) {
      return problemJsonResponse(
        url.origin,
        url.pathname,
        'not_found',
        'Resource Not Found',
        `No page exists at ${url.pathname}.`,
      );
    }

    return new Response(
      `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 · Page Not Found · Visual STEM Atlas</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #0b1520; color: #e2e8f0; margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; }
      main { max-width: 520px; background: #102030; border: 1px solid rgba(56,189,248,.25); border-radius: 16px; padding: 28px; }
      h1 { margin: 0 0 10px; font-size: 24px; color: #f8fafc; }
      p { margin: 0 0 18px; color: #94a3b8; line-height: 1.55; }
      a { color: #38bdf8; text-decoration: none; font-weight: 600; margin-right: 16px; }
      a:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <main>
      <h1>404 — Page Not Found</h1>
      <p>No lab or page exists at <code>${url.pathname.replace(/[<>&"]/g, '')}</code> on Visual STEM Atlas.</p>
      <nav>
        <a href="/">← Study Home</a>
        <a href="/subjects/">All ${Object.keys(CHAPTER_EPISODE_MANIFEST).length} Courses</a>
        <a href="/docs/">API Docs</a>
        <a href="/llms.txt">llms.txt</a>
      </nav>
    </main>
  </body>
</html>`,
      {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          Vary: 'Accept',
        },
      },
    );
  }

  // 3. Markdown content negotiation for AI agents (Accept: text/markdown)
  if (wantsMarkdown) {
    return rewrite(new URL('/llms.txt', request.url), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
      },
    });
  }

  return next({ headers: { Vary: 'Accept' } });
}

import { DEBUG_AI_CASES } from '../debugAi/debugAiData';
import {
  ALL_GLOSSARY_TERMS,
  CHAPTER_GUIDES,
  TOTAL_EPISODES_COUNT,
} from '../registry/curriculumIndex';
import {
  CHAPTER_CATALOG,
  CROSS_SUBJECT_PATHWAYS,
  SUBJECTS,
  SUBJECT_MAP,
} from '../registry/subjects';
import {
  buildEmbedDeepLink,
  buildGuidedDeepLink,
  buildSandboxDeepLink,
  sanitizeGoalText,
} from './deepLinks';
import {
  DEFAULT_ORIGIN,
  PEDAGOGICAL_DISCLAIMER,
  inspectEpisodeHeadless,
  searchAtlas,
  stepEpisodeHeadless,
} from './headlessRunner';
import {
  DIAGNOSTIC_ITEMS,
  DIAGNOSTIC_TRACKS,
  buildDiagnosticReport,
  createDiagnosticSession,
  getDiagnosticTrack,
  recordDiagnosticAnswer,
  type ConfidenceLevel,
  type DiagnosticTrackId,
} from '../diagnostic/diagnosticEngine';
import { encodeAssignment, generateAssignmentId } from '../core/assignment';
import { buildLmsAssignmentMarkdown } from '../core/educatorKit';
import { escapeHtml } from '../core/html';
import { APP_VERSION } from '../registry/routeManifest';
import { MCP_LAB_APP_HTML } from './mcpAppHtml.generated';

export const MCP_APP_URI = 'ui://visual-stem-atlas/lab.html';

export const MCP_SERVER_INFO = {
  name: 'visual-stem-atlas',
  version: APP_VERSION,
} as const;

const LIVE_CHAPTERS_COUNT = CHAPTER_CATALOG.filter((c) => c.status === 'live').length;
const DISCIPLINE_NAMES_LIST = SUBJECTS.map((s) => s.name).join(', ');
const SAFE_IFRAME_DIM_RE = /^\d{1,4}(?:%|px)?$/;

function sanitizeIframeDimension(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return SAFE_IFRAME_DIM_RE.test(trimmed) ? trimmed : fallback;
}

const SUPPORTED_PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'] as const;

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  idempotentHint: true,
  openWorldHint: false,
};

export const MCP_TOOLS = [
  {
    name: 'atlas_search',
    description:
      `Search across all ${LIVE_CHAPTERS_COUNT} Visual STEM Atlas courses, ${TOTAL_EPISODES_COUNT} interactive 3D labs, ${ALL_GLOSSARY_TERMS.length} glossary terms, ${DEBUG_AI_CASES.length} Debug-the-AI misconception traps, and cross-subject learning pathways across ${SUBJECTS.length} disciplines.`,
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search keywords (e.g. "donor leakage", "AUROC", "CRISPR", "eigenvalues", "p-value").',
        },
        subject: {
          type: 'string',
          enum: SUBJECTS.map((s) => s.id),
          description: 'Optional discipline filter.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 8,
          description: 'Maximum results per category (default 8).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'atlas_get_lab',
    description:
      'Inspect a specific 3D lab specification headlessly: slider specs, bounds, governing equation, objectives, misconceptions, model simplifications, and deep-link templates. By default hides quiz/predict answer keys so tutoring stays Socratic.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        chapterId: {
          type: 'string',
          description: 'Chapter slug (e.g. "ml-leakage-overfitting", "pcr-amplification").',
        },
        episodeId: {
          type: 'string',
          description: 'Episode slug or 1-based number (e.g. "donor-cell-leakage" or "1").',
        },
        includeAnswers: {
          type: 'boolean',
          default: false,
          description: 'Include expected predict/quiz/transfer answers (default false).',
        },
      },
      required: ['chapterId', 'episodeId'],
    },
  },
  {
    name: 'atlas_step_lab',
    description:
      'Run a lab\'s deterministic first-principles pedagogical simulation with custom slider parameters. Returns pass/fail zone diagnostics, exact model simplifications, and parameterized 3D deep-links opening the exact state in a browser.',
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: MCP_APP_URI },
      'ui/resourceUri': MCP_APP_URI,
    },
    inputSchema: {
      type: 'object',
      properties: {
        chapterId: { type: 'string', description: 'Live chapter slug.' },
        episodeId: { type: 'string', description: 'Episode slug or 1-based number.' },
        params: {
          type: 'object',
          additionalProperties: { type: 'number' },
          description: 'Map of slider id to numeric value (values are clamped to slider bounds).',
        },
        goal: {
          type: 'string',
          description: 'Optional learner question/goal shown in the inline UI and 3D handoff banner.',
        },
      },
      required: ['chapterId', 'episodeId'],
    },
  },
  {
    name: 'atlas_get_debug_ai_case',
    description:
      `Retrieve one or more "Debug the AI" anti-sycophancy / hallucination trap cases (${DEBUG_AI_CASES.length} total across all ${SUBJECTS.length} disciplines). Useful for testing student or agent scientific reasoning.`,
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        caseId: { type: 'string', description: 'Specific case ID (e.g. "ai-haber-heat").' },
        chapterId: { type: 'string', description: 'Filter by chapter slug.' },
        subject: {
          type: 'string',
          enum: SUBJECTS.map((s) => s.id),
          description: 'Filter by discipline.',
        },
        includeAnswer: {
          type: 'boolean',
          default: false,
          description: 'Include answerKey, explanation, and takeaway (default false).',
        },
      },
    },
  },
  {
    name: 'atlas_get_pathway',
    description:
      `Return curated first-principles cross-subject learning pathways linking ${DISCIPLINE_NAMES_LIST}.`,
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword filter.' },
        subject: {
          type: 'string',
          enum: SUBJECTS.map((s) => s.id),
          description: 'Optional discipline filter.',
        },
      },
    },
  },
  {
    name: 'atlas_build_embed',
    description:
      'Build ready-to-share parameterized 3D Sandbox URL, Guided Episode URL, and clean iframe embed HTML for handing an interactive simulation straight to a user.',
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: MCP_APP_URI },
      'ui/resourceUri': MCP_APP_URI,
    },
    inputSchema: {
      type: 'object',
      properties: {
        chapterId: { type: 'string', description: 'Live chapter slug.' },
        episodeId: { type: 'string', description: 'Optional episode slug or 1-based number.' },
        params: {
          type: 'object',
          additionalProperties: { type: 'number' },
          description: 'Optional slider parameters to pre-load in the 3D scene.',
        },
        goal: {
          type: 'string',
          description: 'Optional learner question/goal shown in the 3D handoff banner.',
        },
        width: { type: 'string', default: '100%', description: 'Iframe width attribute.' },
        height: { type: 'string', default: '480', description: 'Iframe height attribute.' },
      },
      required: ['chapterId'],
    },
  },
  {
    name: 'atlas_open_calculator',
    description:
      "Get the privacy-safe client-side URL, required CSV/AGP columns, and exact statistical/bioinformatics methods for one of Visual STEM Atlas's 6 BYO-Data exact calculators (power, volcano, km, auroc, leakage, bioinfo). Raw user files stay strictly in the user's browser and are never uploaded.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        tool: {
          type: 'string',
          enum: ['power', 'volcano', 'km', 'auroc', 'leakage', 'bioinfo'],
          description: 'Calculator ID.',
        },
        goal: {
          type: 'string',
          description: 'Optional description of what the user wants to audit.',
        },
      },
      required: ['tool'],
    },
  },
  {
    name: 'atlas_diagnose_gaps',
    description:
      'Run the adaptive 5-minute STEM & Bio-AI diagnostic. Without answers, returns starter diagnostic questions (answer keys hidden by default) and the interactive #/diagnostic URL. With answers, scores mastery, detects overconfident blindspots, and returns prioritized 3D Sandbox (&goal=) and Calculator prescriptions.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        track: {
          type: 'string',
          enum: DIAGNOSTIC_TRACKS.map((t) => t.id),
          default: 'full-stem',
          description: 'Diagnostic track (default "full-stem").',
        },
        answers: {
          type: 'array',
          description: 'Optional submitted answers to evaluate and turn into a study prescription.',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              chosenKey: { type: 'string' },
              confidence: { type: 'string', enum: ['low', 'medium', 'high'], default: 'medium' },
            },
            required: ['itemId', 'chosenKey'],
          },
        },
        includeAnswers: {
          type: 'boolean',
          default: false,
          description: 'Include answerKey on returned starter questions (default false).',
        },
      },
    },
  },
  {
    name: 'atlas_create_assignment',
    description:
      'Generate a zero-login Classroom Focus Mode assignment link (?assign=v1.*) plus LMS-ready Markdown instructions & rubric for any live Visual STEM Atlas chapter. Teachers can batch-grade returned Proof Cards locally at #/teach?tab=grader.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        chapterId: { type: 'string', description: 'Live chapter slug (e.g. "ml-leakage-overfitting").' },
        episodes: {
          type: 'array',
          items: { type: 'integer', minimum: 1 },
          description: 'Optional 1-based episode numbers (defaults to all episodes in the chapter).',
        },
        title: { type: 'string', description: 'Optional assignment label.' },
        variantSeed: {
          type: 'string',
          description: 'Optional short section seed for deterministic option shuffling (e.g. "BIO-26").',
        },
      },
      required: ['chapterId'],
    },
  },
] as const;

export const MCP_RESOURCES = [
  {
    uri: 'atlas://catalog',
    name: 'Visual STEM Atlas Curriculum Catalog',
    description: `All ${SUBJECTS.length} disciplines, ${LIVE_CHAPTERS_COUNT} live 3D chapters, counts, and deep-link templates.`,
    mimeType: 'application/json',
  },
  {
    uri: 'atlas://glossary',
    name: 'STEM Glossary',
    description: `All ${ALL_GLOSSARY_TERMS.length} plain-English definitions across all ${SUBJECTS.length} disciplines.`,
    mimeType: 'application/json',
  },
  {
    uri: 'atlas://pathways',
    name: 'Cross-Subject Learning Pathways',
    description: 'Ordered first-principles learning pathways connecting STEM topics.',
    mimeType: 'application/json',
  },
  {
    uri: 'atlas://debug-ai',
    name: 'Debug the AI Trap Index',
    description: `Index of all ${DEBUG_AI_CASES.length} anti-sycophancy and AI hallucination cases (without answer keys).`,
    mimeType: 'application/json',
  },
  {
    uri: MCP_APP_URI,
    name: 'Visual STEM Atlas Interactive Lab UI',
    description: 'Self-contained SEP-1865 MCP App UI for stepping 3D lab parameters inline inside MCP clients.',
    mimeType: 'text/html;profile=mcp-app',
    _meta: {
      ui: {
        prefersBorder: true,
        csp: {
          frameDomains: ['https://visual-stem-atlas.vercel.app'],
        },
      },
    },
  },
] as const;

export const MCP_RESOURCE_TEMPLATES = [
  {
    uriTemplate: 'atlas://chapter/{chapterId}',
    name: 'Chapter Curriculum Guide',
    description: 'Objectives, misconceptions, simplifications, and episodes for a single live chapter.',
    mimeType: 'application/json',
  },
] as const;

export const MCP_PROMPTS = [
  {
    name: 'teach_first_principles',
    description:
      'Guide a student through a Visual STEM Atlas lab from first principles: expose the failure state first, then reveal the fix with a live parameterized 3D link.',
    arguments: [
      { name: 'topic', description: 'STEM concept or chapter ID to teach', required: true },
    ],
  },
  {
    name: 'audit_misconception_trap',
    description:
      'Present a Debug-the-AI case and ask the learner to identify the hallucinated or sycophantic claim using 3D simulation evidence.',
    arguments: [
      { name: 'subject', description: 'Discipline (biology, biotech, bioinformatics, chemistry, physics, maths, biostats, bio-ai)', required: false },
    ],
  },
] as const;

function sanitizeOrigin(origin?: string): string {
  return (origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
}

function asNumericRecord(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

function textResult(data: unknown, isError = false) {
  const isObj = Boolean(data && typeof data === 'object' && !Array.isArray(data));
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    ...(!isError && isObj ? { structuredContent: data } : {}),
    ...(isError ? { isError: true } : {}),
  };
}

async function callTool(
  name: string,
  args: Record<string, unknown>,
  origin: string,
): Promise<ReturnType<typeof textResult>> {
  const baseOrigin = sanitizeOrigin(origin);

  switch (name) {
    case 'atlas_search': {
      const query = typeof args.query === 'string' ? args.query : '';
      const subject = typeof args.subject === 'string' ? args.subject : undefined;
      const limit = typeof args.limit === 'number' ? args.limit : 8;
      return textResult({
        scope: 'pedagogical_simulation',
        ...searchAtlas(query, subject, limit),
      });
    }

    case 'atlas_get_lab': {
      const chapterId = String(args.chapterId ?? '');
      const episodeId = typeof args.episodeId === 'number' ? args.episodeId : String(args.episodeId ?? '1');
      const includeAnswers = args.includeAnswers === true;
      const spec = await inspectEpisodeHeadless(chapterId, episodeId);

      return textResult({
        scope: spec.scope,
        disclaimer: spec.disclaimer,
        chapterId: spec.chapterId,
        chapterTitle: spec.chapterTitle,
        subject: spec.subject,
        subjectName: spec.subjectName,
        episodeId: spec.episodeId,
        episodeNumber: spec.episodeNumber,
        episodeTitle: spec.episodeTitle,
        episodeSubtitle: spec.episodeSubtitle,
        experimentTitle: spec.experimentTitle,
        instruction: spec.instruction,
        requireFailureExploration: spec.requireFailureExploration,
        sliders: spec.sliders.map(({ id, label, min, max, step, value, unit }) => ({
          id,
          label,
          min,
          max,
          step,
          defaultValue: value,
          ...(unit ? { unit } : {}),
        })),
        equation: spec.equation,
        hook: spec.hook,
        objectives: spec.objectives,
        terms: spec.terms,
        misconceptions: spec.misconceptions,
        simplifications: spec.simplifications,
        captions: spec.captions,
        labels: spec.labels,
        predicts: spec.predicts.map((p) =>
          includeAnswers
            ? p
            : { prompt: p.prompt, options: p.options.map(({ key, label }) => ({ key, label })) },
        ),
        transferChallenges: spec.transferChallenges.map((t) =>
          includeAnswers
            ? t
            : {
                scenario: t.scenario,
                prompt: t.prompt,
                options: t.options.map(({ key, label }) => ({ key, label })),
              },
        ),
        quizzes: spec.quizzes.map((q) =>
          includeAnswers
            ? q
            : {
                questions: q.questions.map((item) => ({
                  prompt: item.prompt,
                  options: item.options.map(({ key, label }) => ({ key, label })),
                })),
              },
        ),
        deepLinks: {
          sandboxUrl: buildSandboxDeepLink(baseOrigin, spec.chapterId, spec.episodeId),
          embedUrl: buildEmbedDeepLink(baseOrigin, spec.chapterId, spec.episodeId),
          guidedUrl: buildGuidedDeepLink(baseOrigin, spec.chapterId, spec.episodeNumber),
        },
      });
    }

    case 'atlas_step_lab': {
      const chapterId = String(args.chapterId ?? '');
      const episodeId = typeof args.episodeId === 'number' ? args.episodeId : String(args.episodeId ?? '1');
      const params = asNumericRecord(args.params);
      const goal = sanitizeGoalText(typeof args.goal === 'string' ? args.goal : undefined);
      const res = await stepEpisodeHeadless(chapterId, episodeId, params, baseOrigin, goal);
      return textResult({ ...res, ...(goal ? { goal } : {}) });
    }

    case 'atlas_get_debug_ai_case': {
      const caseId = typeof args.caseId === 'string' ? args.caseId.trim() : undefined;
      const chapterId = typeof args.chapterId === 'string' ? args.chapterId.trim() : undefined;
      const subject = typeof args.subject === 'string' ? args.subject.trim().toLowerCase() : undefined;
      const includeAnswer = args.includeAnswer === true;

      let matches = DEBUG_AI_CASES.slice();
      if (caseId) matches = matches.filter((c) => c.id === caseId);
      if (chapterId) matches = matches.filter((c) => c.chapterId === chapterId);
      if (subject) matches = matches.filter((c) => c.subject.toLowerCase() === subject);

      if (matches.length === 0) {
        return textResult(
          { error: 'No matching Debug-the-AI case found.', filters: { caseId, chapterId, subject } },
          true,
        );
      }

      const formatted = matches.map((c) => ({
        id: c.id,
        subject: c.subject,
        subjectName: SUBJECT_MAP[c.subject]?.name ?? c.subject,
        chapterId: c.chapterId,
        episodeIndex: c.episodeIndex,
        trapType: c.trapType,
        title: c.title,
        studentPrompt: c.studentPrompt,
        aiClaim: c.aiClaim,
        labPrompt: c.labPrompt,
        equation: c.equation,
        options: c.options.map((o) => (includeAnswer ? o : { key: o.key, label: o.label })),
        ...(includeAnswer
          ? { answerKey: c.answerKey, explanation: c.explanation, takeaway: c.takeaway }
          : {}),
        sandboxUrl: buildSandboxDeepLink(baseOrigin, c.chapterId, String(c.episodeIndex + 1)),
        debugAiPageUrl: `${baseOrigin}/debug-ai/`,
      }));

      return textResult({
        scope: 'pedagogical_simulation',
        count: formatted.length,
        cases: formatted,
      });
    }

    case 'atlas_get_pathway': {
      const q = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
      const subj = typeof args.subject === 'string' ? args.subject.trim().toLowerCase() : '';

      const pathways = CROSS_SUBJECT_PATHWAYS.filter((p) => {
        if (subj) {
          const matchesSubj = p.steps.some((st) => st.subject.toLowerCase() === subj);
          if (!matchesSubj) return false;
        }
        if (q) {
          return (
            p.title.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q) ||
            p.steps.some(
              (st) => st.chapterId.toLowerCase().includes(q) || st.note.toLowerCase().includes(q),
            )
          );
        }
        return true;
      }).map((p) => ({
        id: p.id,
        title: p.title,
        summary: p.summary,
        chapters: p.steps.map((st) => {
          const ch = CHAPTER_CATALOG.find((c) => c.id === st.chapterId);
          return {
            id: st.chapterId,
            title: ch?.title ?? st.chapterId,
            subject: st.subject,
            level: ch?.level ?? 'unknown',
            note: st.note,
            sandboxUrl: buildSandboxDeepLink(baseOrigin, st.chapterId),
            guidedUrl: buildGuidedDeepLink(baseOrigin, st.chapterId, 1),
          };
        }),
      }));

      return textResult({ count: pathways.length, pathways });
    }

    case 'atlas_build_embed': {
      const chapterId = String(args.chapterId ?? '');
      const ch = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.status === 'live');
      if (!ch) {
        return textResult({ error: `Unknown live chapter "${chapterId}".` }, true);
      }
      const params = asNumericRecord(args.params);
      let episodeId: string | undefined;
      let episodeNumber: number | undefined;
      if (args.episodeId !== undefined && args.episodeId !== null && String(args.episodeId).trim() !== '') {
        const spec = await inspectEpisodeHeadless(chapterId, String(args.episodeId));
        episodeId = spec.episodeId;
        episodeNumber = spec.episodeNumber;
      }

      const width = sanitizeIframeDimension(args.width, '100%');
      const height = sanitizeIframeDimension(args.height, '480');
      const goal = sanitizeGoalText(typeof args.goal === 'string' ? args.goal : undefined);
      const sandboxUrl = buildSandboxDeepLink(baseOrigin, chapterId, episodeId, params, goal);
      const embedUrl = buildEmbedDeepLink(baseOrigin, chapterId, episodeId, params, goal);
      const guidedUrl = buildGuidedDeepLink(baseOrigin, chapterId, episodeNumber ?? 1);
      const iframeHtml = `<iframe src="${escapeHtml(embedUrl)}" title="${escapeHtml(ch.title)} — Visual STEM Atlas" width="${escapeHtml(width)}" height="${escapeHtml(height)}" style="border:0;border-radius:12px;" loading="lazy" allow="fullscreen"></iframe>`;

      return textResult({
        scope: 'pedagogical_simulation',
        chapterId,
        title: ch.title,
        episodeId: episodeId ?? null,
        params,
        ...(goal ? { goal } : {}),
        sandboxUrl,
        embedUrl,
        guidedUrl,
        iframeHtml,
      });
    }

    case 'atlas_open_calculator': {
      const tool = String(args.tool ?? 'power');
      const goal = sanitizeGoalText(typeof args.goal === 'string' ? args.goal : undefined);
      const specs: Record<string, { title: string; columns: string[]; methods: string; relatedLab: string }> = {
        power: {
          title: 'Power & Sample Size Calculator',
          columns: [],
          methods: 'Two-sided two-sample t-test & 1-way ANOVA power, Type S error, Winner’s Curse exaggeration factor',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'sampling-pvalues', 'power-winners-curse'),
        },
        volcano: {
          title: 'Volcano Plot & Exact Benjamini–Hochberg FDR Auditor',
          columns: ['gene', 'log2FC', 'pvalue'],
          methods: 'Exact BH step-up adjusted q-values, up/down/nominal-only counts, publication SVG & LaTeX',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'high-dim-fdr-pca', 'fdr-volcano-plot'),
        },
        km: {
          title: 'Kaplan–Meier Survival & Mantel–Cox Log-Rank Calculator',
          columns: ['time', 'event', 'group (optional)'],
          methods: 'Product-limit S(t), Greenwood 95% CIs, right-censoring ticks, two-sided log-rank chi-squared test',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'survival-causal-bio', 'kaplan-meier-censoring'),
        },
        auroc: {
          title: 'AUROC vs. AUPRC, Brier Score & Calibration ECE Auditor',
          columns: ['y_true', 'y_prob'],
          methods: 'Exact Mann–Whitney AUROC, step-wise AUPRC + prevalence baseline, Brier score, 10-bin ECE',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'ml-metrics-calibration', 'auroc-vs-auprc'),
        },
        leakage: {
          title: 'Donor-Split Leakage, Pseudoreplication & Batch Confounding Auditor',
          columns: ['donor_id', 'split (optional)', 'batch (optional)', 'label (optional)'],
          methods: 'Overlapping-donor detection, design-effect N_eff via ICC, batch–label chi-squared & Cramér’s V',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'ml-leakage-overfitting', 'donor-cell-leakage'),
        },
        bioinfo: {
          title: 'SAM Bitwise Flags, MAPQ, BED/SAM Converter & N50/AGP Validator',
          columns: ['AGP v2 tab-delimited columns OR contig_name,length'],
          methods: 'Exact bitwise SAM flag decomposition, Phred MAPQ error probability, 1-based SAM to 0-based BED conversion, AGP v2 length & contiguity checks, N50/L50/N90/NG50',
          relatedLab: buildSandboxDeepLink(baseOrigin, 'bioinformatics-fundamentals', 'sam-flags-mapq'),
        },
      };
      const meta = specs[tool];
      if (!meta) return textResult({ error: `Unknown calculator "${tool}".` }, true);
      const calculatorUrl = `${baseOrigin}/#/tools?tool=${encodeURIComponent(tool)}`;
      return textResult({
        scope: 'exact_calculator',
        privacy: '100% client-side in-browser math — user CSV never leaves their browser.',
        tool,
        title: meta.title,
        calculatorUrl,
        requiredColumns: meta.columns,
        methods: meta.methods,
        related3DLabUrl: meta.relatedLab,
        ...(goal ? { goal } : {}),
      });
    }

    case 'atlas_diagnose_gaps': {
      const rawTrack = typeof args.track === 'string' ? args.track : 'full-stem';
      const trackMeta = getDiagnosticTrack(rawTrack as DiagnosticTrackId);
      const answers = Array.isArray(args.answers) ? args.answers : [];
      const includeAnswers = args.includeAnswers === true;
      const diagnosticUrl = `${baseOrigin}/#/diagnostic?track=${encodeURIComponent(trackMeta.id)}`;

      if (answers.length === 0) {
        const items = DIAGNOSTIC_ITEMS.filter((i) => trackMeta.subjects.includes(i.subject))
          .slice(0, trackMeta.maxQuestions)
          .map((i) => ({
            id: i.id,
            subject: i.subject,
            tier: i.tier,
            conceptTag: i.conceptTag,
            prompt: i.prompt,
            ...(i.equation ? { equation: i.equation } : {}),
            options: i.options.map((o) => (includeAnswers ? o : { key: o.key, label: o.label })),
            ...(includeAnswers ? { answerKey: i.answerKey, explanation: i.explanation } : {}),
          }));
        return textResult({
          mode: 'questions',
          track: trackMeta.id,
          title: trackMeta.title,
          maxQuestions: trackMeta.maxQuestions,
          diagnosticUrl,
          questions: items,
        });
      }

      let state = createDiagnosticSession(trackMeta.id);
      for (const row of answers) {
        if (!row || typeof row !== 'object') continue;
        const r = row as { itemId?: unknown; chosenKey?: unknown; confidence?: unknown };
        const itemId = String(r.itemId ?? '');
        const chosenKey = String(r.chosenKey ?? '');
        const confRaw = String(r.confidence ?? 'medium');
        const confidence: ConfidenceLevel = confRaw === 'high' || confRaw === 'low' ? confRaw : 'medium';
        if (!DIAGNOSTIC_ITEMS.some((x) => x.id === itemId)) continue;
        state = recordDiagnosticAnswer(state, itemId, chosenKey, confidence).nextState;
      }

      if (state.answers.length === 0) {
        return textResult({ error: 'No valid diagnostic itemId entries found in answers.' }, true);
      }

      const report = buildDiagnosticReport(state, baseOrigin);
      return textResult({
        mode: 'report',
        diagnosticUrl: `${baseOrigin}/#/diagnostic?report=${encodeURIComponent(report.shareToken)}`,
        track: report.track,
        totalAnswered: report.totalAnswered,
        totalCorrect: report.totalCorrect,
        accuracyPct: report.accuracyPct,
        calibrationScore: report.calibrationScore,
        blindspotsCount: report.blindspotsCount,
        subjectScores: report.subjectScores,
        prescriptions: report.prescriptions.map((p) => ({
          ...p,
          sandboxUrl: `${baseOrigin}/?sandbox=1&model=${encodeURIComponent(p.chapterId)}&ep=${encodeURIComponent(p.episodeId)}&goal=${encodeURIComponent(p.sandboxGoal)}`,
          ...(p.relatedCalculatorId
            ? { calculatorUrl: `${baseOrigin}/#/tools?tool=${encodeURIComponent(p.relatedCalculatorId)}` }
            : {}),
        })),
        markdownPlan: report.markdownPlan,
      });
    }

    case 'atlas_create_assignment': {
      const chapterId = String(args.chapterId ?? '');
      const ch = CHAPTER_CATALOG.find((c) => c.id === chapterId && c.status === 'live');
      if (!ch) {
        return textResult({ error: `Unknown live chapter "${chapterId}".` }, true);
      }
      const rawEps = Array.isArray(args.episodes) ? args.episodes : [];
      const validEps = [
        ...new Set(
          rawEps
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= ch.episodeCount),
        ),
      ].sort((a, b) => a - b);
      const episodes =
        validEps.length > 0 ? validEps : Array.from({ length: ch.episodeCount }, (_, i) => i + 1);
      const title =
        typeof args.title === 'string' && args.title.trim() ? args.title.trim().slice(0, 60) : `${ch.title} Lab`;
      const variantSeed =
        typeof args.variantSeed === 'string' && args.variantSeed.trim()
          ? args.variantSeed.trim().slice(0, 16)
          : undefined;

      const spec = {
        v: 1 as const,
        id: generateAssignmentId(ch.id, episodes),
        title,
        chapterId: ch.id,
        episodes,
        ...(variantSeed ? { variantSeed } : {}),
      };
      const token = encodeAssignment(spec);
      const assignmentUrl = `${baseOrigin}/?assign=${encodeURIComponent(token)}`;
      const guide = CHAPTER_GUIDES[ch.id];
      const estimatedMinutes = episodes.reduce(
        (sum, n) => sum + (guide?.episodes[n - 1]?.minutes ?? 7),
        0,
      );
      return textResult({
        scope: 'pedagogical_simulation',
        assignmentId: spec.id,
        title: spec.title,
        chapterId: ch.id,
        chapterTitle: ch.title,
        episodes,
        ...(variantSeed ? { variantSeed } : {}),
        estimatedMinutes,
        assignmentUrl,
        graderUrl: `${baseOrigin}/#/teach?tab=grader`,
        lmsMarkdown: buildLmsAssignmentMarkdown(spec, assignmentUrl),
      });
    }

    default:
      return textResult({ error: `Unknown tool "${name}".` }, true);
  }
}

function readResource(
  uri: string,
  origin: string,
): { contents: Array<{ uri: string; mimeType: string; text: string; _meta?: Record<string, unknown> }> } {
  const baseOrigin = sanitizeOrigin(origin);
  const liveChapters = CHAPTER_CATALOG.filter((c) => c.status === 'live');

  if (uri === MCP_APP_URI) {
    return {
      contents: [
        {
          uri: MCP_APP_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: MCP_LAB_APP_HTML,
          _meta: {
            ui: {
              prefersBorder: true,
              csp: { frameDomains: ['https://visual-stem-atlas.vercel.app'] },
            },
          },
        },
      ],
    };
  }

  if (uri === 'atlas://catalog') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              name: 'Visual STEM Atlas',
              version: MCP_SERVER_INFO.version,
              siteUrl: baseOrigin,
              scope: 'pedagogical_simulation',
              disclaimer: PEDAGOGICAL_DISCLAIMER,
              stats: {
                subjects: SUBJECTS.length,
                chapters: liveChapters.length,
                episodes: TOTAL_EPISODES_COUNT,
                glossaryTerms: ALL_GLOSSARY_TERMS.length,
                debugAiCases: DEBUG_AI_CASES.length,
              },
              subjects: SUBJECTS,
              chapters: liveChapters.map((c) => ({
                id: c.id,
                subject: c.subject,
                title: c.title,
                subtitle: c.subtitle,
                level: c.level,
                episodeCount: c.episodeCount,
                sandboxUrl: buildSandboxDeepLink(baseOrigin, c.id),
                guidedUrl: buildGuidedDeepLink(baseOrigin, c.id, 1),
              })),
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  if (uri === 'atlas://glossary') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({ count: ALL_GLOSSARY_TERMS.length, terms: ALL_GLOSSARY_TERMS }, null, 2),
        },
      ],
    };
  }

  if (uri === 'atlas://pathways') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({ count: CROSS_SUBJECT_PATHWAYS.length, pathways: CROSS_SUBJECT_PATHWAYS }, null, 2),
        },
      ],
    };
  }

  if (uri === 'atlas://debug-ai') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              count: DEBUG_AI_CASES.length,
              cases: DEBUG_AI_CASES.map((c) => ({
                id: c.id,
                title: c.title,
                subject: c.subject,
                chapterId: c.chapterId,
                trapType: c.trapType,
                equation: c.equation,
              })),
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  const chapterMatch = /^atlas:\/\/chapter\/([a-z0-9-]+)$/i.exec(uri);
  if (chapterMatch) {
    const chId = chapterMatch[1];
    const ch = liveChapters.find((c) => c.id === chId);
    const guide = CHAPTER_GUIDES[chId];
    if (ch && guide) {
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(
              {
                id: ch.id,
                title: ch.title,
                subject: ch.subject,
                subtitle: ch.subtitle,
                scope: 'pedagogical_simulation',
                ...guide,
              },
              null,
              2,
            ),
          },
        ],
      };
    }
  }

  throw new Error(`Resource not found: ${uri}`);
}

export function getMcpDiscoveryDocument(origin = DEFAULT_ORIGIN) {
  const baseOrigin = sanitizeOrigin(origin);
  return {
    name: MCP_SERVER_INFO.name,
    version: MCP_SERVER_INFO.version,
    transport: 'streamable-http',
    endpoint: `${baseOrigin}/api/mcp`,
    protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    authentication: 'none',
    scope: 'pedagogical_simulation',
    disclaimer: PEDAGOGICAL_DISCLAIMER,
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    resources: MCP_RESOURCES.map((r) => ({ uri: r.uri, name: r.name })),
    docs: `${baseOrigin}/docs/`,
    openapi: `${baseOrigin}/openapi.json`,
    llms: `${baseOrigin}/llms.txt`,
  };
}

/**
 * Transport-agnostic MCP JSON-RPC 2.0 dispatcher.
 * Returns `null` for notifications (requests without an `id`).
 */
export async function handleMcpMessage(
  raw: unknown,
  origin = DEFAULT_ORIGIN,
): Promise<JsonRpcResponse | null> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32600, message: 'Invalid Request: expected JSON-RPC 2.0 object.' },
    };
  }

  const msg = raw as Partial<JsonRpcRequest>;
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const id: string | number | null = hasId ? (msg.id as string | number | null) : null;

  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    if (!hasId) return null;
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32600, message: 'Invalid Request: jsonrpc must be "2.0" and method must be a string.' },
    };
  }

  // Notifications carry no response body
  if (msg.method.startsWith('notifications/') || !hasId) {
    return null;
  }

  const params = (msg.params && typeof msg.params === 'object' ? msg.params : {}) as Record<string, unknown>;

  try {
    switch (msg.method) {
      case 'initialize': {
        const clientVersion =
          typeof params.protocolVersion === 'string' ? params.protocolVersion : SUPPORTED_PROTOCOL_VERSIONS[0];
        const negotiated = (SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(clientVersion)
          ? clientVersion
          : SUPPORTED_PROTOCOL_VERSIONS[0];
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: negotiated,
            capabilities: {
              tools: { listChanged: false },
              resources: { listChanged: false, subscribe: false },
              prompts: { listChanged: false },
            },
            serverInfo: MCP_SERVER_INFO,
            instructions:
              `Visual STEM Atlas (v${APP_VERSION}) exposes ${LIVE_CHAPTERS_COUNT} live interactive 3D STEM courses across ${SUBJECTS.length} disciplines (${TOTAL_EPISODES_COUNT} labs, ${ALL_GLOSSARY_TERMS.length} glossary terms, ${DEBUG_AI_CASES.length} Debug-the-AI traps) plus 6 client-side CSV/AGP calculators (including SAM Flags/BED/N50/AGP), a ${DIAGNOSTIC_ITEMS.length}-item adaptive diagnostic, and zero-login classroom assignments. Keep includeAnswers/includeAnswer=false while tutoring. Use atlas_step_lab (with optional goal) to show a failure state first before the fix, cite model simplifications, and share deepLinks.sandboxUrl (or render the inline MCP App UI ui://visual-stem-atlas/lab.html). Route real user CSV/AGP/statistical sizing to atlas_open_calculator (scope: exact_calculator — never upload raw files). Use atlas_diagnose_gaps for 5-min placement/blindspot detection and atlas_create_assignment for ?assign=v1.* classroom links.`,
          },
        };
      }

      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };

      case 'tools/list':
        return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };

      case 'tools/call': {
        const toolName = typeof params.name === 'string' ? params.name : '';
        const toolArgs =
          params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
            ? (params.arguments as Record<string, unknown>)
            : {};
        if (!MCP_TOOLS.some((t) => t.name === toolName)) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: `Unknown tool "${toolName}".` },
          };
        }
        try {
          const result = await callTool(toolName, toolArgs, origin);
          return { jsonrpc: '2.0', id, result };
        } catch (err) {
          return {
            jsonrpc: '2.0',
            id,
            result: textResult(
              { error: err instanceof Error ? err.message : String(err) },
              true,
            ),
          };
        }
      }

      case 'resources/list':
        return { jsonrpc: '2.0', id, result: { resources: MCP_RESOURCES } };

      case 'resources/templates/list':
        return { jsonrpc: '2.0', id, result: { resourceTemplates: MCP_RESOURCE_TEMPLATES } };

      case 'resources/read': {
        const uri = typeof params.uri === 'string' ? params.uri : '';
        try {
          return { jsonrpc: '2.0', id, result: readResource(uri, origin) };
        } catch (err) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32002, message: err instanceof Error ? err.message : String(err) },
          };
        }
      }

      case 'prompts/list':
        return { jsonrpc: '2.0', id, result: { prompts: MCP_PROMPTS } };

      case 'prompts/get': {
        const promptName = typeof params.name === 'string' ? params.name : '';
        const pArgs = (params.arguments && typeof params.arguments === 'object' ? params.arguments : {}) as Record<
          string,
          unknown
        >;
        if (promptName === 'teach_first_principles') {
          const topic = String(pArgs.topic ?? 'biological data leakage');
          return {
            jsonrpc: '2.0',
            id,
            result: {
              description: 'Teach a STEM topic from first principles using failure-state exploration.',
              messages: [
                {
                  role: 'user',
                  content: {
                    type: 'text',
                    text: `Use atlas_search to find the best Visual STEM Atlas lab for "${topic}". Call atlas_get_lab (with includeAnswers=false) to read its sliders and misconceptions, call atlas_step_lab on a failure state first and then a passing state, note the pedagogical simplifications, and give the learner both parameterized sandboxUrl links to explore in 3D.`,
                  },
                },
              ],
            },
          };
        }
        if (promptName === 'audit_misconception_trap') {
          const subject = typeof pArgs.subject === 'string' ? pArgs.subject : 'bio-ai';
          return {
            jsonrpc: '2.0',
            id,
            result: {
              description: 'Run a Debug-the-AI misconception audit.',
              messages: [
                {
                  role: 'user',
                  content: {
                    type: 'text',
                    text: `Call atlas_get_debug_ai_case for subject "${subject}" with includeAnswer=false. Present the student prompt, the suspicious AI claim, and the options without spoiling the answer. Include the sandboxUrl so the learner can verify the law in 3D before answering.`,
                  },
                },
              ],
            },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Unknown prompt "${promptName}".` },
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${msg.method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err instanceof Error ? err.message : 'Internal server error' },
    };
  }
}

import { verifyProofCardText, type AssignmentSpec, type ProofCardData } from './assignment';

export interface BatchProofRow {
  index: number;
  rawBlock: string;
  valid: boolean;
  reason?: string;
  parsed?: ProofCardData;
  mismatchWarning?: string;
  duplicateOfStudent?: boolean;
}

export interface BatchGradeSummary {
  totalCards: number;
  validCount: number;
  invalidCount: number;
  warningCount: number;
  duplicateCount: number;
  meanTransferPct: number;
  meanFailureStates: number;
  medianActiveMinutes: number;
  rows: BatchProofRow[];
}

export interface EducatorCoursePackItem {
  chapterId: string;
  episodes: number[];
  label: string;
}

export interface EducatorCoursePack {
  id: string;
  title: string;
  audience: string;
  totalMinutes: number;
  items: EducatorCoursePackItem[];
}

export const EDUCATOR_COURSE_PACKS: EducatorCoursePack[] = [
  {
    id: 'ap-bio',
    title: 'AP Biology Essentials',
    audience: 'AP / IB Biology · Intro College',
    totalMinutes: 125,
    items: [
      { chapterId: 'central-dogma', episodes: [1, 2, 3, 4, 5, 6], label: 'Central Dogma (6 eps)' },
      { chapterId: 'action-potentials', episodes: [1, 2, 3, 4], label: 'Action Potentials (4 eps)' },
      { chapterId: 'epigenetics', episodes: [1, 2, 3, 4], label: 'Epigenetics & Circuits (4 eps)' },
      { chapterId: 'atp-synthase', episodes: [1, 2, 3, 4], label: 'ATP Synthase & Bioenergetics (4 eps)' },
    ],
  },
  {
    id: 'gen-org-chem',
    title: 'Gen & Organic Chemistry',
    audience: 'AP Chem · Pre-Med · Organic I',
    totalMinutes: 110,
    items: [
      { chapterId: 'bonding-orbitals', episodes: [1, 2, 3, 4], label: 'Bonding & Polarity (4 eps)' },
      { chapterId: 'enzyme-catalysis', episodes: [1, 2, 3, 4], label: 'Enzyme Catalysis (4 eps)' },
      { chapterId: 'orbitals-chirality', episodes: [1, 2, 3, 4], label: 'Orbitals & Chirality (4 eps)' },
      { chapterId: 'chemical-equilibrium', episodes: [1, 2, 3, 4], label: 'Chemical Equilibrium (4 eps)' },
    ],
  },
  {
    id: 'ap-physics',
    title: 'AP Physics Core',
    audience: 'AP Physics C / Modern Physics',
    totalMinutes: 113,
    items: [
      { chapterId: 'waves-optics', episodes: [1, 2, 3, 4], label: 'Waves & Optics (4 eps)' },
      { chapterId: 'em-induction', episodes: [1, 2, 3, 4], label: 'EM Induction & Fields (4 eps)' },
      { chapterId: 'quantum-duality', episodes: [1, 2, 3, 4], label: 'Quantum Duality (4 eps)' },
      { chapterId: 'thermodynamics-entropy', episodes: [1, 2, 3, 4], label: 'Thermodynamics & Entropy (4 eps)' },
    ],
  },
  {
    id: 'math-for-ai',
    title: 'Math Foundations for AI',
    audience: 'CS · Data Science · Engineering',
    totalMinutes: 114,
    items: [
      { chapterId: 'vectors-transforms', episodes: [1, 2, 3, 4], label: 'Vectors & Matrices (4 eps)' },
      { chapterId: 'eigenvalues', episodes: [1, 2, 3, 4], label: 'Eigenvalues & Stability (4 eps)' },
      { chapterId: 'fourier-transforms', episodes: [1, 2, 3, 4], label: 'Fourier Transforms (4 eps)' },
      { chapterId: 'calculus-gradient', episodes: [1, 2, 3, 4], label: 'Calculus & Gradient Descent (4 eps)' },
    ],
  },
  {
    id: 'phd-biostats',
    title: 'Life Sciences PhD Biostatistics',
    audience: 'MS / PhD Bio · Translational Labs',
    totalMinutes: 112,
    items: [
      { chapterId: 'sampling-pvalues', episodes: [1, 2, 3, 4], label: 'Sampling, P-Values & Power (4 eps)' },
      { chapterId: 'linear-models-design', episodes: [1, 2, 3, 4], label: 'Linear Models & Mixed Effects (4 eps)' },
      { chapterId: 'high-dim-fdr-pca', episodes: [1, 2, 3, 4], label: 'FDR, Volcano, PCA & Bayes (4 eps)' },
      { chapterId: 'survival-causal-bio', episodes: [1, 2, 3, 4], label: 'Survival, GLMs & Causal DAGs (4 eps)' },
    ],
  },
  {
    id: 'bio-ai-audit',
    title: 'Bio-AI & ML Validation Audit',
    audience: 'Bioinformatics · Computational Bio',
    totalMinutes: 86,
    items: [
      { chapterId: 'ml-leakage-overfitting', episodes: [1, 2, 3, 4], label: 'Splits, Leakage & Overfitting (4 eps)' },
      { chapterId: 'ml-metrics-calibration', episodes: [1, 2, 3, 4], label: 'AUROC, AUPRC & Calibration (4 eps)' },
      { chapterId: 'high-dim-fdr-pca', episodes: [1, 2], label: 'Multiple Testing & BH-FDR (2 eps)' },
      { chapterId: 'sampling-pvalues', episodes: [2, 4], label: 'P-Hacking & Winner’s Curse (2 eps)' },
    ],
  },
  {
    id: 'bioinformatics-bootcamp',
    title: 'Genomics & Bioinformatics Pipeline Bootcamp',
    audience: 'Genomics PhDs · Core Facilities · Bioinformaticians',
    totalMinutes: 100,
    items: [
      { chapterId: 'dna-sequencing', episodes: [3, 4], label: 'Sanger & Illumina Reads (2 eps)' },
      { chapterId: 'bioinformatics-fundamentals', episodes: [1, 2, 3, 4], label: 'SAM Flags, Hi-C, HiFi N50 & AGP (4 eps)' },
      { chapterId: 'high-dim-fdr-pca', episodes: [1, 2], label: 'Multiple Testing & BH-FDR (2 eps)' },
      { chapterId: 'ml-leakage-overfitting', episodes: [1, 2], label: 'Donor & Homology Leakage (2 eps)' },
    ],
  },
];

function splitProofCardBlocks(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const headerRegex = /(?====\s*stem·3d\s+Completion\s+Proof\s+Card\s*===)/gi;
  if (headerRegex.test(normalized)) {
    return normalized
      .split(/(?====\s*stem·3d\s+Completion\s+Proof\s+Card\s*===)/gi)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return normalized
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function parseBatchProofCards(
  rawText: string,
  expectedAssignmentId?: string,
  expectedVariantSeed?: string,
): BatchGradeSummary {
  const expAssign = expectedAssignmentId?.trim().toUpperCase() || '';
  const expSeed = expectedVariantSeed?.trim().toUpperCase() || '';
  const blocks = splitProofCardBlocks(rawText);

  const seenStudents = new Set<string>();
  const rows: BatchProofRow[] = [];

  blocks.forEach((rawBlock, i) => {
    const res = verifyProofCardText(rawBlock);
    if (!res.valid || !res.parsed) {
      rows.push({
        index: i + 1,
        rawBlock,
        valid: false,
        reason: res.reason ?? 'Invalid Proof Card format or checksum mismatch.',
        parsed: res.parsed,
      });
      return;
    }

    const warnings: string[] = [];
    if (expAssign && res.parsed.assignmentId.trim().toUpperCase() !== expAssign) {
      warnings.push(`Assignment ID mismatch (got ${res.parsed.assignmentId}, expected ${expAssign})`);
    }
    if (expSeed && (res.parsed.variantSeed ?? '').trim().toUpperCase() !== expSeed) {
      warnings.push(`Variant seed mismatch (got ${res.parsed.variantSeed || 'none'}, expected ${expSeed})`);
    }

    const normStudent = res.parsed.studentName.trim().toLowerCase().replace(/\s+/g, ' ');
    const duplicateOfStudent = seenStudents.has(normStudent);
    if (duplicateOfStudent) {
      warnings.push('Duplicate student submission');
    } else {
      seenStudents.add(normStudent);
    }

    rows.push({
      index: i + 1,
      rawBlock,
      valid: true,
      parsed: res.parsed,
      ...(warnings.length ? { mismatchWarning: warnings.join('; ') } : {}),
      ...(duplicateOfStudent ? { duplicateOfStudent: true } : {}),
    });
  });

  const validRows = rows.filter((r) => r.valid && r.parsed);
  const transferPcts = validRows.map((r) => {
    const p = r.parsed!;
    return p.totalChecks > 0 ? (p.firstTry / p.totalChecks) * 100 : 100;
  });
  const failureCounts = validRows.map((r) => r.parsed!.failureStatesCount);
  const activeMins = validRows.map((r) => r.parsed!.activeMinutes);

  return {
    totalCards: rows.length,
    validCount: validRows.length,
    invalidCount: rows.length - validRows.length,
    warningCount: rows.filter((r) => Boolean(r.mismatchWarning)).length,
    duplicateCount: rows.filter((r) => Boolean(r.duplicateOfStudent)).length,
    meanTransferPct:
      transferPcts.length > 0
        ? Math.round(transferPcts.reduce((a, b) => a + b, 0) / transferPcts.length)
        : 0,
    meanFailureStates:
      failureCounts.length > 0
        ? Number((failureCounts.reduce((a, b) => a + b, 0) / failureCounts.length).toFixed(1))
        : 0,
    medianActiveMinutes: Number(median(activeMins).toFixed(1)),
    rows,
  };
}

function csvCell(val: string | number | undefined): string {
  const raw = val === undefined ? '' : String(val);
  const s = typeof val === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportBatchGradebookCsv(summary: BatchGradeSummary): string {
  const header = [
    'Student',
    'AssignmentID',
    'Chapter',
    'Status',
    'TransferScore',
    'OutOf',
    'TransferPct',
    'FailureStates',
    'ActiveMinutes',
    'VariantSeed',
    'ExplainBack',
    'Checksum',
    'Notes',
  ];
  const lines = [header.join(',')];

  for (const row of summary.rows) {
    const p = row.parsed;
    const status = !row.valid ? 'TAMPERED' : row.mismatchWarning ? 'WARNING' : 'VALID';
    const pct = p && p.totalChecks > 0 ? Math.round((p.firstTry / p.totalChecks) * 100) : p ? 100 : '';
    const notes = !row.valid ? row.reason : row.mismatchWarning ?? '';
    lines.push(
      [
        csvCell(p?.studentName ?? 'Unknown'),
        csvCell(p?.assignmentId ?? ''),
        csvCell(p?.chapterId ?? ''),
        csvCell(status),
        csvCell(p?.firstTry ?? ''),
        csvCell(p?.totalChecks ?? ''),
        csvCell(pct),
        csvCell(p?.failureStatesCount ?? ''),
        csvCell(p?.activeMinutes ?? ''),
        csvCell(p?.variantSeed ?? ''),
        csvCell(p?.explainBack ?? ''),
        csvCell(p?.checksum ?? ''),
        csvCell(notes),
      ].join(','),
    );
  }

  return lines.join('\n');
}

export function buildLmsAssignmentMarkdown(spec: AssignmentSpec, shareUrl: string): string {
  const epList = spec.episodes.map((n) => `Ep ${n}`).join(', ');
  const seedLine = spec.variantSeed ? `- **Variant Seed:** \`${spec.variantSeed}\` (use this exact link)\n` : '';
  return [
    `## Interactive 3D Lab Assignment: ${spec.title}`,
    `- **Assignment ID:** \`${spec.id}\``,
    `- **Chapter:** \`${spec.chapterId}\` (${epList})`,
    seedLine.trimEnd(),
    `- **Direct Focus-Mode Link (Zero Login):** ${shareUrl}`,
    '',
    '### Instructions',
    '1. Open the link above in Chrome, Safari, Edge, or Firefox (works on desktop, tablet, and Chromebook).',
    '2. Complete each assigned episode in order — **commit to your prediction first**, test at least one **failure state** in 3D, and answer the transfer check.',
    '3. Write a crisp 1–2 sentence **Causal Explain-Back** summarizing the mechanism you observed.',
    '4. Copy your generated **Completion Proof Card** text block (including the `STEM-XXXXXX` code) and paste it into the submission box.',
    '',
    '### Formative Rubric (10 pts)',
    '| Criterion | Points | Evidence |',
    '| :--- | :---: | :--- |',
    '| Valid Checksum & Assigned Episodes | 4 | Unmodified `STEM-XXXXXX` code matching Assignment ID |',
    '| Failure-State Exploration | 2 | Tested ≥ 1 failure zone per episode before locking in the fix |',
    '| Transfer Challenge Accuracy | 2 | Reported `Transfer Score` |',
    '| Causal Explain-Back | 2 | Accurate mechanism in your own words |',
  ]
    .filter((l) => l !== '')
    .join('\n');
}

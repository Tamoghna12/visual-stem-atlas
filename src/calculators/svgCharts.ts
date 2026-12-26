import type {
  BioinfoAssemblyResult,
  ClassifierResult,
  KaplanMeierResult,
  LeakageAuditResult,
  PowerResult,
  VolcanoResult,
} from './statsEngine';

const esc = (s: string): string =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BG = '#fffdf8';
const INK = '#141413';
const MUTED = '#5a5850';
const GRID = 'rgba(20,20,19,0.10)';

function svgShell(title: string, subtitle: string, body: string, w = 760, h = 400): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:${BG};font-family:system-ui,-apple-system,sans-serif;">
  <rect width="${w}" height="${h}" rx="12" fill="${BG}" stroke="rgba(20,20,19,0.14)" stroke-width="1.5"/>
  <text x="28" y="34" font-size="16" font-weight="700" fill="${INK}">${esc(title)}</text>
  <text x="28" y="54" font-size="12" fill="${MUTED}">${esc(subtitle)}</text>
  ${body}
</svg>`;
}

export function renderPowerSvg(r: PowerResult): string {
  const x0 = 66;
  const x1 = 720;
  const y0 = 330;
  const y1 = 84;
  const maxN = r.curve[r.curve.length - 1]?.n ?? 100;
  const sx = (n: number) => x0 + ((n - 2) / Math.max(1, maxN - 2)) * (x1 - x0);
  const sy = (p: number) => y0 - p * (y0 - y1);

  const path = r.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.n).toFixed(1)} ${sy(pt.power).toFixed(1)}`)
    .join(' ');
  const y80 = sy(0.8);
  const cx = sx(Math.min(maxN, r.nPerGroup));
  const cy = sy(r.achievedPower);

  const body = `
    ${[0, 0.2, 0.4, 0.6, 0.8, 1]
      .map(
        (p) =>
          `<line x1="${x0}" y1="${sy(p)}" x2="${x1}" y2="${sy(p)}" stroke="${p === 0.8 ? '#0d9488' : GRID}" stroke-dasharray="${p === 0.8 ? '6 5' : ''}" stroke-width="${p === 0.8 ? 2 : 1}"/>` +
          `<text x="${x0 - 10}" y="${sy(p) + 4}" text-anchor="end" font-size="11" fill="${MUTED}">${Math.round(p * 100)}%</text>`,
      )
      .join('')}
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="2"/>
    <path d="${path}" fill="none" stroke="#0e7490" stroke-width="3.5" stroke-linejoin="round"/>
    <text x="${x1 - 4}" y="${y80 - 7}" text-anchor="end" font-size="11" font-weight="700" fill="#0d9488">80% target (n=${r.requiredN80}/group)</text>
    <circle cx="${cx}" cy="${cy}" r="7" fill="${r.achievedPower >= 0.8 ? '#059669' : '#ea580c'}" stroke="#fff" stroke-width="2.5"/>
    <text x="${cx + (cx > 580 ? -12 : 12)}" y="${cy - 10}" text-anchor="${cx > 580 ? 'end' : 'start'}" font-size="12" font-weight="700" fill="${INK}">n=${r.nPerGroup} → ${(r.achievedPower * 100).toFixed(1)}%</text>
    <text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">Sample size per group (n)</text>
    <text x="18" y="${(y0 + y1) / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}" transform="rotate(-90 18 ${(y0 + y1) / 2})">Statistical Power</text>
  `;
  return svgShell(
    'Statistical Power Curve',
    `${r.groups === 2 ? 'Two-sample t-test' : `${r.groups}-group ANOVA`} · d = ${r.cohenD.toFixed(2)} · α = ${r.alpha} · Winner’s Curse = ${r.winnersCurseRatio.toFixed(2)}×`,
    body,
  );
}

const VOLCANO_SVG_DOWNSAMPLE_THRESHOLD = 3000;
const VOLCANO_MAX_NS_DOTS = 2000;

export function renderVolcanoSvg(r: VolcanoResult): string {
  if (r.points.length === 0) return svgShell('Volcano Plot & BH-FDR', 'Paste CSV to plot', '');
  const x0 = 66;
  const x1 = 720;
  const y0 = 330;
  const y1 = 84;
  let maxAbsFc = Math.max(2, r.fcMin + 0.5);
  let maxY = 2.5;
  for (const p of r.points) {
    const absFc = Math.abs(p.log2FC);
    if (absFc > maxAbsFc) maxAbsFc = absFc;
    if (p.negLog10P > maxY) maxY = p.negLog10P;
  }
  maxAbsFc *= 1.1;
  maxY *= 1.12;
  const sx = (fc: number) => x0 + ((fc + maxAbsFc) / (2 * maxAbsFc)) * (x1 - x0);
  const sy = (nl: number) => y0 - (Math.min(maxY, nl) / maxY) * (y0 - y1);

  const colorMap: Record<string, string> = {
    up: '#ea580c',
    down: '#0284c7',
    nominal: '#eab308',
    ns: 'rgba(100,116,139,0.45)',
  };

  const highlighted = r.points.filter((p) => p.status !== 'ns');
  const nsAll = r.points.filter((p) => p.status === 'ns');
  let nsPlotted = nsAll;
  let downsampleNote = '';
  if (r.points.length > VOLCANO_SVG_DOWNSAMPLE_THRESHOLD && nsAll.length > VOLCANO_MAX_NS_DOTS) {
    const stride = nsAll.length / VOLCANO_MAX_NS_DOTS;
    const sampled: typeof nsAll = [];
    for (let i = 0; i < VOLCANO_MAX_NS_DOTS; i += 1) {
      sampled.push(nsAll[Math.floor(i * stride)]);
    }
    nsPlotted = sampled;
    downsampleNote = ` · bg ns downsampled (${sampled.length}/${nsAll.length} plotted)`;
  }

  const dots = [...nsPlotted, ...highlighted]
    .map(
      (p) =>
        `<circle cx="${sx(p.log2FC).toFixed(1)}" cy="${sy(p.negLog10P).toFixed(1)}" r="${p.status === 'ns' ? 3.5 : 5}" fill="${colorMap[p.status]}" opacity="${p.status === 'ns' ? 0.65 : 0.92}"/>`,
    )
    .join('');

  const labels = r.topHits
    .filter((p) => p.status === 'up' || p.status === 'down')
    .slice(0, 6)
    .map(
      (p) =>
        `<text x="${(sx(p.log2FC) + 6).toFixed(1)}" y="${(sy(p.negLog10P) + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="${INK}">${esc(p.gene)}</text>`,
    )
    .join('');

  const nomY = sy(-Math.log10(0.05));
  const body = `
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="2"/>
    <line x1="${sx(-r.fcMin)}" y1="${y0}" x2="${sx(-r.fcMin)}" y2="${y1}" stroke="#64748b" stroke-dasharray="5 5"/>
    <line x1="${sx(r.fcMin)}" y1="${y0}" x2="${sx(r.fcMin)}" y2="${y1}" stroke="#64748b" stroke-dasharray="5 5"/>
    <line x1="${x0}" y1="${nomY}" x2="${x1}" y2="${nomY}" stroke="#eab308" stroke-dasharray="5 5"/>
    ${dots}
    ${labels}
    <text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">log₂ Fold Change (cutoff ±${r.fcMin.toFixed(1)})</text>
    <text x="18" y="${(y0 + y1) / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}" transform="rotate(-90 18 ${(y0 + y1) / 2})">−log₁₀(p-value)</text>
    <text x="${x1}" y="76" text-anchor="end" font-size="11" fill="${MUTED}">Orange=Up (FDR) · Blue=Down (FDR) · Yellow=Nominal only</text>
  `;
  return svgShell(
    'Volcano Plot & Exact Benjamini–Hochberg FDR',
    `m = ${r.totalGenes} features · ${r.significantUp} up · ${r.significantDown} down · ${r.nominalOnlyCount} filtered (q ≤ ${r.qThresh})${downsampleNote}`,
    body,
  );
}

export function renderKmSvg(r: KaplanMeierResult): string {
  if (r.groups.length === 0) return svgShell('Kaplan–Meier Survival Curve', 'Paste CSV to plot', '');
  const x0 = 66;
  const x1 = 720;
  const y0 = 330;
  const y1 = 84;
  const maxT = Math.max(1, ...r.groups.flatMap((g) => g.points.map((p) => p.t))) * 1.05;
  const sx = (t: number) => x0 + (t / maxT) * (x1 - x0);
  const sy = (s: number) => y0 - s * (y0 - y1);
  const palette = ['#0e7490', '#ea580c', '#7c3aed', '#059669'];

  const curves = r.groups
    .map((g, gi) => {
      const col = palette[gi % palette.length];
      let d = '';
      const ticks: string[] = [];
      g.points.forEach((pt, i) => {
        const px = sx(pt.t);
        const py = sy(pt.surv);
        if (i === 0) {
          d = `M ${px.toFixed(1)} ${py.toFixed(1)}`;
        } else {
          const prevY = sy(g.points[i - 1].surv);
          d += ` L ${px.toFixed(1)} ${prevY.toFixed(1)} L ${px.toFixed(1)} ${py.toFixed(1)}`;
        }
        if (pt.censored > 0) {
          ticks.push(`<line x1="${px.toFixed(1)}" y1="${(py - 5).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(py + 5).toFixed(1)}" stroke="${col}" stroke-width="2"/>`);
        }
      });
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="3"/>${ticks.join('')}` +
        `<text x="${x1 - 8}" y="${102 + gi * 18}" text-anchor="end" font-size="12" font-weight="700" fill="${col}">${esc(g.group)} (n=${g.n}, med=${g.medianSurvival ?? 'NR'})</text>`;
    })
    .join('');

  const lrLabel =
    r.logRankPValue !== null
      ? `Log-rank χ² = ${r.logRankChi2?.toFixed(2)} · p = ${r.logRankPValue < 0.0001 ? r.logRankPValue.toExponential(2) : r.logRankPValue.toFixed(4)}`
      : `${r.groups.length} group(s) with Greenwood 95% CIs`;

  const body = `
    ${[0, 0.25, 0.5, 0.75, 1]
      .map(
        (s) =>
          `<line x1="${x0}" y1="${sy(s)}" x2="${x1}" y2="${sy(s)}" stroke="${GRID}" stroke-dasharray="${s === 0.5 ? '5 5' : ''}"/>` +
          `<text x="${x0 - 10}" y="${sy(s) + 4}" text-anchor="end" font-size="11" fill="${MUTED}">${Math.round(s * 100)}%</text>`,
      )
      .join('')}
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="2"/>
    ${curves}
    <text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">Time (vertical ticks = right-censored)</text>
    <text x="18" y="${(y0 + y1) / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}" transform="rotate(-90 18 ${(y0 + y1) / 2})">Survival Probability S(t)</text>
  `;
  return svgShell('Kaplan–Meier Survival Curve', lrLabel, body);
}

export function renderClassifierSvg(r: ClassifierResult): string {
  if (r.n === 0) return svgShell('ROC, Precision–Recall & Calibration', 'Paste CSV to plot', '');

  const panel = (ox: number, title: string, xLbl: string, yLbl: string, inner: string) => {
    const w = 198;
    const h = 198;
    const oy = 112;
    return `
      <text x="${ox + w / 2}" y="${oy - 14}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${esc(title)}</text>
      <rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-width="1.5"/>
      ${inner}
      <text x="${ox + w / 2}" y="${oy + h + 28}" text-anchor="middle" font-size="11" fill="${MUTED}">${esc(xLbl)}</text>
      <text x="${ox - 12}" y="${oy + h / 2}" text-anchor="middle" font-size="11" fill="${MUTED}" transform="rotate(-90 ${ox - 12} ${oy + h / 2})">${esc(yLbl)}</text>
    `;
  };

  const w = 198;
  const h = 198;
  const oy = 112;
  const rocPath = r.rocPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(48 + p.fpr * w).toFixed(1)} ${(oy + h - p.tpr * h).toFixed(1)}`)
    .join(' ');
  const prPath = r.prPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(288 + p.recall * w).toFixed(1)} ${(oy + h - p.precision * h).toFixed(1)}`)
    .join(' ');
  const prevY = oy + h - r.prevalence * h;
  const calDots = r.calibrationBins
    .map(
      (b) =>
        `<circle cx="${(528 + b.meanProb * w).toFixed(1)}" cy="${(oy + h - b.empiricalRate * h).toFixed(1)}" r="${Math.min(8, 3 + Math.sqrt(b.count))}" fill="#7c3aed" stroke="#fff" stroke-width="1.5"/>`,
    )
    .join('');

  const body =
    panel(
      48,
      `ROC (AUROC ${r.auroc.toFixed(3)})`,
      'False Positive Rate',
      'True Positive Rate',
      `<line x1="48" y1="${oy + h}" x2="${48 + w}" y2="${oy}" stroke="#94a3b8" stroke-dasharray="4 4"/>` +
        `<path d="${rocPath}" fill="none" stroke="#0284c7" stroke-width="2.8"/>`,
    ) +
    panel(
      288,
      `PR (AUPRC ${r.auprc.toFixed(3)})`,
      'Recall',
      'Precision',
      `<line x1="288" y1="${prevY}" x2="${288 + w}" y2="${prevY}" stroke="#94a3b8" stroke-dasharray="4 4"/>` +
        `<path d="${prPath}" fill="none" stroke="#ea580c" stroke-width="2.8"/>`,
    ) +
    panel(
      528,
      `Calibration (ECE ${r.ece.toFixed(3)})`,
      'Predicted Prob',
      'Observed Rate',
      `<line x1="528" y1="${oy + h}" x2="${528 + w}" y2="${oy}" stroke="#94a3b8" stroke-dasharray="4 4"/>` +
        calDots,
    );

  return svgShell(
    'AUROC vs. AUPRC & Reliability Calibration',
    `n = ${r.n} · prevalence = ${(r.prevalence * 100).toFixed(1)}% · Brier = ${r.brier.toFixed(4)} · threshold = ${r.threshold.toFixed(2)}`,
    body,
  );
}

export function renderLeakageSvg(r: LeakageAuditResult): string {
  if (r.donorSummary.length === 0) return svgShell('Donor-Split Leakage Audit', 'Paste CSV to plot', '');
  const x0 = 66;
  const x1 = 720;
  const y0 = 324;
  const y1 = 92;
  const rows = r.donorSummary.slice(0, 16);
  const maxTot = Math.max(1, ...rows.map((d) => d.train + d.test + d.other));
  const barSlot = (x1 - x0) / rows.length;
  const barW = Math.min(44, barSlot * 0.66);

  const bars = rows
    .map((d, i) => {
      const x = x0 + i * barSlot + (barSlot - barW) / 2;
      const trH = (d.train / maxTot) * (y0 - y1);
      const teH = (d.test / maxTot) * (y0 - y1);
      const otH = (d.other / maxTot) * (y0 - y1);
      const yTr = y0 - trH;
      const yTe = yTr - teH;
      const yOt = yTe - otH;
      return `
        ${d.leaked ? `<rect x="${x - 3}" y="${yOt - 4}" width="${barW + 6}" height="${trH + teH + otH + 8}" rx="5" fill="rgba(220,38,38,0.12)" stroke="#dc2626" stroke-width="2"/>` : ''}
        <rect x="${x}" y="${yTr}" width="${barW}" height="${trH}" fill="#0284c7"/>
        <rect x="${x}" y="${yTe}" width="${barW}" height="${teH}" fill="${d.leaked ? '#dc2626' : '#059669'}"/>
        ${otH > 0 ? `<rect x="${x}" y="${yOt}" width="${barW}" height="${otH}" fill="#94a3b8"/>` : ''}
        <text x="${x + barW / 2}" y="${y0 + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="${d.leaked ? '#dc2626' : INK}">${esc(d.donorId)}</text>
      `;
    })
    .join('');

  const body = `
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="2"/>
    ${bars}
    <text x="${x1}" y="76" text-anchor="end" font-size="11" fill="${MUTED}">Blue=Train · Green=Clean Test · Red=LEAKED Test</text>
    <text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">Independent Donor / Patient / Mouse Unit</text>
  `;
  return svgShell(
    'Donor-Split Leakage & Pseudoreplication Audit',
    `${r.uniqueDonors} donors · ${r.leakedDonors.length} leaked · N_eff = ${r.effectiveSampleSize} (vs N = ${r.totalRows} at ICC = ${r.assumedIcc.toFixed(2)})`,
    body,
  );
}

export function renderBioinfoSvg(r: BioinfoAssemblyResult): string {
  if (r.curvePoints.length === 0 || r.totalBp <= 0) {
    return svgShell('Assembly Contiguity (Nx Curve)', 'Paste AGP or contig lengths to plot', '');
  }
  const x0 = 76;
  const x1 = 720;
  const y0 = 330;
  const y1 = 88;
  const maxLen = Math.max(1, r.largestBp);
  const sx = (pct: number) => x0 + (pct / 100) * (x1 - x0);
  const sy = (len: number) => y0 - (len / maxLen) * (y0 - y1);

  const path = r.curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.cumPct).toFixed(1)} ${sy(pt.lengthBp).toFixed(1)}`)
    .join(' ');
  const x50 = sx(50);
  const y50 = sy(r.n50);
  const x90 = sx(90);
  const y90 = sy(r.n90);
  const fmtKb = (bp: number) => (bp >= 1_000_000 ? `${(bp / 1_000_000).toFixed(2)} Mb` : bp >= 1_000 ? `${(bp / 1_000).toFixed(0)} kb` : `${bp} bp`);

  const body = `
    ${[0, 25, 50, 75, 100]
      .map(
        (p) =>
          `<line x1="${sx(p)}" y1="${y1}" x2="${sx(p)}" y2="${y0}" stroke="${GRID}" stroke-width="1"/>` +
          `<text x="${sx(p)}" y="${y0 + 18}" text-anchor="middle" font-size="11" fill="${MUTED}">${p}%</text>`,
      )
      .join('')}
    ${[0, 0.25, 0.5, 0.75, 1]
      .map(
        (f) =>
          `<line x1="${x0}" y1="${sy(maxLen * f)}" x2="${x1}" y2="${sy(maxLen * f)}" stroke="${GRID}" stroke-width="1"/>` +
          `<text x="${x0 - 8}" y="${sy(maxLen * f) + 4}" text-anchor="end" font-size="11" fill="${MUTED}">${fmtKb(maxLen * f)}</text>`,
      )
      .join('')}
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="2"/>
    <line x1="${x50}" y1="${y1}" x2="${x50}" y2="${y0}" stroke="#059669" stroke-width="1.6" stroke-dasharray="5,4"/>
    <line x1="${x0}" y1="${y50}" x2="${x50}" y2="${y50}" stroke="#059669" stroke-width="1.6" stroke-dasharray="5,4"/>
    <line x1="${x90}" y1="${y1}" x2="${x90}" y2="${y0}" stroke="#d97706" stroke-width="1.4" stroke-dasharray="4,4"/>
    <path d="${path}" fill="none" stroke="#0e7490" stroke-width="3"/>
    <circle cx="${x50}" cy="${y50}" r="5.5" fill="#059669" stroke="${BG}" stroke-width="1.5"/>
    <circle cx="${x90}" cy="${y90}" r="4.5" fill="#d97706" stroke="${BG}" stroke-width="1.5"/>
    <text x="${x50 - 8}" y="${Math.max(y1 + 14, y50 - 10)}" text-anchor="end" font-size="11.5" font-weight="700" fill="#059669">N50 = ${fmtKb(r.n50)} (L50=${r.l50})</text>
    <text x="${x90 - 8}" y="${Math.max(y1 + 28, y90 - 10)}" text-anchor="end" font-size="11" font-weight="700" fill="#d97706">N90 = ${fmtKb(r.n90)}</text>
    <text x="${(x0 + x1) / 2}" y="370" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">Cumulative Assembly Length (% of ${fmtKb(r.totalBp)})</text>
  `;
  const agpBadge = r.inputFormat === 'agp' ? (r.agpValid ? 'AGP Valid' : `${r.agpErrors.length} AGP error(s)`) : 'Contig lengths';
  return svgShell(
    'Assembly Nx Cumulative Contiguity Curve',
    `${r.contigCount} contigs · ${r.gapCount} gaps · Largest ${fmtKb(r.largestBp)} · ${agpBadge}`,
    body,
  );
}

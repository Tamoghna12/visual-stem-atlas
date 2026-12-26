import { describe, expect, it } from 'vitest';
import {
  analyzeBioinfoAssembly,
  analyzeClassifierCsv,
  analyzeKaplanMeierCsv,
  analyzeVolcanoCsv,
  auditDonorLeakageCsv,
  chiSquarePValue,
  computeMapqErrorProb,
  computePowerAnalysis,
  convertSamToBed,
  decodeSamFlag,
  SAMPLE_BIOINFO_AGP,
  SAMPLE_CLASSIFIER_CSV,
  SAMPLE_KM_CSV,
  SAMPLE_LEAKAGE_CSV,
  SAMPLE_VOLCANO_CSV,
} from '../calculators/statsEngine';
import {
  renderBioinfoSvg,
  renderClassifierSvg,
  renderKmSvg,
  renderLeakageSvg,
  renderPowerSvg,
  renderVolcanoSvg,
} from '../calculators/svgCharts';
import { computeSamMapqMetrics } from '../chapters/bioinformatics/bioinformatics-fundamentals/stage';
import { handleMcpMessage } from '../harness/mcpServer';

describe('Wave 2: Exact Client-Side Statistical Calculators', () => {
  it('computes textbook two-sample power and Winner\'s Curse inflation', () => {
    const res = computePowerAnalysis({ nPerGroup: 6, cohenD: 0.5, alpha: 0.05, groups: 2 });
    expect(res.scope).toBe('exact_calculator');
    expect(res.requiredN80).toBeGreaterThanOrEqual(62);
    expect(res.requiredN80).toBeLessThanOrEqual(66);
    expect(res.achievedPower).toBeLessThan(0.25);
    expect(res.winnersCurseRatio).toBeGreaterThan(1.5);
    expect(renderPowerSvg(res)).toContain('<svg');

    // Differential reference checks against scipy 1.18.1 exact distributions
    expect(chiSquarePValue(16.266, 3)).toBeCloseTo(0.00100011, 7);
    const p2 = computePowerAnalysis({ nPerGroup: 5, cohenD: 0.8, alpha: 0.05, groups: 2 });
    expect(p2.achievedPower).toBeCloseTo(0.2007, 3);
    expect(p2.requiredN80).toBe(26);
    expect(p2.typeSProb).toBeCloseTo(0.005, 3);
    const pa = computePowerAnalysis({ nPerGroup: 25, cohenD: 0.5, alpha: 0.05, groups: 3 });
    expect(pa.achievedPower).toBeCloseTo(0.3213, 3);
    expect(pa.requiredN80).toBe(79);
  });

  it('computes exact Benjamini-Hochberg monotonic q-values', () => {
    const csv = ['gene,log2FC,pvalue', 'G1,2.5,0.001', 'G2,-1.8,0.01', 'G3,1.2,0.04', 'G4,0.1,0.5'].join('\n');
    const res = analyzeVolcanoCsv(csv, { qThresh: 0.05, fcMin: 1.0 });
    expect(res.totalGenes).toBe(4);
    expect(res.points[0].qValue).toBeCloseTo(0.004, 4);
    expect(res.points[1].qValue).toBeCloseTo(0.02, 4);
    expect(res.points[2].qValue).toBeCloseTo(0.0533, 3);
    expect(res.points[3].qValue).toBeCloseTo(0.5, 4);
    expect(res.significantUp).toBe(1);
    expect(res.significantDown).toBe(1);

    const demo = analyzeVolcanoCsv(SAMPLE_VOLCANO_CSV);
    expect(demo.significantUp + demo.significantDown).toBeGreaterThan(8);
    expect(renderVolcanoSvg(demo)).toContain('<svg');
  });

  it('computes Kaplan-Meier survival curves, censoring, and log-rank test', () => {
    const res = analyzeKaplanMeierCsv(SAMPLE_KM_CSV);
    expect(res.groups).toHaveLength(2);
    expect(res.logRankChi2).toBeGreaterThan(5);
    expect(res.logRankPValue).toBeLessThan(0.05);
    expect(renderKmSvg(res)).toContain('<svg');
  });

  it('computes exact AUROC, AUPRC, Brier score, and ECE', () => {
    const perfect = analyzeClassifierCsv('y_true,y_prob\n1,0.95\n1,0.85\n0,0.15\n0,0.05', 0.5);
    expect(perfect.auroc).toBe(1);
    expect(perfect.auprc).toBe(1);
    expect(perfect.confusion.tp).toBe(2);
    expect(perfect.confusion.tn).toBe(2);

    const demo = analyzeClassifierCsv(SAMPLE_CLASSIFIER_CSV, 0.5);
    expect(demo.auroc).toBeGreaterThan(demo.auprc);
    expect(demo.ece).toBeGreaterThan(0);
    expect(renderClassifierSvg(demo)).toContain('<svg');
  });

  it('detects donor leakage, computes N_eff, and flags batch confounding', () => {
    const leaky = auditDonorLeakageCsv(SAMPLE_LEAKAGE_CSV, 0.35);
    expect(leaky.leakedDonors.length).toBeGreaterThan(0);
    expect(leaky.effectiveSampleSize).toBeLessThan(leaky.totalRows);
    expect(leaky.batchConfounding.risk).toBe('high');
    expect(renderLeakageSvg(leaky)).toContain('<svg');

    const cleanCsv = [
      'sample_id,donor_id,batch,split,label',
      '1,D1,B1,train,0', '2,D1,B2,train,1', '3,D2,B1,train,1', '4,D2,B2,train,0',
      '5,D3,B1,test,0', '6,D3,B2,test,1', '7,D4,B1,test,1', '8,D4,B2,test,0',
    ].join('\n');
    const clean = auditDonorLeakageCsv(cleanCsv, 0.35);
    expect(clean.leakedDonors).toEqual([]);
    expect(clean.leakedTestPct).toBe(0);
    expect(clean.batchConfounding.cramersV).toBe(0);

    // Unequal-cluster Kish N_eff: clusters [10, 1, 1] -> m_eff = 102/12 = 8.5 -> DEFF = 4.75 -> N_eff = 2.5
    const unequal = auditDonorLeakageCsv(
      ['donor_id,split', ...Array(10).fill('D1,train'), 'D2,train', 'D3,test'].join('\n'),
      0.5,
    );
    expect(unequal.effectiveSampleSize).toBeCloseTo(2.5, 1);
  });

  it('exposes atlas_open_calculator via MCP without uploading raw CSV data', async () => {
    const res = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 99,
      method: 'tools/call',
      params: { name: 'atlas_open_calculator', arguments: { tool: 'volcano', goal: 'Audit RNA-seq CSV' } },
    });
    const sc = (res?.result as any).structuredContent;
    expect(sc.scope).toBe('exact_calculator');
    expect(sc.calculatorUrl).toContain('#/tools?tool=volcano');
    expect(sc.privacy).toContain('never leaves');

    const bioRes = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 100,
      method: 'tools/call',
      params: { name: 'atlas_open_calculator', arguments: { tool: 'bioinfo', goal: 'Validate AGP & SAM flags' } },
    });
    const bioSc = (bioRes?.result as any).structuredContent;
    expect(bioSc.calculatorUrl).toContain('#/tools?tool=bioinfo');
  });

  it('decodes SAM flags, computes MAPQ/BED conversions, and validates AGP + N50/L50/NG50', () => {
    const f99 = decodeSamFlag(99);
    expect(f99.bits.map((b) => b.bit)).toEqual([1, 2, 32, 64]);
    expect(f99.summary).toContain('R1');
    expect(computeMapqErrorProb(30)).toBeCloseTo(0.001, 6);

    const bed = convertSamToBed(1001, 2000);
    expect(bed).toEqual({ bedStart: 1000, bedEnd: 2000, lengthBp: 1000, valid: true });
    expect(convertSamToBed(0, 10).valid).toBe(false);

    const sample = analyzeBioinfoAssembly(SAMPLE_BIOINFO_AGP, 1_500_000);
    expect(sample.inputFormat).toBe('agp');
    expect(sample.agpValid).toBe(true);
    expect(sample.contigCount).toBe(6);
    expect(sample.gapCount).toBe(2);
    expect(sample.totalBp).toBe(1_195_000);
    expect(sample.n50).toBe(290_000);
    expect(sample.l50).toBe(2);
    expect(sample.ng50).toBe(190_000);
    expect(renderBioinfoSvg(sample)).toContain('<svg');

    const badAgp = analyzeBioinfoAssembly('chr1\t1\t5000\t1\tW\tctg_1\t1\t4999\t+');
    expect(badAgp.agpValid).toBe(false);
    expect(badAgp.agpErrors.length).toBeGreaterThanOrEqual(1);
    expect(badAgp.agpErrors[0]).toContain('obj_len 5000 bp != comp_len 4999 bp');

    // Differential SAMv1.6 bitwise flag table reference vectors
    const flagCases: Array<[number, number[]]> = [
      [0, []],
      [4, [4]],
      [16, [16]],
      [83, [1, 2, 16, 64]],
      [99, [1, 2, 32, 64]],
      [147, [1, 2, 16, 128]],
      [163, [1, 2, 32, 128]],
      [256, [256]],
      [1024, [1024]],
      [2048, [2048]],
      [4095, [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048]],
    ];
    for (const [flag, expectedBits] of flagCases) {
      expect(decodeSamFlag(flag).bits.map((b) => b.bit)).toEqual(expectedBits);
    }

    // Phred MAPQ error probability vectors including SAMv1.6 sentinel 255
    expect(computeMapqErrorProb(0)).toBe(1);
    expect(computeMapqErrorProb(10)).toBeCloseTo(0.1, 10);
    expect(computeMapqErrorProb(20)).toBeCloseTo(0.01, 10);
    expect(computeMapqErrorProb(30)).toBeCloseTo(0.001, 10);
    expect(computeMapqErrorProb(40)).toBeCloseTo(0.0001, 10);
    expect(computeMapqErrorProb(60)).toBeCloseTo(1e-6, 12);
    expect(Number.isNaN(computeMapqErrorProb(255))).toBe(true);

    // Chapter 27 stage MAPQ formatting accuracy (no 10x error at Q50)
    expect(computeSamMapqMetrics(30, 1).errorPct).toBe('0.1%');
    expect(computeSamMapqMetrics(40, 1).errorPct).toBe('0.01%');
    expect(computeSamMapqMetrics(50, 1).errorPct).toBe('0.001%');
    expect(computeSamMapqMetrics(60, 1).errorPct).toBe('0.0001%');

    // BED 0-based half-open boundary vectors
    expect(convertSamToBed(1, 1)).toEqual({ bedStart: 0, bedEnd: 1, lengthBp: 1, valid: true });
    expect(convertSamToBed(5, 3).valid).toBe(false);

    // AGP v2.1: type N known gap accepts arbitrary length; type U unknown gap requires 100 bp
    const knownNGap = analyzeBioinfoAssembly(
      [
        'chr1\t1\t1000\t1\tW\tctg_1\t1\t1000\t+',
        'chr1\t1001\t1250\t2\tN\t250\tscaffold\tyes\tpaired-ends',
        'chr1\t1251\t2000\t3\tW\tctg_2\t1\t750\t-',
      ].join('\n'),
    );
    expect(knownNGap.agpValid).toBe(true);
    expect(knownNGap.gapCount).toBe(1);
    expect(knownNGap.totalBp).toBe(1750);

    const badUGap = analyzeBioinfoAssembly(
      [
        'chr1\t1\t1000\t1\tW\tctg_1\t1\t1000\t+',
        'chr1\t1001\t1250\t2\tU\t250\tscaffold\tyes\tproximity_ligation',
      ].join('\n'),
    );
    expect(badUGap.agpValid).toBe(false);
    expect(badUGap.agpErrors.some((e) => e.includes('type U unknown-length gaps'))).toBe(true);

    // AGP v2.1: invalid orientation & non-contiguous start
    const badOrientAndContig = analyzeBioinfoAssembly(
      [
        'chr1\t1\t1000\t1\tW\tctg_1\t1\t1000\t!',
        'chr1\t1050\t2049\t2\tW\tctg_2\t1\t1000\t+',
      ].join('\n'),
    );
    expect(badOrientAndContig.agpValid).toBe(false);
    expect(badOrientAndContig.agpErrors.some((e) => e.includes('invalid AGP v2.1 orientation'))).toBe(true);
    expect(badOrientAndContig.agpErrors.some((e) => e.includes('non-contiguous start 1050'))).toBe(true);

    // Partial AGP snippet starting > 1 remains valid
    const partialSnippet = analyzeBioinfoAssembly(
      'chr1\t5001\t5100\t2\tU\t100\tscaffold\tyes\tproximity_ligation\nchr1\t5101\t6100\t3\tW\tctg_9\t1\t1000\t+',
    );
    expect(partialSnippet.agpValid).toBe(true);
  });

  it('computes exact BH-FDR over 50,000 Volcano rows and downsamples only bg ns SVG dots', () => {
    const rows = ['gene,log2FC,pvalue'];
    // 10 strong up, 10 strong down, 10 nominal-only, rest non-significant
    for (let i = 0; i < 10; i += 1) rows.push(`UP${i},${(2.5 + i * 0.1).toFixed(2)},1e-12`);
    for (let i = 0; i < 10; i += 1) rows.push(`DN${i},${(-2.5 - i * 0.1).toFixed(2)},1e-12`);
    for (let i = 0; i < 10; i += 1) rows.push(`NOM${i},1.50,0.03`);
    for (let i = 30; i < 50000; i += 1) {
      const fc = (((i * 37) % 100) / 100 - 0.5) * 1.2;
      rows.push(`NS${i},${fc.toFixed(2)},0.65`);
    }
    const res = analyzeVolcanoCsv(rows.join('\n'), { qThresh: 0.05, fcMin: 1.0 });
    expect(res.error).toBeUndefined();
    expect(res.totalGenes).toBe(50000);
    expect(res.significantUp).toBe(10);
    expect(res.significantDown).toBe(10);
    expect(res.nominalOnlyCount).toBe(10);

    const svg = renderVolcanoSvg(res);
    const circleCount = (svg.match(/<circle\b/g) ?? []).length;
    expect(circleCount).toBe(2030); // 2000 downsampled ns + 30 highlighted (10 up + 10 down + 10 nominal)
    expect(svg).toContain('bg ns downsampled (2000/49970 plotted)');
  });
});

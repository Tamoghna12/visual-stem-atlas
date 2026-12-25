import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type MlMetricsMode = 'auroc' | 'threshold' | 'calibration' | 'noise';

function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** Deterministic metrics for Mode 1: AUROC vs. AUPRC under class imbalance */
export function computeImbalanceMetrics(prevalence: number, separation: number): {
  auroc: number;
  auprc: number;
  ppv: number;
  tpCount: number;
  fpCount: number;
} {
  const prevPct = Math.max(1, Math.min(50, prevalence));
  const prev = prevPct / 100;
  const d = Math.max(1.6, Math.min(3.2, separation));
  // Binormal AUROC = Φ(d' / √2), strictly invariant to class prevalence
  const auroc = normalCdf(d / Math.SQRT2);

  // Operating point tuned for 85% sensitivity (Φ⁻¹(0.15) = −1.036)
  const cutoffZ = d / 2 - 1.036;
  const tpr = 1 - normalCdf(cutoffZ - d / 2);
  const fpr = 1 - normalCdf(cutoffZ + d / 2);

  const tpProb = prev * tpr;
  const fpProb = (1 - prev) * fpr;
  const ppv = tpProb / Math.max(1e-6, tpProb + fpProb);

  // Smooth binormal PR curve area computed numerically over 40 thresholds
  let auprc = 0;
  let prevRecall = 1;
  let prevPrec = prev;
  for (let i = 1; i <= 40; i++) {
    const t = -2.4 + (i / 40) * 6.0;
    const r = 1 - normalCdf(t - d / 2);
    const f = 1 - normalCdf(t + d / 2);
    const tp = prev * r;
    const fp = (1 - prev) * f;
    const p = tp + fp < 1e-7 ? 1 : tp / (tp + fp);
    auprc += (prevRecall - r) * 0.5 * (prevPrec + p);
    prevRecall = r;
    prevPrec = p;
  }

  // Integer counts out of 100 displayed samples (guarantee at least 1 positive at 1%)
  const posCount = Math.max(1, Math.round(prevPct));
  const negCount = 100 - posCount;
  const tpCount = Math.min(posCount, Math.max(0, Math.round(posCount * tpr)));
  const fpCount = Math.min(negCount, Math.max(0, Math.round(negCount * fpr)));

  return {
    auroc: Number(auroc.toFixed(3)),
    auprc: Number(Math.max(prev, Math.min(0.99, auprc)).toFixed(3)),
    ppv: Number(Math.max(0, Math.min(1, ppv)).toFixed(3)),
    tpCount,
    fpCount,
  };
}

/** Deterministic metrics for Mode 2: Thresholding & Asymmetric Lab Costs */
export function computeThresholdMetrics(threshold: number, fnCostRatio: number): {
  tpr: number;
  fpr: number;
  expectedCost: number;
  optimalThreshold: number;
  minCost: number;
} {
  const th = Math.max(0.05, Math.min(0.95, threshold));
  const cFn = Math.max(1, Math.min(20, fnCostRatio));
  const prev = 0.2;
  const muNeg = 0.3;
  const muPos = 0.7;
  const sigma = 0.16;

  const logitPrior = Math.log(prev / (1 - prev));
  const evalAt = (tau: number) => {
    // Map calibrated posterior probability threshold tau to exact binormal score cutoff
    const tSafe = Math.max(1e-4, Math.min(1 - 1e-4, tau));
    const scoreCutoff =
      (muNeg + muPos) / 2 + ((sigma * sigma) / (muPos - muNeg)) * (Math.log(tSafe / (1 - tSafe)) - logitPrior);
    const fpr = 1 - normalCdf((scoreCutoff - muNeg) / sigma);
    const tpr = 1 - normalCdf((scoreCutoff - muPos) / sigma);
    const expectedCost = prev * (1 - tpr) * cFn + (1 - prev) * fpr * 1.0;
    return { tpr, fpr, expectedCost };
  };

  let optimalThreshold = 0.5;
  let minCost = Infinity;
  for (let t = 0.05; t <= 0.951; t += 0.025) {
    const r = evalAt(t);
    if (r.expectedCost < minCost) {
      minCost = r.expectedCost;
      optimalThreshold = Number(t.toFixed(2));
    }
  }

  const cur = evalAt(th);
  return {
    tpr: Number(cur.tpr.toFixed(3)),
    fpr: Number(cur.fpr.toFixed(3)),
    expectedCost: Number(cur.expectedCost.toFixed(3)),
    optimalThreshold,
    minCost: Number(minCost.toFixed(3)),
  };
}

/** Deterministic metrics for Mode 3: Overconfident Softmax & Temperature Scaling */
export function computeCalibrationMetrics(temperature: number): {
  ece: number;
  top1Acc: number;
  avgConfidence: number;
  bins: Array<{ conf: number; acc: number }>;
} {
  const T = Math.max(0.3, Math.min(3.2, temperature));
  const trueT = 1.8;
  // 8 representative logit buckets with weights summing to 1
  const logits = [0.45, 0.95, 1.45, 1.95, 2.5, 3.1, 3.7, 4.4];
  const weights = [0.14, 0.15, 0.15, 0.14, 0.13, 0.11, 0.1, 0.08];

  const bins = logits.map((z) => ({
    conf: sigmoid(z / T),
    acc: sigmoid(z / trueT),
  }));

  let ece = 0;
  let avgConfidence = 0;
  let top1Acc = 0;
  for (let i = 0; i < bins.length; i++) {
    ece += weights[i] * Math.abs(bins[i].conf - bins[i].acc);
    avgConfidence += weights[i] * bins[i].conf;
    top1Acc += weights[i] * bins[i].acc;
  }

  return {
    ece: Number(ece.toFixed(3)),
    top1Acc: Math.round(top1Acc * 100),
    avgConfidence: Math.round(avgConfidence * 100),
    bins,
  };
}

/** Deterministic metrics for Mode 4: Label Noise & The Bayes Error Ceiling */
export function computeLabelNoiseMetrics(labelNoise: number, modelCapacity: number): {
  trainAcc: number;
  testAcc: number;
  bayesCeiling: number;
} {
  const noise = Math.max(0, Math.min(35, labelNoise));
  const cap = Math.max(1, Math.min(10, modelCapacity));
  const bayesCeiling = Math.round(100 - noise);

  // Low capacity underfits; high capacity memorizes flipped labels
  const capNorm = (cap - 1) / 9; // 0 .. 1
  const memorization = Math.pow(capNorm, 1.35) * noise * 0.95;
  const baseTrain = Math.min(99, 70 + capNorm * 29 - noise * (1 - capNorm * 0.85));
  const trainAcc = Math.round(Math.max(bayesCeiling - 12, Math.min(99, baseTrain + memorization * 0.2)));

  const underfitPenalty = Math.max(0, 4.5 - cap) * 3.8;
  const overfitPenalty = Math.max(0, cap - 5) * (0.4 + noise * 0.14);
  const testAcc = Math.round(
    Math.max(48, Math.min(bayesCeiling - 1, bayesCeiling - underfitPenalty - overfitPenalty - 1.5)),
  );

  return {
    trainAcc,
    testAcc,
    bayesCeiling,
  };
}

export class MlMetricsStage {
  public readonly root: THREE.Group;
  private mode: MlMetricsMode = 'auroc';

  // Mode 1: AUROC vs. AUPRC
  private prevalence = 40;
  private separation = 2.5;

  // Mode 2: Thresholding & Asymmetric Cost
  private threshold = 0.5;
  private fnCostRatio = 10;

  // Mode 3: Calibration & Temperature Scaling
  private temperature = 0.45;

  // Mode 4: Label Noise & Bayes Ceiling
  private labelNoise = 25;
  private modelCapacity = 9;

  private aurocGroup = new THREE.Group();
  private thresholdGroup = new THREE.Group();
  private calibrationGroup = new THREE.Group();
  private noiseGroup = new THREE.Group();

  // Mode 1 meshes
  private sampleSpheres: THREE.Mesh[] = [];
  private aurocBar: THREE.Mesh;
  private auprcBar: THREE.Mesh;

  // Mode 2 meshes
  private negHistBars: THREE.Mesh[] = [];
  private posHistBars: THREE.Mesh[] = [];
  private thresholdWall: THREE.Mesh;
  private costRidgePts: THREE.Mesh[] = [];
  private costBead: THREE.Mesh;

  // Mode 3 meshes
  private calibAccBars: THREE.Mesh[] = [];
  private calibGapBars: THREE.Mesh[] = [];

  // Mode 4 meshes
  private noiseSpheres: THREE.Mesh[] = [];
  private noiseRings: THREE.Mesh[] = [];
  private bayesCeilingPlane: THREE.Mesh;
  private noiseTrainBar: THREE.Mesh;
  private noiseTestBar: THREE.Mesh;

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'MlMetricsStage';
    parent.add(this.root);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.92, metalness: 0.0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    this.root.add(floor);

    const barGeo = new THREE.BoxGeometry(0.48, 1, 0.48);

    // =====================================================
    // 1. RARE-EVENT MIRAGE (AUROC vs. AUPRC)
    // =====================================================
    this.root.add(this.aurocGroup);
    const sGeo = new THREE.SphereGeometry(0.115, 16, 12);
    for (let i = 0; i < 100; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const mesh = new THREE.Mesh(
        sGeo,
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.32, metalness: 0.05 }),
      );
      mesh.position.set(-2.35 + col * 0.34, -0.78 + row * 0.24, (row % 2 === 0 ? -0.1 : 0.1));
      this.aurocGroup.add(mesh);
      this.sampleSpheres.push(mesh);
    }

    this.aurocBar = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 }),
    );
    this.aurocBar.position.set(2.05, -0.5, 0);
    this.aurocGroup.add(this.aurocBar);

    this.auprcBar = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.auprcBar.position.set(2.8, -0.5, 0);
    this.aurocGroup.add(this.auprcBar);

    // =====================================================
    // 2. THRESHOLDING & ASYMMETRIC LAB COSTS
    // =====================================================
    this.root.add(this.thresholdGroup);
    const hGeo = new THREE.BoxGeometry(0.18, 1, 0.28);
    for (let i = 0; i < 18; i++) {
      const x = -2.45 + i * 0.26;
      const nBar = new THREE.Mesh(
        hGeo,
        new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.4, transparent: true, opacity: 0.78 }),
      );
      nBar.position.set(x, -0.8, -0.25);
      this.thresholdGroup.add(nBar);
      this.negHistBars.push(nBar);

      const pBar = new THREE.Mesh(
        hGeo,
        new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.36, transparent: true, opacity: 0.85 }),
      );
      pBar.position.set(x, -0.8, 0.25);
      this.thresholdGroup.add(pBar);
      this.posHistBars.push(pBar);
    }

    this.thresholdWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 2.25, 1.35),
      new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        transparent: true,
        opacity: 0.55,
        roughness: 0.25,
      }),
    );
    this.thresholdWall.position.set(0, -0.1, 0);
    this.thresholdGroup.add(this.thresholdWall);

    // Cost curve ridge spheres behind the histograms
    const cGeo = new THREE.SphereGeometry(0.075, 12, 10);
    for (let i = 0; i < 19; i++) {
      const pt = new THREE.Mesh(
        cGeo,
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4 }),
      );
      this.thresholdGroup.add(pt);
      this.costRidgePts.push(pt);
    }

    this.costBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.25, emissive: '#065f46', emissiveIntensity: 0.25 }),
    );
    this.thresholdGroup.add(this.costBead);

    // =====================================================
    // 3. OVERCONFIDENT SOFTMAX & TEMPERATURE SCALING
    // =====================================================
    this.root.add(this.calibrationGroup);
    // Perfect calibration diagonal reference ramp (y = x)
    const diagBeam = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.06, 0.72),
      new THREE.MeshStandardMaterial({ color: '#10b981', transparent: true, opacity: 0.48, roughness: 0.3 }),
    );
    diagBeam.position.set(-0.25, -0.12, 0);
    diagBeam.rotation.z = Math.atan2(2.15, 3.85);
    this.calibrationGroup.add(diagBeam);

    const cBarGeo = new THREE.BoxGeometry(0.32, 1, 0.36);
    for (let i = 0; i < 8; i++) {
      const accBar = new THREE.Mesh(
        cBarGeo,
        new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 }),
      );
      this.calibrationGroup.add(accBar);
      this.calibAccBars.push(accBar);

      const gapBar = new THREE.Mesh(
        cBarGeo,
        new THREE.MeshStandardMaterial({ color: '#ef4444', transparent: true, opacity: 0.78, roughness: 0.35 }),
      );
      this.calibrationGroup.add(gapBar);
      this.calibGapBars.push(gapBar);
    }

    // =====================================================
    // 4. LABEL NOISE & THE BAYES ERROR CEILING
    // =====================================================
    this.root.add(this.noiseGroup);
    const nGeo = new THREE.SphereGeometry(0.11, 16, 12);
    const rGeo = new THREE.TorusGeometry(0.16, 0.025, 10, 22);
    for (let i = 0; i < 36; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = -2.25 + col * 0.62;
      const z = -0.95 + row * 0.38;
      const y = -0.65 + ((i * 5) % 7) * 0.14;
      const mesh = new THREE.Mesh(
        nGeo,
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.32 }),
      );
      mesh.position.set(x, y, z);
      this.noiseGroup.add(mesh);
      this.noiseSpheres.push(mesh);

      const ring = new THREE.Mesh(
        rGeo,
        new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.9 }),
      );
      ring.position.set(x, y, z);
      ring.visible = false;
      this.noiseGroup.add(ring);
      this.noiseRings.push(ring);
    }

    this.bayesCeilingPlane = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.045, 1.05),
      new THREE.MeshStandardMaterial({
        color: '#8b5cf6',
        transparent: true,
        opacity: 0.65,
        roughness: 0.3,
      }),
    );
    this.bayesCeilingPlane.position.set(2.42, 0.85, 0);
    this.noiseGroup.add(this.bayesCeilingPlane);

    this.noiseTrainBar = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 }),
    );
    this.noiseTrainBar.position.set(2.05, -0.5, 0);
    this.noiseGroup.add(this.noiseTrainBar);

    this.noiseTestBar = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.noiseTestBar.position.set(2.8, -0.5, 0);
    this.noiseGroup.add(this.noiseTestBar);

    this.applyAll();
    this.setMode('auroc');
  }

  public setMode(mode: MlMetricsMode): void {
    this.mode = mode;
    this.aurocGroup.visible = mode === 'auroc';
    this.thresholdGroup.visible = mode === 'threshold';
    this.calibrationGroup.visible = mode === 'calibration';
    this.noiseGroup.visible = mode === 'noise';
  }

  public setPrevalence(v: number): void {
    this.prevalence = Math.max(1, Math.min(50, v));
    this.applyAuroc();
  }

  public setSeparation(v: number): void {
    this.separation = Math.max(1.6, Math.min(3.2, v));
    this.applyAuroc();
  }

  public setThreshold(v: number): void {
    this.threshold = Math.max(0.05, Math.min(0.95, v));
    this.applyThreshold();
  }

  public setFnCostRatio(v: number): void {
    this.fnCostRatio = Math.max(1, Math.min(20, v));
    this.applyThreshold();
  }

  public setTemperature(v: number): void {
    this.temperature = Math.max(0.3, Math.min(3.2, v));
    this.applyCalibration();
  }

  public setLabelNoise(v: number): void {
    this.labelNoise = Math.max(0, Math.min(35, v));
    this.applyNoise();
  }

  public setModelCapacity(v: number): void {
    this.modelCapacity = Math.max(1, Math.min(10, v));
    this.applyNoise();
  }

  private setBarHeight(bar: THREE.Mesh, pct: number, maxHeight = 2.25): void {
    const h = Math.max(0.12, (pct / 100) * maxHeight);
    bar.scale.set(1, h, 1);
    bar.position.y = -1.2 + h * 0.5;
  }

  private applyAll(): void {
    this.applyAuroc();
    this.applyThreshold();
    this.applyCalibration();
    this.applyNoise();
  }

  private applyAuroc(): void {
    const m = computeImbalanceMetrics(this.prevalence, this.separation);
    const posTotal = Math.max(1, Math.round(this.prevalence));
    const fnCount = Math.max(0, posTotal - m.tpCount);

    this.sampleSpheres.forEach((mesh, i) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (i < m.tpCount) {
        mat.color.set('#10b981'); // True Positive
      } else if (i < m.tpCount + fnCount) {
        mat.color.set('#f59e0b'); // False Negative
      } else if (i < m.tpCount + fnCount + m.fpCount) {
        mat.color.set('#ef4444'); // False Positive
      } else {
        mat.color.set('#cbd5e1'); // True Negative
      }
    });

    this.setBarHeight(this.aurocBar, m.auroc * 100);
    this.setBarHeight(this.auprcBar, m.auprc * 100);
    (this.auprcBar.material as THREE.MeshStandardMaterial).color.set(
      m.auprc >= 0.7 ? '#10b981' : m.auprc >= 0.45 ? '#f59e0b' : '#ef4444',
    );
  }

  private applyThreshold(): void {
    const m = computeThresholdMetrics(this.threshold, this.fnCostRatio);
    const minX = -2.45;
    const maxX = -2.45 + 17 * 0.26;
    const toX = (s: number) => minX + s * (maxX - minX);

    for (let i = 0; i < 18; i++) {
      const s = i / 17;
      const nH = Math.max(0.08, normalPdf(s, 0.3, 0.16) * 0.62);
      const pH = Math.max(0.08, normalPdf(s, 0.7, 0.16) * 0.62);
      const nb = this.negHistBars[i];
      const pb = this.posHistBars[i];
      nb.scale.set(1, nH, 1);
      nb.position.y = -1.2 + nH * 0.5;
      pb.scale.set(1, pH, 1);
      pb.position.y = -1.2 + pH * 0.5;

      // Color false positives red and false negatives amber
      (nb.material as THREE.MeshStandardMaterial).color.set(s >= this.threshold ? '#ef4444' : '#64748b');
      (pb.material as THREE.MeshStandardMaterial).color.set(s < this.threshold ? '#f59e0b' : '#10b981');
    }

    const wallX = toX(this.threshold);
    this.thresholdWall.position.x = wallX;
    const withinOpt = m.expectedCost <= m.minCost * 1.12;
    (this.thresholdWall.material as THREE.MeshStandardMaterial).color.set(
      withinOpt ? '#10b981' : '#ef4444',
    );

    const maxCost = Math.max(m.minCost * 2.5, 0.2 * this.fnCostRatio * 0.9);
    for (let i = 0; i < 19; i++) {
      const t = 0.05 + (i / 18) * 0.9;
      const c = computeThresholdMetrics(t, this.fnCostRatio).expectedCost;
      const y = -1.0 + Math.min(1, c / maxCost) * 2.0;
      this.costRidgePts[i].position.set(toX(t), y, -0.82);
    }

    const beadY = -1.0 + Math.min(1, m.expectedCost / maxCost) * 2.0;
    this.costBead.position.set(wallX, beadY, -0.82);
    (this.costBead.material as THREE.MeshStandardMaterial).color.set(
      withinOpt ? '#10b981' : '#ef4444',
    );
  }

  private applyCalibration(): void {
    const m = computeCalibrationMetrics(this.temperature);
    const isCalibrated = m.ece <= 0.05;

    for (let i = 0; i < 8; i++) {
      const b = m.bins[i];
      const x = -2.1 + b.conf * 3.85;
      const accH = Math.max(0.08, b.acc * 2.15);
      const confH = Math.max(0.08, b.conf * 2.15);
      const accBar = this.calibAccBars[i];
      accBar.position.set(x, -1.2 + accH * 0.5, 0);
      accBar.scale.set(1, accH, 1);
      (accBar.material as THREE.MeshStandardMaterial).color.set(isCalibrated ? '#10b981' : '#0ea5e9');

      const gapH = Math.max(0.02, Math.abs(confH - accH));
      const gapBar = this.calibGapBars[i];
      gapBar.visible = gapH > 0.04;
      gapBar.position.set(x, -1.2 + Math.min(accH, confH) + gapH * 0.5, 0.04);
      gapBar.scale.set(1, gapH, 1);
      (gapBar.material as THREE.MeshStandardMaterial).color.set(
        b.conf > b.acc ? '#ef4444' : '#f59e0b',
      );
    }
  }

  private applyNoise(): void {
    const m = computeLabelNoiseMetrics(this.labelNoise, this.modelCapacity);
    const noisyCount = Math.round((this.labelNoise / 100) * 36);

    this.noiseSpheres.forEach((mesh, i) => {
      const isFlipped = (i * 11) % 36 < noisyCount;
      const isCase = i % 2 === 0;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(isFlipped ? '#ef4444' : isCase ? '#ea580c' : '#0284c7');
      this.noiseRings[i].visible = isFlipped;
    });

    const ceilingY = -1.2 + (m.bayesCeiling / 100) * 2.25;
    this.bayesCeilingPlane.position.y = ceilingY;
    this.setBarHeight(this.noiseTrainBar, m.trainAcc);
    this.setBarHeight(this.noiseTestBar, m.testAcc);
    (this.noiseTestBar.material as THREE.MeshStandardMaterial).color.set(
      m.testAcc >= 85 ? '#10b981' : m.testAcc >= 70 ? '#f59e0b' : '#ef4444',
    );
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-2.9, -1.35, -1.25), new THREE.Vector3(3.35, 1.35, 1.25)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'noise') {
      const pulse = 1 + Math.sin(this.time * 4) * 0.08;
      this.noiseRings.forEach((ring) => {
        if (ring.visible) ring.scale.setScalar(pulse);
      });
    }
  }
}

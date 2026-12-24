import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type StatsMode = 'clt' | 'pvalue' | 'sdsem' | 'power';

/** Approximate standard normal CDF Φ(z) via Abramowitz & Stegun 7.1.26 */
export function normalCdf(z: number): number {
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

export function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export class SamplingPValuesStage {
  public readonly root: THREE.Group;
  private mode: StatsMode = 'clt';

  // Mode 1: CLT parameters
  private sampleN = 2; // 2 .. 40

  // Mode 2: p-Value & p-Hacking parameters
  private obsZ = 1.4; // 0 .. 3.5
  private peeks = 1; // 1 .. 15

  // Mode 3: SD vs SEM parameters
  private sdSemN = 6; // 4 .. 64
  private bioSd = 1.0; // 0.5 .. 1.8

  // Mode 4: Power & Winner's Curse parameters
  private powerN = 4; // 3 .. 40 (per group)
  private effectD = 0.7; // 0.2 .. 1.6

  private cltGroup = new THREE.Group();
  private pvalGroup = new THREE.Group();
  private sdsemGroup = new THREE.Group();
  private powerGroup = new THREE.Group();

  // Mode 1 meshes
  private cltBars: THREE.Mesh[] = [];
  private cltRawBars: THREE.Mesh[] = [];

  // Mode 2 meshes
  private pvalBars: THREE.Mesh[] = [];
  private pvalWall: THREE.Mesh;
  private pvalRiskBar: THREE.Mesh;

  // Mode 3 meshes
  private sdPoints: THREE.Mesh[] = [];
  private sdCage: THREE.Mesh;
  private semPillar: THREE.Mesh;
  private ciRing: THREE.Mesh;

  // Mode 4 meshes
  private powerNullBars: THREE.Mesh[] = [];
  private powerAltBars: THREE.Mesh[] = [];
  private powerCritWall: THREE.Mesh;

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'SamplingPValuesStage';
    parent.add(this.root);

    // =====================================================
    // 1. CENTRAL LIMIT THEOREM (Raw Skewed vs Sampling Means)
    // =====================================================
    this.root.add(this.cltGroup);

    const cltFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.03, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    cltFloor.position.set(0, -0.66, 0);
    this.cltGroup.add(cltFloor);

    // Background faint skewed population bars (z = -0.34)
    for (let i = 0; i < 24; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 1, 0.22),
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.38,
          roughness: 0.4,
        }),
      );
      this.cltGroup.add(bar);
      this.cltRawBars.push(bar);
    }

    // Foreground sampling distribution of means bars (z = +0.22)
    for (let i = 0; i < 28; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.105, 1, 0.34),
        new THREE.MeshStandardMaterial({
          color: 0x8b5cf6,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.28,
          roughness: 0.28,
        }),
      );
      this.cltGroup.add(bar);
      this.cltBars.push(bar);
    }

    // =====================================================
    // 2. P-VALUE & P-HACKING (Null Mountain + Tail Slice + FPR Tower)
    // =====================================================
    this.root.add(this.pvalGroup);

    const pFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.7, 0.03, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    pFloor.position.set(-0.15, -0.66, 0);
    this.pvalGroup.add(pFloor);

    for (let i = 0; i < 36; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.082, 1, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3 }),
      );
      this.pvalGroup.add(bar);
      this.pvalBars.push(bar);
    }

    this.pvalWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 1.45, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x0f202e, emissive: 0x0e7490, emissiveIntensity: 0.35 }),
    );
    this.pvalGroup.add(this.pvalWall);

    this.pvalRiskBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.pvalRiskBar.position.set(1.52, -0.65, 0);
    this.pvalGroup.add(this.pvalRiskBar);

    // =====================================================
    // 3. SD vs SEM & 95% CI (Biological Cloud + Precision Pillar)
    // =====================================================
    this.root.add(this.sdsemGroup);

    const sdAxis = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.025, 0.025),
      new THREE.MeshBasicMaterial({ color: 0x64748b }),
    );
    this.sdsemGroup.add(sdAxis);

    // Deterministic biological sample cloud (64 points, visible count = sdSemN)
    const ptGeo = new THREE.SphereGeometry(0.048, 12, 12);
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(
        ptGeo,
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.25 }),
      );
      // Deterministic pseudo-normal spread using Box-Muller from golden ratios
      const u1 = ((i * 0.6180339887) % 1) * 0.94 + 0.03;
      const u2 = ((i * 0.3819660113 + 0.17) % 1) * 0.94 + 0.03;
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const y = ((i * 0.7548776) % 1 - 0.5) * 0.95;
      const dz = ((i * 0.5698402) % 1 - 0.5) * 0.7;
      m.userData = { baseZ: Math.max(-2.1, Math.min(2.1, z)), y, dz };
      this.sdsemGroup.add(m);
      this.sdPoints.push(m);
    }

    // Outer SD Cage (Biological spread — stays constant as n grows!)
    this.sdCage = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1.15, 0.9),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.16,
        roughness: 0.3,
        depthWrite: false,
      }),
    );
    this.sdsemGroup.add(this.sdCage);

    // Inner SEM Pillar (Uncertainty of the mean — shrinks as 1/√n!)
    this.semPillar = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1.28, 0.52),
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.58,
        roughness: 0.2,
      }),
    );
    this.sdsemGroup.add(this.semPillar);

    this.ciRing = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.055, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 }),
    );
    this.ciRing.position.set(0, -0.64, 0);
    this.sdsemGroup.add(this.ciRing);

    // =====================================================
    // 4. STATISTICAL POWER & WINNER'S CURSE (H0 vs H1 Curves)
    // =====================================================
    this.root.add(this.powerGroup);

    const pwFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.03, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    pwFloor.position.set(0, -0.66, 0);
    this.powerGroup.add(pwFloor);

    for (let i = 0; i < 34; i++) {
      const nBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 1, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.58, roughness: 0.35 }),
      );
      this.powerGroup.add(nBar);
      this.powerNullBars.push(nBar);

      const aBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 1, 0.34),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.26, roughness: 0.28 }),
      );
      this.powerGroup.add(aBar);
      this.powerAltBars.push(aBar);
    }

    this.powerCritWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 1.5, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.45 }),
    );
    this.powerGroup.add(this.powerCritWall);

    this.setMode('clt');
    this.syncAll();
  }

  public getObsZ(): number {
    return this.obsZ;
  }

  public getPeeks(): number {
    return this.peeks;
  }

  public getSdSemN(): number {
    return this.sdSemN;
  }

  public getBioSd(): number {
    return this.bioSd;
  }

  public getPowerN(): number {
    return this.powerN;
  }

  public getEffectD(): number {
    return this.effectD;
  }

  public setMode(m: StatsMode): void {
    this.mode = m;
    this.cltGroup.visible = m === 'clt';
    this.pvalGroup.visible = m === 'pvalue';
    this.sdsemGroup.visible = m === 'sdsem';
    this.powerGroup.visible = m === 'power';
    this.syncAll();
  }

  public setSampleN(n: number): void {
    this.sampleN = Math.max(2, Math.min(40, Math.round(n)));
    this.syncCLT();
  }

  public setPValueParams(obsZ: number, peeks: number): void {
    this.obsZ = Math.max(0, Math.min(3.5, obsZ));
    this.peeks = Math.max(1, Math.min(15, Math.round(peeks)));
    this.syncPValue();
  }

  public setSdSemParams(n: number, bioSd: number): void {
    this.sdSemN = Math.max(4, Math.min(64, Math.round(n)));
    this.bioSd = Math.max(0.5, Math.min(1.8, bioSd));
    this.syncSdSem();
  }

  public setPowerParams(nPerGroup: number, effectD: number): void {
    this.powerN = Math.max(3, Math.min(40, Math.round(nPerGroup)));
    this.effectD = Math.max(0.2, Math.min(1.6, effectD));
    this.syncPower();
  }

  /** Effective two-sided false positive rate under sequential peeking (Armitage / Pocock approximation) */
  public getInflatedFpr(peeks = this.peeks): number {
    if (peeks <= 1) return 0.05;
    // Standard sequential testing inflation curve: 1->5%, 2->9.5%, 5->15.5%, 10->20.0%, 15->22.6%
    return Math.min(0.45, 0.05 + 0.065 * Math.log(peeks));
  }

  /** Two-sample t/z power at α = 0.05 (two-sided) */
  public getPower(nPerGroup = this.powerN, d = this.effectD): number {
    const ncp = d * Math.sqrt(nPerGroup / 2);
    return 1 - normalCdf(1.96 - ncp);
  }

  /** Approximate Winner's Curse inflation factor E[|d_hat| | p < 0.05] / d */
  public getWinnersCurseRatio(nPerGroup = this.powerN, d = this.effectD): number {
    const pwr = this.getPower(nPerGroup, d);
    const ncp = d * Math.sqrt(nPerGroup / 2);
    const zCrit = 1.96;
    const condZ = ncp + normalPdf(zCrit - ncp) / Math.max(0.01, pwr);
    return Math.max(1.0, condZ / Math.max(0.05, ncp));
  }

  public getTwoSidedP(z = this.obsZ): number {
    return Math.max(0.0001, 2 * (1 - normalCdf(Math.abs(z))));
  }

  private syncAll(): void {
    this.syncCLT();
    this.syncPValue();
    this.syncSdSem();
    this.syncPower();
  }

  private syncCLT(): void {
    // Raw right-skewed single-cell expression (exponential decay starting at x = -1.55)
    this.cltRawBars.forEach((bar, i) => {
      const u = i / (this.cltRawBars.length - 1);
      const x = -1.55 + u * 3.1;
      const h = Math.max(0.05, 1.25 * Math.exp(-3.1 * u));
      bar.scale.set(1, h, 1);
      bar.position.set(x, -0.65 + h * 0.5, -0.34);
    });

    // Sampling distribution of sample mean of n skewed draws morphs to tight Gaussian
    const se = 0.65 / Math.sqrt(this.sampleN);
    const skewFactor = 1 / Math.sqrt(this.sampleN);
    this.cltBars.forEach((bar, i) => {
      const u = i / (this.cltBars.length - 1);
      const x = -1.55 + u * 3.1;
      const dx = x - -0.45;
      const effSigma = dx > 0 ? se * (1 + skewFactor * 0.95) : Math.max(0.08, se * (1 - skewFactor * 0.45));
      const density = Math.exp(-0.5 * (dx / effSigma) ** 2);
      const peakBoost = Math.min(1.45, 0.55 + Math.sqrt(this.sampleN) * 0.14);
      const h = Math.max(0.04, density * peakBoost);
      bar.scale.set(1, h, 1);
      bar.position.set(x, -0.65 + h * 0.5, 0.22);

      const mat = bar.material as THREE.MeshStandardMaterial;
      if (this.sampleN >= 20) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
      } else if (this.sampleN >= 8) {
        mat.color.setHex(0x8b5cf6);
        mat.emissive.setHex(0x6d28d9);
      } else {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      }
    });
  }

  private syncPValue(): void {
    const wallX = -0.25 + (this.obsZ / 3.5) * 1.4;
    this.pvalWall.position.set(wallX, 0.06, 0);

    this.pvalBars.forEach((bar, i) => {
      const u = i / (this.pvalBars.length - 1);
      const z = -3.2 + u * 6.4;
      const x = -0.25 + (z / 3.5) * 1.4;
      const h = Math.max(0.04, normalPdf(z, 0, 1) * 3.1);
      bar.scale.set(1, h, 1);
      bar.position.set(x, -0.65 + h * 0.5, 0);

      const mat = bar.material as THREE.MeshStandardMaterial;
      const inTail = Math.abs(z) >= this.obsZ;
      if (inTail) {
        mat.color.setHex(this.obsZ >= 1.96 ? 0xef4444 : 0xf59e0b);
        mat.emissive.setHex(this.obsZ >= 1.96 ? 0xdc2626 : 0xd97706);
        mat.emissiveIntensity = 0.4;
      } else {
        mat.color.setHex(0x94a3b8);
        mat.emissive.setHex(0x475569);
        mat.emissiveIntensity = 0.08;
      }
    });

    // Inflated False-Positive Rate tower on the right
    const fpr = this.getInflatedFpr(this.peeks);
    const towerH = Math.max(0.14, fpr * 4.2);
    this.pvalRiskBar.scale.set(1, towerH, 1);
    this.pvalRiskBar.position.set(1.52, -0.65 + towerH * 0.5, 0);
    const rMat = this.pvalRiskBar.material as THREE.MeshStandardMaterial;
    if (this.peeks <= 1) {
      rMat.color.setHex(0x10b981);
      rMat.emissive.setHex(0x059669);
    } else if (fpr < 0.15) {
      rMat.color.setHex(0xf59e0b);
      rMat.emissive.setHex(0xd97706);
    } else {
      rMat.color.setHex(0xef4444);
      rMat.emissive.setHex(0xdc2626);
    }
  }

  private syncSdSem(): void {
    this.sdPoints.forEach((pt, i) => {
      pt.visible = i < this.sdSemN;
      const { baseZ, y, dz } = pt.userData as { baseZ: number; y: number; dz: number };
      pt.position.set(baseZ * this.bioSd * 0.72, y, dz);
    });

    // SD cage spans ±1 SD (independent of n!)
    const sdWidth = Math.max(0.4, this.bioSd * 1.44);
    this.sdCage.scale.set(sdWidth, 1, 1);

    // SEM pillar spans ±1 SEM = SD / √n (shrinks dramatically as n increases!)
    const semWidth = Math.max(0.08, (this.bioSd / Math.sqrt(this.sdSemN)) * 1.44);
    this.semPillar.scale.set(semWidth, 1, 1);

    // 95% CI bar spans ±1.96 SEM
    const ciWidth = Math.max(0.14, semWidth * 1.96);
    this.ciRing.scale.set(ciWidth, 1, 1);
  }

  private syncPower(): void {
    const se = 1 / Math.sqrt(this.powerN / 2);
    const crit = 1.96 * se; // critical observed effect size for p < 0.05
    const toWorldX = (val: number) => -1.15 + val * 1.05;

    this.powerCritWall.position.set(toWorldX(crit), 0.08, 0);

    this.powerNullBars.forEach((bar, i) => {
      const u = i / (this.powerNullBars.length - 1);
      const val = -0.8 + u * 3.4;
      const h = Math.max(0.03, normalPdf(val, 0, se) * se * 2.5);
      bar.scale.set(1, h, 1);
      bar.position.set(toWorldX(val), -0.65 + h * 0.5, -0.26);
      const mat = bar.material as THREE.MeshStandardMaterial;
      mat.color.setHex(val >= crit ? 0xef4444 : 0x94a3b8);
    });

    this.powerAltBars.forEach((bar, i) => {
      const u = i / (this.powerAltBars.length - 1);
      const val = -0.8 + u * 3.4;
      const h = Math.max(0.03, normalPdf(val, this.effectD, se) * se * 2.5);
      bar.scale.set(1, h, 1);
      bar.position.set(toWorldX(val), -0.65 + h * 0.5, 0.24);
      const mat = bar.material as THREE.MeshStandardMaterial;
      if (val >= crit) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
      } else {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      }
    });
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.85, -0.85, -0.75), new THREE.Vector3(1.85, 1.05, 0.75)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'sdsem') {
      this.sdPoints.forEach((pt, i) => {
        if (!pt.visible) return;
        const { y } = pt.userData as { y: number };
        pt.position.y = y + Math.sin(this.time * 1.4 + i * 0.5) * 0.025;
      });
    }
  }
}

import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type HighDimMode = 'multitest' | 'volcano' | 'pca' | 'bayes';

interface VolcanoGene {
  log2fc: number;
  negLogP: number;
  expr: number;
  isTrueDeg: boolean;
  qVal: number;
  mesh: THREE.Mesh;
}

export class HighDimStage {
  public readonly root: THREE.Group;
  private mode: HighDimMode = 'multitest';

  // Mode 1: Multiple testing wall
  private numTests = 500; // 10 .. 1000
  private alpha = 0.05; // 0.001 .. 0.10
  private geneTiles: THREE.Mesh[] = [];
  private fpTower: THREE.Mesh;

  // Mode 2: 3D Volcano plot
  private qThresh = 0.22; // 0.005 .. 0.25
  private fcMin = 0.3; // 0.2 .. 2.0
  private volcanoGenes: VolcanoGene[] = [];
  private qPlane: THREE.Mesh;
  private fcWallLeft: THREE.Mesh;
  private fcWallRight: THREE.Mesh;

  // Mode 3: PCA cloud rotation
  private angleDeg = 5; // 0 .. 90
  private zScore = 0; // 0 or 1
  private pcaPoints: Array<{ mesh: THREE.Mesh; rawX: number; rawY: number; zX: number; zY: number; z: number }> = [];
  private pc1Rod: THREE.Mesh;
  private pc2Rod: THREE.Mesh;
  private varTower: THREE.Mesh;

  // Mode 4: Bayes 10x10 population grid
  private prevalence = 0.01; // 0.01 .. 0.40
  private specificity = 0.9; // 0.85 .. 0.99
  private readonly sensitivity = 0.95;
  private bayesCells: THREE.Mesh[] = [];
  private ppvTower: THREE.Mesh;

  private multiGroup = new THREE.Group();
  private volcanoGroup = new THREE.Group();
  private pcaGroup = new THREE.Group();
  private bayesGroup = new THREE.Group();

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'HighDimStage';
    parent.add(this.root);

    // =====================================================
    // 1. MULTIPLE TESTING WALL (100 tiles representing m tests)
    // =====================================================
    this.root.add(this.multiGroup);
    const tileGeo = new THREE.BoxGeometry(0.21, 0.14, 0.08);
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const m = new THREE.Mesh(
          tileGeo,
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35 }),
        );
        m.position.set(-1.35 + c * 0.25, -0.68 + r * 0.165, 0);
        this.multiGroup.add(m);
        this.geneTiles.push(m);
      }
    }

    this.fpTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.multiGroup.add(this.fpTower);

    // =====================================================
    // 2. 3D VOLCANO PLOT (60 genes: 45 null + 15 true DEGs)
    // =====================================================
    this.root.add(this.volcanoGroup);
    const vFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.03, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    vFloor.position.set(0, -0.78, 0);
    this.volcanoGroup.add(vFloor);

    const gGeo = new THREE.SphereGeometry(0.055, 14, 14);
    for (let i = 0; i < 60; i++) {
      const isTrueDeg = i >= 45;
      const side = i % 2 === 0 ? 1 : -1;
      let log2fc: number;
      let negLogP: number;
      let qVal: number;
      if (isTrueDeg) {
        const k = i - 45;
        log2fc = side * (0.95 + (k % 5) * 0.24);
        negLogP = 1.65 + (k / 14) * 2.15;
        qVal = 0.004 + ((14 - k) / 14) * 0.042;
      } else {
        const u = ((i * 0.6180339) % 1) * 2 - 1;
        log2fc = u * 1.15;
        negLogP = 0.15 + ((i * 0.381966) % 1) * 1.75;
        qVal = 0.06 + (1 - Math.min(1, negLogP / 2.2)) * 0.45;
      }
      const expr = ((((i * 0.7548776) % 1) - 0.5) * 0.85);
      const mesh = new THREE.Mesh(
        gGeo,
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28 }),
      );
      mesh.position.set(log2fc * 0.78, -0.72 + negLogP * 0.42, expr);
      this.volcanoGroup.add(mesh);
      this.volcanoGenes.push({ log2fc, negLogP, expr, isTrueDeg, qVal, mesh });
    }

    this.qPlane = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.025, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.28, roughness: 0.25 }),
    );
    this.volcanoGroup.add(this.qPlane);

    const wallGeo = new THREE.BoxGeometry(0.025, 1.75, 1.1);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.22 });
    this.fcWallLeft = new THREE.Mesh(wallGeo, wallMat);
    this.fcWallRight = new THREE.Mesh(wallGeo, wallMat);
    this.volcanoGroup.add(this.fcWallLeft, this.fcWallRight);

    // =====================================================
    // 3. PCA AS 3D CLOUD ROTATION (36 single cells)
    // =====================================================
    this.root.add(this.pcaGroup);
    const pFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.025, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    pFloor.position.set(-0.22, -0.82, 0);
    this.pcaGroup.add(pFloor);

    const cGeo = new THREE.SphereGeometry(0.056, 12, 12);
    for (let i = 0; i < 36; i++) {
      const t = ((i / 35) * 2 - 1);
      const orth = Math.sin(i * 2.7) * 0.22;
      const z = Math.cos(i * 1.9) * 0.3;
      // Z-scored cloud sits cleanly along the 45° diagonal
      const zX = t * 0.92 - orth * 0.7;
      const zY = t * 0.92 + orth * 0.7;
      // Unscaled cloud: housekeeping Gene A blows up x, squashing Gene B!
      const rawX = t * 1.25;
      const rawY = zY * 0.18;
      const mesh = new THREE.Mesh(
        cGeo,
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.24, roughness: 0.25 }),
      );
      this.pcaGroup.add(mesh);
      this.pcaPoints.push({ mesh, rawX, rawY, zX, zY, z });
    }

    this.pc1Rod = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.042, 0.042),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.55 }),
    );
    this.pc2Rod = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.028, 0.028),
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x6d28d9, emissiveIntensity: 0.35 }),
    );
    this.pcaGroup.add(this.pc1Rod, this.pc2Rod);

    this.varTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.pcaGroup.add(this.varTower);

    // =====================================================
    // 4. BAYESIAN BASE-RATE GRID (100 people + PPV tower)
    // =====================================================
    this.root.add(this.bayesGroup);
    const bGeo = new THREE.SphereGeometry(0.068, 12, 12);
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const m = new THREE.Mesh(
          bGeo,
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3 }),
        );
        m.position.set(-1.32 + c * 0.21, -0.68 + r * 0.165, 0);
        this.bayesGroup.add(m);
        this.bayesCells.push(m);
      }
    }

    this.ppvTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.bayesGroup.add(this.ppvTower);

    this.setMode('multitest');
    this.syncAll();
  }

  public getNumTests(): number { return this.numTests; }
  public getAlpha(): number { return this.alpha; }
  public getQThresh(): number { return this.qThresh; }
  public getFcMin(): number { return this.fcMin; }
  public getAngleDeg(): number { return this.angleDeg; }
  public getZScore(): number { return this.zScore; }
  public getPrevalence(): number { return this.prevalence; }
  public getSpecificity(): number { return this.specificity; }

  public setMode(m: HighDimMode): void {
    this.mode = m;
    this.multiGroup.visible = m === 'multitest';
    this.volcanoGroup.visible = m === 'volcano';
    this.pcaGroup.visible = m === 'pca';
    this.bayesGroup.visible = m === 'bayes';
    this.syncAll();
  }

  public setMultiTestParams(numTests: number, alpha: number): void {
    this.numTests = Math.max(10, Math.min(1000, Math.round(numTests)));
    this.alpha = Math.max(0.001, Math.min(0.1, alpha));
    this.syncMultiTest();
  }

  public setVolcanoParams(qThresh: number, fcMin: number): void {
    this.qThresh = Math.max(0.005, Math.min(0.25, qThresh));
    this.fcMin = Math.max(0.2, Math.min(2.0, fcMin));
    this.syncVolcano();
  }

  public setPcaParams(angleDeg: number, zScore: number): void {
    this.angleDeg = Math.max(0, Math.min(90, angleDeg));
    this.zScore = zScore >= 0.5 ? 1 : 0;
    this.syncPca();
  }

  public setBayesParams(prevalence: number, specificity: number): void {
    this.prevalence = Math.max(0.01, Math.min(0.4, prevalence));
    this.specificity = Math.max(0.85, Math.min(0.99, specificity));
    this.syncBayes();
  }

  public getExpectedFP(): number {
    return this.numTests * this.alpha;
  }

  public getVolcanoStats(): { truePos: number; falsePos: number; fdp: number } {
    let truePos = 0;
    let falsePos = 0;
    for (const g of this.volcanoGenes) {
      const pass = g.qVal <= this.qThresh && Math.abs(g.log2fc) >= this.fcMin;
      if (!pass) continue;
      if (g.isTrueDeg) truePos += 1;
      else falsePos += 1;
    }
    const called = truePos + falsePos;
    return { truePos, falsePos, fdp: called > 0 ? falsePos / called : 0 };
  }

  public getVarianceExplained(): number {
    const rad = (this.angleDeg * Math.PI) / 180;
    if (this.zScore === 0) {
      // Unscaled housekeeping gene stretches x: angle 0° seems huge (96%), NOT true biology
      return Math.round(96 * Math.cos(rad) ** 2 + 4 * Math.sin(rad) ** 2);
    }
    const cos = Math.cos(rad - Math.PI / 4);
    return Math.round(9 + 82 * cos * cos); // λ₁ = 91% at 45°, λ₂ = 9% at 135°, 50% at 0° & 90°
  }

  public getPPV(): number {
    const tp = this.prevalence * this.sensitivity;
    const fp = (1 - this.prevalence) * (1 - this.specificity);
    return tp / Math.max(1e-6, tp + fp);
  }

  private syncAll(): void {
    this.syncMultiTest();
    this.syncVolcano();
    this.syncPca();
    this.syncBayes();
  }

  private syncMultiTest(): void {
    const expFp = this.getExpectedFP();
    const activeTiles = Math.min(100, Math.round(this.numTests / 10));
    const redCount = Math.min(activeTiles, Math.round(activeTiles * this.alpha));

    this.geneTiles.forEach((tile, i) => {
      const mat = tile.material as THREE.MeshStandardMaterial;
      if (i >= activeTiles) {
        mat.color.setHex(0xe2e8f0);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        tile.scale.setScalar(0.75);
      } else if (i < redCount) {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xdc2626);
        mat.emissiveIntensity = 0.45;
        tile.scale.setScalar(1.04);
      } else {
        mat.color.setHex(0x94a3b8);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        tile.scale.setScalar(0.95);
      }
    });

    const h = Math.max(0.12, Math.min(1.65, 0.12 + expFp * 0.04));
    this.fpTower.scale.set(1, h, 1);
    this.fpTower.position.set(1.52, -0.76 + h * 0.5, 0);
    const tMat = this.fpTower.material as THREE.MeshStandardMaterial;
    if (expFp <= 1.5) {
      tMat.color.setHex(0x10b981);
      tMat.emissive.setHex(0x059669);
    } else if (expFp < 10) {
      tMat.color.setHex(0xf59e0b);
      tMat.emissive.setHex(0xd97706);
    } else {
      tMat.color.setHex(0xef4444);
      tMat.emissive.setHex(0xdc2626);
    }
  }

  private syncVolcano(): void {
    // Map qThresh -> horizontal cutoff height
    const negLogQ = -Math.log10(Math.max(0.005, this.qThresh));
    const planeY = Math.max(-0.55, Math.min(0.62, -0.72 + negLogQ * 0.48));
    this.qPlane.position.set(0, planeY, 0);
    this.fcWallLeft.position.set(-this.fcMin * 0.78, 0.12, 0);
    this.fcWallRight.position.set(this.fcMin * 0.78, 0.12, 0);

    for (const g of this.volcanoGenes) {
      const pass = g.qVal <= this.qThresh && Math.abs(g.log2fc) >= this.fcMin;
      const mat = g.mesh.material as THREE.MeshStandardMaterial;
      if (!pass) {
        mat.color.setHex(0x94a3b8);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        g.mesh.scale.setScalar(0.86);
      } else if (g.isTrueDeg) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
        mat.emissiveIntensity = 0.45;
        g.mesh.scale.setScalar(1.22);
      } else {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xdc2626);
        mat.emissiveIntensity = 0.45;
        g.mesh.scale.setScalar(1.16);
      }
    }
  }

  private syncPca(): void {
    const xOff = -0.25;
    for (const p of this.pcaPoints) {
      const x = this.zScore === 1 ? p.zX : p.rawX;
      const y = this.zScore === 1 ? p.zY : p.rawY;
      p.mesh.position.set(x + xOff, y, p.z);
    }

    const rad = (this.angleDeg * Math.PI) / 180;
    this.pc1Rod.position.set(xOff, 0, 0);
    this.pc1Rod.rotation.z = rad;
    this.pc2Rod.position.set(xOff, 0, 0);
    this.pc2Rod.rotation.z = rad + Math.PI / 2;

    const varPct = this.getVarianceExplained();
    const h = Math.max(0.16, (varPct / 100) * 1.55);
    this.varTower.scale.set(1, h, 1);
    this.varTower.position.set(1.52, -0.78 + h * 0.5, 0);
    const vMat = this.varTower.material as THREE.MeshStandardMaterial;
    if (this.zScore === 1 && varPct >= 82) {
      vMat.color.setHex(0x10b981);
      vMat.emissive.setHex(0x059669);
    } else if (this.zScore === 0) {
      vMat.color.setHex(0xef4444);
      vMat.emissive.setHex(0xdc2626);
    } else {
      vMat.color.setHex(0xf59e0b);
      vMat.emissive.setHex(0xd97706);
    }
  }

  private syncBayes(): void {
    const total = 100;
    const diseaseCount = Math.max(1, Math.round(total * this.prevalence));
    const tp = Math.max(1, Math.round(diseaseCount * this.sensitivity));
    const fn = Math.max(0, diseaseCount - tp);
    const healthy = total - diseaseCount;
    const fp = Math.round(healthy * (1 - this.specificity));

    this.bayesCells.forEach((cell, i) => {
      const mat = cell.material as THREE.MeshStandardMaterial;
      if (i < tp) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
        mat.emissiveIntensity = 0.45;
      } else if (i < tp + fn) {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
        mat.emissiveIntensity = 0.3;
      } else if (i < tp + fn + fp) {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xdc2626);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.setHex(0x94a3b8);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });

    const ppv = this.getPPV();
    const h = Math.max(0.14, ppv * 1.6);
    this.ppvTower.scale.set(1, h, 1);
    this.ppvTower.position.set(1.52, -0.76 + h * 0.5, 0);
    const pMat = this.ppvTower.material as THREE.MeshStandardMaterial;
    if (ppv >= 0.75) {
      pMat.color.setHex(0x10b981);
      pMat.emissive.setHex(0x059669);
    } else if (ppv >= 0.4) {
      pMat.color.setHex(0xf59e0b);
      pMat.emissive.setHex(0xd97706);
    } else {
      pMat.color.setHex(0xef4444);
      pMat.emissive.setHex(0xdc2626);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.85, -0.88, -0.85), new THREE.Vector3(1.85, 1.05, 0.85)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'volcano') {
      this.volcanoGroup.rotation.y = Math.sin(this.time * 0.25) * 0.08;
    }
  }
}

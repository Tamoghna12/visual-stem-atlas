import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';
import { normalCdf } from '../sampling-pvalues/stage';

export type LinearModelsMode = 'springs' | 'anova' | 'mixed' | 'simpson';

interface SpringPointData {
  x: number;
  y: number;
}

interface MixedMouseCluster {
  groupIdx: 0 | 1; // 0 = Control, 1 = Treated
  baseX: number;
  randOffset: number; // -1..1 mouse-level baseline shift
  host: THREE.Mesh;
  cells: Array<{ mesh: THREE.Mesh; localPos: THREE.Vector3 }>;
}

interface SimpsonBatch {
  doseBase: number;
  yShift: number;
  color: number;
  points: Array<{ dose: number; recovery: number; mesh: THREE.Mesh }>;
  beam: THREE.Mesh;
}

export class LinearModelsStage {
  public readonly root: THREE.Group;
  private mode: LinearModelsMode = 'springs';

  // Mode 1: Springs (OLS Linear Regression)
  private slope = 0.0; // -0.6 .. 1.2
  private intercept = -0.3; // -0.6 .. 0.6
  private springPoints: SpringPointData[] = [];
  private springMeshes: THREE.Mesh[] = [];
  private springBeam: THREE.Mesh;
  private sseBar: THREE.Mesh;

  // Mode 2: ANOVA F-Ratio
  private groupDiff = 0.25; // 0.1 .. 1.4
  private withinNoise = 0.7; // 0.15 .. 0.85
  private anovaClouds: Array<{
    groupIdx: number;
    baseX: number;
    pedestal: THREE.Mesh;
    points: Array<{ mesh: THREE.Mesh; unitX: number; unitY: number; unitZ: number }>;
  }> = [];
  private fTower: THREE.Mesh;

  // Mode 3: Pseudoreplication & Mixed-Effects Models
  private icc = 0.55; // 0.05 .. 0.85
  private useMixed = 0; // 0 or 1
  private mouseClusters: MixedMouseCluster[] = [];
  private mixedFprTower: THREE.Mesh;

  // Mode 4: Confounding & Simpson's Paradox
  private batchSep = 0.0; // 0 .. 1
  private adjustBatch = 0; // 0 or 1
  private simpsonBatches: SimpsonBatch[] = [];
  private pooledBeam: THREE.Mesh;

  private springsGroup = new THREE.Group();
  private anovaGroup = new THREE.Group();
  private mixedGroup = new THREE.Group();
  private simpsonGroup = new THREE.Group();

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'LinearModelsStage';
    parent.add(this.root);

    // =====================================================
    // 1. LINEAR MODEL SPRINGS (y = β₀ + β₁x + ε)
    // =====================================================
    this.root.add(this.springsGroup);

    const spFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.025, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    spFloor.position.set(-0.25, -0.78, 0);
    this.springsGroup.add(spFloor);

    const ptGeo = new THREE.SphereGeometry(0.068, 16, 16);
    const springGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 10);

    // True underlying relation: y = 0.55 * x + 0.15 + deterministic noise
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const x = -1.4 + u * 2.8;
      const noise = Math.sin(i * 2.3 + 0.4) * 0.13 + Math.cos(i * 4.1) * 0.06;
      const y = 0.55 * x + 0.15 + noise;
      this.springPoints.push({ x, y });

      const pt = new THREE.Mesh(
        ptGeo,
        new THREE.MeshStandardMaterial({ color: 0x0f202e, emissive: 0x0e7490, emissiveIntensity: 0.25, roughness: 0.25 }),
      );
      pt.position.set(x - 0.25, y, 0);
      this.springsGroup.add(pt);

      const spring = new THREE.Mesh(
        springGeo,
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.3, roughness: 0.3 }),
      );
      this.springsGroup.add(spring);
      this.springMeshes.push(spring);
    }

    this.springBeam = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.048, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x6d28d9, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.springsGroup.add(this.springBeam);

    // Right-side SSE energy bar
    this.sseBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.32, roughness: 0.25 }),
    );
    this.springsGroup.add(this.sseBar);

    // =====================================================
    // 2. ANOVA & F-RATIO (3 Treatment Clouds + F Tower)
    // =====================================================
    this.root.add(this.anovaGroup);

    const anFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.03, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    anFloor.position.set(-0.18, -0.78, 0);
    this.anovaGroup.add(anFloor);

    const groupColors = [0x64748b, 0x0ea5e9, 0x8b5cf6];
    const groupX = [-1.25, -0.25, 0.75];
    const smSphere = new THREE.SphereGeometry(0.056, 14, 14);

    for (let g = 0; g < 3; g++) {
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.045, 0.68),
        new THREE.MeshStandardMaterial({ color: groupColors[g], emissive: groupColors[g], emissiveIntensity: 0.22, roughness: 0.3 }),
      );
      this.anovaGroup.add(pedestal);

      const pts: Array<{ mesh: THREE.Mesh; unitX: number; unitY: number; unitZ: number }> = [];
      for (let i = 0; i < 12; i++) {
        const mesh = new THREE.Mesh(
          smSphere,
          new THREE.MeshStandardMaterial({ color: groupColors[g], roughness: 0.28 }),
        );
        const angle = (i / 12) * Math.PI * 2 + g * 0.6;
        const ring = 0.08 + ((i * 0.618) % 1) * 0.22;
        const unitX = Math.cos(angle) * ring;
        const unitZ = Math.sin(angle) * ring;
        const unitY = Math.sin(i * 1.9 + g) * 0.9;
        this.anovaGroup.add(mesh);
        pts.push({ mesh, unitX, unitY, unitZ });
      }
      this.anovaClouds.push({ groupIdx: g, baseX: groupX[g], pedestal, points: pts });
    }

    this.fTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.anovaGroup.add(this.fTower);

    // =====================================================
    // 3. PSEUDOREPLICATION & MIXED MODELS (6 Mice × 10 Cells)
    // =====================================================
    this.root.add(this.mixedGroup);

    const mxFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.03, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    mxFloor.position.set(-0.2, -0.78, 0);
    this.mixedGroup.add(mxFloor);

    const hostGeo = new THREE.SphereGeometry(0.32, 20, 20);
    const cellGeo = new THREE.SphereGeometry(0.044, 10, 10);
    const mouseOffsets = [-0.82, 0.9, -0.18, 0.85, -0.76, 0.12];
    const mouseX = [-1.42, -0.92, -0.42, 0.18, 0.68, 1.18];
    const mouseZ = [-0.22, 0.26, -0.15, 0.22, -0.25, 0.14];

    for (let m = 0; m < 6; m++) {
      const groupIdx: 0 | 1 = m < 3 ? 0 : 1;
      const gColor = groupIdx === 0 ? 0x64748b : 0x0ea5e9;
      const host = new THREE.Mesh(
        hostGeo,
        new THREE.MeshStandardMaterial({
          color: gColor,
          transparent: true,
          opacity: 0.2,
          roughness: 0.25,
          depthWrite: false,
        }),
      );
      host.userData = { z: mouseZ[m] };
      this.mixedGroup.add(host);

      const cells: Array<{ mesh: THREE.Mesh; localPos: THREE.Vector3 }> = [];
      for (let c = 0; c < 10; c++) {
        const mesh = new THREE.Mesh(
          cellGeo,
          new THREE.MeshStandardMaterial({ color: gColor, emissive: gColor, emissiveIntensity: 0.28, roughness: 0.25 }),
        );
        const a = (c / 10) * Math.PI * 2 + m * 0.7;
        const r = 0.08 + ((c * 0.37) % 1) * 0.14;
        const localPos = new THREE.Vector3(Math.cos(a) * r, (c - 4.5) * 0.038, Math.sin(a) * r);
        this.mixedGroup.add(mesh);
        cells.push({ mesh, localPos });
      }
      this.mouseClusters.push({
        groupIdx,
        baseX: mouseX[m],
        randOffset: mouseOffsets[m],
        host,
        cells,
      });
    }

    this.mixedFprTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.mixedGroup.add(this.mixedFprTower);

    // =====================================================
    // 4. CONFOUNDING & SIMPSON'S PARADOX (3 Batches in 3D)
    // =====================================================
    this.root.add(this.simpsonGroup);

    const simFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.025, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    simFloor.position.set(0, -0.78, 0);
    this.simpsonGroup.add(simFloor);

    // True within-batch slope = +0.55; batch baselines drop sharply with higher dose -> apparent pooled slope is NEGATIVE!
    const batchConfigs = [
      { doseBase: -0.95, yShift: 0.56, color: 0x0ea5e9 },
      { doseBase: 0.0, yShift: 0.0, color: 0x8b5cf6 },
      { doseBase: 0.95, yShift: -0.56, color: 0xf59e0b },
    ];
    const simPtGeo = new THREE.SphereGeometry(0.06, 14, 14);
    const beamGeo = new THREE.BoxGeometry(1.18, 0.036, 0.06);

    for (const cfg of batchConfigs) {
      const points: Array<{ dose: number; recovery: number; mesh: THREE.Mesh }> = [];
      for (let i = 0; i < 10; i++) {
        const localDose = -0.45 + (i / 9) * 0.9;
        const dose = cfg.doseBase + localDose;
        const noise = Math.sin(i * 2.1 + cfg.yShift * 4) * 0.07;
        const recovery = cfg.yShift + 0.55 * localDose + noise;
        const mesh = new THREE.Mesh(
          simPtGeo,
          new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.25, roughness: 0.25 }),
        );
        this.simpsonGroup.add(mesh);
        points.push({ dose, recovery, mesh });
      }
      const beam = new THREE.Mesh(
        beamGeo,
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4, roughness: 0.25 }),
      );
      this.simpsonGroup.add(beam);
      this.simpsonBatches.push({ ...cfg, points, beam });
    }

    // Naive pooled downward regression line
    this.pooledBeam = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.044, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.4, roughness: 0.25 }),
    );
    this.simpsonGroup.add(this.pooledBeam);

    this.setMode('springs');
    this.syncAll();
  }

  public getSlope(): number { return this.slope; }
  public getIntercept(): number { return this.intercept; }
  public getGroupDiff(): number { return this.groupDiff; }
  public getWithinNoise(): number { return this.withinNoise; }
  public getIcc(): number { return this.icc; }
  public getUseMixed(): number { return this.useMixed; }
  public getBatchSep(): number { return this.batchSep; }
  public getAdjustBatch(): number { return this.adjustBatch; }

  public setMode(m: LinearModelsMode): void {
    this.mode = m;
    this.springsGroup.visible = m === 'springs';
    this.anovaGroup.visible = m === 'anova';
    this.mixedGroup.visible = m === 'mixed';
    this.simpsonGroup.visible = m === 'simpson';
    this.syncAll();
  }

  public setSpringParams(slope: number, intercept: number): void {
    this.slope = Math.max(-0.6, Math.min(1.2, slope));
    this.intercept = Math.max(-0.6, Math.min(0.6, intercept));
    this.syncSprings();
  }

  public setAnovaParams(groupDiff: number, withinNoise: number): void {
    this.groupDiff = Math.max(0.1, Math.min(1.4, groupDiff));
    this.withinNoise = Math.max(0.15, Math.min(0.85, withinNoise));
    this.syncAnova();
  }

  public setMixedParams(icc: number, useMixed: number): void {
    this.icc = Math.max(0.05, Math.min(0.85, icc));
    this.useMixed = useMixed >= 0.5 ? 1 : 0;
    this.syncMixed();
  }

  public setSimpsonParams(batchSep: number, adjustBatch: number): void {
    this.batchSep = Math.max(0, Math.min(1, batchSep));
    this.adjustBatch = adjustBatch >= 0.5 ? 1 : 0;
    this.syncSimpson();
  }

  public getSSE(): number {
    let sum = 0;
    for (const p of this.springPoints) {
      const pred = this.slope * p.x + this.intercept;
      const err = p.y - pred;
      sum += err * err;
    }
    return sum;
  }

  public getFRatio(): number {
    // 3 groups, n = 12 per group -> df_between = 2, df_within = 33
    // Group means: -groupDiff/2, 0, +groupDiff/2 -> MS_between = 12 * (2 * (d/2)^2) / 2 = 3 * d^2
    const msBetween = 3.0 * this.groupDiff * this.groupDiff;
    const msWithin = this.withinNoise * this.withinNoise * 0.65;
    return msBetween / Math.max(0.02, msWithin);
  }

  /** Naive cell-pooled Type I false-positive rate via Kish design effect (m = 10 cells per mouse) */
  public getNaiveFpr(icc = this.icc): number {
    const deff = 1 + (10 - 1) * icc;
    const inflatedZ = 1.96 / Math.sqrt(deff);
    return Math.min(0.55, 2 * (1 - normalCdf(inflatedZ)));
  }

  public getEffectiveFpr(): number {
    return this.useMixed === 1 ? 0.05 : this.getNaiveFpr(this.icc);
  }

  public getApparentSlope(): number {
    return this.adjustBatch === 1 ? 0.55 : -0.42;
  }

  private syncAll(): void {
    this.syncSprings();
    this.syncAnova();
    this.syncMixed();
    this.syncSimpson();
  }

  private syncSprings(): void {
    const xOff = -0.25;
    const sse = this.getSSE();

    this.springBeam.position.set(xOff, this.intercept, 0);
    this.springBeam.rotation.z = Math.atan(this.slope);
    const beamMat = this.springBeam.material as THREE.MeshStandardMaterial;
    if (sse <= 0.42) {
      beamMat.color.setHex(0x10b981);
      beamMat.emissive.setHex(0x059669);
    } else {
      beamMat.color.setHex(0x8b5cf6);
      beamMat.emissive.setHex(0x6d28d9);
    }

    this.springPoints.forEach((p, i) => {
      const pred = this.slope * p.x + this.intercept;
      const err = p.y - pred;
      const absErr = Math.max(0.02, Math.abs(err));
      const mesh = this.springMeshes[i];
      mesh.scale.set(1, absErr, 1);
      mesh.position.set(p.x + xOff, pred + err * 0.5, 0);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (absErr < 0.2) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
      } else if (absErr < 0.45) {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      } else {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xdc2626);
      }
    });

    const barH = Math.max(0.12, Math.min(1.55, sse * 0.22));
    this.sseBar.scale.set(1, barH, 1);
    this.sseBar.position.set(1.56, -0.76 + barH * 0.5, 0);
    const sMat = this.sseBar.material as THREE.MeshStandardMaterial;
    if (sse <= 0.42) {
      sMat.color.setHex(0x10b981);
      sMat.emissive.setHex(0x059669);
    } else if (sse <= 1.8) {
      sMat.color.setHex(0xf59e0b);
      sMat.emissive.setHex(0xd97706);
    } else {
      sMat.color.setHex(0xef4444);
      sMat.emissive.setHex(0xdc2626);
    }
  }

  private syncAnova(): void {
    const f = this.getFRatio();
    this.anovaClouds.forEach((cl) => {
      const meanY = (cl.groupIdx - 1) * this.groupDiff * 0.5;
      cl.pedestal.position.set(cl.baseX, meanY, 0);
      cl.points.forEach((pt) => {
        pt.mesh.position.set(
          cl.baseX + pt.unitX * (0.7 + this.withinNoise * 0.6),
          meanY + pt.unitY * this.withinNoise * 0.62,
          pt.unitZ * (0.7 + this.withinNoise * 0.6),
        );
      });
    });

    const fH = Math.max(0.12, Math.min(1.6, f * 0.14));
    this.fTower.scale.set(1, fH, 1);
    this.fTower.position.set(1.54, -0.76 + fH * 0.5, 0);
    const fMat = this.fTower.material as THREE.MeshStandardMaterial;
    if (f >= 6.0) {
      fMat.color.setHex(0x10b981);
      fMat.emissive.setHex(0x059669);
    } else if (f >= 3.2) {
      fMat.color.setHex(0xf59e0b);
      fMat.emissive.setHex(0xd97706);
    } else {
      fMat.color.setHex(0x94a3b8);
      fMat.emissive.setHex(0x475569);
    }
  }

  private syncMixed(): void {
    const spread = 0.48 * this.icc;
    for (const mc of this.mouseClusters) {
      const baseY = mc.groupIdx === 0 ? -0.1 : 0.14;
      const y = baseY + mc.randOffset * spread;
      const z = mc.host.userData.z as number;
      mc.host.position.set(mc.baseX, y, z);
      const hMat = mc.host.material as THREE.MeshStandardMaterial;
      if (this.useMixed === 1) {
        hMat.color.setHex(0x10b981);
        hMat.opacity = 0.28;
      } else {
        hMat.color.setHex(mc.groupIdx === 0 ? 0x64748b : 0x0ea5e9);
        hMat.opacity = 0.16;
      }
      mc.cells.forEach((cell) => {
        cell.mesh.position.set(mc.baseX + cell.localPos.x, y + cell.localPos.y, z + cell.localPos.z);
      });
    }

    const fpr = this.getEffectiveFpr();
    const h = Math.max(0.16, fpr * 2.8);
    this.mixedFprTower.scale.set(1, h, 1);
    this.mixedFprTower.position.set(1.62, -0.76 + h * 0.5, 0);
    const tMat = this.mixedFprTower.material as THREE.MeshStandardMaterial;
    if (this.useMixed === 1) {
      tMat.color.setHex(0x10b981);
      tMat.emissive.setHex(0x059669);
    } else if (fpr < 0.22) {
      tMat.color.setHex(0xf59e0b);
      tMat.emissive.setHex(0xd97706);
    } else {
      tMat.color.setHex(0xef4444);
      tMat.emissive.setHex(0xdc2626);
    }
  }

  private syncSimpson(): void {
    const zPos = [-0.66, 0.0, 0.66];
    this.simpsonBatches.forEach((batch, idx) => {
      const z = zPos[idx] * this.batchSep;
      batch.points.forEach((p) => {
        p.mesh.position.set(p.dose, p.recovery, z);
      });
      batch.beam.visible = this.adjustBatch === 1;
      batch.beam.position.set(batch.doseBase, batch.yShift, z);
      batch.beam.rotation.z = Math.atan(0.55);
    });

    this.pooledBeam.visible = this.adjustBatch === 0;
    this.pooledBeam.position.set(0, 0, 0);
    this.pooledBeam.rotation.z = Math.atan(-0.42);
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.85, -0.85, -0.9), new THREE.Vector3(1.85, 1.05, 0.9)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'mixed') {
      this.mouseClusters.forEach((mc, i) => {
        mc.host.rotation.y = this.time * 0.25 + i;
      });
    }
  }
}

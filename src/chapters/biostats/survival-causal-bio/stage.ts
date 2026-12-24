import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type SurvivalCausalMode = 'km' | 'logistic' | 'bootstrap' | 'dag';

export class SurvivalCausalStage {
  public readonly root: THREE.Group;
  private mode: SurvivalCausalMode = 'km';

  // Mode 1: Kaplan-Meier & Right-Censoring
  private censorRate = 0.4; // 0.1 .. 0.6
  private handleCensor = 0; // 0 = naive drop, 1 = proper KM
  private kmCtrlBars: THREE.Mesh[] = [];
  private kmDrugBars: THREE.Mesh[] = [];
  private kmCensorTicks: THREE.Mesh[] = [];

  // Mode 2: Logistic Regression GLM
  private beta1 = 1.2; // 0.5 .. 4.0
  private useLogit = 0; // 0 = OLS straight line, 1 = sigmoid
  private logitPts: Array<{ x: number; y: number }> = [];
  private olsLine: THREE.Mesh;
  private sigmoidSegments: THREE.Mesh[] = [];

  // Mode 3: Bootstrap resampling
  private resamples = 40; // 20 .. 1000
  private bootRawPts: THREE.Mesh[] = [];
  private bootBars: THREE.Mesh[] = [];

  // Mode 4: Causal DAGs & Collider Bias
  private dagType = 1; // 0 = Confounder (X <- Z -> Y), 1 = Collider (X -> Z <- Y)
  private conditionZ = 1; // 0 or 1
  private nodeX: THREE.Mesh;
  private nodeY: THREE.Mesh;
  private nodeZ: THREE.Mesh;
  private edgeXZ: THREE.Mesh;
  private edgeZY: THREE.Mesh;
  private spuriousArc: THREE.Mesh;
  private zRing: THREE.Mesh;

  private kmGroup = new THREE.Group();
  private logGroup = new THREE.Group();
  private bootGroup = new THREE.Group();
  private dagGroup = new THREE.Group();

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'SurvivalCausalStage';
    parent.add(this.root);

    // =====================================================
    // 1. KAPLAN-MEIER SURVIVAL & RIGHT-CENSORING
    // =====================================================
    this.root.add(this.kmGroup);
    const kmFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.03, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    kmFloor.position.set(0, -0.78, 0);
    this.kmGroup.add(kmFloor);

    const stepGeo = new THREE.BoxGeometry(0.24, 1, 0.28);
    const tickGeo = new THREE.BoxGeometry(0.035, 0.2, 0.34);
    for (let i = 0; i < 12; i++) {
      const cBar = new THREE.Mesh(
        stepGeo,
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32 }),
      );
      this.kmGroup.add(cBar);
      this.kmCtrlBars.push(cBar);

      const dBar = new THREE.Mesh(
        stepGeo,
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.26, roughness: 0.28 }),
      );
      this.kmGroup.add(dBar);
      this.kmDrugBars.push(dBar);

      const tick = new THREE.Mesh(
        tickGeo,
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 }),
      );
      this.kmGroup.add(tick);
      this.kmCensorTicks.push(tick);
    }

    // =====================================================
    // 2. LOGISTIC REGRESSION & GLM SIGMOID
    // =====================================================
    this.root.add(this.logGroup);
    const lFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.025, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    lFloor.position.set(0, -0.58, 0);
    this.logGroup.add(lFloor);

    const lCeil = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.02, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.35 }),
    );
    lCeil.position.set(0, 0.62, 0);
    this.logGroup.add(lCeil);

    const ptGeo = new THREE.SphereGeometry(0.056, 12, 12);
    for (let i = 0; i < 20; i++) {
      const y = i < 10 ? 0 : 1;
      const x = y === 0 ? -1.45 + (i / 9) * 1.65 : -0.15 + ((i - 10) / 9) * 1.65;
      this.logitPts.push({ x, y });
      const m = new THREE.Mesh(
        ptGeo,
        new THREE.MeshStandardMaterial({ color: y === 1 ? 0x10b981 : 0x64748b, roughness: 0.25 }),
      );
      m.position.set(x, -0.56 + y * 1.18, 0);
      this.logGroup.add(m);
    }

    this.olsLine = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 0.042, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.4 }),
    );
    this.olsLine.position.set(0, 0.03, 0);
    this.olsLine.rotation.z = Math.atan(0.56);
    this.logGroup.add(this.olsLine);

    const segGeo = new THREE.BoxGeometry(0.145, 0.042, 0.08);
    for (let i = 0; i < 28; i++) {
      const seg = new THREE.Mesh(
        segGeo,
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.42 }),
      );
      this.logGroup.add(seg);
      this.sigmoidSegments.push(seg);
    }

    // =====================================================
    // 3. BOOTSTRAP & PERMUTATION RESAMPLING (B = 20..1000)
    // =====================================================
    this.root.add(this.bootGroup);
    const bFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.03, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
    );
    bFloor.position.set(0, -0.72, 0);
    this.bootGroup.add(bFloor);

    // Bimodal raw biological observations in back
    const rGeo = new THREE.SphereGeometry(0.055, 12, 12);
    for (let i = 0; i < 16; i++) {
      const clusterX = i < 8 ? -0.95 : 0.78;
      const offset = ((i % 8) - 3.5) * 0.14;
      const m = new THREE.Mesh(
        rGeo,
        new THREE.MeshStandardMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 }),
      );
      m.position.set(clusterX + offset, -0.58 + (i % 3) * 0.14, -0.38);
      this.bootGroup.add(m);
      this.bootRawPts.push(m);
    }

    const bGeo = new THREE.BoxGeometry(0.105, 1, 0.34);
    for (let i = 0; i < 26; i++) {
      const bar = new THREE.Mesh(
        bGeo,
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.28 }),
      );
      this.bootGroup.add(bar);
      this.bootBars.push(bar);
    }

    // =====================================================
    // 4. CAUSAL DAGs: CONFOUNDER vs COLLIDER BIAS
    // =====================================================
    this.root.add(this.dagGroup);
    const nodeGeo = new THREE.SphereGeometry(0.24, 22, 22);
    this.nodeX = new THREE.Mesh(
      nodeGeo,
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.32, roughness: 0.22 }),
    );
    this.nodeX.position.set(-1.15, -0.32, 0);

    this.nodeY = new THREE.Mesh(
      nodeGeo,
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.32, roughness: 0.22 }),
    );
    this.nodeY.position.set(1.15, -0.32, 0);

    this.nodeZ = new THREE.Mesh(
      nodeGeo,
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x6d28d9, emissiveIntensity: 0.32, roughness: 0.22 }),
    );
    this.nodeZ.position.set(0, 0.56, 0);

    this.zRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.032, 12, 42),
      new THREE.MeshStandardMaterial({ color: 0x0f202e, emissive: 0x0e7490, emissiveIntensity: 0.35 }),
    );
    this.zRing.position.copy(this.nodeZ.position);

    const makeEdge = (a: THREE.Vector3, b: THREE.Vector3, col: number) => {
      const mid = a.clone().lerp(b, 0.5);
      const len = a.distanceTo(b) - 0.52;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.048, 0.048),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }),
      );
      mesh.position.copy(mid);
      mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      return mesh;
    };

    this.edgeXZ = makeEdge(this.nodeX.position, this.nodeZ.position, 0x64748b);
    this.edgeZY = makeEdge(this.nodeZ.position, this.nodeY.position, 0x64748b);

    this.spuriousArc = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.055, 0.055),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55 }),
    );
    this.spuriousArc.position.set(0, -0.32, 0.08);

    this.dagGroup.add(this.nodeX, this.nodeY, this.nodeZ, this.zRing, this.edgeXZ, this.edgeZY, this.spuriousArc);

    this.setMode('km');
    this.syncAll();
  }

  public getCensorRate(): number { return this.censorRate; }
  public getHandleCensor(): number { return this.handleCensor; }
  public getBeta1(): number { return this.beta1; }
  public getUseLogit(): number { return this.useLogit; }
  public getResamples(): number { return this.resamples; }
  public getDagType(): number { return this.dagType; }
  public getConditionZ(): number { return this.conditionZ; }

  public setMode(m: SurvivalCausalMode): void {
    this.mode = m;
    this.kmGroup.visible = m === 'km';
    this.logGroup.visible = m === 'logistic';
    this.bootGroup.visible = m === 'bootstrap';
    this.dagGroup.visible = m === 'dag';
    this.syncAll();
  }

  public setKmParams(censorRate: number, handleCensor: number): void {
    this.censorRate = Math.max(0.1, Math.min(0.6, censorRate));
    this.handleCensor = handleCensor >= 0.5 ? 1 : 0;
    this.syncKm();
  }

  public setLogisticParams(beta1: number, useLogit: number): void {
    this.beta1 = Math.max(0.5, Math.min(4.0, beta1));
    this.useLogit = useLogit >= 0.5 ? 1 : 0;
    this.syncLogistic();
  }

  public setBootstrapParams(resamples: number): void {
    this.resamples = Math.max(20, Math.min(1000, Math.round(resamples)));
    this.syncBootstrap();
  }

  public setDagParams(dagType: number, conditionZ: number): void {
    this.dagType = dagType >= 0.5 ? 1 : 0;
    this.conditionZ = conditionZ >= 0.5 ? 1 : 0;
    this.syncDag();
  }

  public getMedianBias(): number {
    return this.handleCensor === 1 ? 0 : Math.round(this.censorRate * 48);
  }

  public getOutOfBoundsError(): number {
    return this.useLogit === 1 ? 0 : 32;
  }

  public getCiStability(): number {
    return Math.min(99, Math.round(35 + Math.sqrt(this.resamples / 1000) * 64));
  }

  public isCausalEstimateUnbiased(): boolean {
    // Confounder (0) requires conditioning (1); Collider (1) requires NOT conditioning (0)
    return (this.dagType === 0 && this.conditionZ === 1) || (this.dagType === 1 && this.conditionZ === 0);
  }

  private syncAll(): void {
    this.syncKm();
    this.syncLogistic();
    this.syncBootstrap();
    this.syncDag();
  }

  private syncKm(): void {
    const numTicks = Math.round(this.censorRate * 8);
    this.kmCtrlBars.forEach((bar, i) => {
      const s = Math.max(0.08, 1.0 - i * 0.082);
      const h = s * 1.25;
      bar.scale.set(1, h, 1);
      bar.position.set(-1.45 + i * 0.265, -0.76 + h * 0.5, -0.22);
    });

    this.kmDrugBars.forEach((bar, i) => {
      const trueSurv = Math.max(0.28, 1.0 - i * 0.048);
      const naiveDrop = this.handleCensor === 0 ? this.censorRate * 0.58 * (i / 11) : 0;
      const s = Math.max(0.08, trueSurv - naiveDrop);
      const h = s * 1.25;
      bar.scale.set(1, h, 1);
      bar.position.set(-1.45 + i * 0.265, -0.76 + h * 0.5, 0.22);
      const mat = bar.material as THREE.MeshStandardMaterial;
      if (this.handleCensor === 1) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
      } else {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xdc2626);
      }

      const tick = this.kmCensorTicks[i];
      tick.visible = i >= 2 && i < 2 + numTicks;
      tick.position.set(-1.45 + i * 0.265, -0.76 + h + 0.04, 0.22);
    });
  }

  private syncLogistic(): void {
    this.olsLine.visible = this.useLogit === 0;
    this.sigmoidSegments.forEach((seg, i) => {
      seg.visible = this.useLogit === 1;
      const u = i / (this.sigmoidSegments.length - 1);
      const x = -1.6 + u * 3.2;
      const p = 1 / (1 + Math.exp(-this.beta1 * x));
      const y = -0.56 + p * 1.18;
      const dp = this.beta1 * p * (1 - p);
      seg.position.set(x, y, 0);
      seg.rotation.z = Math.atan(dp * (1.18 / 1.0));
    });
  }

  private syncBootstrap(): void {
    const jitterScale = Math.max(0.04, 0.55 * (1 - Math.sqrt(this.resamples / 1000)));
    this.bootBars.forEach((bar, i) => {
      const u = i / (this.bootBars.length - 1);
      const x = -1.55 + u * 3.1;
      const trueDens = Math.exp(-0.5 * (x / 0.52) ** 2);
      const jitter = Math.sin(i * 3.7 + 1.2) * jitterScale * Math.max(0.25, trueDens);
      const h = Math.max(0.05, (trueDens + jitter) * 1.22);
      bar.scale.set(1, h, 1);
      bar.position.set(x, -0.7 + h * 0.5, 0.2);

      const mat = bar.material as THREE.MeshStandardMaterial;
      if (this.resamples >= 500) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
      } else if (this.resamples >= 200) {
        mat.color.setHex(0x8b5cf6);
        mat.emissive.setHex(0x6d28d9);
      } else {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      }
    });
  }

  private syncDag(): void {
    // Visual highlight for conditioning on Z
    this.zRing.visible = this.conditionZ === 1;
    const unbiased = this.isCausalEstimateUnbiased();
    this.spuriousArc.visible = !unbiased;

    const zMat = this.nodeZ.material as THREE.MeshStandardMaterial;
    if (unbiased) {
      zMat.color.setHex(0x10b981);
      zMat.emissive.setHex(0x059669);
    } else {
      zMat.color.setHex(0xef4444);
      zMat.emissive.setHex(0xdc2626);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.85, -0.88, -0.85), new THREE.Vector3(1.85, 1.05, 0.85)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'dag' && this.spuriousArc.visible) {
      const pulse = 0.4 + 0.35 * Math.sin(this.time * 4.5);
      (this.spuriousArc.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
    }
  }
}

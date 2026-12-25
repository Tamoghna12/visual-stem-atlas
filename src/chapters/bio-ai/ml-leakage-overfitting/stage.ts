import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type MlLeakageMode = 'donor' | 'homology' | 'pggn' | 'shortcut';

/** Deterministic metrics for Mode 1: Cell-level random split vs. donor-grouped split */
export function computeDonorLeakageMetrics(donorSplit: number, donorEffect: number): {
  valAcc: number;
  trueAcc: number;
  leakageGap: number;
} {
  const isGrouped = donorSplit >= 0.5;
  const eff = Math.max(0.1, Math.min(1.0, donorEffect));
  // Real generalization to an unseen patient depends modestly on biology, capped around ~62%
  const trueAcc = Math.round(54 + (1 - eff * 0.4) * 14);
  // Random cell split memorizes donor-specific batch/baseline signatures
  const fakeBoost = Math.round(14 + eff * 28);
  const valAcc = isGrouped ? trueAcc : Math.min(99, trueAcc + fakeBoost);
  return {
    valAcc,
    trueAcc,
    leakageGap: Math.max(0, valAcc - trueAcc),
  };
}

/** Deterministic metrics for Mode 2: Protein/sequence homology leakage across identity cutoff */
export function computeHomologyMetrics(identityCutoff: number): {
  apparentAcc: number;
  novelFamilyAcc: number;
  leakedFraction: number;
} {
  const c = Math.max(30, Math.min(95, identityCutoff));
  const leakedFraction = Math.max(0, Math.min(1, (c - 30) / 65));
  const novelFamilyAcc = 68;
  const apparentAcc = Math.round(novelFamilyAcc + leakedFraction * 26);
  return {
    apparentAcc,
    novelFamilyAcc,
    leakedFraction,
  };
}

/** Deterministic metrics for Mode 3: p >> n overfitting trap (n = 30 patients) */
export function computePggnMetrics(features: number, lambda: number): {
  trainAcc: number;
  testAcc: number;
  overfitGap: number;
} {
  const p = Math.max(10, Math.min(5000, features));
  const lam = Math.max(0, Math.min(2.0, lambda));
  const logRatio = Math.log10(p / 10) / Math.log10(500); // 0 .. 1
  const regFactor = Math.exp(-lam * 1.45);
  const trainAcc = Math.round(
    Math.min(100, 74 + logRatio * 26 * (0.35 + 0.65 * regFactor) - lam * 5),
  );
  // Test accuracy peaks near modest p or strong regularization; collapses when p >> n and lambda ≈ 0
  const unregPenalty = logRatio * 34 * regFactor;
  const underfitPenalty = Math.max(0, lam - 1.35) * 14;
  const testAcc = Math.round(
    Math.max(48, Math.min(86, 81 - unregPenalty - underfitPenalty + (1 - regFactor) * logRatio * 4)),
  );
  return {
    trainAcc,
    testAcc,
    overfitGap: Math.max(0, trainAcc - testAcc),
  };
}

/** Deterministic metrics for Mode 4: Shortcut learning & hospital/microscope batch artifacts */
export function computeShortcutMetrics(batchConfound: number, batchShift: number): {
  internalAcc: number;
  externalAcc: number;
  reliesOnShortcut: boolean;
} {
  const conf = Math.max(0, Math.min(1, batchConfound));
  const shifted = batchShift >= 0.5;
  const internalAcc = Math.round(80 + conf * 18);
  const externalAcc = Math.round(80 - conf * 29);
  return {
    internalAcc,
    externalAcc: shifted ? externalAcc : internalAcc,
    reliesOnShortcut: conf > 0.35,
  };
}

interface DonorCellRef {
  mesh: THREE.Mesh;
  donorIdx: number;
  isDisease: boolean;
  localIdx: number;
}

interface HomologyNodeRef {
  mesh: THREE.Mesh;
  familyIdx: number;
  itemIdx: number;
}

interface HomologyLinkRef {
  mesh: THREE.Mesh;
  familyIdx: number;
  isCrossSplit: boolean;
}

interface PggnPatientRef {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  isCase: boolean;
}

interface ShortcutSampleRef {
  mesh: THREE.Mesh;
  isDisease: boolean;
  scannerIdx: number; // 0 = Scanner A, 1 = Scanner B
  baseX: number;
  baseZ: number;
}

export class MlLeakageStage {
  public readonly root: THREE.Group;
  private mode: MlLeakageMode = 'homology';

  // Mode 1: Donor vs Cell split
  private donorSplit = 0; // 0 = cell-level random, 1 = donor-grouped
  private donorEffect = 0.75;

  // Mode 2: Homology clustering cutoff (%)
  private identityCutoff = 90;

  // Mode 3: p >> n overfitting (n = 30 patients)
  private features = 2000;
  private lambda = 0;

  // Mode 4: Shortcut learning / batch artifact
  private batchConfound = 0.85;
  private batchShift = 0;

  private donorGroup = new THREE.Group();
  private homologyGroup = new THREE.Group();
  private pggnGroup = new THREE.Group();
  private shortcutGroup = new THREE.Group();

  // Mode 1 meshes
  private donorShells: THREE.Mesh[] = [];
  private donorCells: DonorCellRef[] = [];
  private donorValBar: THREE.Mesh;
  private donorTrueBar: THREE.Mesh;

  // Mode 2 meshes
  private homologyNodes: HomologyNodeRef[] = [];
  private homologyLinks: HomologyLinkRef[] = [];
  private homologyHalos: THREE.Mesh[] = [];
  private homologyValBar: THREE.Mesh;
  private homologyTrueBar: THREE.Mesh;

  // Mode 3 meshes
  private pggnPatients: PggnPatientRef[] = [];
  private pggnSheet: THREE.Mesh;
  private pggnSheetBase: Float32Array;
  private pggnTrainBar: THREE.Mesh;
  private pggnTestBar: THREE.Mesh;

  // Mode 4 meshes
  private shortcutSamples: ShortcutSampleRef[] = [];
  private shortcutPlane: THREE.Mesh;
  private shortcutAccBar: THREE.Mesh;
  private shortcutExtBar: THREE.Mesh;
  private scannerAPlate: THREE.Mesh;
  private scannerBPlate: THREE.Mesh;

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'MlLeakageStage';
    parent.add(this.root);

    // Subtle light studio plinth floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.92, metalness: 0.0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    this.root.add(floor);

    // =====================================================
    // 1. DONOR vs. CELL DATA LEAKAGE
    // =====================================================
    this.root.add(this.donorGroup);
    const cellGeo = new THREE.SphereGeometry(0.085, 16, 12);
    const donorShellGeo = new THREE.SphereGeometry(0.56, 24, 18);

    for (let d = 0; d < 6; d++) {
      const col = d % 3;
      const row = Math.floor(d / 3);
      const isDisease = row === 1;
      const cx = -2.25 + col * 1.45;
      const cy = row === 0 ? 0.45 : -0.45;
      const cz = 0;

      const shell = new THREE.Mesh(
        donorShellGeo,
        new THREE.MeshStandardMaterial({
          color: isDisease ? '#fb923c' : '#38bdf8',
          transparent: true,
          opacity: 0.14,
          roughness: 0.4,
          depthWrite: false,
        }),
      );
      shell.position.set(cx, cy, cz);
      this.donorGroup.add(shell);
      this.donorShells.push(shell);

      for (let i = 0; i < 10; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 10);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + d * 0.7;
        const r = 0.28 + (i % 3) * 0.06;
        const mesh = new THREE.Mesh(
          cellGeo,
          new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3, metalness: 0.05 }),
        );
        mesh.position.set(
          cx + r * Math.sin(phi) * Math.cos(theta),
          cy + r * Math.cos(phi) * 0.82,
          cz + r * Math.sin(phi) * Math.sin(theta),
        );
        this.donorGroup.add(mesh);
        this.donorCells.push({ mesh, donorIdx: d, isDisease, localIdx: i });
      }
    }

    const barBaseGeo = new THREE.BoxGeometry(0.46, 1, 0.46);
    this.donorValBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 }),
    );
    this.donorValBar.position.set(2.35, -0.5, 0);
    this.donorGroup.add(this.donorValBar);

    this.donorTrueBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.donorTrueBar.position.set(3.0, -0.5, 0);
    this.donorGroup.add(this.donorTrueBar);

    // =====================================================
    // 2. SEQUENCE & STRUCTURE HOMOLOGY LEAKAGE
    // =====================================================
    this.root.add(this.homologyGroup);
    const familyCenters: Array<[number, number, number]> = [
      [-2.15, 0.35, 0.25],
      [-0.85, -0.35, -0.25],
      [0.35, 0.55, 0.15],
      [-1.35, 0.9, -0.35],
      [1.25, -0.2, 0.35],
    ];
    const protGeo = new THREE.SphereGeometry(0.11, 18, 14);
    const haloGeo = new THREE.RingGeometry(0.55, 0.62, 32);

    familyCenters.forEach(([fx, fy, fz], fIdx) => {
      const halo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({
          color: '#ea580c',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.28,
        }),
      );
      halo.position.set(fx, fy, fz);
      halo.rotation.x = Math.PI * 0.12 * (fIdx % 2 === 0 ? 1 : -1);
      this.homologyGroup.add(halo);
      this.homologyHalos.push(halo);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + fIdx * 0.4;
        const rr = 0.28 + (i % 2) * 0.18;
        const py = fy + Math.sin(ang * 2) * 0.18;
        const px = fx + Math.cos(ang) * rr;
        const pz = fz + Math.sin(ang) * rr * 0.7;
        const pVec = new THREE.Vector3(px, py, pz);
        pts.push(pVec);

        const mesh = new THREE.Mesh(
          protGeo,
          new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 }),
        );
        mesh.position.copy(pVec);
        this.homologyGroup.add(mesh);
        this.homologyNodes.push({ mesh, familyIdx: fIdx, itemIdx: i });
      }

      // Connect nearby homologs within each family cluster
      for (let i = 0; i < 8; i++) {
        const nextIdx = (i + 1) % 8;
        const crossIdx = (i + 3) % 8;
        for (const j of [nextIdx, crossIdx]) {
          const a = pts[i];
          const b = pts[j];
          const dir = new THREE.Vector3().subVectors(b, a);
          const len = dir.length();
          const link = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, len, 6),
            new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.5 }),
          );
          link.position.copy(a).addScaledVector(dir, 0.5);
          link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          this.homologyGroup.add(link);
          this.homologyLinks.push({
            mesh: link,
            familyIdx: fIdx,
            isCrossSplit: (i % 2) !== (j % 2),
          });
        }
      }
    });

    this.homologyValBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 }),
    );
    this.homologyValBar.position.set(2.45, -0.5, 0);
    this.homologyGroup.add(this.homologyValBar);

    this.homologyTrueBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.homologyTrueBar.position.set(3.08, -0.5, 0);
    this.homologyGroup.add(this.homologyTrueBar);

    // =====================================================
    // 3. THE p >> n OVERFITTING TRAP
    // =====================================================
    this.root.add(this.pggnGroup);
    const ptGeo = new THREE.SphereGeometry(0.11, 16, 12);
    for (let i = 0; i < 30; i++) {
      const isCase = i >= 15;
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const seedB = Math.sin(i * 78.233) * 43758.5453;
      const r1 = seedA - Math.floor(seedA);
      const r2 = seedB - Math.floor(seedB);
      const x = -2.2 + r1 * 3.4;
      const z = -1.2 + r2 * 2.4;
      // Add modest overlap around y = 0 so overfitting wrinkles clearly chase noise
      const noise = ((i * 7) % 11 - 5) * 0.08;
      const y = (isCase ? 0.35 : -0.35) + noise * 1.45;
      const basePos = new THREE.Vector3(x, y, z);

      const mesh = new THREE.Mesh(
        ptGeo,
        new THREE.MeshStandardMaterial({
          color: isCase ? '#ea580c' : '#0ea5e9',
          roughness: 0.28,
          metalness: 0.05,
        }),
      );
      mesh.position.copy(basePos);
      this.pggnGroup.add(mesh);
      this.pggnPatients.push({ mesh, basePos, isCase });
    }

    const sheetGeo = new THREE.PlaneGeometry(3.8, 2.7, 22, 16);
    sheetGeo.rotateX(-Math.PI / 2);
    this.pggnSheetBase = new Float32Array(sheetGeo.attributes.position.array);
    this.pggnSheet = new THREE.Mesh(
      sheetGeo,
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.56,
        roughness: 0.35,
      }),
    );
    this.pggnSheet.position.set(-0.5, 0, 0);
    this.pggnGroup.add(this.pggnSheet);

    const sheetWire = new THREE.Mesh(
      sheetGeo,
      new THREE.MeshBasicMaterial({ color: '#1e293b', wireframe: true, transparent: true, opacity: 0.16 }),
    );
    this.pggnSheet.add(sheetWire);

    this.pggnTrainBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 }),
    );
    this.pggnTrainBar.position.set(2.35, -0.5, 0);
    this.pggnGroup.add(this.pggnTrainBar);

    this.pggnTestBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.pggnTestBar.position.set(2.98, -0.5, 0);
    this.pggnGroup.add(this.pggnTestBar);

    // =====================================================
    // 4. SHORTCUT LEARNING & BATCH ARTIFACTS
    // =====================================================
    this.root.add(this.shortcutGroup);

    const plateGeo = new THREE.BoxGeometry(3.5, 0.08, 1.35);
    this.scannerAPlate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 }),
    );
    this.scannerAPlate.position.set(-0.55, -0.85, -0.85);
    this.shortcutGroup.add(this.scannerAPlate);

    this.scannerBPlate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.75 }),
    );
    this.scannerBPlate.position.set(-0.55, -0.85, 0.85);
    this.shortcutGroup.add(this.scannerBPlate);

    const sGeo = new THREE.SphereGeometry(0.11, 16, 12);
    for (let i = 0; i < 40; i++) {
      const isDisease = i >= 20;
      const idx = i % 20;
      const scannerIdx = idx < 10 ? 0 : 1;
      const local = idx % 10;
      const col = local % 5;
      const row = Math.floor(local / 5);
      const baseX = (isDisease ? 0.35 : -1.45) + (col - 2) * 0.28;
      const baseZ = (scannerIdx === 0 ? -0.85 : 0.85) + (row === 0 ? -0.22 : 0.22);
      const mesh = new THREE.Mesh(
        sGeo,
        new THREE.MeshStandardMaterial({
          color: isDisease ? '#ea580c' : '#0284c7',
          roughness: 0.3,
        }),
      );
      mesh.position.set(baseX, -0.15 + (local % 3) * 0.24, baseZ);
      this.shortcutGroup.add(mesh);
      this.shortcutSamples.push({ mesh, isDisease, scannerIdx, baseX, baseZ });
    }

    this.shortcutPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.9),
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        roughness: 0.35,
      }),
    );
    this.shortcutPlane.position.set(-0.55, 0.05, 0);
    this.shortcutGroup.add(this.shortcutPlane);

    this.shortcutAccBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 }),
    );
    this.shortcutAccBar.position.set(2.35, -0.5, 0);
    this.shortcutGroup.add(this.shortcutAccBar);

    this.shortcutExtBar = new THREE.Mesh(
      barBaseGeo,
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }),
    );
    this.shortcutExtBar.position.set(2.98, -0.5, 0);
    this.shortcutGroup.add(this.shortcutExtBar);

    this.applyAll();
    this.setMode('homology');
  }

  public setMode(mode: MlLeakageMode): void {
    this.mode = mode;
    this.donorGroup.visible = mode === 'donor';
    this.homologyGroup.visible = mode === 'homology';
    this.pggnGroup.visible = mode === 'pggn';
    this.shortcutGroup.visible = mode === 'shortcut';
  }

  public setDonorSplit(v: number): void {
    this.donorSplit = v >= 0.5 ? 1 : 0;
    this.applyDonor();
  }

  public setDonorEffect(v: number): void {
    this.donorEffect = Math.max(0.1, Math.min(1.0, v));
    this.applyDonor();
  }

  public setDonorParams(donorSplit: number, donorEffect: number): void {
    this.donorSplit = donorSplit >= 0.5 ? 1 : 0;
    this.donorEffect = Math.max(0.1, Math.min(1.0, donorEffect));
    this.applyDonor();
  }

  public setHomologyCutoff(cutoff: number): void {
    this.identityCutoff = Math.max(30, Math.min(95, cutoff));
    this.applyHomology();
  }

  public setFeatures(v: number): void {
    this.features = Math.max(10, Math.min(5000, v));
    this.applyPggn();
  }

  public setLambda(v: number): void {
    this.lambda = Math.max(0, Math.min(2.0, v));
    this.applyPggn();
  }

  public setPggnParams(features: number, lambda: number): void {
    this.features = Math.max(10, Math.min(5000, features));
    this.lambda = Math.max(0, Math.min(2.0, lambda));
    this.applyPggn();
  }

  public setBatchConfound(v: number): void {
    this.batchConfound = Math.max(0, Math.min(1, v));
    this.applyShortcut();
  }

  public setBatchShift(v: number): void {
    this.batchShift = v >= 0.5 ? 1 : 0;
    this.applyShortcut();
  }

  public setShortcutParams(batchConfound: number, batchShift: number): void {
    this.batchConfound = Math.max(0, Math.min(1, batchConfound));
    this.batchShift = batchShift >= 0.5 ? 1 : 0;
    this.applyShortcut();
  }

  private setBarHeight(bar: THREE.Mesh, pct: number): void {
    const h = Math.max(0.18, (pct / 100) * 2.25);
    bar.scale.set(1, h, 1);
    bar.position.y = -1.2 + h * 0.5;
  }

  private applyAll(): void {
    this.applyDonor();
    this.applyHomology();
    this.applyPggn();
    this.applyShortcut();
  }

  private applyDonor(): void {
    const isGrouped = this.donorSplit >= 0.5;
    const { valAcc, trueAcc } = computeDonorLeakageMetrics(this.donorSplit, this.donorEffect);

    this.donorShells.forEach((shell, d) => {
      const mat = shell.material as THREE.MeshStandardMaterial;
      if (isGrouped) {
        const isTestDonor = d % 3 === 2;
        mat.color.set(isTestDonor ? '#10b981' : '#0ea5e9');
        mat.opacity = isTestDonor ? 0.28 : 0.18;
      } else {
        mat.color.set('#ef4444');
        mat.opacity = 0.16;
      }
    });

    this.donorCells.forEach(({ mesh, donorIdx, localIdx }) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (isGrouped) {
        const isTestDonor = donorIdx % 3 === 2;
        mat.color.set(isTestDonor ? '#10b981' : '#0284c7');
      } else {
        // Interleave Train & Test cells inside every single donor!
        const isTestCell = localIdx % 3 === 0;
        mat.color.set(isTestCell ? '#f59e0b' : '#0284c7');
      }
    });

    this.setBarHeight(this.donorValBar, valAcc);
    (this.donorValBar.material as THREE.MeshStandardMaterial).color.set(isGrouped ? '#10b981' : '#ef4444');
    this.setBarHeight(this.donorTrueBar, trueAcc);
    (this.donorTrueBar.material as THREE.MeshStandardMaterial).color.set('#0ea5e9');
  }

  private applyHomology(): void {
    const { apparentAcc, novelFamilyAcc, leakedFraction } = computeHomologyMetrics(this.identityCutoff);
    const isClean = this.identityCutoff <= 35;

    this.homologyHalos.forEach((halo, fIdx) => {
      const mat = halo.material as THREE.MeshBasicMaterial;
      if (isClean) {
        mat.color.set(fIdx >= 3 ? '#10b981' : '#0ea5e9');
        mat.opacity = 0.42;
      } else {
        mat.color.set('#ef4444');
        mat.opacity = 0.18 + leakedFraction * 0.35;
      }
    });

    this.homologyNodes.forEach(({ mesh, familyIdx, itemIdx }) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (isClean) {
        mat.color.set(familyIdx >= 3 ? '#10b981' : '#0284c7');
      } else {
        const isTest = itemIdx % 3 === 0 && (familyIdx < 3 || leakedFraction > 0.35);
        mat.color.set(isTest ? '#f59e0b' : '#0284c7');
      }
    });

    this.homologyLinks.forEach(({ mesh, familyIdx, isCrossSplit }) => {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (isClean) {
        mat.color.set(familyIdx >= 3 ? '#10b981' : '#38bdf8');
        mat.opacity = 0.25;
      } else {
        mat.color.set(isCrossSplit ? '#ef4444' : '#94a3b8');
        mat.opacity = isCrossSplit ? 0.25 + leakedFraction * 0.65 : 0.2;
      }
    });

    this.setBarHeight(this.homologyValBar, apparentAcc);
    (this.homologyValBar.material as THREE.MeshStandardMaterial).color.set(isClean ? '#10b981' : '#ef4444');
    this.setBarHeight(this.homologyTrueBar, novelFamilyAcc);
    (this.homologyTrueBar.material as THREE.MeshStandardMaterial).color.set('#0ea5e9');
  }

  private applyPggn(): void {
    const { trainAcc, testAcc, overfitGap } = computePggnMetrics(this.features, this.lambda);
    const logRatio = Math.log10(this.features / 10) / Math.log10(500); // 0..1
    const wrinkleAmp = logRatio * Math.exp(-this.lambda * 1.45) * 0.78;
    const freq = 1.6 + logRatio * 3.4;

    const pos = this.pggnSheet.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = this.pggnSheetBase[i * 3];
      const bz = this.pggnSheetBase[i * 3 + 2];
      const wave =
        Math.sin(bx * freq) * Math.cos(bz * freq * 0.9) * wrinkleAmp +
        Math.sin((bx + bz) * freq * 0.65) * wrinkleAmp * 0.45;
      pos.setY(i, wave);
    }
    pos.needsUpdate = true;
    this.pggnSheet.geometry.computeVertexNormals();

    const sMat = this.pggnSheet.material as THREE.MeshStandardMaterial;
    if (overfitGap <= 10) sMat.color.set('#10b981');
    else if (overfitGap <= 22) sMat.color.set('#f59e0b');
    else sMat.color.set('#ef4444');

    this.setBarHeight(this.pggnTrainBar, trainAcc);
    this.setBarHeight(this.pggnTestBar, testAcc);
    (this.pggnTestBar.material as THREE.MeshStandardMaterial).color.set(
      testAcc >= 75 ? '#10b981' : testAcc >= 64 ? '#f59e0b' : '#ef4444',
    );
  }

  private applyShortcut(): void {
    const { internalAcc, externalAcc, reliesOnShortcut } = computeShortcutMetrics(
      this.batchConfound,
      this.batchShift,
    );

    // When confounded, decision plane rotates toward separating Scanner A vs B (shortcut)
    // When deconfounded, plane rotates 90 deg to separate Disease vs Healthy cleanly
    const targetRotY = (1 - this.batchConfound) * (Math.PI / 2);
    this.shortcutPlane.rotation.y = targetRotY;
    const pMat = this.shortcutPlane.material as THREE.MeshStandardMaterial;
    pMat.color.set(reliesOnShortcut ? '#ef4444' : '#10b981');

    // Shift sample X positions to visually reflect correlation between scanner and disease
    this.shortcutSamples.forEach((s) => {
      const bias = s.scannerIdx === 0 ? -0.65 * this.batchConfound : 0.65 * this.batchConfound;
      const flip = this.batchShift >= 0.5 ? -1 : 1;
      s.mesh.position.x = s.baseX + bias * flip;
      s.mesh.position.z = s.baseZ;
    });

    this.setBarHeight(this.shortcutAccBar, internalAcc);
    (this.shortcutAccBar.material as THREE.MeshStandardMaterial).color.set(
      reliesOnShortcut ? '#f59e0b' : '#0ea5e9',
    );
    this.setBarHeight(this.shortcutExtBar, externalAcc);
    (this.shortcutExtBar.material as THREE.MeshStandardMaterial).color.set(
      externalAcc >= 75 ? '#10b981' : '#ef4444',
    );
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-3.0, -1.35, -1.4), new THREE.Vector3(3.45, 1.35, 1.4)];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'homology') {
      this.homologyHalos.forEach((halo, idx) => {
        halo.rotation.z = this.time * 0.25 * (idx % 2 === 0 ? 1 : -1);
      });
    } else if (this.mode === 'donor') {
      this.donorShells.forEach((shell, idx) => {
        shell.rotation.y = this.time * 0.14 + idx * 0.5;
      });
    }
  }
}

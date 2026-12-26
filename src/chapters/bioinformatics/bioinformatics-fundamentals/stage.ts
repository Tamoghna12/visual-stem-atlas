import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type BioinfoMode = 'sam-mapq' | 'hic-filter' | 'seq-n50' | 'agp-coord';

/** Mode 1: Pure deterministic metrics for SAM bitwise flag filtering & MAPQ */
export function computeSamMapqMetrics(
  mapq: number,
  filterMode: number,
): {
  errorProb: number;
  errorPct: string;
  retainedPct: number;
  multiMapperNoisePct: number;
  secondaryLeakPct: number;
} {
  const q = Math.max(0, Math.min(60, mapq));
  const strictFlags = Math.round(filterMode) >= 1;
  const errorProb = Math.pow(10, -q / 10);
  const errorPct =
    errorProb >= 0.01
      ? `${(errorProb * 100).toFixed(1)}%`
      : errorProb >= 1e-6
        ? `${(errorProb * 100).toFixed(4).replace(/\.?0+$/, '')}%`
        : '<0.0001%';

  // Realistic read-pool curve: primary proper pairs stay high until Q50+
  const retainedPct = Math.round(
    Math.max(52, Math.min(98, (strictFlags ? 92 : 100) - q * 0.48 - (q > 40 ? (q - 40) * 0.35 : 0))),
  );
  // Multi-mappers cluster at MAPQ 0..20
  const multiMapperNoisePct = Math.round(Math.max(0, Math.min(28, 28 * Math.exp(-q / 11))));
  // Secondary (0x100) & supplementary (0x800) alignments pass only when flag filter is off
  const secondaryLeakPct = strictFlags ? 0 : 14;

  return {
    errorProb,
    errorPct,
    retainedPct,
    multiMapperNoisePct,
    secondaryLeakPct,
  };
}

/** Mode 2: Pure deterministic metrics for Hi-C paired-end filter ordering */
export function computeHicFilterMetrics(
  order: number,
  mapqCutoff: number,
): {
  properPairFirst: boolean;
  intactPairsPct: number;
  brokenPairsPct: number;
  noisePct: number;
  chimericKeptPct: number;
} {
  const properPairFirst = Math.round(order) >= 1;
  const q = Math.max(0, Math.min(60, mapqCutoff));

  if (!properPairFirst) {
    // Region filter (-L) before proper-pair check snaps distant Hi-C mates apart
    return {
      properPairFirst: false,
      intactPairsPct: 0,
      brokenPairsPct: 100,
      noisePct: 0,
      chimericKeptPct: 0,
    };
  }

  // Hi-C pairs have lower typical MAPQ than standard WGS; Q>=45 throws away true contacts
  const intactPairsPct = Math.round(
    Math.max(12, Math.min(94, 94 - (q <= 30 ? q * 0.52 : 15.6 + (q - 30) * 2.1))),
  );
  const noisePct = Math.round(Math.max(0, Math.min(26, 26 * Math.exp(-q / 7.5))));
  const chimericKeptPct = Math.round(Math.max(10, intactPairsPct - noisePct * 0.4));

  return {
    properPairFirst: true,
    intactPairsPct,
    brokenPairsPct: 0,
    noisePct,
    chimericKeptPct,
  };
}

/** Mode 3: Pure deterministic metrics for sequencing tech, Lander–Waterman depth & N50 */
export function computeAssemblyN50Metrics(
  tech: number,
  depth: number,
): {
  isHiFi: boolean;
  coveredPct: number;
  n50Kb: number;
  l50: number;
  repeatSpanned: boolean;
} {
  const isHiFi = Math.round(tech) >= 1;
  const d = Math.max(5, Math.min(60, depth));
  // Lander–Waterman exact fraction of genome covered by ≥1 read: 1 − e^(−d)
  const coveredPct = Number(((1 - Math.exp(-d)) * 100).toFixed(2));

  if (!isHiFi) {
    // Short 150 bp Illumina reads cannot span 8 kb repeats, capping N50 regardless of depth
    const n50Kb = Number(Math.min(7.2, 2.2 + 5.0 * (1 - Math.exp(-d / 12))).toFixed(1));
    const l50 = Math.max(680, Math.round(5200 / n50Kb));
    return { isHiFi: false, coveredPct, n50Kb, l50, repeatSpanned: false };
  }

  // PacBio HiFi 20 kb reads span repeats; N50 rises steeply once coverage reaches 30–50×
  const n50Kb = Number(Math.round(18 + 260 / (1 + Math.exp(-(d - 27) / 6.5))));
  const l50 = Math.max(16, Math.round(5200 / n50Kb));
  return { isHiFi: true, coveredPct, n50Kb, l50, repeatSpanned: true };
}

/** Mode 4: Pure deterministic metrics for 0-based BED vs 1-based SAM/AGP validation */
export function computeCoordAgpMetrics(
  bedStart: number,
  agpCompEnd: number,
): {
  samStart: number;
  samEnd: number;
  samLenBp: number;
  bedStart: number;
  bedEnd: number;
  bedSpanBp: number;
  bedOffBy: number;
  agpObjLenBp: number;
  agpCompLenBp: number;
  agpDelta: number;
  bothValid: boolean;
} {
  const samStart = 1001;
  const samEnd = 2000;
  const samLenBp = samEnd - samStart + 1; // 1000 bp (1-based closed)
  const bs = Math.round(bedStart);
  const bedEnd = 2000;
  const bedSpanBp = bedEnd - bs; // 0-based half-open [bedStart, bedEnd)
  const bedOffBy = bs - 1000;

  const agpObjLenBp = 5000; // chr1 1 5000
  const ce = Math.round(agpCompEnd);
  const agpCompLenBp = ce - 1 + 1; // contig_1 1 <ce>
  const agpDelta = agpCompLenBp - agpObjLenBp;

  return {
    samStart,
    samEnd,
    samLenBp,
    bedStart: bs,
    bedEnd,
    bedSpanBp,
    bedOffBy,
    agpObjLenBp,
    agpCompLenBp,
    agpDelta,
    bothValid: bedOffBy === 0 && agpDelta === 0,
  };
}

interface ReadBarSpec {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  kind: 'proper' | 'multi' | 'secondary';
  qScore: number;
}

export class BioinfoStage {
  private root: THREE.Group;
  private mode: BioinfoMode = 'sam-mapq';
  private time = 0;

  // Mode groups
  private samGroup = new THREE.Group();
  private hicGroup = new THREE.Group();
  private seqGroup = new THREE.Group();
  private agpGroup = new THREE.Group();

  // Mode 1: SAM / MAPQ
  private mapq = 0;
  private filterMode = 0;
  private readBars: ReadBarSpec[] = [];
  private mapqTower!: THREE.Mesh;
  private mapqTowerMat!: THREE.MeshStandardMaterial;
  private noiseTower!: THREE.Mesh;

  // Mode 2: Hi-C filtering
  private hicOrder = 0;
  private hicMapq = 60;
  private hicArcs: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; qScore: number; isNoise: boolean }> = [];
  private hicRetainedBar!: THREE.Mesh;
  private hicRetainedMat!: THREE.MeshStandardMaterial;
  private bedBox!: THREE.Mesh;
  private bedBoxMat!: THREE.MeshStandardMaterial;

  // Mode 3: Sequencing Tech & N50
  private seqTech = 0;
  private seqDepth = 10;
  private contigBlocks: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }> = [];
  private readPileupGroup = new THREE.Group();
  private n50Tower!: THREE.Mesh;
  private n50TowerMat!: THREE.MeshStandardMaterial;

  // Mode 4: Coordinate Systems & AGP
  private bedStart = 1001;
  private agpCompEnd = 4999;
  private bedBeam!: THREE.Mesh;
  private bedBeamMat!: THREE.MeshStandardMaterial;
  private agpCompBar!: THREE.Mesh;
  private agpCompMat!: THREE.MeshStandardMaterial;
  private agpGapBlock!: THREE.Mesh;
  private agpGapMat!: THREE.MeshStandardMaterial;

  constructor(root: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root = root;
    ensureStudioEnvironment(scene, renderer);

    // Subtle studio floor grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 8),
      new THREE.MeshStandardMaterial({ color: '#e8f0f4', roughness: 0.92, metalness: 0.02 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    this.root.add(floor);

    const grid = new THREE.GridHelper(12, 24, '#94a3b8', '#cbd5e1');
    grid.position.y = -1.24;
    this.root.add(grid);

    this.buildSamMode();
    this.buildHicMode();
    this.buildSeqMode();
    this.buildAgpMode();

    this.root.add(this.samGroup, this.hicGroup, this.seqGroup, this.agpGroup);
    this.setMode('sam-mapq');
  }

  private buildSamMode(): void {
    // Reference genome rail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.16, 0.45),
      new THREE.MeshStandardMaterial({ color: '#0f202e', roughness: 0.55 }),
    );
    rail.position.set(-0.65, -0.82, 0);
    rail.castShadow = true;
    this.samGroup.add(rail);

    // 24 deterministic stacked alignment bars
    const qValues = [
      60, 60, 60, 60, 55, 50, 45, 42, 40, 38, 35, 32,
      30, 28, 22, 18, 12, 5, 2, 0, 0, 0, 25, 15,
    ];
    for (let i = 0; i < 24; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const q = qValues[i];
      const kind: ReadBarSpec['kind'] = i >= 20 ? 'secondary' : q < 20 ? 'multi' : 'proper';
      const baseColor = kind === 'proper' ? '#10b981' : kind === 'multi' ? '#f59e0b' : '#ef4444';
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.4,
        transparent: true,
        opacity: 1,
      });
      const width = kind === 'secondary' ? 0.56 : 0.78;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 0.34), mat);
      mesh.position.set(-2.9 + col * 0.9, -0.45 + row * 0.38, kind === 'secondary' ? 0.38 : 0);
      mesh.castShadow = true;
      this.samGroup.add(mesh);
      this.readBars.push({ mesh, mat, kind, qScore: q });
    }

    // Live MAPQ Confidence Tower (Retained %)
    this.mapqTowerMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 });
    this.mapqTower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1, 0.55), this.mapqTowerMat);
    this.mapqTower.position.set(2.85, -0.7, 0);
    this.mapqTower.castShadow = true;
    this.samGroup.add(this.mapqTower);

    // Live Noise Tower (Multi-mapper + Secondary leak)
    this.noiseTower = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1, 0.55),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
    );
    this.noiseTower.position.set(3.55, -0.7, 0);
    this.noiseTower.castShadow = true;
    this.samGroup.add(this.noiseTower);

    this.updateSamVisuals();
  }

  private buildHicMode(): void {
    // Two distant chromosome scaffolds
    const scaffMat = new THREE.MeshStandardMaterial({ color: '#0f202e', roughness: 0.5 });
    const scaffA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.55), scaffMat);
    scaffA.position.set(-2.35, -0.1, 0);
    scaffA.castShadow = true;
    const scaffB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.55), scaffMat);
    scaffB.position.set(1.55, -0.1, 0);
    scaffB.castShadow = true;
    this.hicGroup.add(scaffA, scaffB);

    // Translucent BED region box around Scaffold A
    this.bedBoxMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    this.bedBox = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.55, 0.95), this.bedBoxMat);
    this.bedBox.position.set(-2.35, -0.1, 0);
    this.hicGroup.add(this.bedBox);

    // 10 curved chromatin-contact arcs representing Hi-C R1–R2 pairs
    const arcMapqs = [5, 10, 15, 20, 25, 30, 35, 40, 48, 55];
    for (let i = 0; i < 10; i++) {
      const yOff = -0.8 + i * 0.17;
      const archH = 0.65 + (i % 4) * 0.34;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.82, yOff, (i - 4.5) * 0.04),
        new THREE.Vector3(-0.4, yOff + archH, (i - 4.5) * 0.08),
        new THREE.Vector3(1.02, yOff, (i - 4.5) * 0.04),
      ]);
      const geo = new THREE.TubeGeometry(curve, 24, 0.042, 8, false);
      const isNoise = i === 0;
      const mat = new THREE.MeshStandardMaterial({
        color: isNoise ? '#ef4444' : '#10b981',
        roughness: 0.35,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.hicGroup.add(mesh);
      this.hicArcs.push({ mesh, mat, qScore: arcMapqs[i], isNoise });
    }

    // Intact pairs output bar
    this.hicRetainedMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 });
    this.hicRetainedBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1, 0.65), this.hicRetainedMat);
    this.hicRetainedBar.position.set(3.25, -0.7, 0);
    this.hicRetainedBar.castShadow = true;
    this.hicGroup.add(this.hicRetainedBar);

    this.updateHicVisuals();
  }

  private buildSeqMode(): void {
    // Reference chromosome bar with 3 red repeat segments
    const refBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.18, 0.5),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 }),
    );
    refBar.position.set(-0.65, -0.88, 0);
    this.seqGroup.add(refBar);

    const repeatMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    [-2.0, -0.55, 1.05].forEach((rx) => {
      const rep = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.56), repeatMat);
      rep.position.set(rx, -0.88, 0);
      this.seqGroup.add(rep);
    });

    // Assembled contig blocks
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.46), mat);
      mesh.position.set(-2.5 + i * 1.25, -0.15, 0);
      mesh.castShadow = true;
      this.seqGroup.add(mesh);
      this.contigBlocks.push({ mesh, mat });
    }

    this.seqGroup.add(this.readPileupGroup);

    // N50 metric tower
    this.n50TowerMat = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.35 });
    this.n50Tower = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1, 0.7), this.n50TowerMat);
    this.n50Tower.position.set(3.25, -0.7, 0);
    this.n50Tower.castShadow = true;
    this.seqGroup.add(this.n50Tower);

    this.updateSeqVisuals();
  }

  private buildAgpMode(): void {
    // Upper ruler: 1-based closed SAM/AGP [1001, 2000]
    const samRail = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.14, 0.35),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55 }),
    );
    samRail.position.set(0, 0.72, 0);
    this.agpGroup.add(samRail);

    const samHighlight = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.28, 0.42),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.32 }),
    );
    samHighlight.position.set(0, 0.72, 0);
    this.agpGroup.add(samHighlight);

    // Lower dynamic BED highlight [bedStart, 2000)
    const bedRail = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.14, 0.35),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55 }),
    );
    bedRail.position.set(0, 0.08, 0);
    this.agpGroup.add(bedRail);

    this.bedBeamMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 });
    this.bedBeam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.42), this.bedBeamMat);
    this.bedBeam.position.set(0, 0.08, 0);
    this.agpGroup.add(this.bedBeam);

    // Bottom AGP scaffold bar: Object (5000 bp) + Component contig_1 + 100 bp U-gap
    const objFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.12, 0.56),
      new THREE.MeshStandardMaterial({ color: '#0f202e', roughness: 0.55 }),
    );
    objFrame.position.set(-0.55, -0.78, 0);
    this.agpGroup.add(objFrame);

    this.agpCompMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 });
    this.agpCompBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 0.44), this.agpCompMat);
    this.agpCompBar.position.set(-0.55, -0.56, 0);
    this.agpGroup.add(this.agpCompBar);

    this.agpGapMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.45 });
    this.agpGapBlock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.32, 0.44), this.agpGapMat);
    this.agpGapBlock.position.set(2.02, -0.56, 0);
    this.agpGroup.add(this.agpGapBlock);

    this.updateAgpVisuals();
  }

  public setMode(mode: BioinfoMode): void {
    this.mode = mode;
    this.samGroup.visible = mode === 'sam-mapq';
    this.hicGroup.visible = mode === 'hic-filter';
    this.seqGroup.visible = mode === 'seq-n50';
    this.agpGroup.visible = mode === 'agp-coord';
  }

  public setMapq(v: number): void {
    this.mapq = v;
    this.updateSamVisuals();
  }

  public setFilterMode(v: number): void {
    this.filterMode = v;
    this.updateSamVisuals();
  }

  public setHicOrder(v: number): void {
    this.hicOrder = v;
    this.updateHicVisuals();
  }

  public setHicMapq(v: number): void {
    this.hicMapq = v;
    this.updateHicVisuals();
  }

  public setSeqTech(v: number): void {
    this.seqTech = v;
    this.updateSeqVisuals();
  }

  public setSeqDepth(v: number): void {
    this.seqDepth = v;
    this.updateSeqVisuals();
  }

  public setBedStart(v: number): void {
    this.bedStart = v;
    this.updateAgpVisuals();
  }

  public setAgpCompEnd(v: number): void {
    this.agpCompEnd = v;
    this.updateAgpVisuals();
  }

  private updateSamVisuals(): void {
    const m = computeSamMapqMetrics(this.mapq, this.filterMode);
    const strict = Math.round(this.filterMode) >= 1;

    for (const r of this.readBars) {
      const keptByQ = r.qScore >= this.mapq;
      const keptByFlag = !(strict && r.kind === 'secondary');
      const kept = keptByQ && keptByFlag;
      r.mat.opacity = kept ? 0.96 : 0.14;
      r.mesh.scale.setScalar(kept ? 1 : 0.88);
    }

    const retH = Math.max(0.2, (m.retainedPct / 100) * 2.2);
    this.mapqTower.scale.y = retH;
    this.mapqTower.position.y = -1.2 + retH / 2;
    this.mapqTowerMat.color.set(strict && this.mapq >= 30 ? '#10b981' : '#0ea5e9');

    const noiseH = Math.max(0.08, ((m.multiMapperNoisePct + m.secondaryLeakPct) / 45) * 2.1);
    this.noiseTower.scale.y = noiseH;
    this.noiseTower.position.y = -1.2 + noiseH / 2;
    this.noiseTower.visible = noiseH > 0.09;
  }

  private updateHicVisuals(): void {
    const m = computeHicFilterMetrics(this.hicOrder, this.hicMapq);
    for (const arc of this.hicArcs) {
      if (!m.properPairFirst) {
        arc.mat.color.set('#ef4444');
        arc.mat.opacity = 0.2;
        arc.mesh.scale.y = 0.35;
      } else {
        const kept = arc.qScore >= this.hicMapq;
        arc.mesh.scale.y = kept ? 1 : 0.65;
        arc.mat.opacity = kept ? 0.94 : 0.1;
        arc.mat.color.set(arc.isNoise ? '#ef4444' : '#10b981');
      }
    }
    const barH = Math.max(0.08, (m.intactPairsPct / 100) * 2.35);
    this.hicRetainedBar.scale.y = barH;
    this.hicRetainedBar.position.y = -1.2 + barH / 2;
    const good = m.properPairFirst && this.hicMapq >= 10 && this.hicMapq <= 35;
    this.hicRetainedMat.color.set(!m.properPairFirst ? '#ef4444' : good ? '#10b981' : '#f59e0b');
    this.bedBoxMat.color.set(m.properPairFirst ? '#0ea5e9' : '#ef4444');
  }

  private updateSeqVisuals(): void {
    const m = computeAssemblyN50Metrics(this.seqTech, this.seqDepth);

    // Clear old pileup meshes cleanly
    while (this.readPileupGroup.children.length > 0) {
      const child = this.readPileupGroup.children.pop()!;
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    }

    const pileRows = Math.max(1, Math.min(6, Math.round(this.seqDepth / 9)));
    const readMat = new THREE.MeshStandardMaterial({
      color: m.isHiFi ? '#059669' : '#6366f1',
      roughness: 0.4,
    });
    for (let r = 0; r < pileRows; r++) {
      const count = m.isHiFi ? 3 : 8;
      const w = m.isHiFi ? 1.55 : 0.42;
      for (let c = 0; c < count; c++) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.24), readMat);
        const x = m.isHiFi ? -2.2 + c * 1.55 + (r % 2) * 0.28 : -3.0 + c * 0.68 + (r % 2) * 0.12;
        mesh.position.set(x, 0.25 + r * 0.16, 0);
        this.readPileupGroup.add(mesh);
      }
    }

    // Contigs fuse into long green scaffolds under HiFi + high depth
    const fused = m.isHiFi && this.seqDepth >= 30;
    this.contigBlocks.forEach((b, i) => {
      b.mesh.scale.x = fused ? 1.18 : 0.72;
      b.mesh.position.x = fused ? -2.52 + i * 1.25 : -2.65 + i * 1.32;
      b.mat.color.set(fused ? '#10b981' : '#f59e0b');
    });

    const n50H = Math.max(0.18, (m.n50Kb / 280) * 2.4);
    this.n50Tower.scale.y = n50H;
    this.n50Tower.position.y = -1.2 + n50H / 2;
    this.n50TowerMat.color.set(fused ? '#10b981' : '#f59e0b');
  }

  private updateAgpVisuals(): void {
    const m = computeCoordAgpMetrics(this.bedStart, this.agpCompEnd);
    const shift = m.bedOffBy * 0.28;
    const widthScale = Math.max(0.55, 1 - m.bedOffBy * 0.1);
    this.bedBeam.position.x = shift * 0.5;
    this.bedBeam.scale.x = widthScale;
    this.bedBeamMat.color.set(m.bedOffBy === 0 ? '#10b981' : '#ef4444');

    const compScale = 1 + m.agpDelta * 0.08;
    this.agpCompBar.scale.x = compScale;
    this.agpCompBar.position.x = -0.55 + (compScale - 1) * 2.1;
    this.agpCompMat.color.set(m.agpDelta === 0 ? '#10b981' : '#ef4444');
    this.agpGapMat.color.set(m.agpDelta === 0 ? '#0ea5e9' : '#f59e0b');
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-4.0, -1.25, -1.2),
      new THREE.Vector3(4.1, 1.55, 1.2),
    ];
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'sam-mapq') {
      this.mapqTower.rotation.y = Math.sin(this.time * 0.6) * 0.06;
    } else if (this.mode === 'hic-filter') {
      this.hicGroup.position.y = Math.sin(this.time * 1.1) * 0.025;
    } else if (this.mode === 'seq-n50') {
      this.n50Tower.rotation.y = Math.sin(this.time * 0.5) * 0.05;
    } else if (this.mode === 'agp-coord') {
      this.bedBeam.position.y = 0.08 + Math.sin(this.time * 1.6) * 0.015;
    }
  }
}

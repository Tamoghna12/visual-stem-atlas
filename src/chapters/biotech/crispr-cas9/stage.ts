import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

const BASE_PALETTE = ['#ef4444', '#f59e0b', '#14b8a6', '#6366f1'] as const;

export type RepairMode = 'none' | 'nhej' | 'hdr';

interface RungRef {
  topCap: THREE.Mesh;
  botCap: THREE.Mesh;
  hBond: THREE.Mesh;
  u: number;
  x: number;
  isPam: boolean;
  isCutZone: boolean;
  baseY: number;
  baseZ: number;
  angle: number;
}

/**
 * Interactive 3D CRISPR-Cas9 stage showing:
 * - Sculpted double-stranded DNA with glowing amber PAM (5'-NGG-3') marker
 * - Translucent bilobed Cas9 nuclease (REC + NUC shells)
 * - 20-nt sgRNA strand that hybridizes inside an R-loop bubble
 * - Dual HNH (coral) and RuvC (violet) catalytic scissor domains
 * - Break separation + NHEJ (indel patch) / HDR (golden donor template) repair
 */
export class CrisprStage {
  public readonly root = new THREE.Group();
  private dnaGroup = new THREE.Group();
  private topLeftGroup = new THREE.Group();
  private topRightGroup = new THREE.Group();
  private botLeftGroup = new THREE.Group();
  private botRightGroup = new THREE.Group();
  private rungs: RungRef[] = [];

  private pamBeacon: THREE.Mesh;
  private cas9Group = new THREE.Group();
  private sgRnaMesh: THREE.Mesh;
  private hnhLobe: THREE.Group;
  private ruvcLobe: THREE.Group;
  private donorGroup = new THREE.Group();
  private indelPatch: THREE.Mesh;
  private cutSpark: THREE.Mesh;
  private motes: THREE.Points;

  private scanU = 0.2;
  private scanUTo = 0.2;
  private rLoop = 0;
  private rLoopTo = 0;
  private cut = 0;
  private cutTo = 0;
  private repairProgress = 0;
  private repairTo = 0;
  private repairMode: RepairMode = 'none';
  private clock = 0;

  private readonly pamX = 0.62;
  private readonly cutX = 0.28;
  private readonly span = 2.6;
  private readonly radius = 0.145;
  private readonly turns = 1.9;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'CrisprStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef5f8' }));

    this.dnaGroup.position.y = 0.12;
    this.root.add(this.dnaGroup);
    this.dnaGroup.add(this.topLeftGroup, this.topRightGroup, this.botLeftGroup, this.botRightGroup);

    const topMat = new THREE.MeshPhysicalMaterial({
      color: '#6366f1',
      roughness: 0.25,
      clearcoat: 0.72,
    });
    const botMat = new THREE.MeshPhysicalMaterial({
      color: '#3b82f6',
      roughness: 0.25,
      clearcoat: 0.72,
    });

    // Build split helical backbones left & right of cutX so DSB physically opens!
    const buildHalfBackbone = (uStart: number, uEnd: number, isTop: boolean, mat: THREE.Material) => {
      const pts: THREE.Vector3[] = [];
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const u = uStart + (uEnd - uStart) * (i / steps);
        const x = (u - 0.5) * this.span;
        const a = u * Math.PI * 2 * this.turns;
        const s = isTop ? 1 : -1;
        pts.push(new THREE.Vector3(x, s * Math.sin(a) * this.radius, s * Math.cos(a) * this.radius));
      }
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, 0.03, 12, false),
        mat,
      );
      mesh.castShadow = true;
      return mesh;
    };

    const cutU = this.cutX / this.span + 0.5;
    this.topLeftGroup.add(buildHalfBackbone(0, cutU - 0.012, true, topMat));
    this.topRightGroup.add(buildHalfBackbone(cutU + 0.012, 1, true, topMat));
    this.botLeftGroup.add(buildHalfBackbone(0, cutU - 0.012, false, botMat));
    this.botRightGroup.add(buildHalfBackbone(cutU + 0.012, 1, false, botMat));

    // Base pairs + PAM highlight
    const hBondMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.3,
      transparent: true,
      opacity: 0.85,
    });
    const pairCount = 16;
    for (let i = 0; i < pairCount; i++) {
      const u = (i + 0.5) / pairCount;
      const x = (u - 0.5) * this.span;
      const a = u * Math.PI * 2 * this.turns;
      const yOff = Math.sin(a) * this.radius;
      const zOff = Math.cos(a) * this.radius;
      const isPam = x >= 0.48 && x <= 0.78;
      const isCutZone = Math.abs(x - this.cutX) < 0.16;

      const cA = isPam ? '#f59e0b' : BASE_PALETTE[i % 4];
      const cB = isPam ? '#fbbf24' : BASE_PALETTE[(i + 2) % 4];
      const capGeo = new THREE.CapsuleGeometry(0.02, 0.078, 6, 12);

      const topCap = new THREE.Mesh(
        capGeo,
        new THREE.MeshPhysicalMaterial({
          color: cA,
          emissive: isPam ? '#d97706' : '#000000',
          emissiveIntensity: isPam ? 0.35 : 0,
          roughness: 0.25,
          clearcoat: 0.6,
        }),
      );
      const botCap = new THREE.Mesh(
        capGeo,
        new THREE.MeshPhysicalMaterial({
          color: cB,
          emissive: isPam ? '#d97706' : '#000000',
          emissiveIntensity: isPam ? 0.35 : 0,
          roughness: 0.25,
          clearcoat: 0.6,
        }),
      );
      topCap.position.set(x, yOff * 0.58, zOff * 0.58);
      botCap.position.set(x, -yOff * 0.58, -zOff * 0.58);

      const dir = new THREE.Vector3(0, yOff, zOff).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      topCap.quaternion.copy(quat);
      botCap.quaternion.copy(quat);

      const onLeft = x < this.cutX;
      (onLeft ? this.topLeftGroup : this.topRightGroup).add(topCap);
      (onLeft ? this.botLeftGroup : this.botRightGroup).add(botCap);

      const hBond = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), hBondMat);
      hBond.position.set(x, 0.12, 0);
      this.root.add(hBond);

      this.rungs.push({ topCap, botCap, hBond, u, x, isPam, isCutZone, baseY: yOff, baseZ: zOff, angle: a });
    }

    // Glowing PAM anchor ring at 5'-NGG-3'
    this.pamBeacon = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 16, 48),
      new THREE.MeshPhysicalMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.65,
        roughness: 0.18,
        clearcoat: 0.9,
      }),
    );
    this.pamBeacon.rotation.y = Math.PI / 2;
    this.pamBeacon.position.set(this.pamX, 0.12, 0);
    this.root.add(this.pamBeacon);

    // Translucent bilobed Cas9 protein complex
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      emissive: '#0284c7',
      emissiveIntensity: 0.08,
      roughness: 0.22,
      transmission: 0.32,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clearcoat: 0.8,
    });
    const recLobe = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), shellMat);
    recLobe.scale.set(1.38, 0.72, 0.86);
    recLobe.position.set(-0.18, 0.2, 0);
    const nucLobe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 28), shellMat);
    nucLobe.scale.set(1.22, 0.68, 0.84);
    nucLobe.position.set(0.24, -0.18, 0);
    this.cas9Group.add(recLobe, nucLobe);
    this.cas9Group.position.set(-0.4, 0.12, 0);
    this.root.add(this.cas9Group);

    // Single-guide RNA (sgRNA) ribbon pairing inside the R-loop
    const sgPts = [
      new THREE.Vector3(-0.52, -0.02, 0.12),
      new THREE.Vector3(-0.22, -0.06, 0.1),
      new THREE.Vector3(0.08, -0.04, 0.1),
      new THREE.Vector3(0.32, 0.02, 0.12),
      new THREE.Vector3(0.46, 0.24, 0.22),
      new THREE.Vector3(0.58, 0.42, 0.26),
    ];
    this.sgRnaMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sgPts), 40, 0.028, 12, false),
      new THREE.MeshPhysicalMaterial({
        color: '#14b8a6',
        emissive: '#0d9488',
        emissiveIntensity: 0.35,
        roughness: 0.2,
        clearcoat: 0.8,
        transparent: true,
        opacity: 0,
      }),
    );
    this.sgRnaMesh.position.y = 0.12;
    this.root.add(this.sgRnaMesh);

    // Dual catalytic nuclease scissor lobes (HNH coral + RuvC violet)
    const makeScissors = (color: string, emissive: string) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.26, 18),
        new THREE.MeshPhysicalMaterial({ color, emissive, emissiveIntensity: 0.25, roughness: 0.2, clearcoat: 0.8 }),
      );
      body.rotation.x = Math.PI;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.018, 10, 24),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }),
      );
      ring.position.y = 0.09;
      g.add(body, ring);
      return g;
    };
    this.hnhLobe = makeScissors('#ef4444', '#dc2626');
    this.ruvcLobe = makeScissors('#8b5cf6', '#7c3aed');
    this.ruvcLobe.rotation.z = Math.PI;
    this.hnhLobe.visible = false;
    this.ruvcLobe.visible = false;
    this.root.add(this.hnhLobe, this.ruvcLobe);

    // Cut flash spark
    this.cutSpark = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0 }),
    );
    this.cutSpark.position.set(this.cutX, 0.12, 0.08);
    this.root.add(this.cutSpark);

    // NHEJ jagged knockout patch (coral-amber)
    this.indelPatch = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#f97316',
        emissive: '#ea580c',
        emissiveIntensity: 0.3,
        roughness: 0.28,
        clearcoat: 0.6,
      }),
    );
    this.indelPatch.scale.set(1.1, 1.35, 0.85);
    this.indelPatch.position.set(this.cutX, 0.12, 0);
    this.indelPatch.visible = false;
    this.root.add(this.indelPatch);

    // HDR golden donor DNA template
    const donorBarTop = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.03, 0.48, 6, 14),
      new THREE.MeshPhysicalMaterial({
        color: '#eab308',
        emissive: '#ca8a04',
        emissiveIntensity: 0.3,
        roughness: 0.18,
        clearcoat: 0.85,
      }),
    );
    donorBarTop.rotation.z = Math.PI / 2;
    donorBarTop.position.y = 0.08;
    const donorBarBot = donorBarTop.clone();
    donorBarBot.position.y = -0.08;
    this.donorGroup.add(donorBarTop, donorBarBot);
    for (let b = -1; b <= 1; b++) {
      const rung = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.018, 0.12, 4, 10),
        new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.25 }),
      );
      rung.position.x = b * 0.15;
      this.donorGroup.add(rung);
    }
    this.donorGroup.position.set(this.cutX, -0.58, 0);
    this.donorGroup.visible = false;
    this.root.add(this.donorGroup);

    // Ambient cellular motes
    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(38 * 3);
    for (let i = 0; i < 38; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 3.8;
      motePos[i * 3 + 1] = -0.45 + Math.random() * 1.6;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: '#0ea5e9', size: 0.024, transparent: true, opacity: 0.4 }),
    );
    this.root.add(this.motes);

    parent.add(this.root);
  }

  public setScanPosition(u: number): void {
    this.scanUTo = Math.max(0.08, Math.min(0.72, u));
  }

  public setRLoop(open: number): void {
    this.rLoopTo = Math.max(0, Math.min(1, open));
  }

  public setCut(progress: number): void {
    this.cutTo = Math.max(0, Math.min(1, progress));
    const showScissors = progress > 0.02 && this.repairMode === 'none';
    this.hnhLobe.visible = showScissors;
    this.ruvcLobe.visible = showScissors;
  }

  public setRepair(mode: RepairMode, progress = 0): void {
    this.repairMode = mode;
    this.repairTo = Math.max(0, Math.min(1, progress));
    this.indelPatch.visible = mode === 'nhej';
    this.donorGroup.visible = mode === 'hdr';
    if (mode !== 'none') {
      this.hnhLobe.visible = false;
      this.ruvcLobe.visible = false;
    }
  }

  public reset(): void {
    this.scanUTo = 0.2;
    this.rLoopTo = 0;
    this.cutTo = 0;
    this.repairMode = 'none';
    this.repairTo = 0;
    this.hnhLobe.visible = false;
    this.ruvcLobe.visible = false;
    this.indelPatch.visible = false;
    this.donorGroup.visible = false;
    this.cas9Group.visible = true;
  }

  public setCas9Visible(visible: boolean): void {
    this.cas9Group.visible = visible;
  }

  public update(dt: number): void {
    this.clock += dt;
    this.scanU += (this.scanUTo - this.scanU) * Math.min(1, dt * 5);
    this.rLoop += (this.rLoopTo - this.rLoop) * Math.min(1, dt * 4.5);
    this.cut += (this.cutTo - this.cut) * Math.min(1, dt * 4.5);
    this.repairProgress += (this.repairTo - this.repairProgress) * Math.min(1, dt * 4);

    // Cas9 slides smoothly along DNA axis toward PAM site
    const targetX = (this.scanU - 0.5) * this.span;
    const dockBob = Math.sin(this.clock * 2.1) * 0.02;
    this.cas9Group.position.set(targetX, 0.12 + dockBob, 0);

    // PAM beacon pulses brighter when Cas9 locks onto 5'-NGG-3'
    const locked = Math.abs(targetX - this.cutX) < 0.28 || this.rLoop > 0.1;
    const pulse = 1 + Math.sin(this.clock * 4.5) * (locked ? 0.12 : 0.05);
    this.pamBeacon.scale.setScalar(pulse);
    (this.pamBeacon.material as THREE.MeshPhysicalMaterial).emissiveIntensity = locked ? 0.95 : 0.4;

    // sgRNA fades & slides in as R-loop opens
    const sgMat = this.sgRnaMesh.material as THREE.MeshPhysicalMaterial;
    sgMat.opacity = Math.min(0.95, this.rLoop * 1.15);
    this.sgRnaMesh.position.y = 0.12 + (1 - this.rLoop) * 0.28;

    // Open R-loop hydrogen bonds inside the target window
    for (const r of this.rungs) {
      const inTarget = r.x >= -0.45 && r.x <= 0.35;
      const openAmt = inTarget ? this.rLoop : 0;
      r.hBond.scale.setScalar(Math.max(0.001, 1 - openAmt));
      (r.hBond.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.85 * (1 - openAmt));
      r.hBond.visible = !(this.cut > 0.4 && r.isCutZone);
    }

    // Physical DNA separation at double-strand break
    const dsbGap = this.repairMode !== 'none'
      ? 0.24 * (1 - this.repairProgress * 0.85)
      : this.cut * 0.24;
    this.topLeftGroup.position.x = -dsbGap;
    this.botLeftGroup.position.x = -dsbGap;
    this.topRightGroup.position.x = dsbGap;
    this.botRightGroup.position.x = dsbGap;

    // Dual scissor lobes pinch onto opposite strands at cutX
    if (this.hnhLobe.visible) {
      const reach = 0.46 - this.cut * 0.24;
      this.hnhLobe.position.set(this.cutX, 0.12 + reach, 0.08);
      this.ruvcLobe.position.set(this.cutX, 0.12 - reach, -0.08);
    }

    // Cut flash
    const flash = this.cut > 0.72 && this.cut < 0.96 && this.repairMode === 'none'
      ? Math.sin(this.clock * 22) * 0.5 + 0.5
      : 0;
    (this.cutSpark.material as THREE.MeshBasicMaterial).opacity = flash * 0.8;
    this.cutSpark.scale.setScalar(0.6 + flash * 1.4);

    // Repair animations
    if (this.repairMode === 'nhej') {
      this.indelPatch.scale.set(
        0.5 + this.repairProgress * 0.7,
        0.7 + this.repairProgress * 0.65,
        0.6 + this.repairProgress * 0.3,
      );
      this.indelPatch.rotation.y = this.clock * 0.8;
    }
    if (this.repairMode === 'hdr') {
      this.donorGroup.position.y = -0.58 + this.repairProgress * 0.7;
      this.donorGroup.rotation.x = (1 - this.repairProgress) * 0.4;
    }

    this.motes.rotation.y = this.clock * 0.045;
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.45, -0.65, -0.85),
      new THREE.Vector3(1.45, 0.85, 0.85),
    ];
  }
}

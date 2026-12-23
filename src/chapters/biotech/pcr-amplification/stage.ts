import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

const BASE_PALETTE = ['#ef4444', '#f59e0b', '#14b8a6', '#6366f1'] as const;

interface HelixPair {
  leftCap: THREE.Mesh;
  rightCap: THREE.Mesh;
  hBond: THREE.Mesh;
  baseY: number;
  xPos: number;
  zPos: number;
  angle: number;
}

export type PcrPrimerState = 'unbound' | 'nonspecific' | 'specific';
export type PcrEnzymeState = 'stalled' | 'active' | 'denatured';

export class PcrStage {
  public readonly root = new THREE.Group();
  private thermalRing: THREE.Mesh;
  private thermalWell: THREE.Mesh;
  private topBackbone: THREE.Mesh;
  private botBackbone: THREE.Mesh;
  private topStrandGroup = new THREE.Group();
  private botStrandGroup = new THREE.Group();
  private pairs: HelixPair[] = [];
  private primerFwd: THREE.Group;
  private primerRev: THREE.Group;
  private roguePrimers: THREE.Group = new THREE.Group();
  private taqTop: THREE.Group;
  private taqBot: THREE.Group;
  private copiesGroup = new THREE.Group();
  private motes: THREE.Points;

  private temp = 25;
  private tempTo = 25;
  private sep = 0;
  private ext = 0;
  private extTo = 0;
  private primersOn = false;
  private primerState: PcrPrimerState = 'unbound';
  private enzymeState: PcrEnzymeState = 'active';
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'PcrStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef5f8' }));

    // Sculpted Thermal Cycler Peltier Well & Glowing Ring
    this.thermalWell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.24, 0.08, 64, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#cbd5e1',
        metalness: 0.35,
        roughness: 0.25,
        clearcoat: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    this.thermalWell.position.y = -0.6;
    this.root.add(this.thermalWell);

    this.thermalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.045, 22, 72),
      new THREE.MeshPhysicalMaterial({
        color: '#0ea5e9',
        emissive: '#0284c7',
        emissiveIntensity: 0.4,
        roughness: 0.18,
        clearcoat: 0.9,
      }),
    );
    this.thermalRing.rotation.x = Math.PI / 2;
    this.thermalRing.position.y = -0.56;
    this.root.add(this.thermalRing);

    // Build horizontal 3D helical DNA backbones (top & bottom strands)
    const count = 12;
    const span = 1.9;
    const radius = 0.16;
    const turns = 1.45;

    const topPts: THREE.Vector3[] = [];
    const botPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const x = (u - 0.5) * span;
      const a = u * Math.PI * 2 * turns;
      topPts.push(new THREE.Vector3(x, Math.sin(a) * radius, Math.cos(a) * radius));
      botPts.push(new THREE.Vector3(x, -Math.sin(a) * radius, -Math.cos(a) * radius));
    }

    const strandMatA = new THREE.MeshPhysicalMaterial({
      color: '#6366f1',
      roughness: 0.24,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    });
    const strandMatB = new THREE.MeshPhysicalMaterial({
      color: '#14b8a6',
      roughness: 0.24,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    });

    this.topBackbone = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 64, 0.032, 14, false),
      strandMatA,
    );
    this.botBackbone = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(botPts), 64, 0.032, 14, false),
      strandMatB,
    );
    this.topBackbone.castShadow = true;
    this.botBackbone.castShadow = true;

    this.topStrandGroup.position.y = 0.14;
    this.botStrandGroup.position.y = 0.14;
    this.topStrandGroup.add(this.topBackbone);
    this.botStrandGroup.add(this.botBackbone);
    this.root.add(this.topStrandGroup, this.botStrandGroup);

    // Base pairs + H-bond beads along the helix
    const hBondMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: '#94a3b8',
      emissiveIntensity: 0.2,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
    });

    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const x = (u - 0.5) * span;
      const a = u * Math.PI * 2 * turns;
      const yOff = Math.sin(a) * radius;
      const zOff = Math.cos(a) * radius;

      const cA = BASE_PALETTE[i % 4];
      const cB = BASE_PALETTE[(i + 2) % 4];
      const capGeo = new THREE.CapsuleGeometry(0.022, 0.085, 6, 12);

      const leftCap = new THREE.Mesh(
        capGeo,
        new THREE.MeshPhysicalMaterial({ color: cA, roughness: 0.28, clearcoat: 0.55 }),
      );
      const rightCap = new THREE.Mesh(
        capGeo,
        new THREE.MeshPhysicalMaterial({ color: cB, roughness: 0.28, clearcoat: 0.55 }),
      );
      leftCap.position.set(x, yOff * 0.58, zOff * 0.58);
      rightCap.position.set(x, -yOff * 0.58, -zOff * 0.58);

      const dir = new THREE.Vector3(0, yOff, zOff).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      leftCap.quaternion.copy(quat);
      rightCap.quaternion.copy(quat);
      leftCap.castShadow = true;
      rightCap.castShadow = true;

      this.topStrandGroup.add(leftCap);
      this.botStrandGroup.add(rightCap);

      const hBond = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), hBondMat);
      hBond.position.set(x, 0.14, 0);
      this.root.add(hBond);

      this.pairs.push({ leftCap, rightCap, hBond, baseY: yOff, xPos: x, zPos: zOff, angle: a });
    }

    // Sculpted Primer Clamps
    const makePrimer = (xPos: number, dirSign: number) => {
      const g = new THREE.Group();
      const bar = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.028, 0.34, 8, 16),
        new THREE.MeshPhysicalMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.2, roughness: 0.2, clearcoat: 0.75 }),
      );
      bar.rotation.z = Math.PI / 2;
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.042, 0.09, 16),
        new THREE.MeshPhysicalMaterial({ color: '#fbbf24', roughness: 0.2, clearcoat: 0.8 }),
      );
      tip.rotation.z = dirSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      tip.position.x = dirSign * 0.2;
      g.add(bar, tip);
      g.position.set(xPos, 0.14, 0);
      g.visible = false;
      return g;
    };

    this.primerFwd = makePrimer(-0.68, 1);
    this.primerRev = makePrimer(0.68, -1);
    this.root.add(this.primerFwd, this.primerRev);

    // Mis-bound nonspecific primers shown when annealing is set too cold (<45°C)
    const roguePositions: Array<[number, number, number, number]> = [
      [-0.18, 0.34, 0.14, 0.45],
      [0.24, -0.06, -0.14, -0.55],
      [0.04, 0.42, -0.1, -0.32],
    ];
    for (const [rx, ry, rz, rot] of roguePositions) {
      const rp = makePrimer(rx, 1);
      rp.visible = true;
      rp.position.set(rx, ry, rz);
      rp.rotation.z = rot;
      rp.scale.setScalar(0.75);
      this.roguePrimers.add(rp);
    }
    this.roguePrimers.visible = false;
    this.root.add(this.roguePrimers);

    // Sculpted Multi-Lobed Taq Polymerase Clamp
    const makeTaq = () => {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.18,
        roughness: 0.24,
        clearcoat: 0.75,
        transparent: true,
        opacity: 0.94,
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), bodyMat);
      core.scale.set(1.2, 0.95, 1.05);
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 18), bodyMat);
      lobe.position.set(0.07, 0.06, 0.04);
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.022, 12, 32),
        new THREE.MeshPhysicalMaterial({ color: '#fca5a5', roughness: 0.25, clearcoat: 0.6 }),
      );
      collar.rotation.y = Math.PI / 2;
      g.add(core, lobe, collar);
      g.visible = false;
      return g;
    };

    this.taqTop = makeTaq();
    this.taqBot = makeTaq();
    this.root.add(this.taqTop, this.taqBot);

    // Ambient dNTP / cellular motes
    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(36 * 3);
    for (let i = 0; i < 36; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 3.2;
      motePos[i * 3 + 1] = -0.3 + Math.random() * 1.4;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: '#38bdf8', size: 0.024, transparent: true, opacity: 0.45 }),
    );
    this.root.add(this.motes);

    this.root.add(this.copiesGroup);
    parent.add(this.root);
  }

  public setTemperature(c: number): void {
    this.tempTo = Math.max(25, Math.min(98, c));
  }

  public setPrimersBound(bound: boolean): void {
    this.setPrimerState(bound ? 'specific' : 'unbound');
  }

  public setPrimerState(state: PcrPrimerState): void {
    this.primerState = state;
    this.primersOn = state === 'specific' || state === 'nonspecific';
    this.primerFwd.visible = state !== 'unbound' || this.temp > 60;
    this.primerRev.visible = state !== 'unbound' || this.temp > 60;
    this.roguePrimers.visible = state === 'nonspecific';
  }

  public setEnzymeState(state: PcrEnzymeState): void {
    this.enzymeState = state;
    const tint = state === 'denatured' ? '#64748b' : state === 'stalled' ? '#f59e0b' : '#ef4444';
    for (const g of [this.taqTop, this.taqBot]) {
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial && obj.geometry instanceof THREE.SphereGeometry) {
          obj.material.color.set(tint);
          obj.material.emissive.set(state === 'denatured' ? '#334155' : tint);
          obj.material.emissiveIntensity = state === 'active' ? 0.28 : 0.08;
        }
      });
    }
  }

  public setExtension(progress: number): void {
    this.extTo = Math.max(0, Math.min(1, progress));
    const show = progress > 0.02;
    this.taqTop.visible = show;
    this.taqBot.visible = show;
  }

  public showCopies(count: number): void {
    this.copiesGroup.clear();
    const shown = Math.min(8, count);
    if (shown <= 1) {
      this.topStrandGroup.visible = true;
      this.botStrandGroup.visible = true;
      for (const p of this.pairs) p.hBond.visible = true;
      return;
    }

    this.topStrandGroup.visible = false;
    this.botStrandGroup.visible = false;
    for (const p of this.pairs) p.hBond.visible = false;
    this.primerFwd.visible = false;
    this.primerRev.visible = false;
    this.taqTop.visible = false;
    this.taqBot.visible = false;

    const cols = shown <= 2 ? 2 : 4;
    const rows = Math.ceil(shown / cols);
    for (let i = 0; i < shown; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = (col - (cols - 1) / 2) * 0.55;
      const y = ((rows - 1) / 2 - row) * 0.48 + 0.14;

      const mini = new THREE.Group();
      const sA = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.38, 6, 12),
        new THREE.MeshPhysicalMaterial({ color: '#6366f1', roughness: 0.24, clearcoat: 0.7 }),
      );
      sA.rotation.z = Math.PI / 2;
      sA.position.y = 0.055;
      const sB = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.38, 6, 12),
        new THREE.MeshPhysicalMaterial({ color: '#14b8a6', roughness: 0.24, clearcoat: 0.7 }),
      );
      sB.rotation.z = Math.PI / 2;
      sB.position.y = -0.055;
      mini.add(sA, sB);

      for (let b = -1; b <= 1; b++) {
        const rung = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.014, 0.08, 4, 8),
          new THREE.MeshStandardMaterial({ color: BASE_PALETTE[(i + b + 3) % 4], roughness: 0.3 }),
        );
        rung.position.x = b * 0.11;
        mini.add(rung);
      }

      mini.position.set(x, y, 0);
      this.copiesGroup.add(mini);
    }
  }

  public update(dt: number): void {
    this.clock += dt;
    this.temp += (this.tempTo - this.temp) * Math.min(1, dt * 5);
    this.ext += (this.extTo - this.ext) * Math.min(1, dt * 4);

    // Thermal ring color shifts cool cyan (25°C) -> amber (55°C) -> hot coral (95°C)
    const heatT = Math.max(0, Math.min(1, (this.temp - 30) / 65));
    const mat = this.thermalRing.material as THREE.MeshPhysicalMaterial;
    mat.color.setHSL(0.55 - heatT * 0.52, 0.85, 0.52);
    mat.emissive.setHSL(0.55 - heatT * 0.52, 0.9, 0.42);
    mat.emissiveIntensity = 0.28 + heatT * 0.55;

    // Strand separation increases smoothly above 82°C
    const targetSep = this.temp >= 82 ? Math.min(1, (this.temp - 82) / 13) : this.primersOn || this.ext > 0 ? 0.82 : 0;
    this.sep += (targetSep - this.sep) * Math.min(1, dt * 4.5);

    this.topStrandGroup.position.y = 0.14 + this.sep * 0.28;
    this.botStrandGroup.position.y = 0.14 - this.sep * 0.28;
    const jitter = heatT * 0.012 * Math.sin(this.clock * 14);
    this.topStrandGroup.position.z = jitter;
    this.botStrandGroup.position.z = -jitter;

    for (const p of this.pairs) {
      p.hBond.scale.setScalar(Math.max(0.001, 1 - this.sep));
      (p.hBond.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.9 * (1 - this.sep));
    }

    if (this.primerState === 'specific') {
      this.primerFwd.position.set(-0.68, 0.14 + this.sep * 0.28 - 0.11, 0);
      this.primerRev.position.set(0.68, 0.14 - this.sep * 0.28 + 0.11, 0);
      this.primerFwd.rotation.z = 0;
      this.primerRev.rotation.z = 0;
    } else if (this.primerState === 'nonspecific') {
      this.primerFwd.position.set(-0.52, 0.14 + this.sep * 0.28 - 0.12, 0.08);
      this.primerRev.position.set(0.5, 0.14 - this.sep * 0.28 + 0.12, -0.08);
      this.primerFwd.rotation.z = 0.24;
      this.primerRev.rotation.z = -0.22;
      this.roguePrimers.rotation.y = Math.sin(this.clock * 2.4) * 0.08;
    } else if (this.primerFwd.visible) {
      // Unbound: primers drift away from templates in hot solution
      const drift = 0.28 + Math.sin(this.clock * 3.5) * 0.06;
      this.primerFwd.position.set(-0.78, 0.14 + this.sep * 0.28 + drift, 0.22);
      this.primerRev.position.set(0.78, 0.14 - this.sep * 0.28 - drift, -0.22);
      this.primerFwd.rotation.z = Math.sin(this.clock * 2.2) * 0.35;
      this.primerRev.rotation.z = -Math.sin(this.clock * 2.2) * 0.35;
    }

    if (this.taqTop.visible) {
      const shake = this.enzymeState === 'denatured' ? Math.sin(this.clock * 28) * 0.035 : 0;
      const scale = this.enzymeState === 'denatured' ? 0.82 : 1.0;
      this.taqTop.scale.setScalar(scale);
      this.taqBot.scale.setScalar(scale);
      this.taqTop.position.set(-0.52 + this.ext * 1.15 + shake, 0.14 + this.sep * 0.28 - 0.06, 0.08);
      this.taqBot.position.set(0.52 - this.ext * 1.15 - shake, 0.14 - this.sep * 0.28 + 0.06, -0.08);
    }

    this.motes.rotation.y = this.clock * 0.05;
    this.copiesGroup.rotation.y = Math.sin(this.clock * 0.6) * 0.08;
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.2, -0.6, -0.8),
      new THREE.Vector3(1.2, 0.8, 0.8),
    ];
  }
}

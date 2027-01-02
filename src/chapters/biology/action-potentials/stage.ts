import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';
import type { HHSample } from '../../../sim/hodgkinHuxley';

export type NeuronViewMode = 'membrane' | 'axon';

/**
 * Interactive 3D Action Potential stage with two modes:
 * 1) Membrane mode: Phospholipid bilayer with Na+/K+ pump (teal), voltage-gated Na+ channel (amber),
 *    voltage-gated K+ channel (indigo), and animated ion flux synced to membrane voltage Vm.
 * 2) Axon mode: Myelinated axon cylinder vs unmyelinated axon showing saltatory conduction leaps.
 */
export class NeuronStage {
  public readonly root = new THREE.Group();
  private membraneGroup = new THREE.Group();
  private axonGroup = new THREE.Group();

  private naLeftDoor: THREE.Mesh;
  private naRightDoor: THREE.Mesh;
  private kLeftDoor: THREE.Mesh;
  private kRightDoor: THREE.Mesh;
  private naIons: THREE.Mesh[] = [];
  private kIons: THREE.Mesh[] = [];
  private pumpRing: THREE.Mesh;

  private fastPulse: THREE.Mesh;
  private slowPulse: THREE.Mesh;
  private myelinSheaths: THREE.Mesh[] = [];

  private mode: NeuronViewMode = 'membrane';
  private phase = 0; // 0 = rest (-70), 0.25 = threshold (-55), 0.45 = peak (+35), 0.72 = undershoot (-85), 1.0 = rest
  private phaseTo = 0;
  private myelinOn = true;
  private clock = 0;

  // Free play: channel openness comes from the model's gates, not the drawn phase.
  private gates: { na: number; k: number } | null = null;
  private modeBeforeFree: NeuronViewMode = 'membrane';
  private naTravel = 0;
  private kTravel = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'NeuronStage';
    this.root.add(ensureStudioEnvironment(scene, renderer));

    // ─── Mode 1: Lipid Bilayer + Channels ───────────────────────────
    const bilayerMat = new THREE.MeshPhysicalMaterial({
      color: '#2f6d93',
      roughness: 0.42,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.6,
      envMapIntensity: 0.5,
    });
    const slabLeft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.0), bilayerMat);
    slabLeft.position.set(-0.98, 0, 0);
    const slabMid1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 1.0), bilayerMat);
    slabMid1.position.set(-0.28, 0, 0);
    const slabMid2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 1.0), bilayerMat);
    slabMid2.position.set(0.46, 0, 0);
    const slabRight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.0), bilayerMat);
    slabRight.position.set(1.06, 0, 0);
    this.membraneGroup.add(slabLeft, slabMid1, slabMid2, slabRight);

    // Na+/K+ ATPase Pump (Teal collar on left at x = -0.58)
    this.pumpRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.34, 24, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#14b8a6',
        emissive: '#0d9488',
        emissiveIntensity: 0.22,
        roughness: 0.24,
        side: THREE.DoubleSide,
        clearcoat: 0.7,
      }),
    );
    this.pumpRing.position.set(-0.56, 0, 0);
    this.membraneGroup.add(this.pumpRing);

    // Voltage-gated Na+ channel (Amber gates at x = +0.08)
    const naMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.2,
      roughness: 0.22,
      clearcoat: 0.8,
    });
    this.naLeftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), naMat);
    this.naRightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), naMat);
    this.naLeftDoor.position.set(0.02, 0, 0);
    this.naRightDoor.position.set(0.14, 0, 0);
    this.membraneGroup.add(this.naLeftDoor, this.naRightDoor);

    // Voltage-gated K+ channel (Indigo gates at x = +0.74)
    const kMat = new THREE.MeshPhysicalMaterial({
      color: '#6366f1',
      emissive: '#4f46e5',
      emissiveIntensity: 0.2,
      roughness: 0.22,
      clearcoat: 0.8,
    });
    this.kLeftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), kMat);
    this.kRightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), kMat);
    this.kLeftDoor.position.set(0.68, 0, 0);
    this.kRightDoor.position.set(0.8, 0, 0);
    this.membraneGroup.add(this.kLeftDoor, this.kRightDoor);

    // Ion spheres (Na+ amber above outside, K+ indigo below inside)
    const naIonGeo = new THREE.SphereGeometry(0.048, 16, 16);
    const naIonMat = new THREE.MeshPhysicalMaterial({ color: '#fbbf24', emissive: '#d97706', emissiveIntensity: 0.75, roughness: 0.2, clearcoat: 0.8 });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(naIonGeo, naIonMat);
      m.position.set(-0.04 + (i % 3) * 0.11, 0.45 + Math.floor(i / 3) * 0.14, (i - 2.5) * 0.08);
      this.naIons.push(m);
      this.membraneGroup.add(m);
    }

    const kIonGeo = new THREE.SphereGeometry(0.048, 16, 16);
    const kIonMat = new THREE.MeshPhysicalMaterial({ color: '#818cf8', emissive: '#4f46e5', emissiveIntensity: 0.75, roughness: 0.2, clearcoat: 0.8 });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(kIonGeo, kIonMat);
      m.position.set(0.62 + (i % 3) * 0.11, -0.42 - Math.floor(i / 3) * 0.14, (i - 2.5) * 0.08);
      this.kIons.push(m);
      this.membraneGroup.add(m);
    }
    this.root.add(this.membraneGroup);

    // ─── Mode 2: Myelinated vs Unmyelinated Axon Race ───────────────
    const axonMat = new THREE.MeshPhysicalMaterial({ color: '#64748b', roughness: 0.36, clearcoat: 0.5 });
    const topAxon = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.5, 20), axonMat);
    topAxon.rotation.z = Math.PI / 2;
    topAxon.position.y = 0.28;
    const botAxon = topAxon.clone();
    botAxon.position.y = -0.28;
    this.axonGroup.add(topAxon, botAxon);

    const sheathMat = new THREE.MeshPhysicalMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.12,
      roughness: 0.28,
      clearcoat: 0.72,
    });
    for (const sx of [-0.75, 0, 0.75]) {
      const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.46, 24), sheathMat);
      sheath.rotation.z = Math.PI / 2;
      sheath.position.set(sx, 0.28, 0);
      this.myelinSheaths.push(sheath);
      this.axonGroup.add(sheath);
    }

    this.fastPulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#14b8a6' }),
    );
    this.fastPulse.position.set(-1.15, 0.28, 0.14);
    this.slowPulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    this.slowPulse.position.set(-1.15, -0.28, 0.14);
    this.axonGroup.add(this.fastPulse, this.slowPulse);
    this.axonGroup.visible = false;
    this.root.add(this.axonGroup);

    parent.add(this.root);
  }

  public setMode(mode: NeuronViewMode): void {
    this.mode = mode;
    this.membraneGroup.visible = mode === 'membrane';
    this.axonGroup.visible = mode === 'axon';
  }

  public setPhase(p: number): void {
    this.phaseTo = Math.max(0, Math.min(1, p));
  }

  public setMyelin(on: boolean): void {
    this.myelinOn = on;
    for (const s of this.myelinSheaths) s.visible = on;
  }

  public showGates({ m, h, n }: HHSample, naPct = 100, kPct = 100): void {
    if (!this.gates) {
      this.modeBeforeFree = this.mode;
      this.setMode('membrane');
    }
    // A channel that has been removed cannot open, whatever its gates would do.
    this.gates = {
      na: Math.min(1, ((m ** 3 * h) / 0.4) * (naPct / 100)),
      k: Math.min(1, (n ** 4 / 0.4) * (kPct / 100)),
    };
  }

  public exitFree(): void {
    if (!this.gates) return;
    this.gates = null;
    this.setMode(this.modeBeforeFree);
  }

  private setDoors(naOpen: number, kOpen: number): void {
    this.naLeftDoor.position.x = 0.02 - naOpen * 0.095;
    this.naRightDoor.position.x = 0.14 + naOpen * 0.095;
    this.kLeftDoor.position.x = 0.68 - kOpen * 0.095;
    this.kRightDoor.position.x = 0.8 + kOpen * 0.095;
  }

  /** `na` and `k` run 0..1 across the membrane: sodium inward, potassium outward. */
  private placeIons(na: number | ((i: number) => number), k: number | ((i: number) => number)): void {
    this.naIons.forEach((ion, i) => {
      const yRest = 0.42 + Math.floor(i / 3) * 0.14;
      const yIn = -0.35 - Math.floor(i / 3) * 0.14;
      ion.position.y = THREE.MathUtils.lerp(yRest, yIn, typeof na === 'function' ? na(i) : na) + Math.sin(this.clock * 3 + i) * 0.02;
    });
    this.kIons.forEach((ion, i) => {
      const yRest = -0.42 - Math.floor(i / 3) * 0.14;
      const yOut = 0.38 + Math.floor(i / 3) * 0.14;
      ion.position.y = THREE.MathUtils.lerp(yRest, yOut, typeof k === 'function' ? k(i) : k) + Math.sin(this.clock * 3 + i + 2) * 0.02;
    });
  }

  /** Smooth physiological action potential waveform (mV) from phase p in [0, 1] */
  public getVoltageMv(p = this.phase): number {
    if (p < 0.2) return -70 + (p / 0.2) * 15; // -70 -> -55 threshold
    if (p < 0.42) return -55 + ((p - 0.2) / 0.22) * 90; // -55 -> +35 peak
    if (p < 0.68) return 35 - ((p - 0.42) / 0.26) * 120; // +35 -> -85 hyperpolarization
    return -85 + ((p - 0.68) / 0.32) * 15; // -85 -> -70 recovery
  }

  public update(dt: number): void {
    this.clock += dt;
    this.phase += (this.phaseTo - this.phase) * Math.min(1, dt * 6);

    if (this.gates) {
      const { na, k } = this.gates;
      this.setDoors(na, k);
      // Ions only travel while their channel is open.
      if (na > 0.05) this.naTravel += dt * na;
      if (k > 0.05) this.kTravel += dt * k;
      this.placeIons((i) => (this.naTravel + i / 6) % 1, (i) => (this.kTravel + i / 6) % 1);
      this.pumpRing.rotation.y = this.clock * 0.6;
      return;
    }

    if (this.mode === 'membrane') {
      // Na+ channel opens rapidly around phase 0.2..0.48
      const naOpen = THREE.MathUtils.clamp(
        this.phase < 0.2 ? 0 : this.phase < 0.48 ? (this.phase - 0.2) / 0.14 : Math.max(0, 1 - (this.phase - 0.48) / 0.12),
        0,
        1,
      );
      // K+ channel opens during repolarization phase 0.42..0.85
      const kOpen = THREE.MathUtils.clamp(
        this.phase < 0.42 ? 0 : this.phase < 0.72 ? (this.phase - 0.42) / 0.14 : Math.max(0, 1 - (this.phase - 0.72) / 0.18),
        0,
        1,
      );
      this.setDoors(naOpen, kOpen);

      // Ions rush across their open channels
      this.placeIons(
        THREE.MathUtils.clamp((this.phase - 0.2) / 0.35, 0, 1),
        THREE.MathUtils.clamp((this.phase - 0.45) / 0.35, 0, 1),
      );

      this.pumpRing.rotation.y = this.clock * 0.6;
    } else {
      // Saltatory conduction race!
      const slowU = (this.clock * 0.18) % 1;
      const fastSpeed = this.myelinOn ? 0.62 : 0.18;
      const fastRaw = (this.clock * fastSpeed) % 1;
      // Snap fast pulse node-to-node when myelinated
      const fastU = this.myelinOn
        ? Math.round(fastRaw * 4) / 4
        : fastRaw;
      this.fastPulse.position.x = -1.18 + fastU * 2.36;
      this.slowPulse.position.x = -1.18 + slowU * 2.36;
      this.fastPulse.scale.setScalar(1 + Math.sin(this.clock * 10) * 0.14);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.72, -0.65),
      new THREE.Vector3(1.35, 0.72, 0.65),
    ];
  }
}

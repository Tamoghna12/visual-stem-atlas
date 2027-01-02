import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type EmMode = 'flux' | 'coil' | 'wave';

/**
 * Interactive 3D Electromagnetic Induction & Fields stage:
 * - Flux mode: Uniform cyan B-field rods threading a tiltable golden wire loop (Φ_B = B·A·cos θ)
 * - Coil mode: Sculpted copper solenoid coil + sliding red-N/blue-S bar magnet + glowing induced current ring
 * - EM Wave mode: Orthogonal Electric E (indigo vertical) & Magnetic B (coral horizontal) self-propagating waves
 */
export class EmStage {
  public readonly root = new THREE.Group();
  private fluxGroup = new THREE.Group();
  private coilGroup = new THREE.Group();
  private waveGroup = new THREE.Group();

  private fluxLoop: THREE.Mesh;
  private magnetGroup = new THREE.Group();
  private coilWire: THREE.Mesh;
  private inducedGlow: THREE.Mesh;

  private eBars: THREE.Mesh[] = [];
  private bBars: THREE.Mesh[] = [];

  private mode: EmMode = 'flux';
  private tiltDeg = 0;
  private magnetX = -0.75;
  private magnetXTo = -0.75;
  private lastMagnetX = -0.75;
  private emfStrength = 0;
  private waveSpeed = 1.0;
  private wavePhase = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'EmStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef3f9' }));

    // ─── Mode 1: Tilted Wire Loop in Uniform B-Field ────────────────
    const fieldMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 });
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.9, 8), fieldMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, iy * 0.32 + 0.06, ix * 0.32);
        this.fluxGroup.add(rod);
      }
    }
    this.fluxLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.042, 16, 48),
      new THREE.MeshPhysicalMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.25, roughness: 0.2, metalness: 0.6 }),
    );
    this.fluxLoop.rotation.y = Math.PI / 2;
    this.fluxLoop.position.y = 0.06;
    this.fluxGroup.add(this.fluxLoop);
    this.root.add(this.fluxGroup);

    // ─── Mode 2: Copper Solenoid Coil + Bar Magnet ──────────────────
    const coilPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const a = u * Math.PI * 2 * 6;
      coilPts.push(new THREE.Vector3((u - 0.5) * 1.1, Math.sin(a) * 0.42 + 0.06, Math.cos(a) * 0.42));
    }
    this.coilWire = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 140, 0.032, 10, false),
      new THREE.MeshPhysicalMaterial({
        color: '#d97706',
        emissive: '#f59e0b',
        emissiveIntensity: 0.12,
        roughness: 0.24,
        metalness: 0.72,
      }),
    );
    this.inducedGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.025, 12, 48),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.1 }),
    );
    this.inducedGlow.rotation.y = Math.PI / 2;
    this.inducedGlow.position.y = 0.06;

    const north = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.22),
      new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.26, clearcoat: 0.7 }),
    );
    north.position.x = 0.21;
    const south = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.22),
      new THREE.MeshPhysicalMaterial({ color: '#3b82f6', roughness: 0.26, clearcoat: 0.7 }),
    );
    south.position.x = -0.21;
    this.magnetGroup.add(north, south);
    this.magnetGroup.position.set(-0.75, 0.06, 0);

    this.coilGroup.add(this.coilWire, this.inducedGlow, this.magnetGroup);
    this.coilGroup.visible = false;
    this.root.add(this.coilGroup);

    // ─── Mode 3: Orthogonal E & B Light Wave ────────────────────────
    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 2.5, 8),
      new THREE.MeshStandardMaterial({ color: '#94a3b8' }),
    );
    axis.rotation.z = Math.PI / 2;
    axis.position.y = 0.06;
    this.waveGroup.add(axis);

    const eMat = new THREE.MeshPhysicalMaterial({ color: '#6366f1', emissive: '#4f46e5', emissiveIntensity: 0.35, roughness: 0.2 });
    const bMat = new THREE.MeshPhysicalMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.35, roughness: 0.2 });
    const barGeo = new THREE.BoxGeometry(0.032, 1, 0.032);
    for (let i = 0; i < 28; i++) {
      const x = -1.15 + (i / 27) * 2.3;
      const eb = new THREE.Mesh(barGeo, eMat);
      eb.position.set(x, 0.06, 0);
      const bb = new THREE.Mesh(barGeo, bMat);
      bb.rotation.x = Math.PI / 2;
      bb.position.set(x, 0.06, 0);
      this.eBars.push(eb);
      this.bBars.push(bb);
      this.waveGroup.add(eb, bb);
    }
    this.waveGroup.visible = false;
    this.root.add(this.waveGroup);

    parent.add(this.root);
  }

  public setMode(mode: EmMode): void {
    this.mode = mode;
    this.fluxGroup.visible = mode === 'flux';
    this.coilGroup.visible = mode === 'coil';
    this.waveGroup.visible = mode === 'wave';
  }

  public setTiltDeg(deg: number): void {
    this.tiltDeg = Math.max(0, Math.min(90, deg));
  }

  public setMagnetX(x: number): void {
    this.magnetXTo = Math.max(-1.05, Math.min(1.05, x));
  }

  public getEmf(): number {
    return this.emfStrength;
  }

  public getFluxFraction(): number {
    return Math.cos(THREE.MathUtils.degToRad(this.tiltDeg));
  }

  public setWaveSpeed(s: number): void {
    this.waveSpeed = Math.max(0.2, Math.min(2.5, s));
  }

  /** How far B lags E, in degrees. */
  public setWavePhase(deg: number): void {
    this.wavePhase = THREE.MathUtils.degToRad(deg);
  }

  public update(dt: number): void {
    this.clock += dt;

    if (this.mode === 'flux') {
      this.fluxLoop.rotation.y = Math.PI / 2 + THREE.MathUtils.degToRad(this.tiltDeg);
    } else if (this.mode === 'coil') {
      this.lastMagnetX = this.magnetX;
      this.magnetX += (this.magnetXTo - this.magnetX) * Math.min(1, dt * 7);
      const speed = Math.abs(this.magnetX - this.lastMagnetX) / Math.max(0.001, dt);
      const inside = Math.exp(-this.magnetX * this.magnetX * 2.2);
      const rawEmf = Math.min(1, speed * 0.45 * inside);
      this.emfStrength += (rawEmf - this.emfStrength) * Math.min(1, dt * 8);

      this.magnetGroup.position.x = this.magnetX;
      (this.coilWire.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.12 + this.emfStrength * 1.1;
      (this.inducedGlow.material as THREE.MeshBasicMaterial).opacity = 0.08 + this.emfStrength * 0.85;
      this.inducedGlow.scale.setScalar(1 + this.emfStrength * 0.18);
    } else {
      for (let i = 0; i < this.eBars.length; i++) {
        const u = i / (this.eBars.length - 1);
        const angle = u * Math.PI * 4 - this.clock * 4.2 * this.waveSpeed;
        const val = Math.sin(angle);
        const bVal = Math.sin(angle - this.wavePhase);
        const amp = Math.max(0.02, Math.abs(val) * 0.56);
        const bAmp = Math.max(0.02, Math.abs(bVal) * 0.56);
        this.eBars[i].scale.y = amp;
        this.eBars[i].position.y = 0.06 + (val * 0.56) / 2;
        this.bBars[i].scale.y = bAmp;
        this.bBars[i].position.z = (bVal * 0.56) / 2;
      }
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.65, -0.75),
      new THREE.Vector3(1.35, 0.72, 0.75),
    ];
  }
}

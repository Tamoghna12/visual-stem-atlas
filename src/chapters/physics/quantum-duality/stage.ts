import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type QuantumMode = 'double-slit' | 'wavepacket' | 'tunneling';

/**
 * Interactive 3D Quantum Wave-Particle Duality stage featuring:
 * - Double-slit barrier with two glowing apertures, propagating wavefronts, detector screen & accumulating Born-rule hits
 * - Toggleable which-path detector beacon that switches |ψ1 + ψ2|² interference to |ψ1|² + |ψ2|² particle bands
 * - Wavepacket & Heisenberg localization wave + translucent potential barrier for Quantum Tunneling
 */
export class QuantumStage {
  public readonly root = new THREE.Group();
  private slitGroup = new THREE.Group();
  private packetGroup = new THREE.Group();
  private tunnelGroup = new THREE.Group();

  private wave1Pts: THREE.Vector3[] = [];
  private wave2Pts: THREE.Vector3[] = [];
  private detectorBeacon: THREE.Mesh;
  private screenHits: THREE.InstancedMesh;
  private screenCurve: THREE.Line;
  private wave1Mesh: THREE.Mesh;
  private wave2Mesh: THREE.Mesh;
  private packetLine: THREE.Line;
  private packetCore: THREE.Mesh;
  private barrierMesh: THREE.Mesh;
  private tunnelWaveLine: THREE.Line;
  private tunnelGhostParticle: THREE.Mesh;
  private hitDummy = new THREE.Object3D();

  private mode: QuantumMode = 'double-slit';
  private detectorOn = false;
  private accumulation = 0;
  private accumulationTo = 0;
  private sigmaX = 0.45;
  private barrierWidth = 0.45;
  private clock = 0;
  private seedPositions: Array<{ y: number; z: number; pathBand: number; fringeRank: number }> = [];

  private readonly maxHits = 240;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'QuantumStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef3f9' }));

    // Optical bench base rail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.04, 1.3),
      new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.12 }),
    );
    rail.position.y = -0.58;
    rail.receiveShadow = true;
    this.root.add(rail);

    // ─── Mode 1: Double-Slit Apparatus ──────────────────────────────
    const wallMat = new THREE.MeshPhysicalMaterial({
      color: '#334155',
      roughness: 0.36,
      metalness: 0.35,
      clearcoat: 0.4,
    });
    const makeSlitBlock = (w: number, h: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, w), wallMat);
      m.position.set(-0.52, 0.02, z);
      m.castShadow = true;
      return m;
    };
    // Wall with two openings around z = -0.24 and z = +0.24
    this.slitGroup.add(
      makeSlitBlock(0.32, 0.92, -0.54),
      makeSlitBlock(0.34, 0.92, 0),
      makeSlitBlock(0.32, 0.92, 0.54),
    );

    // Glowing source emitter
    const emitter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.22, 24),
      new THREE.MeshPhysicalMaterial({ color: '#6366f1', emissive: '#4f46e5', emissiveIntensity: 0.4, roughness: 0.22, clearcoat: 0.7 }),
    );
    emitter.rotation.z = Math.PI / 2;
    emitter.position.set(-1.18, 0.02, 0);
    this.slitGroup.add(emitter);

    // Which-path detector beacon above slit A
    this.detectorBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 20, 20),
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.2,
        roughness: 0.2,
        clearcoat: 0.85,
      }),
    );
    this.detectorBeacon.position.set(-0.48, 0.55, 0.24);
    this.detectorBeacon.visible = false;
    this.slitGroup.add(this.detectorBeacon);

    // Detector screen slab at x = +1.05
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.92, 1.38),
      new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.3, clearcoat: 0.65 }),
    );
    screen.position.set(1.05, 0.02, 0);
    screen.receiveShadow = true;
    this.slitGroup.add(screen);

    // Propagating probability wave arcs from both slits
    for (let i = 0; i <= 24; i++) {
      this.wave1Pts.push(new THREE.Vector3(-0.5 + i * 0.06, 0.02, 0.24));
      this.wave2Pts.push(new THREE.Vector3(-0.5 + i * 0.06, 0.02, -0.24));
    }
    const waveMatA = new THREE.MeshPhysicalMaterial({
      color: '#6366f1',
      emissive: '#6366f1',
      emissiveIntensity: 0.3,
      roughness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    const waveMatB = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.3,
      roughness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    this.wave1Mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.wave1Pts), 32, 0.018, 8, false), waveMatA);
    this.wave2Mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.wave2Pts), 32, 0.018, 8, false), waveMatB);
    this.slitGroup.add(this.wave1Mesh, this.wave2Mesh);

    // Born-rule screen intensity curve overlay
    const curveGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 65 }, (_, i) => new THREE.Vector3(1.01, -0.35, -0.62 + (i / 64) * 1.24)),
    );
    this.screenCurve = new THREE.Line(
      curveGeo,
      new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 2 }),
    );
    this.slitGroup.add(this.screenCurve);

    // Instanced electron/photon hits on detector screen
    this.screenHits = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      this.maxHits,
    );
    this.slitGroup.add(this.screenHits);

    // Precompute deterministic Born-rule samples so slider smoothly adds/removes hits
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < this.maxHits; i++) {
      // Rejection sample for interference fringes
      let zInt = 0;
      for (let attempt = 0; attempt < 20; attempt++) {
        const z = (rand() - 0.5) * 1.22;
        const env = Math.exp(-(z * z) / 0.24);
        const fringes = Math.pow(Math.cos(z * 14.5), 2);
        if (rand() < env * fringes) {
          zInt = z;
          break;
        }
      }
      // Two-band classical particle sample
      const sign = rand() < 0.5 ? -1 : 1;
      const zBand = sign * 0.24 + (rand() + rand() - 1) * 0.14;
      const y = -0.34 + rand() * 0.72;
      this.seedPositions.push({ y, z: zInt, pathBand: THREE.MathUtils.clamp(zBand, -0.6, 0.6), fringeRank: i / this.maxHits });
    }
    this.root.add(this.slitGroup);

    // ─── Mode 2: Heisenberg Wavepacket ──────────────────────────────
    const pktGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 120 }, (_, i) => new THREE.Vector3(-1.2 + (i / 119) * 2.4, 0.05, 0)),
    );
    this.packetLine = new THREE.Line(
      pktGeo,
      new THREE.LineBasicMaterial({ color: '#6366f1' }),
    );
    this.packetCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 22, 22),
      new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.7 }),
    );
    this.packetCore.position.y = 0.05;
    this.packetGroup.add(this.packetLine, this.packetCore);
    this.packetGroup.visible = false;
    this.root.add(this.packetGroup);

    // ─── Mode 3: Quantum Tunneling Barrier ──────────────────────────
    this.barrierMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.85, 0.65),
      new THREE.MeshPhysicalMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.18,
        roughness: 0.2,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        clearcoat: 0.75,
      }),
    );
    this.barrierMesh.position.set(0, -0.1, 0);
    const tGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 128 }, (_, i) => new THREE.Vector3(-1.25 + (i / 127) * 2.5, 0.05, 0)),
    );
    this.tunnelWaveLine = new THREE.Line(
      tGeo,
      new THREE.LineBasicMaterial({ color: '#14b8a6' }),
    );
    this.tunnelGhostParticle = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 20, 20),
      new THREE.MeshPhysicalMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.6, roughness: 0.18 }),
    );
    this.tunnelGroup.add(this.barrierMesh, this.tunnelWaveLine, this.tunnelGhostParticle);
    this.tunnelGroup.visible = false;
    this.root.add(this.tunnelGroup);

    parent.add(this.root);
    this.refreshHits();
  }

  public setMode(mode: QuantumMode): void {
    this.mode = mode;
    this.slitGroup.visible = mode === 'double-slit';
    this.packetGroup.visible = mode === 'wavepacket';
    this.tunnelGroup.visible = mode === 'tunneling';
  }

  public setDetector(on: boolean): void {
    this.detectorOn = on;
    this.detectorBeacon.visible = on;
    (this.detectorBeacon.material as THREE.MeshPhysicalMaterial).emissiveIntensity = on ? 1.1 : 0.15;
    (this.wave1Mesh.material as THREE.MeshPhysicalMaterial).opacity = on ? 0.22 : 0.72;
    (this.wave2Mesh.material as THREE.MeshPhysicalMaterial).opacity = on ? 0.22 : 0.72;
    this.refreshHits();
  }

  public setAccumulation(frac: number): void {
    this.accumulationTo = Math.max(0, Math.min(1, frac));
  }

  public setSigmaX(sigma: number): void {
    this.sigmaX = Math.max(0.14, Math.min(0.85, sigma));
  }

  public setBarrierWidth(w: number): void {
    this.barrierWidth = Math.max(0.18, Math.min(0.95, w));
    this.barrierMesh.scale.x = this.barrierWidth / 0.45;
  }

  public getTunnelTransmission(): number {
    // Simplified exponential barrier attenuation exp(-2*kappa*L)
    return Math.exp(-3.1 * this.barrierWidth);
  }

  private refreshHits(): void {
    const visibleCount = Math.floor(this.accumulation * this.maxHits);
    for (let i = 0; i < this.maxHits; i++) {
      if (i < visibleCount) {
        const s = this.seedPositions[i];
        const z = this.detectorOn ? s.pathBand : s.z;
        this.hitDummy.position.set(1.015, s.y, z);
        this.hitDummy.scale.setScalar(1);
      } else {
        this.hitDummy.position.set(1.015, -5, 0);
        this.hitDummy.scale.setScalar(0.001);
      }
      this.hitDummy.updateMatrix();
      this.screenHits.setMatrixAt(i, this.hitDummy.matrix);
    }
    this.screenHits.instanceMatrix.needsUpdate = true;

    // Update theoretical Born-rule profile curve
    const pos = this.screenCurve.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const z = -0.62 + (i / (pos.count - 1)) * 1.24;
      const intensity = this.detectorOn
        ? 0.55 * (Math.exp(-Math.pow((z - 0.24) / 0.16, 2)) + Math.exp(-Math.pow((z + 0.24) / 0.16, 2)))
        : Math.exp(-(z * z) / 0.24) * Math.pow(Math.cos(z * 14.5), 2);
      pos.setY(i, -0.38 + intensity * 0.72);
    }
    pos.needsUpdate = true;
  }

  public update(dt: number): void {
    this.clock += dt;

    if (Math.abs(this.accumulationTo - this.accumulation) > 0.001) {
      this.accumulation += (this.accumulationTo - this.accumulation) * Math.min(1, dt * 6);
      this.refreshHits();
    }

    if (this.mode === 'double-slit') {
      const p1 = this.wave1Pts;
      const p2 = this.wave2Pts;
      for (let i = 0; i < p1.length; i++) {
        const u = i / (p1.length - 1);
        const x = -0.5 + u * 1.5;
        const amp = 0.06 + u * 0.12;
        p1[i].set(x, 0.02 + Math.sin(u * 14 - this.clock * 4.5) * amp, 0.24 * (1 - u * 0.4));
        p2[i].set(x, 0.02 + Math.sin(u * 14 - this.clock * 4.5) * amp, -0.24 * (1 - u * 0.4));
      }
      this.wave1Mesh.geometry.dispose();
      this.wave2Mesh.geometry.dispose();
      this.wave1Mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p1), 28, 0.015, 6, false);
      this.wave2Mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p2), 28, 0.015, 6, false);
      if (this.detectorBeacon.visible) {
        this.detectorBeacon.scale.setScalar(1 + Math.sin(this.clock * 7) * 0.15);
      }
    } else if (this.mode === 'wavepacket') {
      const pos = this.packetLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const k = 3.2 / this.sigmaX; // Heisenberg: smaller sigmaX -> higher k spread!
      const center = Math.sin(this.clock * 1.1) * 0.35;
      for (let i = 0; i < pos.count; i++) {
        const x = -1.2 + (i / (pos.count - 1)) * 2.4;
        const dx = x - center;
        const env = Math.exp(-(dx * dx) / (2 * this.sigmaX * this.sigmaX));
        const carrier = Math.cos(k * dx - this.clock * 5.0);
        pos.setY(i, 0.05 + env * carrier * 0.42);
      }
      pos.needsUpdate = true;
      this.packetCore.position.x = center;
      this.packetCore.scale.set(this.sigmaX * 1.4, 0.85, 0.85);
    } else if (this.mode === 'tunneling') {
      const pos = this.tunnelWaveLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const halfB = this.barrierWidth / 2;
      const transAmp = Math.sqrt(this.getTunnelTransmission());
      for (let i = 0; i < pos.count; i++) {
        const x = -1.25 + (i / (pos.count - 1)) * 2.5;
        let y = 0;
        if (x < -halfB) {
          y = 0.36 * Math.sin(9 * x - this.clock * 5.2);
        } else if (x <= halfB) {
          const depth = (x + halfB) / this.barrierWidth;
          y = 0.36 * Math.exp(-depth * 3.1 * this.barrierWidth * 0.5) * Math.sin(-halfB * 9 - this.clock * 2.5);
        } else {
          y = 0.36 * transAmp * Math.sin(9 * x - this.clock * 5.2);
        }
        pos.setY(i, 0.05 + y);
      }
      pos.needsUpdate = true;
      const u = (this.clock * 0.5) % 1;
      const px = -1.2 + u * 2.4;
      this.tunnelGhostParticle.position.set(px, 0.05, 0);
      const opacity = px > halfB ? Math.max(0.18, transAmp) : 0.92;
      (this.tunnelGhostParticle.material as THREE.MeshPhysicalMaterial).transparent = true;
      (this.tunnelGhostParticle.material as THREE.MeshPhysicalMaterial).opacity = opacity;
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.6, -0.8),
      new THREE.Vector3(1.25, 0.72, 0.8),
    ];
  }
}

import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type PhysicsMode = 'transverse' | 'longitudinal' | 'superposition' | 'refraction';

export class WavesStage {
  public readonly root = new THREE.Group();
  private waveGroup = new THREE.Group();
  private opticsGroup = new THREE.Group();
  private beads: THREE.Mesh[] = [];
  private stems: THREE.Mesh[] = [];
  private waveLine: THREE.Line;
  private refLine1: THREE.Line;
  private refLine2: THREE.Line;
  private incidentRay: THREE.Mesh;
  private refractedRay: THREE.Mesh;

  public amplitude = 0.28;
  public frequency = 1.6;
  public phase = 0;
  public indexN2 = 1.5;

  private mode: PhysicsMode = 'transverse';
  private clock = 0;
  private readonly count = 32;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'WavesStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#f2f3f9' }));

    // Equilibrium axis rail
    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 2.55, 8),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 }),
    );
    axis.rotation.z = Math.PI / 2;
    axis.position.y = 0.14;
    this.waveGroup.add(axis);

    const beadMat = new THREE.MeshPhysicalMaterial({ color: '#6366f1', roughness: 0.18, clearcoat: 0.85 });
    const markerMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.25,
      roughness: 0.16,
      clearcoat: 0.9,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#a5b4fc', roughness: 0.4, transparent: true, opacity: 0.65 });

    for (let i = 0; i < this.count; i++) {
      const isMarker = i === Math.floor(this.count * 0.42);
      const b = new THREE.Mesh(new THREE.SphereGeometry(isMarker ? 0.062 : 0.044, 20, 20), isMarker ? markerMat : beadMat);
      b.castShadow = true;
      this.beads.push(b);
      this.waveGroup.add(b);

      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), stemMat);
      this.stems.push(s);
      this.waveGroup.add(s);
    }

    // Continuous smooth wave curve + 2 superposition reference curves
    const mkLine = (color: string, opacity: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: this.count }, () => new THREE.Vector3()),
      );
      return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    };
    this.waveLine = mkLine('#4f46e5', 0.85);
    this.refLine1 = mkLine('#0ea5e9', 0.42);
    this.refLine2 = mkLine('#f59e0b', 0.42);
    this.waveGroup.add(this.waveLine, this.refLine1, this.refLine2);
    this.root.add(this.waveGroup);

    // Sculpted Optical Glass Slab & Laser Rays
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.72, 0.76),
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.08,
        clearcoat: 1,
        transparent: true,
        opacity: 0.46,
      }),
    );
    slab.position.y = -0.34;

    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.3, 0.72, 0.76)),
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.65 }),
    );
    rim.position.y = -0.34;
    this.opticsGroup.add(slab, rim);

    const normal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: '#64748b', transparent: true, opacity: 0.55 }),
    );
    normal.position.y = 0.04;
    this.opticsGroup.add(normal);

    const rayMat = new THREE.MeshPhysicalMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.55,
      roughness: 0.18,
    });
    this.incidentRay = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 14), rayMat);
    this.refractedRay = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 14), rayMat);
    this.opticsGroup.add(this.incidentRay, this.refractedRay);
    this.opticsGroup.visible = false;
    this.root.add(this.opticsGroup);

    parent.add(this.root);
  }

  public setMode(mode: PhysicsMode): void {
    this.mode = mode;
    const isOptics = mode === 'refraction';
    this.waveGroup.visible = !isOptics;
    this.opticsGroup.visible = isOptics;
    this.refLine1.visible = mode === 'superposition';
    this.refLine2.visible = mode === 'superposition';
  }

  public update(dt: number): void {
    this.clock += dt;

    if (this.mode === 'refraction') {
      const th1 = 0.68; // ~39° incidence
      const sin2 = Math.min(0.95, Math.sin(th1) / Math.max(1, this.indexN2));
      const th2 = Math.asin(sin2);

      this.incidentRay.position.set(-Math.sin(th1) * 0.45, Math.cos(th1) * 0.45 + 0.02, 0);
      this.incidentRay.rotation.z = th1;

      this.refractedRay.position.set(Math.sin(th2) * 0.4, -Math.cos(th2) * 0.4 + 0.02, 0);
      this.refractedRay.rotation.z = th2;
      return;
    }

    const span = 2.4;
    const mainPts: THREE.Vector3[] = [];
    const r1Pts: THREE.Vector3[] = [];
    const r2Pts: THREE.Vector3[] = [];

    for (let i = 0; i < this.count; i++) {
      const u = i / (this.count - 1);
      const baseX = (u - 0.5) * span;
      const k = 3.2 * this.frequency;
      const arg = baseX * k - this.clock * 3.0 * this.frequency;
      const b = this.beads[i];
      const stem = this.stems[i];

      if (this.mode === 'longitudinal') {
        const dx = this.amplitude * 0.28 * Math.sin(arg);
        b.position.set(baseX + dx, 0.14, 0);
        stem.visible = false;
        mainPts.push(b.position.clone());
      } else if (this.mode === 'superposition') {
        const y1 = 0.2 * Math.sin(arg);
        const y2 = 0.2 * Math.sin(arg + this.phase);
        const y = y1 + y2;
        b.position.set(baseX, 0.14 + y, 0);
        stem.visible = true;
        stem.position.set(baseX, 0.14 + y * 0.5, 0);
        stem.scale.set(1, Math.max(0.001, Math.abs(y)), 1);
        mainPts.push(b.position.clone());
        r1Pts.push(new THREE.Vector3(baseX, 0.14 + y1, -0.06));
        r2Pts.push(new THREE.Vector3(baseX, 0.14 + y2, -0.12));
      } else {
        const y = this.amplitude * Math.sin(arg);
        b.position.set(baseX, 0.14 + y, 0);
        stem.visible = true;
        stem.position.set(baseX, 0.14 + y * 0.5, 0);
        stem.scale.set(1, Math.max(0.001, Math.abs(y)), 1);
        mainPts.push(b.position.clone());
      }
    }

    this.waveLine.visible = this.mode !== 'longitudinal';
    if (this.waveLine.visible) this.waveLine.geometry.setFromPoints(mainPts);
    if (this.mode === 'superposition') {
      this.refLine1.geometry.setFromPoints(r1Pts);
      this.refLine2.geometry.setFromPoints(r2Pts);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.3, -0.65, -0.45),
      new THREE.Vector3(1.3, 0.65, 0.45),
    ];
  }
}

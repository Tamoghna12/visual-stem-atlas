import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type FourierMode = 'winding' | 'harmonics' | 'filter';

/**
 * Interactive 3D Fourier Transforms stage:
 * - Winding mode: Polar wrapping of a 2 Hz cosine signal around the unit circle + glowing amber center-of-mass bead
 * - Harmonics mode: Layered odd sine waves (1, 3, 5, 7, 9) stacking into a crisp red square wave
 * - Filter mode: 3D frequency equalizer bars where a low-pass cutoff plane drops high-frequency noise bars
 */
export class FourierStage {
  public readonly root = new THREE.Group();
  private windingGroup = new THREE.Group();
  private harmonicsGroup = new THREE.Group();
  private filterGroup = new THREE.Group();

  private woundLine: THREE.Line;
  private comDot: THREE.Mesh;
  private harmLines: THREE.Line[] = [];
  private sumLine: THREE.Line;
  private eqBars: THREE.Mesh[] = [];
  private cutoffWall: THREE.Mesh;

  private mode: FourierMode = 'winding';
  private windFreq = 1.1;
  private windFreqTo = 1.1;
  private numHarmonics = 1;
  private cutoffFrac = 1.0;
  private clock = 0;

  private readonly eqHeights = [0.78, 0.92, 0.45, 0.25, 0.14, 0.1, 0.08, 0.22, 0.28, 0.24, 0.26, 0.2];

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'FourierStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#f5f7fa' }));

    // ─── Mode 1: Polar Winding Machine ──────────────────────────────
    const refRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return new THREE.Vector3(Math.cos(a) * 0.72, Math.sin(a) * 0.72 + 0.06, 0);
        }),
      ),
      new THREE.LineBasicMaterial({ color: '#cbd5e1' }),
    );
    const woundPts = Array.from({ length: 180 }, () => new THREE.Vector3());
    this.woundLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(woundPts),
      new THREE.LineBasicMaterial({ color: '#6366f1' }),
    );
    this.comDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 20, 20),
      new THREE.MeshPhysicalMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.55, roughness: 0.18 }),
    );
    this.windingGroup.add(refRing, this.woundLine, this.comDot);
    this.root.add(this.windingGroup);

    // ─── Mode 2: Square Wave Odd Harmonics ───────────────────────────
    const hColors = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#8b5cf6'];
    for (let h = 0; h < 5; h++) {
      const pts = Array.from({ length: 100 }, (_, i) => new THREE.Vector3(-1.2 + (i / 99) * 2.4, 0, -0.25 - h * 0.16));
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: hColors[h], transparent: true, opacity: 0.7 }),
      );
      this.harmLines.push(line);
      this.harmonicsGroup.add(line);
    }
    const sumPts = Array.from({ length: 120 }, (_, i) => new THREE.Vector3(-1.2 + (i / 119) * 2.4, 0.06, 0.18));
    this.sumLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(sumPts),
      new THREE.LineBasicMaterial({ color: '#ef4444' }),
    );
    this.harmonicsGroup.add(this.sumLine);
    this.harmonicsGroup.visible = false;
    this.root.add(this.harmonicsGroup);

    // ─── Mode 3: Frequency Spectrum & Low-Pass Cutoff ───────────────
    const barGeo = new THREE.BoxGeometry(0.11, 1, 0.18);
    for (let i = 0; i < this.eqHeights.length; i++) {
      const isNoise = i >= 7;
      const bar = new THREE.Mesh(
        barGeo,
        new THREE.MeshPhysicalMaterial({
          color: isNoise ? '#ef4444' : '#14b8a6',
          emissive: isNoise ? '#dc2626' : '#0d9488',
          emissiveIntensity: 0.25,
          roughness: 0.22,
        }),
      );
      bar.position.set(-1.1 + i * 0.2, -0.4, 0);
      this.eqBars.push(bar);
      this.filterGroup.add(bar);
    }
    this.cutoffWall = new THREE.Mesh(
      new THREE.PlaneGeometry(0.025, 1.2),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
    );
    this.cutoffWall.rotation.y = Math.PI / 2;
    this.cutoffWall.position.set(1.15, 0.05, 0);
    this.filterGroup.add(this.cutoffWall);
    this.filterGroup.visible = false;
    this.root.add(this.filterGroup);

    parent.add(this.root);
    this.refreshWinding();
  }

  public setMode(mode: FourierMode): void {
    this.mode = mode;
    this.windingGroup.visible = mode === 'winding';
    this.harmonicsGroup.visible = mode === 'harmonics';
    this.filterGroup.visible = mode === 'filter';
  }

  public setWindFreq(hz: number): void {
    this.windFreqTo = Math.max(0.4, Math.min(4.0, hz));
  }

  public getComMagnitude(): number {
    return this.comDot.position.distanceTo(new THREE.Vector3(0, 0.06, 0));
  }

  public setHarmonics(count: number): void {
    this.numHarmonics = Math.max(1, Math.min(5, Math.round(count)));
  }

  public setCutoff(frac: number): void {
    this.cutoffFrac = Math.max(0.15, Math.min(1.0, frac));
  }

  private refreshWinding(): void {
    const pos = this.woundLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    let sumX = 0;
    let sumY = 0;
    const T = 3.0; // seconds window
    for (let i = 0; i < pos.count; i++) {
      const t = (i / (pos.count - 1)) * T;
      // Target pure tone = 2.0 Hz
      const g = 0.42 * (1 + 0.85 * Math.cos(2 * Math.PI * 2.0 * t));
      const ang = -2 * Math.PI * this.windFreq * t;
      const x = Math.cos(ang) * g;
      const y = Math.sin(ang) * g;
      pos.setXYZ(i, x, y + 0.06, 0);
      sumX += x;
      sumY += y;
    }
    pos.needsUpdate = true;
    const cx = sumX / pos.count;
    const cy = sumY / pos.count;
    this.comDot.position.set(cx, cy + 0.06, 0.04);
    const mag = Math.hypot(cx, cy);
    this.comDot.scale.setScalar(0.85 + mag * 3.5);
    (this.comDot.material as THREE.MeshPhysicalMaterial).color.set(mag > 0.14 ? '#10b981' : '#ef4444');
  }

  public update(dt: number): void {
    this.clock += dt;
    this.windFreq += (this.windFreqTo - this.windFreq) * Math.min(1, dt * 8);

    if (this.mode === 'winding') {
      this.refreshWinding();
    } else if (this.mode === 'harmonics') {
      for (let h = 0; h < 5; h++) {
        const line = this.harmLines[h];
        line.visible = h < this.numHarmonics;
        if (!line.visible) continue;
        const n = 2 * h + 1; // 1, 3, 5, 7, 9
        const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const u = i / (pos.count - 1);
          const y = (0.45 / n) * Math.sin(n * Math.PI * 2 * u - this.clock * 1.4 * n * 0.4);
          pos.setY(i, y + 0.06);
        }
        pos.needsUpdate = true;
      }

      const sPos = this.sumLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sPos.count; i++) {
        const u = i / (sPos.count - 1);
        let y = 0;
        for (let h = 0; h < this.numHarmonics; h++) {
          const n = 2 * h + 1;
          y += (0.58 / n) * Math.sin(n * Math.PI * 2 * u - this.clock * 1.4 * n * 0.4);
        }
        sPos.setY(i, y + 0.06);
      }
      sPos.needsUpdate = true;
    } else {
      const cutIdx = this.cutoffFrac * (this.eqHeights.length - 1);
      this.cutoffWall.position.x = -1.1 + cutIdx * 0.2;
      this.eqBars.forEach((bar, i) => {
        const keep = i <= cutIdx;
        const h = keep ? this.eqHeights[i] * (0.9 + Math.sin(this.clock * 3 + i) * 0.1) : 0.04;
        bar.scale.y = Math.max(0.03, h);
        bar.position.y = -0.45 + bar.scale.y / 2;
        (bar.material as THREE.MeshPhysicalMaterial).opacity = keep ? 1 : 0.35;
        (bar.material as THREE.MeshPhysicalMaterial).transparent = !keep;
      });
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.78, -0.9),
      new THREE.Vector3(1.35, 0.85, 0.5),
    ];
  }
}

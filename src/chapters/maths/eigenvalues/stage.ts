import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';
import { applyMat, fitScale, type Mat2, type Vec2 } from '../../../sim/matrix';

/**
 * Interactive 3D Eigenvalues & Eigenvectors stage.
 * Transforms a unit circle into an ellipse, displays live vector v and Av on a 3D plane,
 * and lights up emerald when v aligns with an eigen-direction (Av = λv).
 */
export class EigenStage {
  public readonly root = new THREE.Group();
  private spanLine: THREE.Line;
  private refCircle: THREE.Line;
  private transformedEllipse: THREE.Line;
  private vArrow: THREE.Group;
  private avArrow: THREE.Group;
  private vShaft: THREE.Mesh;
  private vHead: THREE.Mesh;
  private avShaft: THREE.Mesh;
  private avHead: THREE.Mesh;
  private eigenAxis1: THREE.Line;
  private eigenAxis2: THREE.Line;
  private lockRing: THREE.Mesh;
  private orbitDots: THREE.Group = new THREE.Group();

  private mat: Mat2 = { a: 1.5, b: 0.5, c: 0.5, d: 1.5 };
  private theta = 0; // degrees
  private thetaTo = 0;
  private morph = 1;
  private morphTo = 1;
  private powerN = 1;
  private clock = 0;

  // Free play draws the given matrix exactly, on top of the same meshes.
  private free = false;
  private freeLocked = false;
  private freeGrid: THREE.LineSegments;
  private axesBeforeFree = { one: true, two: true };

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'EigenStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#f5f7fa' }));

    // Subtle reference grid on XZ plane (math x -> X, math y -> -Z)
    const grid = new THREE.GridHelper(3.4, 10, '#cbd5e1', '#e2e8f0');
    grid.position.y = -0.02;
    this.root.add(grid);

    // Ghost reference unit circle
    const cPts = Array.from({ length: 65 }, (_, i) => {
      const ang = (i / 64) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
    });
    this.refCircle = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(cPts),
      new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.45 }),
    );
    this.root.add(this.refCircle);

    // Transformed ellipse
    this.transformedEllipse = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(cPts.map((p) => p.clone())),
      new THREE.LineBasicMaterial({ color: '#6366f1' }),
    );
    this.root.add(this.transformedEllipse);

    // Principal eigen-axis guide lines
    const makeAxis = (color: string) =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.8, 0.005, 0), new THREE.Vector3(1.8, 0.005, 0)]),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.42 }),
      );
    this.eigenAxis1 = makeAxis('#10b981');
    this.eigenAxis2 = makeAxis('#0ea5e9');
    this.eigenAxis1.rotation.y = Math.PI / 4;
    this.eigenAxis2.rotation.y = (3 * Math.PI) / 4;
    this.root.add(this.eigenAxis1, this.eigenAxis2);

    // Span line through active vector v
    this.spanLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2, 0.01, 0), new THREE.Vector3(2, 0.01, 0)]),
      new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55 }),
    );
    this.root.add(this.spanLine);

    // Helper for crisp 3D vectors
    const makeArrow = (color: string) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.72 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 14), mat);
      shaft.rotation.z = -Math.PI / 2;
      shaft.position.x = 0.5;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 18), mat);
      head.rotation.z = -Math.PI / 2;
      head.position.x = 1;
      g.add(shaft, head);
      return { g, shaft, head };
    };

    const va = makeArrow('#f59e0b');
    this.vArrow = va.g;
    this.vShaft = va.shaft;
    this.vHead = va.head;
    this.vArrow.position.y = 0.03;

    const ava = makeArrow('#ef4444');
    this.avArrow = ava.g;
    this.avShaft = ava.shaft;
    this.avHead = ava.head;
    this.avArrow.position.y = 0.055;
    this.root.add(this.vArrow, this.avArrow);

    // Lock beacon ring when v hits an eigenvector
    this.lockRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 12, 36),
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0 }),
    );
    this.lockRing.rotation.x = Math.PI / 2;
    this.lockRing.position.y = 0.02;
    this.root.add(this.lockRing);

    this.root.add(this.orbitDots);

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 2 * 3), 3));
    this.freeGrid = new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ color: '#6366f1', transparent: true, opacity: 0.35 }),
    );
    this.freeGrid.visible = false;
    this.freeGrid.frustumCulled = false;
    this.root.add(this.freeGrid);
    parent.add(this.root);
    this.refreshGeometry();
  }

  public setMatrix(a: number, b: number, c: number, d: number): void {
    this.mat = { a, b, c, d };
    this.refreshGeometry();
  }

  public setThetaDeg(deg: number): void {
    this.thetaTo = deg;
  }

  public setMorph(m: number): void {
    this.morphTo = Math.max(0, Math.min(1, m));
  }

  public setPowerN(n: number): void {
    this.powerN = Math.max(1, Math.min(5, Math.round(n)));
    this.refreshGeometry();
  }

  public setEigenAxesVisible(show: boolean): void {
    this.eigenAxis1.visible = show;
    this.eigenAxis2.visible = show;
  }

  private getEffectiveMatrix(): Mat2 {
    // Interpolate from Identity to A^powerN
    let cur: Mat2 = { a: 1, b: 0, c: 0, d: 1 };
    const m = this.mat;
    for (let i = 0; i < this.powerN; i++) {
      cur = {
        a: cur.a * m.a + cur.b * m.c,
        b: cur.a * m.b + cur.b * m.d,
        c: cur.c * m.a + cur.d * m.c,
        d: cur.c * m.b + cur.d * m.d,
      };
    }
    const maxMag = Math.max(1, Math.hypot(cur.a, cur.b, cur.c, cur.d) / 2.2);
    const scaled =
      this.powerN > 1
        ? { a: cur.a / maxMag, b: cur.b / maxMag, c: cur.c / maxMag, d: cur.d / maxMag }
        : cur;
    return {
      a: 1 + (scaled.a - 1) * this.morph,
      b: scaled.b * this.morph,
      c: scaled.c * this.morph,
      d: 1 + (scaled.d - 1) * this.morph,
    };
  }

  public getAlignmentInfo(): { isEigen: boolean; lambda: number; angleErrDeg: number } {
    const rad = THREE.MathUtils.degToRad(this.theta);
    const vx = Math.cos(rad);
    const vy = Math.sin(rad);
    const M = this.getEffectiveMatrix();
    const avx = M.a * vx + M.b * vy;
    const avy = M.c * vx + M.d * vy;
    const magAv = Math.hypot(avx, avy) || 1;
    const dot = (vx * avx + vy * avy) / magAv;
    const angleErrDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(Math.abs(dot), 0, 1)));
    const lambda = vx * avx + vy * avy;
    return { isEigen: angleErrDeg < 5, lambda, angleErrDeg };
  }

  private setArrow(
    group: THREE.Group,
    shaft: THREE.Mesh,
    head: THREE.Mesh,
    x: number,
    y: number,
  ): void {
    const len = Math.max(0.18, Math.min(2.2, Math.hypot(x, y)));
    const shaftLen = Math.max(0.05, len - 0.14);
    shaft.scale.set(1, shaftLen, 1);
    shaft.position.x = shaftLen / 2;
    head.position.x = shaftLen + 0.06;
    group.rotation.y = Math.atan2(y, x);
  }

  /** Draw `m` (already raised to any power) and v at `angleDeg`, scaled together to stay in view. */
  public showFree(m: Mat2, angleDeg: number, directions: Vec2[] = []): void {
    if (!this.free) this.axesBeforeFree = { one: this.eigenAxis1.visible, two: this.eigenAxis2.visible };
    this.free = true;
    this.orbitDots.clear();

    const rad = THREE.MathUtils.degToRad(angleDeg);
    const v: Vec2 = [Math.cos(rad), Math.sin(rad)];
    const av = applyMat(m, v);
    const circle = Array.from({ length: 65 }, (_, i): Vec2 => {
      const a = (i / 64) * Math.PI * 2;
      return [Math.cos(a), Math.sin(a)];
    });
    const image = circle.map((p) => applyMat(m, p));
    const s = fitScale([v, av, ...image], 1.7);

    const ellipse = this.transformedEllipse.geometry.getAttribute('position') as THREE.BufferAttribute;
    image.forEach(([x, y], i) => ellipse.setXYZ(i, x * s, 0.012, -y * s));
    ellipse.needsUpdate = true;
    this.refCircle.scale.setScalar(s);

    const grid = this.freeGrid.geometry.getAttribute('position') as THREE.BufferAttribute;
    let n = 0;
    for (const k of [-1, -0.5, 0, 0.5, 1]) {
      for (const end of [[k, -1], [k, 1], [-1, k], [1, k]] as Vec2[]) {
        const [x, y] = applyMat(m, end);
        grid.setXYZ(n++, x * s, 0.004, -y * s);
      }
    }
    grid.needsUpdate = true;
    this.freeGrid.visible = true;

    this.setExactArrow(this.vArrow, this.vShaft, this.vHead, v[0] * s, v[1] * s);
    this.setExactArrow(this.avArrow, this.avShaft, this.avHead, av[0] * s, av[1] * s);

    [this.eigenAxis1, this.eigenAxis2].forEach((axis, i) => {
      const d = directions[i];
      axis.visible = Boolean(d);
      if (d) axis.rotation.y = Math.atan2(d[1], d[0]);
    });

    const cross = v[0] * av[1] - v[1] * av[0];
    // A vector sent to zero is an eigenvector (eigenvalue 0), so allow for rounding there.
    this.freeLocked = Math.abs(cross) <= 0.03 * Math.hypot(...av) || Math.hypot(...av) < 1e-9;
    const color = this.freeLocked ? '#10b981' : '#ef4444';
    (this.avShaft.material as THREE.MeshPhysicalMaterial).color.set(color);
    this.spanLine.rotation.y = rad;
    (this.spanLine.material as THREE.LineBasicMaterial).color.set(this.freeLocked ? '#10b981' : '#f59e0b');
  }

  public exitFree(): void {
    if (!this.free) return;
    this.free = false;
    this.freeGrid.visible = false;
    this.refCircle.scale.setScalar(1);
    for (const part of [this.vArrow, this.avArrow]) part.visible = true;
    for (const head of [this.vHead, this.avHead]) head.scale.setScalar(1);
    this.eigenAxis1.rotation.y = Math.PI / 4;
    this.eigenAxis2.rotation.y = (3 * Math.PI) / 4;
    this.eigenAxis1.visible = this.axesBeforeFree.one;
    this.eigenAxis2.visible = this.axesBeforeFree.two;
    this.refreshGeometry();
  }

  private setExactArrow(group: THREE.Group, shaft: THREE.Mesh, head: THREE.Mesh, x: number, y: number): void {
    const len = Math.hypot(x, y);
    group.visible = len > 1e-6;
    const headScale = Math.min(1, len / 0.16);
    const shaftLen = Math.max(0.001, len - 0.16 * headScale);
    shaft.scale.set(1, shaftLen, 1);
    shaft.position.x = shaftLen / 2;
    head.scale.setScalar(Math.max(0.001, headScale));
    head.position.x = len - 0.08 * headScale;
    group.rotation.y = Math.atan2(y, x);
  }

  private refreshGeometry(): void {
    if (this.free) return;
    const M = this.getEffectiveMatrix();
    const pos = this.transformedEllipse.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const ang = (i / (pos.count - 1)) * Math.PI * 2;
      const cx = Math.cos(ang);
      const cy = Math.sin(ang);
      const tx = M.a * cx + M.b * cy;
      const ty = M.c * cx + M.d * cy;
      pos.setXYZ(i, tx, 0.012, -ty);
    }
    pos.needsUpdate = true;

    // Show sample vectors fanning toward dominant eigenvector during powerN > 1
    this.orbitDots.clear();
    if (this.powerN > 1) {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const cx = Math.cos(ang);
        const cy = Math.sin(ang);
        const tx = M.a * cx + M.b * cy;
        const ty = M.c * cx + M.d * cy;
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 12, 12),
          new THREE.MeshBasicMaterial({ color: '#10b981' }),
        );
        dot.position.set(tx, 0.04, -ty);
        this.orbitDots.add(dot);
      }
    }
  }

  public update(dt: number): void {
    this.clock += dt;
    if (this.free) {
      (this.lockRing.material as THREE.MeshBasicMaterial).opacity = this.freeLocked ? 0.55 + Math.sin(this.clock * 8) * 0.25 : 0;
      return;
    }
    this.theta += (this.thetaTo - this.theta) * Math.min(1, dt * 8);
    this.morph += (this.morphTo - this.morph) * Math.min(1, dt * 6);
    this.refreshGeometry();

    const rad = THREE.MathUtils.degToRad(this.theta);
    const vx = Math.cos(rad);
    const vy = Math.sin(rad);
    const M = this.getEffectiveMatrix();
    const avx = M.a * vx + M.b * vy;
    const avy = M.c * vx + M.d * vy;

    this.setArrow(this.vArrow, this.vShaft, this.vHead, vx, vy);
    this.setArrow(this.avArrow, this.avShaft, this.avHead, avx, avy);
    this.spanLine.rotation.y = rad;

    const { isEigen } = this.getAlignmentInfo();
    const avMat = this.avShaft.material as THREE.MeshPhysicalMaterial;
    avMat.color.set(isEigen ? '#10b981' : '#ef4444');
    (this.spanLine.material as THREE.LineBasicMaterial).color.set(isEigen ? '#10b981' : '#f59e0b');
    (this.lockRing.material as THREE.MeshBasicMaterial).opacity = isEigen
      ? 0.55 + Math.sin(this.clock * 8) * 0.25
      : 0;
    this.lockRing.scale.setScalar(isEigen ? 1 + Math.sin(this.clock * 6) * 0.1 : 1);
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.85, -0.2, -1.85),
      new THREE.Vector3(1.85, 0.55, 1.85),
    ];
  }
}

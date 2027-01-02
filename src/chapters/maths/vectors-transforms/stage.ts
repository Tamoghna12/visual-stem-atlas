import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';
import { VectorArrow3D } from '../../../kit/vectors';

export class MathsStage {
  public readonly root = new THREE.Group();
  private refGrid: THREE.GridHelper;
  private transGrid: THREE.GridHelper;
  private transGroup = new THREE.Group();
  private iArrow = new VectorArrow3D('#ef4444', 0.026);
  private jArrow = new VectorArrow3D('#14b8a6', 0.026);
  private vArrow = new VectorArrow3D('#f59e0b', 0.032);
  private areaMesh: THREE.Mesh;
  private areaOutline: THREE.LineLoop;
  private projLines: THREE.LineSegments;

  private curI = new THREE.Vector2(1, 0);
  private curJ = new THREE.Vector2(0, 1);
  private toI = new THREE.Vector2(1, 0);
  private toJ = new THREE.Vector2(0, 1);
  private vCoords = new THREE.Vector2(1.2, 0.8);
  private showV = true;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'MathsStage';
    this.root.add(ensureStudioEnvironment(scene, renderer));

    // Static reference unit grid behind transformed space
    this.refGrid = new THREE.GridHelper(3.2, 8, '#cbd5e1', '#e2e8f0');
    this.refGrid.rotation.x = Math.PI / 2;
    this.refGrid.position.z = -0.03;
    const refMats = Array.isArray(this.refGrid.material) ? this.refGrid.material : [this.refGrid.material];
    refMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.45;
    });
    this.root.add(this.refGrid);

    // Transformed coordinate grid
    this.transGrid = new THREE.GridHelper(3.2, 8, '#64748b', '#94a3b8');
    this.transGrid.rotation.x = Math.PI / 2;
    const trMats = Array.isArray(this.transGrid.material) ? this.transGrid.material : [this.transGrid.material];
    trMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.35;
    });
    this.transGroup.add(this.transGrid);
    this.root.add(this.transGroup);

    // Origin sphere
    const originDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 20, 20),
      new THREE.MeshPhysicalMaterial({ color: '#0f202e', roughness: 0.2, clearcoat: 0.8 }),
    );
    originDot.position.z = 0.02;
    this.root.add(originDot);

    // Transformed unit-square parallelogram + crisp border
    const quadGeo = new THREE.BufferGeometry();
    quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    quadGeo.setIndex([0, 1, 2, 0, 2, 3]);
    // The square lies in the screen plane; without normals it shades to NaN.
    quadGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));

    this.areaMesh = new THREE.Mesh(
      quadGeo,
      new THREE.MeshPhysicalMaterial({
        color: '#14b8a6',
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        clearcoat: 0.8,
        side: THREE.DoubleSide,
      }),
    );

    const outlineGeo = new THREE.BufferGeometry();
    outlineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    this.areaOutline = new THREE.LineLoop(
      outlineGeo,
      new THREE.LineBasicMaterial({ color: '#0d9488', transparent: true, opacity: 0.85 }),
    );
    this.root.add(this.areaMesh, this.areaOutline);

    // Component projection guides (x·î and y·ĵ parallelogram arms to v)
    const projGeo = new THREE.BufferGeometry();
    projGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    this.projLines = new THREE.LineSegments(
      projGeo,
      new THREE.LineDashedMaterial({ color: '#f59e0b', dashSize: 0.06, gapSize: 0.04, transparent: true, opacity: 0.7 }),
    );
    this.root.add(this.projLines);

    this.root.add(this.iArrow.group, this.jArrow.group, this.vArrow.group);
    parent.add(this.root);
  }

  public setMatrix(ix: number, iy: number, jx: number, jy: number): void {
    this.toI.set(ix, iy);
    this.toJ.set(jx, jy);
  }

  public setVectorCoords(x: number, y: number, show = true): void {
    this.vCoords.set(x, y);
    this.showV = show;
    this.vArrow.group.visible = show;
    this.projLines.visible = show;
  }

  public getDeterminant(): number {
    return this.toI.x * this.toJ.y - this.toI.y * this.toJ.x;
  }

  public update(dt: number): void {
    const k = Math.min(1, dt * 6);
    this.curI.lerp(this.toI, k);
    this.curJ.lerp(this.toJ, k);

    const scale = 0.48;
    const vi = new THREE.Vector3(this.curI.x * scale, this.curI.y * scale, 0.01);
    const vj = new THREE.Vector3(this.curJ.x * scale, this.curJ.y * scale, 0.01);

    this.iArrow.setVector(vi);
    this.jArrow.setVector(vj);

    if (this.showV) {
      const vx = vi.clone().multiplyScalar(this.vCoords.x);
      const vy = vj.clone().multiplyScalar(this.vCoords.y);
      const vv = vx.clone().add(vy);
      vv.z = 0.025;
      this.vArrow.setVector(vv);

      const pAttr = this.projLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      pAttr.setXYZ(0, vx.x, vx.y, 0.015);
      pAttr.setXYZ(1, vv.x, vv.y, 0.015);
      pAttr.setXYZ(2, vy.x, vy.y, 0.015);
      pAttr.setXYZ(3, vv.x, vv.y, 0.015);
      pAttr.needsUpdate = true;
      this.projLines.computeLineDistances();
    }

    // Apply matrix to transformed grid
    const m = new THREE.Matrix4().set(
      this.curI.x, this.curJ.x, 0, 0,
      this.curI.y, this.curJ.y, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    );
    this.transGroup.matrixAutoUpdate = false;
    this.transGroup.matrix.copy(m);

    // Update determinant parallelogram + border
    const sum = vi.clone().add(vj);
    const pos = this.areaMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    pos.setXYZ(0, 0, 0, 0.005);
    pos.setXYZ(1, vi.x, vi.y, 0.005);
    pos.setXYZ(2, sum.x, sum.y, 0.005);
    pos.setXYZ(3, vj.x, vj.y, 0.005);
    pos.needsUpdate = true;

    const oPos = this.areaOutline.geometry.getAttribute('position') as THREE.BufferAttribute;
    oPos.setXYZ(0, 0, 0, 0.012);
    oPos.setXYZ(1, vi.x, vi.y, 0.012);
    oPos.setXYZ(2, sum.x, sum.y, 0.012);
    oPos.setXYZ(3, vj.x, vj.y, 0.012);
    oPos.needsUpdate = true;

    const det = this.curI.x * this.curJ.y - this.curI.y * this.curJ.x;
    (this.areaMesh.material as THREE.MeshPhysicalMaterial).color.set(det >= 0 ? '#14b8a6' : '#ef4444');
    (this.areaOutline.material as THREE.LineBasicMaterial).color.set(det >= 0 ? '#0d9488' : '#dc2626');
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.3, -1.0, -0.3),
      new THREE.Vector3(1.3, 1.15, 0.3),
    ];
  }
}

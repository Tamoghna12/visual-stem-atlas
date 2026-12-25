import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type CalcMode = 'tangent' | 'riemann' | 'ftc' | 'gradient';

export class CalculusStage {
  public readonly root: THREE.Group;
  private mode: CalcMode = 'tangent';

  // Simulation parameters
  private xPos = -1.2; // -1.8 .. 1.8
  private stepH = 0.85; // 0.05 .. 1.2
  private riemannN = 4; // 3 .. 32
  private ftcX = -0.8; // -1.6 .. 1.6
  private learnRate = 0.05; // 0.02 .. 2.2
  private gdStep = 0; // 0 .. 10

  private tangentGroup = new THREE.Group();
  private riemannGroup = new THREE.Group();
  private ftcGroup = new THREE.Group();
  private gradGroup = new THREE.Group();

  // Mode 1: Tangent
  private tanMarker: THREE.Mesh;
  private secMarker: THREE.Mesh;
  private slopeBeam: THREE.Mesh;

  // Mode 2: Riemann bars
  private riemannBars: THREE.Mesh[] = [];

  // Mode 3: FTC coupled height & cumulative bar
  private ftcCursor: THREE.Mesh;
  private ftcAreaTower: THREE.Mesh;

  // Mode 4: Gradient descent 3D paraboloid & ball
  private gradBall: THREE.Mesh;
  private gradTrail: THREE.Line;

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'CalculusStage';
    parent.add(this.root);

    // =====================================================
    // 1. DERIVATIVE & TANGENT LINE (f(x) = 0.35x³ - 1.05x)
    // =====================================================
    this.root.add(this.tangentGroup);

    const axisX = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.025, 0.025),
      new THREE.MeshBasicMaterial({ color: 0x64748b }),
    );
    this.tangentGroup.add(axisX);

    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const x = -1.8 + (i / 48) * 3.6;
      curvePts.push(new THREE.Vector3(x, this.evalCubic(x), 0));
    }
    const cubicTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 64, 0.042, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.4, roughness: 0.25 }),
    );
    this.tangentGroup.add(cubicTube);

    this.tanMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.75 }),
    );
    this.tangentGroup.add(this.tanMarker);

    this.secMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65 }),
    );
    this.tangentGroup.add(this.secMarker);

    this.slopeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.036, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }),
    );
    this.tangentGroup.add(this.slopeBeam);

    // =====================================================
    // 2. RIEMANN SUMS & AREA UNDER CURVE (y = 1.25 - 0.36x²)
    // =====================================================
    this.root.add(this.riemannGroup);

    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 44; i++) {
      const x = -1.7 + (i / 44) * 3.4;
      archPts.push(new THREE.Vector3(x, this.evalArch(x) - 0.55, 0));
    }
    const archTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 56, 0.04, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.45 }),
    );
    this.riemannGroup.add(archTube);

    const baseFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.03, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
    );
    baseFloor.position.set(0, -0.56, 0);
    this.riemannGroup.add(baseFloor);

    for (let i = 0; i < 32; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 0.34),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.32,
          transparent: true,
          opacity: 0.76,
          roughness: 0.25,
        }),
      );
      this.riemannGroup.add(bar);
      this.riemannBars.push(bar);
    }

    // =====================================================
    // 3. FUNDAMENTAL THEOREM (Rate f(x) -> Cumulative Area F(x))
    // =====================================================
    this.root.add(this.ftcGroup);

    const ftcPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -1.6 + (i / 40) * 3.2;
      ftcPts.push(new THREE.Vector3(x * 0.72 - 0.32, Math.cos(x * 1.1) * 0.72, 0));
    }
    const ftcCurve = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ftcPts), 48, 0.04, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.45 }),
    );
    this.ftcGroup.add(ftcCurve);

    const ftcAxis = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.022, 0.022),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
    );
    ftcAxis.position.set(-0.32, 0, 0);
    this.ftcGroup.add(ftcAxis);

    this.ftcCursor = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75 }),
    );
    this.ftcGroup.add(this.ftcCursor);

    this.ftcAreaTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.25 }),
    );
    this.ftcAreaTower.position.set(1.12, 0, 0);
    this.ftcGroup.add(this.ftcAreaTower);

    // =====================================================
    // 4. 3D LOSS LANDSCAPE & GRADIENT DESCENT (L(x,z) = 0.5x² + 0.5z²)
    // =====================================================
    this.root.add(this.gradGroup);

    // Sculpted paraboloid wireframe + smooth translucent surface
    const bowlGeo = new THREE.PlaneGeometry(2.5, 2.5, 24, 24);
    bowlGeo.rotateX(-Math.PI / 2);
    const posAttr = bowlGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = 0.42 * (x * x + z * z) - 0.58;
      posAttr.setY(i, y);
    }
    bowlGeo.computeVertexNormals();

    const bowlMesh = new THREE.Mesh(
      bowlGeo,
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x0f172a,
        roughness: 0.35,
        metalness: 0.2,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    );
    this.gradGroup.add(bowlMesh);

    const wireMesh = new THREE.Mesh(
      bowlGeo,
      new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true, transparent: true, opacity: 0.35 }),
    );
    this.gradGroup.add(wireMesh);

    const minRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.022, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.85 }),
    );
    minRing.rotation.x = Math.PI / 2;
    minRing.position.set(0, -0.57, 0);
    this.gradGroup.add(minRing);

    this.gradBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 }),
    );
    this.gradGroup.add(this.gradBall);

    const trailGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(1.1, 0, 0), new THREE.Vector3(0, -0.55, 0)]);
    this.gradTrail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24 }));
    this.gradGroup.add(this.gradTrail);

    this.setMode('tangent');
  }

  public evalCubic(x: number): number {
    return 0.35 * x * x * x - 1.05 * x;
  }

  public evalCubicDeriv(x: number): number {
    return 1.05 * x * x - 1.05;
  }

  public evalArch(x: number): number {
    return Math.max(0.05, 1.25 - 0.36 * x * x);
  }

  /** Compute gradient descent trajectory on L(x) = 0.5 x^2 with learning rate alpha */
  public getGdTrajectory(): number[] {
    const xs: number[] = [1.1];
    let x = 1.1;
    for (let s = 0; s < 10; s++) {
      const grad = x; // d/dx (0.5 x^2) = x
      x = x - this.learnRate * grad;
      xs.push(Math.max(-2.2, Math.min(2.2, x)));
    }
    return xs;
  }

  public getFinalGdLoss(): number {
    const traj = this.getGdTrajectory();
    const last = traj[traj.length - 1];
    return +(0.5 * last * last).toFixed(3);
  }

  public setMode(m: CalcMode): void {
    this.mode = m;
    this.tangentGroup.visible = m === 'tangent';
    this.riemannGroup.visible = m === 'riemann';
    this.ftcGroup.visible = m === 'ftc';
    this.gradGroup.visible = m === 'gradient';
  }

  public setXPos(x: number): void {
    this.xPos = Math.max(-1.7, Math.min(1.7, x));
  }

  public setStepH(h: number): void {
    this.stepH = Math.max(0.02, Math.min(1.2, h));
  }

  public setRiemannN(n: number): void {
    this.riemannN = Math.max(3, Math.min(32, Math.round(n)));
  }

  public setFtcX(x: number): void {
    this.ftcX = Math.max(-1.55, Math.min(1.55, x));
  }

  public setLearningRate(alpha: number): void {
    this.learnRate = Math.max(0.02, Math.min(2.2, alpha));
  }

  public setGdStep(step: number): void {
    this.gdStep = Math.max(0, Math.min(10, Math.round(step)));
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.65, -0.95, -1.1), new THREE.Vector3(1.65, 1.05, 1.1)];
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.mode === 'tangent') {
      const y1 = this.evalCubic(this.xPos);
      const x2 = Math.min(1.8, this.xPos + this.stepH);
      const y2 = this.evalCubic(x2);
      const slope = (y2 - y1) / Math.max(0.001, x2 - this.xPos);
      this.tanMarker.position.set(this.xPos, y1, 0);
      this.secMarker.position.set(x2, y2, 0);
      this.secMarker.visible = this.stepH > 0.08;
      this.slopeBeam.position.set(this.xPos, y1, 0);
      this.slopeBeam.rotation.z = Math.atan(slope);
      const beamMat = this.slopeBeam.material as THREE.MeshStandardMaterial;
      const flat = Math.abs(slope) < 0.18;
      beamMat.color.setHex(flat ? 0x10b981 : 0x38bdf8);
      beamMat.emissive.setHex(flat ? 0x059669 : 0x0284c7);
    } else if (this.mode === 'riemann') {
      const width = 3.2 / this.riemannN;
      for (let i = 0; i < this.riemannBars.length; i++) {
        const bar = this.riemannBars[i];
        if (i >= this.riemannN) {
          bar.visible = false;
          continue;
        }
        bar.visible = true;
        const x = -1.6 + (i + 0.5) * width;
        const h = this.evalArch(x);
        bar.scale.set(width * 0.92, h, 1);
        bar.position.set(x, -0.55 + h / 2, 0);
      }
    } else if (this.mode === 'ftc') {
      const fx = Math.cos(this.ftcX * 1.1) * 0.72;
      // Integral of cos(1.1 t) from -1.55 to x
      const area = (Math.sin(this.ftcX * 1.1) - Math.sin(-1.55 * 1.1)) / 1.1;
      this.ftcCursor.position.set(this.ftcX * 0.72 - 0.32, fx, 0);
      const h = Math.max(0.08, 0.18 + area * 0.52);
      this.ftcAreaTower.scale.set(1, h, 1);
      this.ftcAreaTower.position.set(1.12, -0.58 + h / 2, 0);
      const mat = this.ftcAreaTower.material as THREE.MeshStandardMaterial;
      mat.color.setHex(fx >= 0 ? 0x10b981 : 0xf43f5e);
      mat.emissive.setHex(fx >= 0 ? 0x059669 : 0xe11d48);
    } else if (this.mode === 'gradient') {
      const traj = this.getGdTrajectory();
      const idx = this.gdStep > 0 ? Math.min(traj.length - 1, this.gdStep) : Math.floor((this.time * 1.8) % traj.length);
      const bx = traj[idx];
      const by = 0.42 * (bx * bx) - 0.58 + 0.12;
      this.gradBall.position.set(bx, by, 0);
      const bMat = this.gradBall.material as THREE.MeshStandardMaterial;
      const exploded = this.learnRate >= 2.0;
      const converged = Math.abs(traj[traj.length - 1]) < 0.08;
      bMat.color.setHex(exploded ? 0xef4444 : converged ? 0x10b981 : 0x38bdf8);
      bMat.emissive.setHex(exploded ? 0xdc2626 : converged ? 0x059669 : 0x0284c7);

      const pts = traj.map((tx) => new THREE.Vector3(tx, 0.42 * (tx * tx) - 0.54, 0.02));
      this.gradTrail.geometry.setFromPoints(pts);
    }
  }
}

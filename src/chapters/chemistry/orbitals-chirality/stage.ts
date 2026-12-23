import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type OrbitalMode = 'sigma' | 'pi' | 'chiral' | 'receptor';

/**
 * Interactive 3D Molecular Orbitals & Chirality stage:
 * - Sigma MO mode: Two nuclei + overlapping clouds blending cleanly between bonding (in-phase σ) and antibonding (nodal σ*)
 * - Pi mode: Two pairs of p-orbital lobes arching sideways above/below axis
 * - Chiral mode: Two tetrahedral mirror-image enantiomers flanking a translucent mirror plane
 * - Receptor mode: 3-point chiral docking tray showing one handedness fitting vs. mirror clash
 */
export class OrbitalsStage {
  public readonly root = new THREE.Group();
  private sigmaGroup = new THREE.Group();
  private piGroup = new THREE.Group();
  private chiralGroup = new THREE.Group();
  private receptorGroup = new THREE.Group();

  private moLobeL: THREE.Mesh;
  private moLobeR: THREE.Mesh;
  private moBridge: THREE.Mesh;
  private nodePlane: THREE.Mesh;

  private enantiomerL: THREE.Group;
  private enantiomerR: THREE.Group;
  private receptorPiece: THREE.Group;

  private mode: OrbitalMode = 'sigma';
  private phaseMix = 0; // 0 = bonding (+/+), 1 = antibonding (+/-)
  private phaseMixTo = 0;
  private rotDeg = 0;
  private isMirroredFit = false;
  private dock = 0;
  private dockTo = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'OrbitalsStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#fbf8f2' }));

    // ─── Mode 1: Sigma Bonding vs. Antibonding MO ───────────────────
    const nucGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const nucMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 });
    const nL = new THREE.Mesh(nucGeo, nucMat);
    nL.position.x = -0.52;
    const nR = new THREE.Mesh(nucGeo, nucMat);
    nR.position.x = 0.52;

    this.moLobeL = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 26, 26),
      new THREE.MeshPhysicalMaterial({ color: '#14b8a6', emissive: '#0d9488', emissiveIntensity: 0.2, roughness: 0.2, transparent: true, opacity: 0.58, depthWrite: false }),
    );
    this.moLobeL.position.x = -0.52;
    this.moLobeR = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 26, 26),
      new THREE.MeshPhysicalMaterial({ color: '#14b8a6', emissive: '#0d9488', emissiveIntensity: 0.2, roughness: 0.2, transparent: true, opacity: 0.58, depthWrite: false }),
    );
    this.moLobeR.position.x = 0.52;

    this.moBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.9, 24),
      new THREE.MeshPhysicalMaterial({ color: '#2dd4bf', emissive: '#14b8a6', emissiveIntensity: 0.25, roughness: 0.2, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.moBridge.rotation.z = Math.PI / 2;

    this.nodePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.02, 1.3),
      new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );
    this.sigmaGroup.add(nL, nR, this.moLobeL, this.moLobeR, this.moBridge, this.nodePlane);
    this.root.add(this.sigmaGroup);

    // ─── Mode 2: Sideways π-Bond Lobes ──────────────────────────────
    const piMatTop = new THREE.MeshPhysicalMaterial({ color: '#14b8a6', roughness: 0.22, transparent: true, opacity: 0.65, depthWrite: false });
    const piMatBot = new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.22, transparent: true, opacity: 0.65, depthWrite: false });
    const topCloud = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.85, 10, 20), piMatTop);
    topCloud.rotation.z = Math.PI / 2;
    topCloud.position.y = 0.36;
    const botCloud = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.85, 10, 20), piMatBot);
    botCloud.rotation.z = Math.PI / 2;
    botCloud.position.y = -0.36;
    const pnL = nL.clone();
    const pnR = nR.clone();
    const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.04, 12), new THREE.MeshStandardMaterial({ color: '#475569' }));
    axisRod.rotation.z = Math.PI / 2;
    this.piGroup.add(pnL, pnR, axisRod, topCloud, botCloud);
    this.piGroup.visible = false;
    this.root.add(this.piGroup);

    // ─── Mode 3: Chiral Enantiomers & Mirror Plane ──────────────────
    const makeTetra = (mirror: boolean) => {
      const g = new THREE.Group();
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 18), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25 }));
      g.add(center);
      const sx = mirror ? -1 : 1;
      const arms: Array<{ pos: [number, number, number]; color: string }> = [
        { pos: [0, 0.42, 0], color: '#14b8a6' },
        { pos: [0.36 * sx, -0.18, 0.24], color: '#ef4444' },
        { pos: [-0.36 * sx, -0.18, 0.22], color: '#f59e0b' },
        { pos: [0, -0.18, -0.38], color: '#6366f1' },
      ];
      for (const a of arms) {
        const v = new THREE.Vector3(...a.pos);
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 18, 18),
          new THREE.MeshPhysicalMaterial({ color: a.color, roughness: 0.22, clearcoat: 0.78 }),
        );
        ball.position.copy(v);
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, v.length(), 10),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1' }),
        );
        stick.position.copy(v.clone().multiplyScalar(0.5));
        stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
        g.add(stick, ball);
      }
      return g;
    };

    this.enantiomerL = makeTetra(false);
    this.enantiomerL.position.set(-0.72, 0.06, 0);
    this.enantiomerR = makeTetra(true);
    this.enantiomerR.position.set(0.72, 0.06, 0);
    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 0.08 }),
    );
    mirror.rotation.y = Math.PI / 2;
    mirror.position.y = 0.06;
    this.chiralGroup.add(this.enantiomerL, this.enantiomerR, mirror);
    this.chiralGroup.visible = false;
    this.root.add(this.chiralGroup);

    // ─── Mode 4: 3-Point Receptor Lock ──────────────────────────────
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.14, 1.1),
      new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.4 }),
    );
    tray.position.y = -0.34;
    const pads: Array<{ x: number; z: number; color: string }> = [
      { x: -0.36, z: 0.22, color: '#f59e0b' },
      { x: 0.36, z: 0.22, color: '#ef4444' },
      { x: 0, z: -0.32, color: '#6366f1' },
    ];
    for (const p of pads) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.18, 0.08, 20),
        new THREE.MeshPhysicalMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.2, roughness: 0.3 }),
      );
      pad.position.set(p.x, -0.24, p.z);
      this.receptorGroup.add(pad);
    }
    this.receptorPiece = makeTetra(false);
    this.receptorPiece.position.set(0, 0.34, 0);
    this.receptorGroup.add(tray, this.receptorPiece);
    this.receptorGroup.visible = false;
    this.root.add(this.receptorGroup);

    parent.add(this.root);
  }

  public setMode(mode: OrbitalMode): void {
    this.mode = mode;
    this.sigmaGroup.visible = mode === 'sigma';
    this.piGroup.visible = mode === 'pi';
    this.chiralGroup.visible = mode === 'chiral';
    this.receptorGroup.visible = mode === 'receptor';
  }

  public setPhaseMix(m: number): void {
    this.phaseMixTo = Math.max(0, Math.min(1, m));
  }

  public setRotationDeg(deg: number): void {
    this.rotDeg = deg;
  }

  public setReceptorHand(mirrored: boolean): void {
    this.isMirroredFit = mirrored;
    this.receptorPiece.scale.x = mirrored ? -1 : 1;
  }

  public setDock(d: number): void {
    this.dockTo = Math.max(0, Math.min(1, d));
  }

  public update(dt: number): void {
    this.clock += dt;
    this.phaseMix += (this.phaseMixTo - this.phaseMix) * Math.min(1, dt * 6);
    this.dock += (this.dockTo - this.dock) * Math.min(1, dt * 6);

    if (this.mode === 'sigma') {
      const matR = this.moLobeR.material as THREE.MeshPhysicalMaterial;
      matR.color.setHSL(0.48 - this.phaseMix * 0.48, 0.78, 0.48);
      matR.emissive.setHSL(0.48 - this.phaseMix * 0.48, 0.8, 0.35);
      this.moBridge.scale.set(1 - this.phaseMix * 0.92, 1, 1 - this.phaseMix * 0.92);
      (this.moBridge.material as THREE.MeshPhysicalMaterial).opacity = 0.46 * (1 - this.phaseMix);
      this.moLobeL.position.x = -0.52 - this.phaseMix * 0.22;
      this.moLobeR.position.x = 0.52 + this.phaseMix * 0.22;
      (this.nodePlane.material as THREE.MeshBasicMaterial).opacity = this.phaseMix * 0.75;
    } else if (this.mode === 'pi') {
      this.piGroup.rotation.x = Math.sin(this.clock * 1.4) * 0.2;
    } else if (this.mode === 'chiral') {
      this.enantiomerR.rotation.y = THREE.MathUtils.degToRad(this.rotDeg);
    } else if (this.mode === 'receptor') {
      const maxDrop = this.isMirroredFit ? 0.32 : 0.02;
      this.receptorPiece.position.y = THREE.MathUtils.lerp(0.42, maxDrop, this.dock);
      this.receptorPiece.rotation.z = this.isMirroredFit ? Math.sin(this.clock * 12) * 0.05 * this.dock : 0;
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.7, -0.75),
      new THREE.Vector3(1.35, 0.78, 0.75),
    ];
  }
}

import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

/**
 * Interactive 3D Enzyme Catalysis stage featuring:
 * - Sculpted amber enzyme body with hinged upper/lower induced-fit lobes framing the active site cleft
 * - Two-unit cleavable substrate molecule that docks, strains, and splits into two released products
 * - Red competitive inhibitor pill that blocks the active site pocket
 * - Glowing 3D activation-energy hill curves comparing uncatalyzed vs. catalyzed pathways
 */
export class EnzymeStage {
  public readonly root = new THREE.Group();
  private enzymeGroup = new THREE.Group();
  private upperJaw: THREE.Group;
  private lowerJaw: THREE.Group;
  private substrateGroup = new THREE.Group();
  private subLeft: THREE.Mesh;
  private subRight: THREE.Mesh;
  private subBond: THREE.Mesh;
  private inhibitor: THREE.Mesh;
  private energyHillUncat: THREE.Line;
  private energyHillCat: THREE.Line;
  private hillMarker: THREE.Mesh;

  private dock = 0;
  private dockTo = 0;
  private barrierDrop = 0;
  private barrierDropTo = 0;
  private inhibit = 0;
  private inhibitTo = 0;
  private rateHz = 0.8;
  private showHills = true;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'EnzymeStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#fbf7ef' }));

    // Sculpted Enzyme active-site cleft (two hinged protein lobes)
    const enzMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.08,
      roughness: 0.28,
      clearcoat: 0.65,
    });
    const backBody = new THREE.Mesh(new THREE.SphereGeometry(0.56, 30, 30), enzMat);
    backBody.scale.set(0.95, 1.05, 0.92);
    backBody.position.set(0.45, 0.02, 0);
    backBody.castShadow = true;

    this.upperJaw = new THREE.Group();
    const uMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 24), enzMat);
    uMesh.scale.set(1.55, 0.62, 0.92);
    uMesh.position.set(-0.42, 0.22, 0);
    uMesh.castShadow = true;
    this.upperJaw.add(uMesh);
    this.upperJaw.position.set(0.38, 0.14, 0);

    this.lowerJaw = new THREE.Group();
    const lMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 24), enzMat);
    lMesh.scale.set(1.55, 0.62, 0.92);
    lMesh.position.set(-0.42, -0.22, 0);
    lMesh.castShadow = true;
    this.lowerJaw.add(lMesh);
    this.lowerJaw.position.set(0.38, -0.1, 0);

    // Subtle pocket highlight rim
    const pocketGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.024, 14, 36),
      new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.5 }),
    );
    pocketGlow.rotation.y = Math.PI / 2;
    pocketGlow.position.set(-0.02, 0.02, 0);

    this.enzymeGroup.add(backBody, this.upperJaw, this.lowerJaw, pocketGlow);
    this.enzymeGroup.position.set(0.28, 0.04, 0);
    this.root.add(this.enzymeGroup);

    // Substrate dimer (cleavable bond between teal & indigo lobes)
    this.subLeft = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 22, 22),
      new THREE.MeshPhysicalMaterial({ color: '#14b8a6', roughness: 0.22, clearcoat: 0.8 }),
    );
    this.subRight = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 22, 22),
      new THREE.MeshPhysicalMaterial({ color: '#6366f1', roughness: 0.22, clearcoat: 0.8 }),
    );
    this.subBond = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25 }),
    );
    this.subLeft.position.y = 0.12;
    this.subRight.position.y = -0.12;
    this.substrateGroup.add(this.subLeft, this.subRight, this.subBond);
    this.substrateGroup.position.set(-0.9, 0.04, 0);
    this.root.add(this.substrateGroup);

    // Competitive inhibitor pill (crimson)
    this.inhibitor = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.26, 10, 20),
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.22,
        roughness: 0.2,
        clearcoat: 0.82,
      }),
    );
    this.inhibitor.position.set(-0.75, -0.52, 0.18);
    this.inhibitor.visible = false;
    this.root.add(this.inhibitor);

    // 3D Energy Hill Curves behind the enzyme showing E_a reduction
    const makeHill = (peak: number, color: string) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const x = -1.2 + u * 2.4;
        const base = 0.18 - u * 0.26;
        const bump = peak * Math.exp(-Math.pow((u - 0.5) / 0.18, 2));
        pts.push(new THREE.Vector3(x, base + bump - 0.42, -0.78));
      }
      return new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color }),
      );
    };
    this.energyHillUncat = makeHill(0.95, '#ef4444');
    this.energyHillCat = makeHill(0.95, '#10b981');
    this.hillMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshPhysicalMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.65 }),
    );
    this.root.add(this.energyHillUncat, this.energyHillCat, this.hillMarker);

    parent.add(this.root);
    this.updateEnergyHill();
  }

  public setDock(progress: number): void {
    this.dockTo = Math.max(0, Math.min(1, progress));
  }

  public setBarrierDrop(drop: number): void {
    this.barrierDropTo = Math.max(0, Math.min(1, drop));
  }

  public setInhibitor(level: number): void {
    this.inhibitTo = Math.max(0, Math.min(1, level));
    this.inhibitor.visible = level > 0.02;
  }

  public setHillsVisible(show: boolean): void {
    this.showHills = show;
    this.energyHillUncat.visible = show;
    this.energyHillCat.visible = show;
    this.hillMarker.visible = show;
  }

  public setReactionSpeed(hz: number): void {
    this.rateHz = Math.max(0.2, Math.min(3.0, hz));
  }

  private updateEnergyHill(): void {
    const pos = this.energyHillCat.geometry.getAttribute('position') as THREE.BufferAttribute;
    const peak = 0.95 - this.barrierDrop * 0.62;
    for (let i = 0; i < pos.count; i++) {
      const u = i / (pos.count - 1);
      const base = 0.18 - u * 0.26;
      const bump = peak * Math.exp(-Math.pow((u - 0.5) / 0.18, 2));
      pos.setY(i, base + bump - 0.42);
    }
    pos.needsUpdate = true;

    const mu = (this.clock * 0.22 * this.rateHz) % 1;
    const mx = -1.2 + mu * 2.4;
    const mBase = 0.18 - mu * 0.26;
    const mBump = peak * Math.exp(-Math.pow((mu - 0.5) / 0.18, 2));
    this.hillMarker.position.set(mx, mBase + mBump - 0.42, -0.78);
  }

  public update(dt: number): void {
    this.clock += dt;
    this.dock += (this.dockTo - this.dock) * Math.min(1, dt * 5);
    this.barrierDrop += (this.barrierDropTo - this.barrierDrop) * Math.min(1, dt * 5);
    this.inhibit += (this.inhibitTo - this.inhibit) * Math.min(1, dt * 5);

    if (this.showHills) this.updateEnergyHill();

    // Competitive inhibitor slides straight into active site cleft
    if (this.inhibitor.visible) {
      this.inhibitor.position.set(
        THREE.MathUtils.lerp(-0.85, 0.18, this.inhibit),
        THREE.MathUtils.lerp(-0.56, 0.04, this.inhibit),
        THREE.MathUtils.lerp(0.18, 0, this.inhibit),
      );
    }

    // Substrate approaches active site, gets blocked if inhibitor is high
    const effDock = this.dock * (1 - this.inhibit * 0.85);
    const sx = THREE.MathUtils.lerp(-0.98, 0.16, effDock);
    this.substrateGroup.position.set(sx, 0.04 + Math.sin(this.clock * 2.2) * 0.025 * (1 - effDock), 0);

    // Cleave slightly when docked past 0.78 (transition state -> products)
    const split = effDock > 0.75 ? (effDock - 0.75) / 0.25 : 0;
    this.subLeft.position.y = 0.12 + split * 0.18;
    this.subRight.position.y = -0.12 - split * 0.18;
    this.subBond.scale.setScalar(Math.max(0.01, 1 - split));

    // Hinged induced-fit jaws close smoothly around docked substrate
    const clamp = effDock * 0.28 * (1 - split * 0.6) + this.inhibit * 0.12;
    this.upperJaw.rotation.z = clamp;
    this.lowerJaw.rotation.z = -clamp;
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.3, -0.65, -0.85),
      new THREE.Vector3(1.25, 0.8, 0.75),
    ];
  }
}

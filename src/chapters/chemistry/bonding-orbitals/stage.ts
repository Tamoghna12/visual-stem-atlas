import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type ChemMode = 'shells' | 'valence' | 'ionic' | 'covalent' | 'polarity';

function makeNucleusCluster(color: string, radius: number): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 28),
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.22,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.86,
    }),
  );
  shell.castShadow = true;
  g.add(shell);

  // Inner proton/neutron cluster visible through translucent shell
  const nucleonGeo = new THREE.SphereGeometry(radius * 0.26, 12, 12);
  const protonMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 });
  const neutronMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4 });
  const offsets = [
    [0.2, 0.15, 0.1],
    [-0.18, 0.12, -0.14],
    [0.08, -0.2, 0.12],
    [-0.12, -0.14, 0.18],
    [0.14, 0.05, -0.2],
  ];
  offsets.forEach(([x, y, z], i) => {
    const n = new THREE.Mesh(nucleonGeo, i % 2 === 0 ? protonMat : neutronMat);
    n.position.set(x * radius, y * radius, z * radius);
    g.add(n);
  });
  return g;
}

export class ChemistryStage {
  public readonly root = new THREE.Group();
  private atomLeft: THREE.Group;
  private atomRight: THREE.Group;
  private ringLeft: THREE.Mesh;
  private ringLeftTilt: THREE.Mesh;
  private ringRight: THREE.Mesh;
  private ringRightTilt: THREE.Mesh;
  private valenceElectron: THREE.Group;
  private sharedElectrons: THREE.Group[] = [];
  private bondCloud: THREE.Mesh;
  private dipoleCloud: THREE.Mesh;
  private waterGroup = new THREE.Group();
  private waterCloudNeg: THREE.Mesh;
  private waterHydrogens: THREE.Mesh[] = [];

  private mode: ChemMode = 'valence';
  private param = 0;
  private paramTo = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'ChemistryStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#f4f2ec' }));

    this.atomLeft = makeNucleusCluster('#f59e0b', 0.24);
    this.atomRight = makeNucleusCluster('#14b8a6', 0.28);
    this.atomLeft.position.set(-0.62, 0.14, 0);
    this.atomRight.position.set(0.62, 0.14, 0);
    this.root.add(this.atomLeft, this.atomRight);

    const ringMat = new THREE.MeshPhysicalMaterial({
      color: '#94a3b8',
      roughness: 0.3,
      transparent: true,
      opacity: 0.48,
    });
    this.ringLeft = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 12, 64), ringMat);
    this.ringLeftTilt = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.009, 10, 64), ringMat);
    this.ringLeftTilt.rotation.set(0.9, 0.5, 0);
    this.atomLeft.add(this.ringLeft, this.ringLeftTilt);

    this.ringRight = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.012, 12, 64), ringMat);
    this.ringRightTilt = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.009, 10, 64), ringMat);
    this.ringRightTilt.rotation.set(-0.85, 0.45, 0);
    this.atomRight.add(this.ringRight, this.ringRightTilt);

    const makeElectron = () => {
      const eg = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.056, 18, 18),
        new THREE.MeshPhysicalMaterial({
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 0.65,
          roughness: 0.15,
          clearcoat: 0.9,
        }),
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.008, 8, 28),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.6 }),
      );
      eg.add(core, halo);
      return eg;
    };

    this.valenceElectron = makeElectron();
    this.root.add(this.valenceElectron);

    for (let i = 0; i < 2; i++) {
      const e = makeElectron();
      e.visible = false;
      this.sharedElectrons.push(e);
      this.root.add(e);
    }

    // Covalent molecular orbital cloud
    this.bondCloud = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.65, 16, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        roughness: 0.15,
        transparent: true,
        opacity: 0.18,
        clearcoat: 0.9,
      }),
    );
    this.bondCloud.rotation.z = Math.PI / 2;
    this.bondCloud.position.set(0, 0.14, 0);
    this.bondCloud.visible = false;
    this.root.add(this.bondCloud);

    // Polarity δ⁻ cloud
    this.dipoleCloud = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 32, 32),
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.18,
        roughness: 0.2,
      }),
    );
    this.dipoleCloud.position.set(0.62, 0.14, 0);
    this.dipoleCloud.visible = false;
    this.root.add(this.dipoleCloud);

    // Sculpted 3D Bent Water Molecule (104.5°) for Polarity mode
    const oxy = makeNucleusCluster('#ef4444', 0.24);
    this.waterCloudNeg = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 28, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.16,
        roughness: 0.2,
      }),
    );
    this.waterCloudNeg.position.y = 0.08;
    this.waterGroup.add(oxy, this.waterCloudNeg);

    const halfAngle = (104.5 * Math.PI) / 360;
    const bondLen = 0.62;
    for (const sign of [-1, 1]) {
      const hx = sign * Math.sin(halfAngle) * bondLen;
      const hy = -Math.cos(halfAngle) * bondLen;

      const hyd = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.2, clearcoat: 0.85 }),
      );
      hyd.position.set(hx, hy, 0);
      hyd.castShadow = true;

      const bond = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, bondLen, 16),
        new THREE.MeshPhysicalMaterial({ color: '#cbd5e1', roughness: 0.28, clearcoat: 0.6 }),
      );
      bond.position.set(hx * 0.5, hy * 0.5, 0);
      bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(hx, hy, 0).normalize());

      const hCloud = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 20, 20),
        new THREE.MeshPhysicalMaterial({ color: '#38bdf8', transparent: true, opacity: 0.14, roughness: 0.2 }),
      );
      hCloud.position.copy(hyd.position);
      this.waterHydrogens.push(hCloud);
      this.waterGroup.add(hyd, bond, hCloud);
    }

    this.waterGroup.position.set(0, 0.22, 0);
    this.waterGroup.visible = false;
    this.root.add(this.waterGroup);

    parent.add(this.root);
  }

  public setMode(mode: ChemMode): void {
    this.mode = mode;
    this.param = 0;
    this.paramTo = 0;

    const isPolarity = mode === 'polarity';
    this.atomLeft.visible = !isPolarity;
    this.atomRight.visible = !isPolarity;
    this.valenceElectron.visible = mode === 'shells' || mode === 'valence' || mode === 'ionic';
    this.sharedElectrons.forEach((e) => {
      e.visible = mode === 'covalent';
    });
    this.bondCloud.visible = mode === 'covalent';
    this.dipoleCloud.visible = false;
    this.waterGroup.visible = isPolarity;
  }

  public setParam(t: number): void {
    this.paramTo = Math.max(0, Math.min(1, t));
  }

  public update(dt: number): void {
    this.clock += dt;
    this.param += (this.paramTo - this.param) * Math.min(1, dt * 5);

    this.ringLeftTilt.rotation.z = this.clock * 0.35;
    this.ringRightTilt.rotation.z = -this.clock * 0.3;

    if (this.mode === 'shells' || this.mode === 'valence') {
      this.atomLeft.position.set(-0.56, 0.14, 0);
      this.atomRight.position.set(0.56, 0.14, 0);
      const a = this.clock * 2.2;
      this.valenceElectron.position.set(-0.56 + Math.cos(a) * 0.46, 0.14 + Math.sin(a) * 0.46, 0);
    } else if (this.mode === 'ionic') {
      const dist = 0.65 - this.param * 0.2;
      this.atomLeft.position.set(-dist, 0.14, 0);
      this.atomRight.position.set(dist, 0.14, 0);
      const orbitCenter = THREE.MathUtils.lerp(-dist, dist, this.param);
      const orbitRad = THREE.MathUtils.lerp(0.46, 0.54, this.param);
      const a = this.clock * 2.8;
      this.valenceElectron.position.set(orbitCenter + Math.cos(a) * orbitRad, 0.14 + Math.sin(a) * orbitRad, 0);
    } else if (this.mode === 'covalent') {
      const dist = 0.66 - this.param * 0.24;
      this.atomLeft.position.set(-dist, 0.14, 0);
      this.atomRight.position.set(dist, 0.14, 0);
      this.bondCloud.scale.set(1, 0.7 + this.param * 0.5, 1 + this.param * 0.35);
      (this.bondCloud.material as THREE.MeshPhysicalMaterial).opacity = 0.12 + this.param * 0.24;
      this.sharedElectrons.forEach((e, idx) => {
        const a = this.clock * 3.1 + idx * Math.PI;
        e.position.set(Math.cos(a) * 0.26, 0.14 + Math.sin(a) * 0.19, Math.sin(a * 0.5) * 0.08);
      });
    } else if (this.mode === 'polarity') {
      this.waterGroup.rotation.y = Math.sin(this.clock * 0.55) * 0.22;
      this.waterCloudNeg.scale.setScalar(0.8 + this.param * 0.6);
      (this.waterCloudNeg.material as THREE.MeshPhysicalMaterial).opacity = 0.12 + this.param * 0.32;
      for (const hc of this.waterHydrogens) {
        (hc.material as THREE.MeshPhysicalMaterial).opacity = 0.08 + this.param * 0.28;
      }
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.2, -0.5, -0.7),
      new THREE.Vector3(1.2, 0.75, 0.7),
    ];
  }
}

import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

/**
 * Interactive 3D mRNA Vaccine & Lipid Nanoparticle (LNP) stage:
 * - Translucent splitting Lipid Nanoparticle shell (top + bottom halves)
 * - Coiled mRNA strand with glowing 5' Cap (amber), coding sequence (teal/m1Ψ), and Poly-A Tail (indigo)
 * - pH-responsive ionizable lipid nodes (cool cyan at pH 7.4 -> positively charged glowing coral/gold at pH 5.5)
 * - Y-shaped antibody cluster + antigen spike rising during Immune Memory episode
 */
export class MrnaStage {
  public readonly root = new THREE.Group();
  private lnpTop: THREE.Group;
  private lnpBot: THREE.Group;
  private lipidNodes: THREE.Mesh[] = [];
  private mrnaGroup = new THREE.Group();
  private capSphere: THREE.Mesh;
  private tailBeads: THREE.Mesh[] = [];
  private antigenGroup = new THREE.Group();
  private antibodyGroup = new THREE.Group();

  private pH = 7.4;
  private pHTo = 7.4;
  private shellOpen = 0;
  private shellOpenTo = 0;
  private shieldLevel = 0; // 0 = unmodified, 1 = stabilized m1Ψ
  private immunity = 0;
  private immunityTo = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'MrnaStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef5f8' }));

    // ─── Lipid Nanoparticle Hemispheres ─────────────────────────────
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      emissive: '#0284c7',
      emissiveIntensity: 0.12,
      roughness: 0.18,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    });
    this.lnpTop = new THREE.Group();
    this.lnpBot = new THREE.Group();
    const topDome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
    const botDome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellMat);
    this.lnpTop.add(topDome);
    this.lnpBot.add(botDome);

    // Ionizable lipid spheres studding both shells
    const nodeGeo = new THREE.SphereGeometry(0.062, 14, 14);
    for (let i = 0; i < 16; i++) {
      const phi = i < 8 ? 0.85 : Math.PI - 0.85;
      const theta = ((i % 8) / 8) * Math.PI * 2;
      const m = new THREE.Mesh(
        nodeGeo,
        new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.2, roughness: 0.22, clearcoat: 0.8 }),
      );
      m.position.setFromSphericalCoords(0.72, phi, theta);
      this.lipidNodes.push(m);
      (i < 8 ? this.lnpTop : this.lnpBot).add(m);
    }
    this.root.add(this.lnpTop, this.lnpBot);

    // ─── Coiled mRNA Strand + 5' Cap + Poly-A Tail ──────────────────
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const a = u * Math.PI * 3.5;
      pts.push(new THREE.Vector3((u - 0.5) * 0.92, Math.sin(a) * 0.14, Math.cos(a) * 0.14));
    }
    const mrnaStrand = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.032, 12, false),
      new THREE.MeshPhysicalMaterial({ color: '#14b8a6', emissive: '#0d9488', emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 0.8 }),
    );
    this.capSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 18, 18),
      new THREE.MeshPhysicalMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.45, roughness: 0.2 }),
    );
    this.capSphere.position.copy(pts[0]);

    for (let t = 0; t < 4; t++) {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 12, 12),
        new THREE.MeshPhysicalMaterial({ color: '#6366f1', emissive: '#4f46e5', emissiveIntensity: 0.3, roughness: 0.25 }),
      );
      bead.position.set(pts[pts.length - 1].x + 0.06 + t * 0.085, pts[pts.length - 1].y, pts[pts.length - 1].z);
      this.tailBeads.push(bead);
      this.mrnaGroup.add(bead);
    }
    this.mrnaGroup.add(mrnaStrand, this.capSphere);
    this.root.add(this.mrnaGroup);

    // ─── Antigen Spike + Y-shaped Antibodies (Ep 4) ─────────────────
    const spikeMat = new THREE.MeshPhysicalMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.25, roughness: 0.25, clearcoat: 0.7 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.36, 14), spikeMat);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), spikeMat);
    crown.position.y = 0.24;
    this.antigenGroup.add(stem, crown);
    this.antigenGroup.position.set(-0.52, 0.08, 0);
    this.antigenGroup.visible = false;
    this.root.add(this.antigenGroup);

    const makeAntibody = (x: number, y: number) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.25, roughness: 0.2 });
      const base = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 10), mat);
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 6, 10), mat);
      armL.position.set(-0.06, 0.11, 0);
      armL.rotation.z = 0.65;
      const armR = armL.clone();
      armR.position.x = 0.06;
      armR.rotation.z = -0.65;
      g.add(base, armL, armR);
      g.position.set(x, y, 0);
      return g;
    };
    this.antibodyGroup.add(
      makeAntibody(0.45, 0.28),
      makeAntibody(0.68, -0.05),
      makeAntibody(0.38, -0.26),
    );
    this.antibodyGroup.visible = false;
    this.root.add(this.antibodyGroup);

    parent.add(this.root);
  }

  public setPH(val: number): void {
    this.pHTo = Math.max(5.0, Math.min(7.6, val));
  }

  public setShellOpen(open: number): void {
    this.shellOpenTo = Math.max(0, Math.min(1, open));
  }

  public setShield(level: number): void {
    this.shieldLevel = Math.max(0, Math.min(1, level));
  }

  public setImmunity(level: number): void {
    this.immunityTo = Math.max(0, Math.min(1, level));
    const show = level > 0.02;
    this.antigenGroup.visible = show;
    this.antibodyGroup.visible = show;
    this.lnpTop.visible = !show;
    this.lnpBot.visible = !show;
    this.mrnaGroup.visible = !show;
  }

  public update(dt: number): void {
    this.clock += dt;
    this.pH += (this.pHTo - this.pH) * Math.min(1, dt * 5);
    this.shellOpen += (this.shellOpenTo - this.shellOpen) * Math.min(1, dt * 5);
    this.immunity += (this.immunityTo - this.immunity) * Math.min(1, dt * 4.5);

    // Acidic endosome (pH 5.5) turns ionizable lipids glowing amber-coral (+) & splits shell
    const acidT = THREE.MathUtils.clamp((7.4 - this.pH) / 1.9, 0, 1);
    const open = Math.max(this.shellOpen, acidT * 0.9);
    this.lnpTop.position.y = open * 0.42;
    this.lnpBot.position.y = -open * 0.42;
    this.lnpTop.rotation.y = this.clock * 0.25;
    this.lnpBot.rotation.y = -this.clock * 0.2;

    this.lipidNodes.forEach((n) => {
      const m = n.material as THREE.MeshPhysicalMaterial;
      m.color.setHSL(0.55 - acidT * 0.48, 0.85, 0.54);
      m.emissive.setHSL(0.55 - acidT * 0.48, 0.9, 0.42);
      m.emissiveIntensity = 0.2 + acidT * 0.7;
    });

    // mRNA floats upward slightly as LNP opens & glows greener with m1Ψ modification
    this.mrnaGroup.position.y = open * 0.14 + Math.sin(this.clock * 2.1) * 0.03;
    this.capSphere.scale.setScalar(0.75 + this.shieldLevel * 0.5);
    this.tailBeads.forEach((b, i) => {
      b.scale.setScalar(0.7 + this.shieldLevel * 0.5);
      b.position.y = Math.sin(this.clock * 3 + i) * 0.03;
    });

    if (this.antigenGroup.visible) {
      this.antigenGroup.rotation.y = this.clock * 0.7;
      this.antibodyGroup.position.x = THREE.MathUtils.lerp(0.6, -0.35, this.immunity);
      this.antibodyGroup.scale.setScalar(0.6 + this.immunity * 0.5);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.15, -0.9, -0.9),
      new THREE.Vector3(1.15, 0.95, 0.9),
    ];
  }
}

import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type EpigeneticsMode = 'chromatin' | 'toggle' | 'oscillator';

/**
 * Interactive 3D Epigenetics & Gene Circuits stage featuring:
 * - Chromatin mode: 3 histone nucleosome spools wrapped in glowing DNA that spread/pack via acetylation & methylation marks
 * - Toggle mode: Two mutually repressing glowing gene nodes (A ⊣ B, B ⊣ A) shifting smoothly between State A and State B
 * - Oscillator mode: 3-gene Repressilator ring (A ⊣ B ⊣ C ⊣ A) cycling in sustained phase-shifted waves
 */
export class EpigeneticsStage {
  public readonly root = new THREE.Group();
  private chromatinGroup = new THREE.Group();
  private toggleGroup = new THREE.Group();
  private oscGroup = new THREE.Group();

  private nucleosomes: THREE.Group[] = [];
  private methylTags: THREE.Mesh[] = [];
  private dnaBridge: THREE.Mesh;

  private nodeA: THREE.Mesh;
  private nodeB: THREE.Mesh;
  private oscNodes: THREE.Mesh[] = [];
  private oscHalos: THREE.Mesh[] = [];

  private mode: EpigeneticsMode = 'chromatin';
  private openness = 0.5;
  private opennessTo = 0.5;
  private methylation = 0;
  private methylationTo = 0;
  private toggleBias = 0; // -1 = Gene A ON, +1 = Gene B ON
  private toggleBiasTo = 0;
  private oscSpeed = 1.0;
  private clock = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'EpigeneticsStage';
    this.root.add(ensureStudioEnvironment(scene, renderer, { background: '#eef7f5' }));

    // ─── Mode 1: Chromatin & Histone Acetylation ────────────────────
    const histoneMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      roughness: 0.3,
      clearcoat: 0.6,
    });
    const wrapMat = new THREE.MeshPhysicalMaterial({
      color: '#14b8a6',
      emissive: '#0d9488',
      emissiveIntensity: 0.2,
      roughness: 0.22,
      clearcoat: 0.78,
    });
    const acetylMat = new THREE.MeshPhysicalMaterial({
      color: '#10b981',
      emissive: '#059669',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const methylMat = new THREE.MeshPhysicalMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });

    for (let i = 0; i < 3; i++) {
      const nGroup = new THREE.Group();
      const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 24), histoneMat);
      spool.rotation.x = Math.PI / 2;
      spool.castShadow = true;

      const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 12, 36), wrapMat);
      wrap1.position.z = 0.07;
      const wrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 12, 36), wrapMat);
      wrap2.position.z = -0.07;

      const acetylTag = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), acetylMat);
      acetylTag.position.set(0.24, 0.24, 0.14);
      acetylTag.name = 'acetyl';

      const methylTag = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), methylMat);
      methylTag.position.set(-0.22, 0.28, 0.14);
      methylTag.visible = false;
      this.methylTags.push(methylTag);

      nGroup.add(spool, wrap1, wrap2, acetylTag, methylTag);
      this.nucleosomes.push(nGroup);
      this.chromatinGroup.add(nGroup);
    }

    this.dnaBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 2.2, 12),
      wrapMat,
    );
    this.dnaBridge.rotation.z = Math.PI / 2;
    this.chromatinGroup.add(this.dnaBridge);
    this.root.add(this.chromatinGroup);

    // ─── Mode 2: Bistable Toggle Switch (A ⊣ B, B ⊣ A) ──────────────
    this.nodeA = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 28, 28),
      new THREE.MeshPhysicalMaterial({ color: '#14b8a6', emissive: '#0d9488', emissiveIntensity: 0.4, roughness: 0.2, clearcoat: 0.8 }),
    );
    this.nodeA.position.set(-0.78, 0.08, 0);
    this.nodeB = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 28, 28),
      new THREE.MeshPhysicalMaterial({ color: '#6366f1', emissive: '#4f46e5', emissiveIntensity: 0.4, roughness: 0.2, clearcoat: 0.8 }),
    );
    this.nodeB.position.set(0.78, 0.08, 0);

    const makeRepressBar = (y: number, color: string) => {
      const m = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 1.0, 6, 12),
        new THREE.MeshStandardMaterial({ color, roughness: 0.3 }),
      );
      m.rotation.z = Math.PI / 2;
      m.position.y = y;
      return m;
    };
    this.toggleGroup.add(
      this.nodeA,
      this.nodeB,
      makeRepressBar(0.28, '#14b8a6'),
      makeRepressBar(-0.12, '#6366f1'),
    );
    this.toggleGroup.visible = false;
    this.root.add(this.toggleGroup);

    // ─── Mode 3: 3-Gene Repressilator Ring ───────────────────────────
    const oscColors = ['#14b8a6', '#f59e0b', '#6366f1'];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(ang) * 0.72;
      const y = Math.sin(ang) * 0.56 + 0.08;
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: oscColors[i], emissive: oscColors[i], emissiveIntensity: 0.4, roughness: 0.2, clearcoat: 0.8 }),
      );
      node.position.set(x, y, 0);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.022, 12, 32),
        new THREE.MeshBasicMaterial({ color: oscColors[i], transparent: true, opacity: 0.5 }),
      );
      halo.position.set(x, y, 0);
      this.oscNodes.push(node);
      this.oscHalos.push(halo);
      this.oscGroup.add(node, halo);
    }
    const ringTrack = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.016, 10, 48),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4 }),
    );
    ringTrack.position.y = 0.08;
    this.oscGroup.add(ringTrack);
    this.oscGroup.visible = false;
    this.root.add(this.oscGroup);

    parent.add(this.root);
  }

  public setMode(mode: EpigeneticsMode): void {
    this.mode = mode;
    this.chromatinGroup.visible = mode === 'chromatin';
    this.toggleGroup.visible = mode === 'toggle';
    this.oscGroup.visible = mode === 'oscillator';
  }

  public setOpenness(v: number): void {
    this.opennessTo = Math.max(0, Math.min(1, v));
  }

  public setMethylation(v: number): void {
    this.methylationTo = Math.max(0, Math.min(1, v));
  }

  public setToggleBias(b: number): void {
    this.toggleBiasTo = Math.max(-1, Math.min(1, b));
  }

  public setOscillatorSpeed(s: number): void {
    this.oscSpeed = Math.max(0.2, Math.min(3.0, s));
  }

  public getOscValues(): [number, number, number] {
    const w = this.clock * 1.45 * this.oscSpeed;
    return [
      0.5 + 0.48 * Math.sin(w),
      0.5 + 0.48 * Math.sin(w - (2 * Math.PI) / 3),
      0.5 + 0.48 * Math.sin(w - (4 * Math.PI) / 3),
    ];
  }

  public update(dt: number): void {
    this.clock += dt;
    this.openness += (this.opennessTo - this.openness) * Math.min(1, dt * 5);
    this.methylation += (this.methylationTo - this.methylation) * Math.min(1, dt * 5);
    this.toggleBias += (this.toggleBiasTo - this.toggleBias) * Math.min(1, dt * 5);

    if (this.mode === 'chromatin') {
      const effOpen = Math.max(0, this.openness * (1 - this.methylation * 0.72));
      const spacing = THREE.MathUtils.lerp(0.54, 0.96, effOpen);
      this.nucleosomes.forEach((n, i) => {
        n.position.x = (i - 1) * spacing;
        n.position.y = Math.sin(this.clock * 1.8 + i) * 0.025 * effOpen;
        const acetyl = n.getObjectByName('acetyl')!;
        acetyl.scale.setScalar(0.4 + effOpen * 1.1);
      });
      this.methylTags.forEach((m) => {
        m.visible = this.methylation > 0.08;
        m.scale.setScalar(0.4 + this.methylation * 1.15);
        m.rotation.y = this.clock * 1.5;
      });
      this.dnaBridge.scale.y = spacing / 1.05;
    } else if (this.mode === 'toggle') {
      const aStrength = THREE.MathUtils.clamp(0.5 - this.toggleBias * 0.48, 0.08, 1);
      const bStrength = THREE.MathUtils.clamp(0.5 + this.toggleBias * 0.48, 0.08, 1);
      this.nodeA.scale.setScalar(0.65 + aStrength * 0.65);
      this.nodeB.scale.setScalar(0.65 + bStrength * 0.65);
      (this.nodeA.material as THREE.MeshPhysicalMaterial).emissiveIntensity = aStrength * 0.95;
      (this.nodeB.material as THREE.MeshPhysicalMaterial).emissiveIntensity = bStrength * 0.95;
    } else {
      const vals = this.getOscValues();
      vals.forEach((v, i) => {
        this.oscNodes[i].scale.setScalar(0.62 + v * 0.65);
        (this.oscNodes[i].material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.1 + v * 0.95;
        this.oscHalos[i].scale.setScalar(0.85 + v * 0.35);
      });
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.65, -0.65),
      new THREE.Vector3(1.35, 0.72, 0.65),
    ];
  }
}

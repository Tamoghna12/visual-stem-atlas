import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type AtpMode = 'etc' | 'gradient' | 'turbine' | 'uncoupler';

interface ProtonParticle {
  mesh: THREE.Mesh;
  lane: 'pump' | 'turbine' | 'leak';
  t: number;
  speed: number;
  offsetX: number;
  offsetZ: number;
}

interface AtpBurst {
  mesh: THREE.Mesh;
  age: number;
  dir: THREE.Vector3;
  active: boolean;
}

export class AtpSynthaseStage {
  public readonly root: THREE.Group;
  private mode: AtpMode = 'turbine';
  private electronFlow = 0.85;
  private protonGradient = 0.85;
  private uncoupler = 0;

  private rotorGroup = new THREE.Group();
  private f1Lobes: THREE.Mesh[] = [];
  private electronBeads: THREE.Mesh[] = [];
  private protons: ProtonParticle[] = [];
  private atpBursts: AtpBurst[] = [];
  private leakChannel: THREE.Mesh;
  private heatGlow: THREE.Mesh;
  private oxygenOrb: THREE.Mesh;
  private etcGroup = new THREE.Group();
  private turbineGroup = new THREE.Group();

  private time = 0;
  private rotorAngle = 0;
  private burstCooldown = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'AtpSynthaseStage';
    parent.add(this.root);

    // Inner mitochondrial membrane bilayer slab (y = 0.12)
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f766e,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      transmission: 0.25,
    });
    const membrane = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.24, 1.25), membraneMat);
    membrane.position.set(0, 0.12, 0);
    this.root.add(membrane);

    // Top & bottom lipid headgroup trim rails
    const headMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.45 });
    for (const dy of [0.24, 0.0]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.032, 1.27), headMat);
      trim.position.set(0, dy, 0);
      this.root.add(trim);
    }

    // --- Left: Electron Transport Chain (Complexes I, III, IV) ---
    this.root.add(this.etcGroup);
    const complexSpecs = [
      { x: -1.18, h: 0.56, r: 0.17, color: 0x6366f1 }, // Complex I
      { x: -0.74, h: 0.5, r: 0.15, color: 0x8b5cf6 },  // Complex III
      { x: -0.32, h: 0.52, r: 0.16, color: 0x0ea5e9 }, // Complex IV
    ];
    for (const spec of complexSpecs) {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.32,
        metalness: 0.15,
      });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(spec.r, spec.h * 0.45, 8, 16), mat);
      body.position.set(spec.x, 0.12, 0);
      this.etcGroup.add(body);
    }

    // Glowing yellow electrons zipping along the ETC
    const eMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    for (let i = 0; i < 4; i++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), eMat);
      this.etcGroup.add(bead);
      this.electronBeads.push(bead);
    }

    // Oxygen terminal electron acceptor orb next to Complex IV
    this.oxygenOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 18),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      }),
    );
    this.oxygenOrb.position.set(-0.18, -0.32, 0.18);
    this.etcGroup.add(this.oxygenOrb);

    // --- Middle: Uncoupler / UCP1 Leak Channel (hidden until uncoupler > 0) ---
    this.leakChannel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.36, 18, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.4,
        roughness: 0.3,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      }),
    );
    this.leakChannel.position.set(0.18, 0.12, 0);
    this.root.add(this.leakChannel);

    this.heatGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.heatGlow.position.set(0.18, -0.26, 0);
    this.root.add(this.heatGlow);

    // --- Right: F₀F₁ ATP Synthase Rotary Motor (x = 0.88) ---
    this.turbineGroup.position.set(0.88, 0, 0);
    this.root.add(this.turbineGroup);

    // Spinning rotor assembly (F₀ c-ring + central γ-stalk)
    this.turbineGroup.add(this.rotorGroup);
    const cRingMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.25 });
    const cCount = 10;
    for (let i = 0; i < cCount; i++) {
      const a = (i / cCount) * Math.PI * 2;
      const sub = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 12), cRingMat);
      sub.position.set(Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22);
      this.rotorGroup.add(sub);
    }

    // Asymmetric central γ-shaft protruding down into F₁
    const gammaMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.3 });
    const gammaShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.68, 14), gammaMat);
    gammaShaft.position.set(0.02, -0.26, 0);
    gammaShaft.rotation.z = 0.08;
    this.rotorGroup.add(gammaShaft);

    // F₁ catalytic hexamer head (3 α + 3 β alternating lobes suspended in matrix below membrane)
    const alphaMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.34, metalness: 0.12 });
    const betaMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.18 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const isBeta = i % 2 === 0;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 16), isBeta ? betaMat.clone() : alphaMat);
      lobe.scale.set(0.88, 1.22, 0.88);
      lobe.position.set(Math.cos(a) * 0.22, -0.58, Math.sin(a) * 0.22);
      lobe.userData = { baseAngle: a, isBeta };
      this.turbineGroup.add(lobe);
      this.f1Lobes.push(lobe);
    }

    // External stator arm anchoring F₁ head to F₀ membrane a-subunit
    const statorMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.3 });
    const statorArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 10), statorMat);
    statorArm.position.set(0.36, -0.22, 0);
    this.turbineGroup.add(statorArm);

    const statorCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.1), statorMat);
    statorCap.position.set(0.17, -0.78, 0);
    this.turbineGroup.add(statorCap);

    // --- Streaming H⁺ Protons (pumped up at ETC, flowing down through F₀ or leak channel) ---
    const protonMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    });
    const lanes: Array<'pump' | 'turbine' | 'leak'> = ['pump', 'pump', 'pump', 'pump', 'pump', 'pump', 'turbine', 'turbine', 'turbine', 'turbine', 'turbine', 'turbine', 'leak', 'leak', 'leak', 'leak'];
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i];
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), protonMat);
      this.root.add(mesh);
      this.protons.push({
        mesh,
        lane,
        t: (i * 0.23) % 1,
        speed: 0.45 + (i % 3) * 0.1,
        offsetX: lane === 'pump' ? -1.18 + (i % 3) * 0.43 : lane === 'turbine' ? 0.88 + ((i % 2) - 0.5) * 0.12 : 0.18 + ((i % 2) - 0.5) * 0.08,
        offsetZ: ((i % 3) - 1) * 0.12,
      });
    }

    // --- Golden ATP Bursts popping out of F₁ ---
    const atpMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), atpMat);
      mesh.visible = false;
      this.root.add(mesh);
      this.atpBursts.push({
        mesh,
        age: 0,
        dir: new THREE.Vector3(),
        active: false,
      });
    }
  }

  public setMode(m: AtpMode): void {
    this.mode = m;
  }

  public setElectronFlow(v: number): void {
    this.electronFlow = Math.max(0, Math.min(1, v));
  }

  public setProtonGradient(v: number): void {
    this.protonGradient = Math.max(0, Math.min(1, v));
  }

  public setUncoupler(v: number): void {
    this.uncoupler = Math.max(0, Math.min(1, v));
  }

  /** Effective proton-motive drive reaching ATP synthase (drained by uncoupler leak) */
  public getEffectiveTurbineDrive(): number {
    const rawDrive = Math.min(this.protonGradient, 0.25 + this.electronFlow * 0.75);
    return Math.max(0, rawDrive * (1 - this.uncoupler * 0.88));
  }

  public getRpm(): number {
    return Math.round(this.getEffectiveTurbineDrive() * 9000);
  }

  public getAtpPerSec(): number {
    return Math.round((this.getRpm() / 60) * 3); // 3 ATP per full 360° rotation
  }

  public getHeatPercent(): number {
    return Math.round(this.protonGradient * this.uncoupler * 100);
  }

  public getBounds(): THREE.Vector3[] {
    if (this.mode === 'etc') {
      return [new THREE.Vector3(-1.45, -0.65, -0.55), new THREE.Vector3(0.25, 0.82, 0.55)];
    }
    if (this.mode === 'turbine') {
      return [new THREE.Vector3(0.15, -0.92, -0.55), new THREE.Vector3(1.52, 0.78, 0.55)];
    }
    return [new THREE.Vector3(-1.55, -0.92, -0.6), new THREE.Vector3(1.52, 0.85, 0.6)];
  }

  public update(dt: number): void {
    this.time += dt;
    const drive = this.getEffectiveTurbineDrive();

    // 1. Animate electrons along Complexes I -> III -> IV -> O₂
    for (let i = 0; i < this.electronBeads.length; i++) {
      const b = this.electronBeads[i];
      b.visible = this.electronFlow > 0.05;
      const u = (this.time * (0.35 + this.electronFlow * 1.1) + i / this.electronBeads.length) % 1;
      const x = -1.25 + u * 1.05;
      const y = 0.12 + Math.sin(u * Math.PI * 3) * 0.14;
      b.position.set(x, y, 0.22);
    }

    // Oxygen orb pulses when accepting electrons
    const oxScale = 0.9 + Math.sin(this.time * 4) * 0.1 * this.electronFlow;
    this.oxygenOrb.scale.setScalar(oxScale);
    (this.oxygenOrb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15 + this.electronFlow * 0.65;

    // 2. Spin F₀F₁ rotor & breathe β catalytic lobes (binding-change mechanism)
    const omega = drive * 8.2;
    this.rotorAngle += dt * omega;
    this.rotorGroup.rotation.y = this.rotorAngle;

    for (let i = 0; i < this.f1Lobes.length; i++) {
      const lobe = this.f1Lobes[i];
      const { baseAngle, isBeta } = lobe.userData as { baseAngle: number; isBeta: boolean };
      const phase = Math.sin(this.rotorAngle - baseAngle);
      const radial = isBeta ? 0.22 + phase * 0.045 * drive : 0.22;
      lobe.position.set(Math.cos(baseAngle) * radial, -0.58, Math.sin(baseAngle) * radial);
      if (isBeta) {
        (lobe.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.max(0, phase) * 0.45 * drive;
        (lobe.material as THREE.MeshStandardMaterial).emissive.setHex(0xf59e0b);
      }
    }

    // 3. Uncoupler leak channel & heat glow
    (this.leakChannel.material as THREE.MeshStandardMaterial).opacity = this.uncoupler * 0.85;
    this.leakChannel.visible = this.uncoupler > 0.03;
    const heatLevel = this.protonGradient * this.uncoupler;
    (this.heatGlow.material as THREE.MeshBasicMaterial).opacity = heatLevel * (0.28 + 0.12 * Math.sin(this.time * 6));
    this.heatGlow.scale.setScalar(0.8 + heatLevel * 0.75);
    this.heatGlow.visible = heatLevel > 0.03;

    // 4. Proton particles
    for (const p of this.protons) {
      if (p.lane === 'pump') {
        p.mesh.visible = this.electronFlow > 0.08;
        p.t = (p.t + dt * p.speed * (0.2 + this.electronFlow * 1.4)) % 1;
        const y = -0.52 + p.t * 1.24; // matrix -> intermembrane space (UP)
        p.mesh.position.set(p.offsetX, y, p.offsetZ);
      } else if (p.lane === 'turbine') {
        p.mesh.visible = drive > 0.06;
        p.t = (p.t + dt * p.speed * (0.25 + drive * 1.8)) % 1;
        const y = 0.72 - p.t * 1.18; // intermembrane space -> matrix (DOWN through F₀)
        const swirl = p.t * Math.PI * 2;
        p.mesh.position.set(0.88 + Math.cos(swirl) * 0.18, y, Math.sin(swirl) * 0.18);
      } else {
        p.mesh.visible = this.uncoupler > 0.08 && this.protonGradient > 0.1;
        p.t = (p.t + dt * p.speed * (0.4 + this.uncoupler * 2.2)) % 1;
        const y = 0.72 - p.t * 1.15; // bypass leak straight down
        p.mesh.position.set(p.offsetX, y, p.offsetZ);
      }
    }

    // 5. Golden ATP bursts popping out of F₁
    this.burstCooldown -= dt;
    if (drive > 0.25 && this.burstCooldown <= 0) {
      const slot = this.atpBursts.find((b) => !b.active);
      if (slot) {
        slot.active = true;
        slot.age = 0;
        const ang = this.rotorAngle + Math.random() * 1.4;
        slot.mesh.position.set(0.88 + Math.cos(ang) * 0.25, -0.62, Math.sin(ang) * 0.25);
        slot.dir.set(Math.cos(ang) * 0.45, -0.55, Math.sin(ang) * 0.45);
        slot.mesh.visible = true;
        this.burstCooldown = Math.max(0.22, 0.9 - drive * 0.65);
      }
    }

    for (const b of this.atpBursts) {
      if (!b.active) continue;
      b.age += dt;
      b.mesh.position.addScaledVector(b.dir, dt);
      b.mesh.rotation.y += dt * 4;
      b.mesh.scale.setScalar(Math.max(0.01, 1 - b.age * 0.9));
      if (b.age > 1.05) {
        b.active = false;
        b.mesh.visible = false;
      }
    }
  }
}

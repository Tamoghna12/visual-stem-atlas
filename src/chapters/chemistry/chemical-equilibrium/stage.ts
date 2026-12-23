import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type EquilMode = 'rates' | 'le-chatelier' | 'q-vs-k' | 'haber';

interface ChamberParticle {
  mesh: THREE.Mesh;
  isProduct: boolean;
  vel: THREE.Vector3;
  phase: number;
}

export class ChemicalEquilibriumStage {
  public readonly root: THREE.Group;
  private mode: EquilMode = 'rates';

  // Simulation parameters
  private productFraction = 0.2; // 0.05 .. 0.95 (for rates mode, eq at 0.65)
  private pressureAtm = 50; // 10 .. 300 atm
  private temperatureC = 450; // 200 .. 700 °C
  private qRatio = 0.25; // 0.1 .. 4.0 (K = 1.0)
  private reactantBoost = 0; // 0 .. 1

  private ratesGroup = new THREE.Group();
  private pistonGroup = new THREE.Group();
  private gibbsGroup = new THREE.Group();
  private haberGroup = new THREE.Group();

  // Mode 1: Dynamic rates
  private rateParticles: ChamberParticle[] = [];
  private fwdArrow: THREE.Mesh;
  private revArrow: THREE.Mesh;

  // Mode 2: Le Chatelier piston
  private pistonPlate: THREE.Mesh;
  private pistonRod: THREE.Mesh;
  private gasParticles: Array<{ mesh: THREE.Mesh; isAmmonia: boolean; basePos: THREE.Vector3; phase: number }> = [];

  // Mode 3: Gibbs free energy valley (Q vs K)
  private gibbsMarble: THREE.Mesh;

  // Mode 4: Haber-Bosch reactor
  private haberChamberGlow: THREE.Mesh;
  private haberMolecules: Array<{ mesh: THREE.Mesh; isNh3: boolean; angle: number; radius: number; y: number }> = [];

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'ChemicalEquilibriumStage';
    parent.add(this.root);

    // =====================================================
    // 1. DYNAMIC EQUILIBRIUM CHAMBER (A ⇄ B)
    // =====================================================
    this.root.add(this.ratesGroup);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
    });
    const vessel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.3, 1.0), glassMat);
    vessel.position.set(0, 0.05, 0);
    this.ratesGroup.add(vessel);

    // Subtle central divider plane
    const divider = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 1.28),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
    );
    divider.rotation.y = Math.PI / 2;
    divider.position.set(0, 0.05, 0);
    this.ratesGroup.add(divider);

    // Forward (cyan, top) & Reverse (amber, bottom) rate flux bars
    this.fwdArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.25 }),
    );
    this.fwdArrow.rotation.z = Math.PI / 2;
    this.fwdArrow.position.set(0, 0.86, 0);
    this.ratesGroup.add(this.fwdArrow);

    this.revArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7, roughness: 0.25 }),
    );
    this.revArrow.rotation.z = Math.PI / 2;
    this.revArrow.position.set(0, -0.76, 0);
    this.ratesGroup.add(this.revArrow);

    // 24 molecules inside vessel (left = cyan A, right = amber B)
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.22 });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), mat);
      const x = -1.05 + ((i * 0.37) % 2.1);
      const y = -0.45 + ((i * 0.29) % 0.95);
      const z = -0.32 + ((i * 0.19) % 0.64);
      sphere.position.set(x, y, z);
      this.ratesGroup.add(sphere);
      this.rateParticles.push({
        mesh: sphere,
        isProduct: i >= 12,
        vel: new THREE.Vector3((i % 2 === 0 ? 1 : -1) * 0.45, ((i % 3) - 1) * 0.35, ((i % 5) - 2) * 0.15),
        phase: i * 0.7,
      });
    }

    // =====================================================
    // 2. LE CHATELIER PISTON CYLINDER (N₂ + 3H₂ ⇄ 2NH₃)
    // =====================================================
    this.root.add(this.pistonGroup);

    const cylWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.75, 28, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.12,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    cylWall.position.set(0, 0.05, 0);
    this.pistonGroup.add(cylWall);

    const cylBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.1, 28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 }),
    );
    cylBase.position.set(0, -0.82, 0);
    this.pistonGroup.add(cylBase);

    this.pistonPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.12, 28),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.65 }),
    );
    this.pistonPlate.position.set(0, 0.65, 0);
    this.pistonGroup.add(this.pistonPlate);

    this.pistonRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.75 }),
    );
    this.pistonRod.position.set(0, 1.1, 0);
    this.pistonGroup.add(this.pistonRod);

    // 24 gas particles: 16 reactant moles (blue/white) and 8 ammonia product slots (amber-gold)
    for (let i = 0; i < 24; i++) {
      const isAmmonia = i >= 16;
      const col = isAmmonia ? 0xf59e0b : i % 4 === 0 ? 0x3b82f6 : 0xe2e8f0;
      const rad = isAmmonia ? 0.092 : i % 4 === 0 ? 0.072 : 0.048;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 14),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: isAmmonia ? 0.45 : 0.2, roughness: 0.25 }),
      );
      const ang = i * 1.15;
      const r = 0.2 + (i % 5) * 0.12;
      const basePos = new THREE.Vector3(Math.cos(ang) * r, -0.62 + (i / 24) * 1.05, Math.sin(ang) * r);
      mesh.position.copy(basePos);
      this.pistonGroup.add(mesh);
      this.gasParticles.push({ mesh, isAmmonia, basePos, phase: i * 0.83 });
    }

    // =====================================================
    // 3. GIBBS FREE ENERGY VALLEY (Q vs K)
    // =====================================================
    this.root.add(this.gibbsGroup);

    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40; // 0..1
      const x = -1.25 + t * 2.5;
      // Asymmetric Gibbs free energy curve with minimum at x = 0 (Q = K)
      const y = 0.78 * x * x - 0.52;
      curvePts.push(new THREE.Vector3(x, y, 0));
    }
    const valleyCurve = new THREE.CatmullRomCurve3(curvePts);
    const valleyTube = new THREE.Mesh(
      new THREE.TubeGeometry(valleyCurve, 48, 0.048, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    this.gibbsGroup.add(valleyTube);

    // Equilibrium bottom marker ring at x = 0
    const eqMarker = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.022, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.8 }),
    );
    eqMarker.rotation.x = Math.PI / 2;
    eqMarker.position.set(0, -0.52, 0);
    this.gibbsGroup.add(eqMarker);

    this.gibbsMarble = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.15 }),
    );
    this.gibbsGroup.add(this.gibbsMarble);

    // =====================================================
    // 4. HABER-BOSCH CATALYTIC REACTOR (Temp vs Pressure)
    // =====================================================
    this.root.add(this.haberGroup);

    const reactorShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 1.72, 28, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        roughness: 0.25,
        metalness: 0.5,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      }),
    );
    this.haberGroup.add(reactorShell);

    // Iron catalyst bed disks inside reactor
    for (const yBed of [-0.38, 0.0, 0.38]) {
      const bed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.07, 24),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.65 }),
      );
      bed.position.set(0, yBed, 0);
      this.haberGroup.add(bed);
    }

    // Core thermal glow column
    this.haberChamberGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.62, 18),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.5, transparent: true, opacity: 0.38 }),
    );
    this.haberGroup.add(this.haberChamberGlow);

    // 20 swirling gas/ammonia molecules inside Haber reactor
    for (let i = 0; i < 20; i++) {
      const isNh3 = i % 2 === 0;
      const col = isNh3 ? 0x10b981 : 0x38bdf8;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(isNh3 ? 0.078 : 0.056, 14, 14),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.2 }),
      );
      this.haberGroup.add(m);
      this.haberMolecules.push({
        mesh: m,
        isNh3,
        angle: i * 0.9,
        radius: 0.34 + (i % 3) * 0.14,
        y: -0.68 + (i / 20) * 1.36,
      });
    }

    this.setMode('rates');
  }

  public setMode(m: EquilMode): void {
    this.mode = m;
    this.ratesGroup.visible = m === 'rates';
    this.pistonGroup.visible = m === 'le-chatelier';
    this.gibbsGroup.visible = m === 'q-vs-k';
    this.haberGroup.visible = m === 'haber';
  }

  public setProductFraction(frac: number): void {
    this.productFraction = Math.max(0.05, Math.min(0.95, frac));
  }

  public setPressure(atm: number): void {
    this.pressureAtm = Math.max(10, Math.min(300, atm));
  }

  public setTemperature(tempC: number): void {
    this.temperatureC = Math.max(200, Math.min(700, tempC));
  }

  public setQRatio(q: number): void {
    this.qRatio = Math.max(0.1, Math.min(4.0, q));
  }

  public setReactantBoost(boost: number): void {
    this.reactantBoost = Math.max(0, Math.min(1, boost));
  }

  /** Forward & reverse rates for A ⇄ B with K_eq = 1.86 (eq at 65% product) */
  public getRates(): { forward: number; reverse: number } {
    const a = 1 - this.productFraction;
    const b = this.productFraction;
    const kf = 1.86;
    const kr = 1.0;
    return {
      forward: +(kf * a).toFixed(2),
      reverse: +(kr * b).toFixed(2),
    };
  }

  /** Effective NH₃ equilibrium yield fraction (0..1) from Pressure & Temperature */
  public getHaberMetrics(): { thermoYield: number; kineticSpeed: number; netOutput: number } {
    // Exothermic: higher temp lowers K_eq, higher pressure favors 2 mol NH3 over 4 mol reactants
    const pFactor = Math.min(1, (this.pressureAtm / 200) ** 0.75);
    const tEquilFactor = Math.max(0.06, Math.min(1, 1 - (this.temperatureC - 220) / 520));
    const thermoYield = Math.min(0.95, 0.25 + 0.7 * pFactor * tEquilFactor);
    // Arrhenius kinetic speed: near zero below 340°C
    const kineticSpeed = 1 / (1 + Math.exp(-(this.temperatureC - 385) / 32));
    const netOutput = thermoYield * kineticSpeed;
    return {
      thermoYield: Math.round(thermoYield * 100),
      kineticSpeed: Math.round(kineticSpeed * 100),
      netOutput: Math.round(netOutput * 100),
    };
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.35, -0.95, -0.85), new THREE.Vector3(1.35, 1.15, 0.85)];
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.mode === 'rates') {
      const { forward, reverse } = this.getRates();
      const prodCount = Math.round(this.productFraction * this.rateParticles.length);
      this.fwdArrow.scale.set(0.5 + forward * 0.7, 0.55 + forward * 0.65, 0.5 + forward * 0.7);
      this.revArrow.scale.set(0.5 + reverse * 0.7, 0.55 + reverse * 0.65, 0.5 + reverse * 0.7);

      for (let i = 0; i < this.rateParticles.length; i++) {
        const p = this.rateParticles[i];
        const isProd = i < prodCount;
        const mat = p.mesh.material as THREE.MeshStandardMaterial;
        const hex = isProd ? 0xf59e0b : 0x38bdf8;
        mat.color.setHex(hex);
        mat.emissive.setHex(hex);

        const targetCenter = isProd ? 0.62 : -0.62;
        const px = targetCenter + Math.sin(this.time * (1.3 + (i % 4) * 0.3) + p.phase) * 0.44;
        const py = 0.05 + Math.cos(this.time * (1.1 + (i % 3) * 0.35) + p.phase * 1.4) * 0.48;
        const pz = Math.sin(this.time * 0.9 + p.phase * 2.1) * 0.32;
        p.mesh.position.set(px, py, pz);
      }
    } else if (this.mode === 'le-chatelier') {
      // Compress piston downward as pressure increases (10..300 atm)
      const pNorm = (this.pressureAtm - 10) / 290;
      const plateY = 0.72 - pNorm * 0.72; // 0.72 down to 0.0
      this.pistonPlate.position.y = plateY;
      this.pistonRod.position.y = plateY + 0.46;

      // Higher pressure shifts 4 mol gas -> 2 mol NH3 (fewer total particles, more amber NH3!)
      const shift = Math.min(1, pNorm * 0.82 + this.reactantBoost * 0.25);
      const visibleAmmonia = Math.round(shift * 8);
      const hiddenReactants = Math.round(shift * 12);
      const maxY = plateY - 0.14;
      const minY = -0.7;

      let ammoniaIdx = 0;
      let reactIdx = 0;
      for (const g of this.gasParticles) {
        if (g.isAmmonia) {
          g.mesh.visible = ammoniaIdx < visibleAmmonia;
          ammoniaIdx++;
        } else {
          g.mesh.visible = reactIdx >= hiddenReactants;
          reactIdx++;
        }
        if (g.mesh.visible) {
          const speed = 1.4 + pNorm * 2.2;
          const yNorm = 0.5 + 0.5 * Math.sin(this.time * speed + g.phase);
          g.mesh.position.set(
            g.basePos.x * (0.85 + 0.12 * Math.cos(this.time * speed + g.phase)),
            minY + yNorm * Math.max(0.18, maxY - minY),
            g.basePos.z * (0.85 + 0.12 * Math.sin(this.time * speed + g.phase)),
          );
        }
      }
    } else if (this.mode === 'q-vs-k') {
      // Map Q in [0.1, 4.0] via log2(Q) to x in [-1.1, +1.1], with Q = 1.0 at x = 0
      const logQ = Math.log2(this.qRatio); // -3.32 .. +2.0
      const x = Math.max(-1.15, Math.min(1.15, logQ * 0.42));
      const y = 0.78 * x * x - 0.52 + 0.14;
      this.gibbsMarble.position.set(x, y + Math.sin(this.time * 4) * 0.018, 0);
      const mat = this.gibbsMarble.material as THREE.MeshStandardMaterial;
      const atEq = Math.abs(this.qRatio - 1.0) <= 0.16;
      const hex = atEq ? 0x10b981 : this.qRatio < 1 ? 0x38bdf8 : 0xf43f5e;
      mat.color.setHex(hex);
      mat.emissive.setHex(hex);
    } else if (this.mode === 'haber') {
      const { netOutput, kineticSpeed } = this.getHaberMetrics();
      const tNorm = (this.temperatureC - 200) / 500;
      const glowMat = this.haberChamberGlow.material as THREE.MeshStandardMaterial;
      const glowCol = new THREE.Color().setHSL(0.08 - tNorm * 0.08, 0.9, 0.45 + tNorm * 0.18);
      glowMat.color.copy(glowCol);
      glowMat.emissive.copy(glowCol);
      glowMat.emissiveIntensity = 0.25 + tNorm * 1.1;

      const swirlSpeed = 0.25 + (kineticSpeed / 100) * 3.2;
      const activeNh3 = Math.max(1, Math.round((netOutput / 100) * 10));
      let nh3Count = 0;
      for (const m of this.haberMolecules) {
        m.angle += dt * swirlSpeed * (m.isNh3 ? 1.1 : -0.9);
        m.mesh.position.set(
          Math.cos(m.angle) * m.radius,
          m.y + Math.sin(this.time * 2 + m.angle) * 0.06,
          Math.sin(m.angle) * m.radius,
        );
        if (m.isNh3) {
          m.mesh.visible = nh3Count < activeNh3;
          nh3Count++;
        }
      }
    }
  }
}

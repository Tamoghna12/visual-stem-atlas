import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type ThermoMode = 'entropy' | 'pv-engine' | 'carnot' | 'heat-pump';

interface GasDot {
  mesh: THREE.Mesh;
  seed: number;
  homeX: number;
  homeY: number;
  homeZ: number;
}

export class ThermodynamicsStage {
  public readonly root: THREE.Group;
  private mode: ThermoMode = 'entropy';

  // Simulation controls
  private partitionOpen = 0; // 0..1
  private compressionRatio = 0.35; // 0.1..0.9
  private heatInput = 0.5; // 0..1
  private tHotK = 600; // 350..1200 K
  private tColdK = 300; // 150..550 K
  private outdoorC = 5; // -20..20 °C (for heat pump)
  private indoorC = 22; // 18..30 °C

  private entropyGroup = new THREE.Group();
  private engineGroup = new THREE.Group();
  private carnotGroup = new THREE.Group();
  private pumpGroup = new THREE.Group();

  // Mode 1: Entropy box
  private dividerMesh: THREE.Mesh;
  private gasDots: GasDot[] = [];

  // Mode 2: PV Engine piston
  private enginePiston: THREE.Mesh;
  private engineFlame: THREE.Mesh;
  private engineGasCloud: THREE.Mesh;

  // Mode 3: Carnot reservoirs & work shaft
  private hotBlock: THREE.Mesh;
  private coldBlock: THREE.Mesh;
  private workWheel: THREE.Mesh;

  // Mode 4: Heat Pump coil
  private pumpRotor: THREE.Mesh;
  private warmCoil: THREE.Mesh;
  private coldCoil: THREE.Mesh;

  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'ThermodynamicsStage';
    parent.add(this.root);

    // =====================================================
    // 1. ENTROPY PARTITION CHAMBER (S = k_B ln Ω)
    // =====================================================
    this.root.add(this.entropyGroup);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.32, 0.96),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.15,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
      }),
    );
    box.position.set(0, 0.05, 0);
    this.entropyGroup.add(box);

    this.dividerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 1.3, 0.94),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.35, roughness: 0.3 }),
    );
    this.dividerMesh.position.set(0, 0.05, 0);
    this.entropyGroup.add(this.dividerMesh);

    for (let i = 0; i < 28; i++) {
      const col = i % 2 === 0 ? 0x6366f1 : 0x38bdf8;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 14, 14),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.2 }),
      );
      const hx = -1.05 + (i % 4) * 0.25;
      const hy = -0.45 + Math.floor(i / 4) * 0.15;
      const hz = -0.3 + ((i * 0.19) % 0.6);
      dot.position.set(hx, hy, hz);
      this.entropyGroup.add(dot);
      this.gasDots.push({ mesh: dot, seed: i * 1.17, homeX: hx, homeY: hy, homeZ: hz });
    }

    // =====================================================
    // 2. PV HEAT ENGINE CYLINDER (W = ∮ P dV)
    // =====================================================
    this.root.add(this.engineGroup);

    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 1.65, 28, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.14, transparent: true, opacity: 0.22, side: THREE.DoubleSide }),
    );
    this.engineGroup.add(cyl);

    this.enginePiston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.74, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.7 }),
    );
    this.engineGroup.add(this.enginePiston);

    this.engineGasCloud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, 0.9, 24),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.5, transparent: true, opacity: 0.36 }),
    );
    this.engineGroup.add(this.engineGasCloud);

    this.engineFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.38, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xf97316, emissiveIntensity: 0.95, roughness: 0.25 }),
    );
    this.engineFlame.position.set(0, -1.02, 0);
    this.engineGroup.add(this.engineFlame);

    // =====================================================
    // 3. CARNOT EFFICIENCY ENGINE (η = 1 − Tc / Th)
    // =====================================================
    this.root.add(this.carnotGroup);

    this.hotBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.32, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.75, roughness: 0.25 }),
    );
    this.hotBlock.position.set(0, 0.78, 0);
    this.carnotGroup.add(this.hotBlock);

    this.coldBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.32, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.25 }),
    );
    this.coldBlock.position.set(0, -0.78, 0);
    this.carnotGroup.add(this.coldBlock);

    this.workWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.085, 16, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65 }),
    );
    this.workWheel.position.set(0, 0, 0);
    this.carnotGroup.add(this.workWheel);

    // Spokes on Carnot flywheel so rotation is unmistakable
    for (let k = 0; k < 3; k++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.06, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.6 }),
      );
      spoke.rotation.z = (k * Math.PI) / 3;
      this.workWheel.add(spoke);
    }

    // =====================================================
    // 4. HEAT PUMP / REFRIGERATOR (COP = Th / (Th - Tc))
    // =====================================================
    this.root.add(this.pumpGroup);

    this.coldCoil = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.32, 0.06, 48, 8, 2, 3),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.25 }),
    );
    this.coldCoil.position.set(-0.88, 0.05, 0);
    this.pumpGroup.add(this.coldCoil);

    this.warmCoil = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.32, 0.06, 48, 8, 2, 3),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.65, roughness: 0.25 }),
    );
    this.warmCoil.position.set(0.88, 0.05, 0);
    this.pumpGroup.add(this.warmCoil);

    this.pumpRotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.55 }),
    );
    this.pumpRotor.rotation.x = Math.PI / 2;
    this.pumpRotor.position.set(0, 0.05, 0);
    this.pumpGroup.add(this.pumpRotor);

    this.setMode('entropy');
  }

  public setMode(m: ThermoMode): void {
    this.mode = m;
    this.entropyGroup.visible = m === 'entropy';
    this.engineGroup.visible = m === 'pv-engine';
    this.carnotGroup.visible = m === 'carnot';
    this.pumpGroup.visible = m === 'heat-pump';
  }

  public setPartitionOpen(v: number): void {
    this.partitionOpen = Math.max(0, Math.min(1, v));
  }

  public setCompression(v: number): void {
    this.compressionRatio = Math.max(0.1, Math.min(0.9, v));
  }

  public setHeatInput(v: number): void {
    this.heatInput = Math.max(0, Math.min(1, v));
  }

  public setCarnotTemps(tHotK: number, tColdK: number): void {
    this.tHotK = Math.max(350, Math.min(1200, tHotK));
    this.tColdK = Math.max(150, Math.min(550, tColdK));
  }

  public setPumpTemps(outdoorC: number, indoorC: number): void {
    this.outdoorC = Math.max(-20, Math.min(20, outdoorC));
    this.indoorC = Math.max(18, Math.min(30, indoorC));
  }

  /** Carnot max efficiency 0..1 */
  public getCarnotEfficiency(): number {
    if (this.tHotK <= this.tColdK) return 0;
    return Math.max(0, 1 - this.tColdK / this.tHotK);
  }

  /** Realistic Heat Pump COP (typically ~50% of Carnot COP) */
  public getHeatPumpCOP(): number {
    const th = this.indoorC + 273.15;
    const tc = this.outdoorC + 273.15;
    const delta = Math.max(4, th - tc);
    return +(0.52 * (th / delta)).toFixed(2);
  }

  public getBounds(): THREE.Vector3[] {
    return [new THREE.Vector3(-1.35, -1.05, -0.75), new THREE.Vector3(1.35, 1.05, 0.75)];
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.mode === 'entropy') {
      // Lift divider straight upward as partitionOpen goes 0 -> 1
      this.dividerMesh.position.y = 0.05 + this.partitionOpen * 1.45;
      this.dividerMesh.visible = this.partitionOpen < 0.98;

      for (let i = 0; i < this.gasDots.length; i++) {
        const d = this.gasDots[i];
        const maxX = -0.1 + this.partitionOpen * 1.22; // -0.1 (left half) -> +1.12 (full box)
        const minX = -1.12;
        const span = maxX - minX;
        const wave = 0.5 + 0.5 * Math.sin(this.time * (1.5 + (i % 5) * 0.35) + d.seed);
        const x = minX + wave * span;
        const y = 0.05 + Math.cos(this.time * (1.3 + (i % 3) * 0.4) + d.seed * 1.3) * 0.54;
        const z = Math.sin(this.time * 1.1 + d.seed * 1.9) * 0.36;
        d.mesh.position.set(x, y, z);
      }
    } else if (this.mode === 'pv-engine') {
      const cycleOsc = Math.sin(this.time * (1.4 + this.heatInput * 2.8)) * 0.22 * this.heatInput;
      const pistonY = 0.55 - this.compressionRatio * 0.75 + cycleOsc;
      this.enginePiston.position.y = pistonY;
      const h = Math.max(0.18, pistonY + 0.8);
      this.engineGasCloud.scale.set(1, h / 0.9, 1);
      this.engineGasCloud.position.y = -0.8 + h / 2;
      const gasMat = this.engineGasCloud.material as THREE.MeshStandardMaterial;
      const col = new THREE.Color().setHSL(0.58 - this.heatInput * 0.54, 0.88, 0.52);
      gasMat.color.copy(col);
      gasMat.emissive.copy(col);
      this.engineFlame.scale.setScalar(0.35 + this.heatInput * 0.95);
    } else if (this.mode === 'carnot') {
      const eff = this.getCarnotEfficiency();
      this.workWheel.rotation.z -= dt * (0.4 + eff * 6.5);
      const hotMat = this.hotBlock.material as THREE.MeshStandardMaterial;
      hotMat.emissiveIntensity = 0.25 + ((this.tHotK - 350) / 850) * 1.05;
      const coldMat = this.coldBlock.material as THREE.MeshStandardMaterial;
      coldMat.emissiveIntensity = 0.25 + (1 - (this.tColdK - 150) / 400) * 0.85;
    } else if (this.mode === 'heat-pump') {
      const cop = this.getHeatPumpCOP();
      this.pumpRotor.rotation.y += dt * (1.2 + Math.min(5, cop));
      this.warmCoil.rotation.y += dt * 0.8;
      this.coldCoil.rotation.y -= dt * 0.8;
    }
  }
}

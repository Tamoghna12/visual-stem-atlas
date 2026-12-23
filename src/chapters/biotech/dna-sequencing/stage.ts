import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export type SeqMode = 'gel' | 'sanger' | 'illumina';

interface GelBand {
  mesh: THREE.Mesh;
  laneX: number;
  bp: number;
  baseColor: number;
}

interface SangerFrag {
  mesh: THREE.Mesh;
  lengthIdx: number; // 1..8
  color: number;
}

interface FlowCluster {
  mesh: THREE.Mesh;
  seq: number[]; // indices into 0..3 (A, T, C, G)
}

const BASE_HEX = [0x10b981, 0xf43f5e, 0x0ea5e9, 0xf59e0b]; // A, T, C, G

export class DnaSequencingStage {
  public readonly root: THREE.Group;
  private mode: SeqMode = 'gel';
  private voltage = 110; // 0..200 V
  private runProgress = 0.65; // 0..1
  private ddntpRatio = 0.25; // 0..1
  private flowCycle = 1; // 1..8
  private reversibleBlock = true;

  private gelGroup = new THREE.Group();
  private sangerGroup = new THREE.Group();
  private illuminaGroup = new THREE.Group();

  private gelBands: GelBand[] = [];
  private sangerFrags: SangerFrag[] = [];
  private laserBeam: THREE.Mesh;
  private clusters: FlowCluster[] = [];
  private time = 0;

  constructor(parent: THREE.Group, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    parent.add(ensureStudioEnvironment(scene, renderer));
    this.root = new THREE.Group();
    this.root.name = 'DnaSequencingStage';
    parent.add(this.root);

    // =====================================================
    // 1. AGAROSE GEL ELECTROPHORESIS CHAMBER
    // =====================================================
    this.root.add(this.gelGroup);

    const slabMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
    });
    const gelSlab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.18), slabMat);
    gelSlab.position.set(0, 0.04, 0);
    this.gelGroup.add(gelSlab);

    // Cathode (−) bar at top, Anode (+) bar at bottom
    const cathode = new THREE.Mesh(
      new THREE.BoxGeometry(2.46, 0.07, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 }),
    );
    cathode.position.set(0, 0.82, 0);
    this.gelGroup.add(cathode);

    const anode = new THREE.Mesh(
      new THREE.BoxGeometry(2.46, 0.07, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.25, roughness: 0.35 }),
    );
    anode.position.set(0, -0.74, 0);
    this.gelGroup.add(anode);

    // 4 Loading wells along top
    const laneXs = [-0.78, -0.26, 0.26, 0.78];
    const wellMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    for (const lx of laneXs) {
      const well = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.2), wellMat);
      well.position.set(lx, 0.64, 0.01);
      this.gelGroup.add(well);
    }

    // DNA bands across 4 lanes: Ladder (3000, 1500, 750, 300, 100 bp) + 3 samples
    const laneData: Array<{ x: number; bps: number[]; color: number }> = [
      { x: laneXs[0], bps: [3000, 1500, 750, 300, 100], color: 0x38bdf8 }, // Ladder
      { x: laneXs[1], bps: [1500, 300], color: 0x10b981 },                 // Sample A (cut plasmid)
      { x: laneXs[2], bps: [750], color: 0xf59e0b },                       // Sample B (PCR amplicon)
      { x: laneXs[3], bps: [3000, 750, 100], color: 0xa855f7 },            // Sample C (3-band digest)
    ];

    for (const lane of laneData) {
      for (const bp of lane.bps) {
        const mat = new THREE.MeshStandardMaterial({
          color: lane.color,
          emissive: lane.color,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          transparent: true,
          opacity: 0.95,
        });
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.042, 0.21), mat);
        this.gelGroup.add(band);
        this.gelBands.push({ mesh: band, laneX: lane.x, bp, baseColor: lane.color });
      }
    }

    // =====================================================
    // 2. SANGER CAPILLARY CHAIN TERMINATION
    // =====================================================
    this.root.add(this.sangerGroup);
    const capTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 2.7, 20, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.15,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      }),
    );
    capTube.rotation.z = Math.PI / 2;
    capTube.position.set(0, 0.08, 0);
    this.sangerGroup.add(capTube);

    // Laser fluorescence detector ring on the right
    this.laserBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.9, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
    );
    this.laserBeam.position.set(0.95, 0.08, 0);
    this.sangerGroup.add(this.laserBeam);

    // 8 staggered ddNTP-terminated fragments (A, T, G, C, C, A, T, G)
    const sangerSeq = [0, 1, 3, 2, 2, 0, 1, 3];
    for (let i = 0; i < 8; i++) {
      const len = i + 1;
      const col = BASE_HEX[sangerSeq[i]];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const frag = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.09 + len * 0.028, 6, 12), mat);
      frag.rotation.z = Math.PI / 2;
      this.sangerGroup.add(frag);
      this.sangerFrags.push({ mesh: frag, lengthIdx: len, color: col });
    }

    // =====================================================
    // 3. ILLUMINA FLOW-CELL SEQUENCING-BY-SYNTHESIS
    // =====================================================
    this.root.add(this.illuminaGroup);
    const chip = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.12, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.25 }),
    );
    chip.position.set(0, -0.18, 0);
    this.illuminaGroup.add(chip);

    // 4×3 grid of clonal DNA clusters flashing per cycle
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 4; col++) {
        const idx = r * 4 + col;
        const seq = Array.from({ length: 8 }, (_, k) => (idx * 3 + k * 5 + 1) % 4);
        const mat = new THREE.MeshStandardMaterial({
          color: BASE_HEX[seq[0]],
          emissive: BASE_HEX[seq[0]],
          emissiveIntensity: 0.85,
          roughness: 0.2,
        });
        const cluster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 16), mat);
        cluster.position.set(-0.84 + col * 0.56, 0.02, -0.42 + r * 0.42);
        this.illuminaGroup.add(cluster);
        this.clusters.push({ mesh: cluster, seq });
      }
    }

    this.setMode('gel');
  }

  public setMode(m: SeqMode): void {
    this.mode = m;
    this.gelGroup.visible = m === 'gel';
    this.sangerGroup.visible = m === 'sanger';
    this.illuminaGroup.visible = m === 'illumina';
  }

  public setVoltage(v: number): void {
    this.voltage = Math.max(0, Math.min(200, v));
  }

  public setRunProgress(p: number): void {
    this.runProgress = Math.max(0, Math.min(1, p));
  }

  public setDdntpRatio(r: number): void {
    this.ddntpRatio = Math.max(0, Math.min(1, r));
  }

  public setFlowCycle(cycle: number): void {
    this.flowCycle = Math.max(1, Math.min(8, Math.round(cycle)));
  }

  public setReversibleBlock(enabled: boolean): void {
    this.reversibleBlock = enabled;
  }

  /** Migration distance (0..1) for a fragment of given bp */
  public getMigrationForBp(bp: number): number {
    const sizeFactor = Math.max(0.18, 1 - (Math.log10(bp) - 2.0) / 1.85); // 100bp -> 1.0, 3000bp -> ~0.2
    const voltFactor = Math.min(1.35, this.voltage / 110);
    return this.runProgress * sizeFactor * voltFactor;
  }

  public getBounds(): THREE.Vector3[] {
    if (this.mode === 'illumina') {
      return [new THREE.Vector3(-1.35, -0.35, -0.82), new THREE.Vector3(1.35, 0.55, 0.82)];
    }
    return [new THREE.Vector3(-1.35, -0.85, -0.45), new THREE.Vector3(1.35, 0.92, 0.45)];
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.mode === 'gel') {
      const smear = this.voltage > 155 ? (this.voltage - 155) / 45 : 0;
      for (const b of this.gelBands) {
        const mig = this.getMigrationForBp(b.bp);
        const y = 0.62 - mig * 1.28;
        b.mesh.position.set(b.laneX, y, 0.02);
        // Hide if it ran completely off the bottom of the gel into buffer!
        b.mesh.visible = y > -0.72;
        // High voltage Joule heat smears bands vertically and fades sharpness
        b.mesh.scale.set(1, 1 + smear * 2.4, 1);
        const mat = b.mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0.32, 0.95 - smear * 0.55);
      }
    } else if (this.mode === 'sanger') {
      // Stagger fragments based on ddNTP ratio
      for (const f of this.sangerFrags) {
        const mat = f.mesh.material as THREE.MeshStandardMaterial;
        const tooLow = this.ddntpRatio < 0.08;
        const tooHigh = this.ddntpRatio > 0.65;
        if (tooLow) {
          // Almost only full-length fragment (len 8) appears
          f.mesh.visible = f.lengthIdx === 8;
          f.mesh.position.set(-0.6 + Math.sin(this.time * 2) * 0.04, 0.08, 0);
        } else if (tooHigh) {
          // Only tiny stubs (len 1..2) form before premature termination
          f.mesh.visible = f.lengthIdx <= 2;
          f.mesh.position.set(0.75 - f.lengthIdx * 0.14, 0.08 + (f.lengthIdx - 1.5) * 0.08, 0);
        } else {
          // Crisp nested 1-bp ladder flowing left -> right through laser detector
          f.mesh.visible = true;
          const x = 1.05 - f.lengthIdx * 0.24 + Math.sin(this.time * 1.8 + f.lengthIdx) * 0.015;
          const yOff = ((f.lengthIdx % 3) - 1) * 0.065;
          f.mesh.position.set(x, 0.08 + yOff, 0);
        }
        mat.emissiveIntensity = 0.65 + 0.25 * Math.sin(this.time * 4 + f.lengthIdx);
      }
    } else if (this.mode === 'illumina') {
      const cycIdx = this.flowCycle - 1;
      for (let i = 0; i < this.clusters.length; i++) {
        const cl = this.clusters[i];
        const mat = cl.mesh.material as THREE.MeshStandardMaterial;
        if (this.reversibleBlock) {
          const hex = BASE_HEX[cl.seq[cycIdx]];
          mat.color.setHex(hex);
          mat.emissive.setHex(hex);
          mat.emissiveIntensity = 0.75 + 0.25 * Math.sin(this.time * 5 + i * 0.5);
          cl.mesh.scale.set(1, 1 + 0.12 * Math.sin(this.time * 4 + i), 1);
        } else {
          // Without 3'-blocker, clusters fall out of phase into muddled grey-white blur!
          mat.color.setHex(0x94a3b8);
          mat.emissive.setHex(0x64748b);
          mat.emissiveIntensity = 0.3;
          cl.mesh.scale.set(1, 0.85, 1);
        }
      }
    }
  }
}

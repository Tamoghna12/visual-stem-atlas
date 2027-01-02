import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';
import type { HHSample } from '../../../sim/hodgkinHuxley';
import { CHANNEL_X, NODES, buildAxons, buildChannel, buildMembrane, buildPump, curve } from './parts';

export type NeuronViewMode = 'membrane' | 'axon';

/** What the two voltage-gated channels are doing, each value running 0..1. */
export interface ChannelState {
  naPore: number;
  naPlug: number;
  naPass: number;
  kPore: number;
  kPass: number;
}

const clamp = (v: number) => THREE.MathUtils.clamp(v, 0, 1);
/** 0 before `a`, 1 after `b`, straight line between. */
const ramp = (x: number, a: number, b: number) => clamp((x - a) / (b - a));

/** The drawn action potential: activation opens, the plug drops in, potassium follows. */
function lessonState(phase: number): ChannelState {
  const naPore = ramp(phase, 0.2, 0.32) * (1 - ramp(phase, 0.72, 0.85));
  const naPlug = ramp(phase, 0.4, 0.52) * (1 - ramp(phase, 0.82, 1));
  const kPore = ramp(phase, 0.42, 0.56) * (1 - ramp(phase, 0.72, 0.9));
  return { naPore, naPlug, naPass: naPore * (1 - naPlug), kPore, kPass: kPore };
}

const TRANSIT_IONS = 3;

/**
 * Interactive 3D action potential with two views:
 * membrane (lipid bilayer, Na⁺/K⁺ pump, voltage-gated Na⁺ and K⁺ channels, ions either side)
 * and axon (bare against myelinated conduction).
 */
export class NeuronStage {
  public readonly root = new THREE.Group();
  public readonly state: ChannelState = { naPore: 0, naPlug: 0, naPass: 0, kPore: 0, kPass: 0 };
  /** Where each crowd ion sits; the two instanced meshes are drawn from these. */
  public readonly crowd: Record<'naOut' | 'naIn' | 'kOut' | 'kIn', THREE.Object3D[]> = { naOut: [], naIn: [], kOut: [], kIn: [] };
  public readonly transit: Record<'na' | 'k', THREE.Mesh[]> = { na: [], k: [] };

  private membraneGroup = new THREE.Group();
  private axons = buildAxons();
  private membrane;
  private na = buildChannel('#f59e0b', true);
  private k = buildChannel('#6366f1', false);
  private pump = buildPump();
  private fastPulse: THREE.Mesh;
  private slowPulse: THREE.Mesh;

  private mode: NeuronViewMode = 'membrane';
  private phase = 0; // 0 = rest (-70), 0.25 = threshold (-55), 0.45 = peak (+35), 0.72 = undershoot (-85), 1.0 = rest
  private phaseTo = 0;
  private myelinOn = true;
  private clock = 0;
  private still: boolean;
  private swarms: { mesh: THREE.InstancedMesh; ions: THREE.Object3D[] }[] = [];

  // Free play: the channels follow the model's gates, not the drawn phase.
  private gates: ChannelState | null = null;
  private modeBeforeFree: NeuronViewMode = 'membrane';
  private naTravel = 0;
  private kTravel = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'NeuronStage';
    this.root.add(ensureStudioEnvironment(scene, renderer));

    const narrow = typeof window !== 'undefined' && window.innerWidth <= 768;
    this.still = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.membrane = buildMembrane(narrow ? 0.11 : 0.078);
    for (const [part, x] of [[this.pump, CHANNEL_X.pump], [this.na, CHANNEL_X.na], [this.k, CHANNEL_X.k]] as const) {
      part.group.position.set(x, curve(x, 0), 0);
    }
    this.membraneGroup.add(this.membrane.group, this.pump.group, this.na.group, this.k.group);
    this.buildIons(narrow);
    this.root.add(this.membraneGroup);

    const pulse = (color: string, r: number, y: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 20), new THREE.MeshBasicMaterial({ color }));
      m.position.set(NODES[0], y, 0.16);
      this.axons.group.add(m);
      return m;
    };
    this.fastPulse = pulse('#5eead4', 0.095, 0.28);
    this.slowPulse = pulse('#f87171', 0.08, -0.28);
    this.axons.group.visible = false;
    this.root.add(this.axons.group);

    parent.add(this.root);
  }

  /** Sodium is packed outside (above), potassium inside (below), with a few of each across. */
  private buildIons(narrow: boolean): void {
    const geometry = new THREE.SphereGeometry(0.033, 12, 10);
    const sodium = new THREE.MeshPhysicalMaterial({ color: '#fbbf24', emissive: '#d97706', emissiveIntensity: 0.25, roughness: 0.35 });
    const potassium = new THREE.MeshPhysicalMaterial({ color: '#818cf8', emissive: '#4f46e5', emissiveIntensity: 0.25, roughness: 0.35 });
    const many = narrow ? 18 : 30;
    const few = narrow ? 4 : 6;
    let seed = 0;
    const scatter = (list: THREE.Object3D[], count: number, side: 1 | -1) => {
      for (let i = 0; i < count; i++) {
        seed++;
        // Irrational steps spread the ions evenly without a visible grid.
        const u = (seed * 0.618034) % 1;
        const v = (seed * 0.414214) % 1;
        const ion = new THREE.Object3D();
        ion.userData = { x: -1.28 + u * 2.56, y: side * (0.27 + v * 0.36), z: -0.46 + ((seed * 0.732051) % 1) * 0.56, seed };
        ion.position.set(ion.userData.x, ion.userData.y, ion.userData.z);
        list.push(ion);
      }
    };
    scatter(this.crowd.naOut, many, 1);
    scatter(this.crowd.kOut, few, 1);
    scatter(this.crowd.kIn, many, -1);
    scatter(this.crowd.naIn, few, -1);

    for (const [ions, material] of [
      [[...this.crowd.naOut, ...this.crowd.naIn], sodium],
      [[...this.crowd.kOut, ...this.crowd.kIn], potassium],
    ] as [THREE.Object3D[], THREE.Material][]) {
      const mesh = new THREE.InstancedMesh(geometry, material, ions.length);
      this.swarms.push({ mesh, ions });
      this.membraneGroup.add(mesh);
    }
    this.placeSwarms();

    for (let i = 0; i < TRANSIT_IONS; i++) {
      for (const [list, material, x] of [
        [this.transit.na, sodium, CHANNEL_X.na],
        [this.transit.k, potassium, CHANNEL_X.k],
      ] as const) {
        const ion = new THREE.Mesh(geometry, material);
        ion.position.set(x, 0, 0);
        ion.visible = false;
        list.push(ion);
        this.membraneGroup.add(ion);
      }
    }
  }

  private placeSwarms(): void {
    for (const { mesh, ions } of this.swarms) {
      ions.forEach((ion, i) => {
        ion.updateMatrix();
        mesh.setMatrixAt(i, ion.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public setMode(mode: NeuronViewMode): void {
    this.mode = mode;
    this.membraneGroup.visible = mode === 'membrane';
    this.axons.group.visible = mode === 'axon';
  }

  public setPhase(p: number): void {
    this.phaseTo = clamp(p);
  }

  public setMyelin(on: boolean): void {
    this.myelinOn = on;
    this.axons.myelin.visible = on;
  }

  public showGates({ m, h, n }: HHSample, naPct = 100, kPct = 100): void {
    if (!this.gates) {
      this.modeBeforeFree = this.mode;
      this.setMode('membrane');
    }
    // A channel that has been removed cannot open, whatever its gates would do.
    const naPore = naPct > 0 ? clamp(m ** 3 / 0.5) : 0;
    const kPore = kPct > 0 ? clamp((n ** 4 / 0.4) * (kPct / 100)) : 0;
    this.gates = {
      naPore,
      naPlug: 1 - clamp(h / 0.55),
      naPass: clamp(((m ** 3 * h) / 0.4) * (naPct / 100)),
      kPore,
      kPass: kPore,
    };
  }

  public exitFree(): void {
    if (!this.gates) return;
    this.gates = null;
    this.setMode(this.modeBeforeFree);
  }

  /** Smooth physiological action potential waveform (mV) from phase p in [0, 1] */
  public getVoltageMv(p = this.phase): number {
    if (p < 0.2) return -70 + (p / 0.2) * 15; // -70 -> -55 threshold
    if (p < 0.42) return -55 + ((p - 0.2) / 0.22) * 90; // -55 -> +35 peak
    if (p < 0.68) return 35 - ((p - 0.42) / 0.26) * 120; // +35 -> -85 hyperpolarization
    return -85 + ((p - 0.68) / 0.32) * 15; // -85 -> -70 recovery
  }

  public update(dt: number): void {
    this.clock += dt;
    this.phase += (this.phaseTo - this.phase) * Math.min(1, dt * 6);
    if (this.mode === 'axon' && !this.gates) this.updateAxons();
    else this.updateMembrane(dt);
  }

  private updateMembrane(dt: number): void {
    Object.assign(this.state, this.gates ?? lessonState(this.phase));
    const { naPore, naPlug, naPass, kPore, kPass } = this.state;
    this.na.open(naPore);
    this.na.plug(naPlug);
    this.k.open(kPore);

    const time = this.still ? 0 : this.clock;
    if (!this.still) {
      this.membrane.jostle(time);
      this.pump.pose(time * 0.22);
    }
    for (const list of Object.values(this.crowd)) {
      for (const ion of list) {
        const { x, y, z, seed } = ion.userData;
        ion.position.set(x + Math.sin(time * 1.3 + seed) * 0.022, y + Math.sin(time * 1.9 + seed * 2) * 0.018, z);
      }
    }

    this.placeSwarms();

    // Single file through an open pore: sodium inward, potassium outward.
    this.naTravel += dt * naPass * 0.8;
    this.kTravel += dt * kPass * 0.8;
    this.flow(this.transit.na, this.naTravel, naPass, 1, CHANNEL_X.na);
    this.flow(this.transit.k, this.kTravel, kPass, -1, CHANNEL_X.k);
  }

  private flow(ions: THREE.Mesh[], travel: number, pass: number, from: 1 | -1, x: number): void {
    ions.forEach((ion, i) => {
      const u = (travel + i / ions.length) % 1;
      ion.visible = pass > 0.05;
      ion.scale.setScalar(clamp(pass * 3));
      ion.position.set(x, curve(x, 0) + from * (0.38 - u * 0.76), 0);
    });
  }

  private updateAxons(): void {
    const end = NODES[NODES.length - 1] - NODES[0];
    const slow = (this.clock * 0.18) % 1;
    this.slowPulse.position.x = NODES[0] + slow * end;
    if (this.myelinOn) {
      // Wait at a node, then leap to the next.
      const hop = (this.clock * 2) % (NODES.length - 1);
      const i = Math.floor(hop);
      const t = THREE.MathUtils.smoothstep(hop - i, 0.65, 1);
      this.fastPulse.position.x = THREE.MathUtils.lerp(NODES[i], NODES[i + 1], t);
      this.fastPulse.position.y = 0.28 + Math.sin(t * Math.PI) * 0.17;
      this.fastPulse.scale.setScalar(1.15 - Math.sin(t * Math.PI) * 0.5);
    } else {
      this.fastPulse.position.set(this.slowPulse.position.x, 0.28, 0.16);
      this.fastPulse.scale.setScalar(1);
    }
  }

  public getBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.35, -0.72, -0.65),
      new THREE.Vector3(1.35, 0.72, 0.65),
    ];
  }
}

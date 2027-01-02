import * as THREE from 'three';

/** Shapes of the neuron scene. Each one is built here and posed by the stage. */

export const CHANNEL_X = { pump: -0.56, na: 0.08, k: 0.74 } as const;

const HALF_WIDTH = 1.35;
const BACK = -0.56;
// The sheet stops just in front of the proteins, so both lipid layers and every channel show.
const FRONT = 0.09;

/** The membrane sags a little toward its edges, like a small patch of a large cell. */
export const curve = (x: number, z: number): number => -0.05 * (x / HALF_WIDTH) ** 2 - 0.08 * z * z;

const mat = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.5, ...extra });

export interface Membrane {
  group: THREE.Group;
  jostle(time: number): void;
}

export function buildMembrane(spacing: number): Membrane {
  const sites: { x: number; z: number; side: 1 | -1; seed: number }[] = [];
  let row = 0;
  for (let z = FRONT; z >= BACK; z -= spacing * 0.9, row++) {
    for (let x = -HALF_WIDTH + (row % 2) * spacing * 0.5; x <= HALF_WIDTH; x += spacing) {
      // Leave room for the proteins.
      if (Object.values(CHANNEL_X).some((cx) => Math.hypot(x - cx, z) < 0.17)) continue;
      for (const side of [1, -1] as const) sites.push({ x, z, side, seed: sites.length * 1.7 });
    }
  }

  const heads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(spacing * 0.48, 10, 8),
    mat('#3f8fb5'),
    sites.length,
  );
  const tails = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(spacing * 0.1, spacing * 0.1, 0.085, 5),
    mat('#8a7a55', { roughness: 0.6 }),
    sites.length * 2,
  );

  const dummy = new THREE.Object3D();
  const jostle = (time: number) => {
    sites.forEach((s, i) => {
      const dx = Math.sin(time * 1.6 + s.seed) * 0.006;
      const dy = Math.sin(time * 2.1 + s.seed * 2.3) * 0.006;
      const x = s.x + dx;
      const y = curve(s.x, s.z) + s.side * 0.12 + dy;
      dummy.position.set(x, y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      [-1, 1].forEach((leg, j) => {
        dummy.position.set(x + leg * spacing * 0.18, y - s.side * 0.065, s.z);
        dummy.rotation.set(0, 0, leg * 0.08 + Math.sin(time * 2.4 + s.seed + j) * 0.09);
        dummy.updateMatrix();
        tails.setMatrixAt(i * 2 + j, dummy.matrix);
      });
    });
    heads.instanceMatrix.needsUpdate = true;
    tails.instanceMatrix.needsUpdate = true;
  };
  jostle(0);

  const group = new THREE.Group();
  group.add(heads, tails);
  return { group, jostle };
}

export interface Channel {
  group: THREE.Group;
  /** 0 = pore shut, 1 = fully open. */
  open(amount: number): void;
  /** 0 = plug hanging aside, 1 = plug seated in the inner mouth. Potassium channels have none. */
  plug(amount: number): void;
}

/**
 * Four subunits around a central pore. The sodium channel is one protein, so its four parts are
 * joined by loops and carry an inactivation plug; the potassium channel is four separate ones.
 */
export function buildChannel(color: string, joined: boolean): Channel {
  const group = new THREE.Group();
  const body = mat(color, { emissive: color, emissiveIntensity: 0.06 });
  const segment = new THREE.CapsuleGeometry(0.036, 0.26, 6, 12);
  const knob = new THREE.SphereGeometry(0.044, 14, 12);

  const subunits = [45, 135, 225, 315].map((deg) => {
    const angle = THREE.MathUtils.degToRad(deg);
    const unit = new THREE.Group();
    const helix = new THREE.Mesh(segment, body);
    const partner = new THREE.Mesh(segment, body);
    partner.position.set(Math.cos(angle) * 0.04, 0, Math.sin(angle) * 0.04);
    partner.scale.setScalar(0.86);
    const top = new THREE.Mesh(knob, body);
    top.position.set(Math.cos(angle) * 0.022, 0.15, Math.sin(angle) * 0.022);
    unit.add(helix, partner, top);
    group.add(unit);
    return { unit, angle };
  });

  let ball: THREE.Mesh | null = null;
  let linker: THREE.Mesh | null = null;
  if (joined) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 32), body);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = -0.165;
    const plugMat = mat('#e11d48', { emissive: '#e11d48', emissiveIntensity: 0.25 });
    ball = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14), plugMat);
    linker = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), plugMat);
    group.add(loop, ball, linker);
  }

  const anchor = new THREE.Vector3(0.12, -0.17, 0.03);
  const aside = new THREE.Vector3(0.16, -0.31, 0.06);
  const seated = new THREE.Vector3(0, -0.185, 0.03);
  const up = new THREE.Vector3(0, 1, 0);
  const span = new THREE.Vector3();

  const channel: Channel = {
    group,
    open(amount) {
      const r = 0.058 + amount * 0.07;
      for (const { unit, angle } of subunits) {
        unit.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        // The subunits tilt apart at the top and twist as the pore widens.
        unit.rotation.set(Math.sin(angle) * amount * 0.16, amount * 0.7, -Math.cos(angle) * amount * 0.16);
      }
    },
    plug(amount) {
      if (!ball || !linker) return;
      ball.position.lerpVectors(aside, seated, amount);
      span.subVectors(ball.position, anchor);
      linker.scale.y = span.length();
      linker.position.copy(anchor).addScaledVector(span, 0.5);
      linker.quaternion.setFromUnitVectors(up, span.normalize());
    },
  };
  channel.open(0);
  channel.plug(0);
  return channel;
}

export interface Pump {
  group: THREE.Group;
  /** One full exchange per unit of `cycle`: 3 Na⁺ out, then 2 K⁺ in. */
  pose(cycle: number): void;
}

export function buildPump(): Pump {
  const group = new THREE.Group();
  const body = mat('#14b8a6', { emissive: '#0d9488', emissiveIntensity: 0.1 });
  const lobe = new THREE.CapsuleGeometry(0.066, 0.22, 8, 16);
  const lobes = [-1, 1].map((side) => {
    const holder = new THREE.Group();
    const main = new THREE.Mesh(lobe, body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), body);
    head.position.set(side * 0.02, -0.2, 0);
    head.scale.set(1.2, 0.9, 1.1);
    holder.add(main, head);
    group.add(holder);
    return { holder, side };
  });

  const ionGeo = new THREE.SphereGeometry(0.03, 12, 10);
  const na = [0, 1, 2].map(() => new THREE.Mesh(ionGeo, mat('#fbbf24', { emissive: '#d97706', emissiveIntensity: 0.5 })));
  const k = [0, 1].map(() => new THREE.Mesh(ionGeo, mat('#818cf8', { emissive: '#4f46e5', emissiveIntensity: 0.5 })));
  group.add(...na, ...k);

  const pump: Pump = {
    group,
    pose(cycle) {
      const u = cycle - Math.floor(cycle);
      const carryingNa = u < 0.5;
      const t = (carryingNa ? u : u - 0.5) * 2; // progress of this half of the exchange
      // Mouth opens toward the inside, closes round its ions, then opens toward the outside.
      const facing = THREE.MathUtils.smoothstep(t, 0.3, 0.7);
      const tilt = (carryingNa ? facing : 1 - facing) * 2 - 1; // -1 open inside, +1 open outside
      for (const { holder, side } of lobes) {
        holder.position.x = side * 0.066;
        holder.rotation.z = -side * tilt * 0.22;
      }
      const ride = (ions: THREE.Mesh[], from: number, active: boolean) =>
        ions.forEach((ion, i) => {
          ion.visible = active;
          const y = THREE.MathUtils.lerp(from, -from, THREE.MathUtils.smoothstep(t, 0.1, 0.9));
          ion.position.set((i - (ions.length - 1) / 2) * 0.035, y + (i % 2) * 0.03, 0.08);
        });
      ride(na, -0.34, carryingNa);
      ride(k, 0.34, !carryingNa);
    },
  };
  pump.pose(0);
  return pump;
}

export interface Axons {
  group: THREE.Group;
  myelin: THREE.Group;
}

/** Nodes of Ranvier on the wrapped axon: the gaps beside and between the sheaths. */
export const NODES = [-1.125, -0.375, 0.375, 1.125];

export function buildAxons(): Axons {
  const group = new THREE.Group();
  const cytoplasm = mat('#3d6a80', { roughness: 0.5 });
  const fibre = new THREE.CapsuleGeometry(0.07, 2.4, 10, 20);
  for (const y of [0.28, -0.28]) {
    const axon = new THREE.Mesh(fibre, cytoplasm);
    axon.rotation.z = Math.PI / 2;
    axon.position.y = y;
    group.add(axon);
  }

  // Layers of wrapping, cut away at the front so they read as layers.
  const myelin = new THREE.Group();
  // Matte, so that the alternating layers stay readable instead of blooming into one white tube.
  const matte: THREE.MeshPhysicalMaterialParameters = { side: THREE.DoubleSide, roughness: 0.75, clearcoat: 0, envMapIntensity: 0.25 };
  const wrap = [mat('#c99a45', matte), mat('#7d5a22', matte)];
  const cut = Math.PI * 0.6;
  const layers = [0.095, 0.12, 0.145];
  for (const x of [-0.75, 0, 0.75]) {
    layers.forEach((r, i) => {
      const length = 0.56 - i * 0.05; // outer layers are shorter, which rounds off each end
      const sheath = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, length, 32, 1, true, cut / 2, Math.PI * 2 - cut),
        wrap[i % 2],
      );
      sheath.rotation.z = Math.PI / 2;
      sheath.position.set(x, 0.28, 0);
      myelin.add(sheath);
    });
    for (const end of [-1, 1]) {
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 10, 28), wrap[0]);
      lip.rotation.y = Math.PI / 2;
      lip.position.set(x + end * 0.27, 0.28, 0);
      myelin.add(lip);
    }
  }
  group.add(myelin);
  return { group, myelin };
}

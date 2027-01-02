// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { NeuronStage } from '../chapters/biology/action-potentials/stage';
import { CameraRig } from '../core/cameraRig';

vi.mock('../kit/stageStudio', async () => {
  const { Group } = await import('three');
  return { ensureStudioEnvironment: () => new Group() };
});

const make = () => new (NeuronStage as any)({ add() {} }, {}) as any;
const run = (stage: any, seconds = 2) => {
  for (let i = 0; i < seconds * 30; i++) stage.update(1 / 30);
};
const gates = (m: number, h: number, n: number) => ({ t: 0, v: 0, m, h, n });
const shown = (list: any[]) => list.filter((ion) => ion.visible).length;

describe('neuron scene', () => {
  it('opens the sodium pore with m and blocks it with h', () => {
    const stage = make();
    stage.showGates(gates(1, 0, 0.3));
    run(stage);
    expect(stage.state.naPore).toBe(1);
    expect(stage.state.naPlug).toBe(1);
    expect(stage.state.naPass).toBe(0);
    expect(shown(stage.transit.na)).toBe(0);

    stage.showGates(gates(1, 0.6, 0.3));
    run(stage);
    expect(stage.state.naPlug).toBe(0);
    expect(shown(stage.transit.na)).toBeGreaterThan(0);
  });

  it('follows the lesson phase: rest, then sodium in, then potassium out', () => {
    const stage = make();
    run(stage);
    expect(stage.state.naPass + stage.state.kPass).toBe(0);
    stage.setPhase(0.37);
    run(stage);
    expect(stage.state.naPass).toBeGreaterThan(0.8);
    stage.setPhase(0.62);
    run(stage);
    expect(stage.state.naPass).toBe(0);
    expect(stage.state.naPlug).toBe(1);
    expect(stage.state.kPass).toBeGreaterThan(0.8);
  });

  it('keeps removed channels shut whatever the gates say', () => {
    const stage = make();
    stage.showGates(gates(1, 1, 1), 0, 0);
    run(stage);
    expect([stage.state.naPore, stage.state.naPass, stage.state.kPore, stage.state.kPass]).toEqual([0, 0, 0, 0]);
    expect(shown(stage.transit.na) + shown(stage.transit.k)).toBe(0);
  });

  it('never empties either side of the membrane', () => {
    const stage = make();
    const sides = () =>
      Object.values(stage.crowd as Record<string, any[]>).map((ions) => ions.map((i) => Math.sign(i.position.y)));
    run(stage);
    const before = sides();
    stage.showGates(gates(1, 1, 1));
    run(stage, 6);
    expect(sides()).toEqual(before);
    expect(stage.crowd.naOut.length).toBeGreaterThan(stage.crowd.naIn.length);
    expect(stage.crowd.kIn.length).toBeGreaterThan(stage.crowd.kOut.length);
  });

  it('hands the gates back to the lesson on leaving free play', () => {
    const stage = make();
    stage.showGates(gates(1, 1, 1));
    run(stage);
    stage.exitFree();
    run(stage);
    expect(stage.state.naPass + stage.state.kPass).toBe(0);
  });
});

describe('camera beside a side panel', () => {
  it('shifts the picture into the clear part of the screen', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 60);
    const rig = new CameraRig(camera);
    rig.shiftX = 0.19;
    rig.shot({ target: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), pts: [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)] }, 0);
    rig.update(0.016);
    camera.updateMatrixWorld();
    expect(new THREE.Vector3().project(camera).x).toBeCloseTo(-0.38, 2);
  });
});

// Phones cannot afford one draw call per ion.
it('draws each crowd of ions in one pass', () => {
  const stage = make();
  run(stage, 1);
  const meshes: any[] = [];
  stage.root.traverse((o: any) => o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.033 && meshes.push(o));
  expect(meshes.filter((m) => m.isInstancedMesh)).toHaveLength(2);
  expect(meshes.filter((m) => !m.isInstancedMesh)).toHaveLength(6); // the ions in transit
});

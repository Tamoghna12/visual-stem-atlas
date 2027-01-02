// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { NeuronStage } from '../chapters/biology/action-potentials/stage';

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

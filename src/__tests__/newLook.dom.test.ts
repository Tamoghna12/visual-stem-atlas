// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { CameraRig } from '../core/cameraRig';
import { glowAllowed } from '../kit/glow';
import { ensureStudioEnvironment, setStageAccent } from '../kit/stageStudio';
import { watchStageHost } from '../ui/stageHost';

vi.mock('three', async (orig) => ({
  ...(await orig<typeof import('three')>()),
  PMREMGenerator: class {
    fromScene() {
      return { texture: {} };
    }
    dispose() {}
  },
}));

const build = () => {
  const scene = new THREE.Scene();
  const group = ensureStudioEnvironment(scene, {} as THREE.WebGLRenderer);
  scene.add(group);
  return { scene, group };
};

describe('dark shared stage', () => {
  it('uses a gradient backdrop with dark fog', () => {
    const { scene } = build();
    expect((scene.background as THREE.Texture).isTexture).toBe(true);
    const fog = (scene.fog as THREE.FogExp2).color;
    expect(fog.r + fog.g + fog.b).toBeLessThan(0.3);
  });

  it('has no floor rings', () => {
    const { group } = build();
    const rings = group.children.filter((c) => (c as THREE.Mesh).geometry?.type === 'RingGeometry');
    expect(rings).toHaveLength(0);
  });

  it('lights the model from behind in the subject colour', () => {
    const { scene } = build();
    setStageAccent(scene, '#ef4444');
    const rim = scene.getObjectByName('SubjectRim') as THREE.DirectionalLight;
    expect('#' + rim.color.getHexString()).toBe('#ef4444');
  });
});

describe('glow', () => {
  it('is off on narrow screens', () => {
    expect(glowAllowed(768)).toBe(false);
    expect(glowAllowed(1280)).toBe(true);
  });
});

describe('camera drift', () => {
  const rigWith = (drift: boolean) => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 60);
    const rig = new CameraRig(camera);
    rig.drift = drift;
    rig.update(0.05);
    const start = camera.position.clone();
    const run = () => {
      for (let i = 0; i < 40; i++) rig.update(0.05);
      return camera.position.distanceTo(start);
    };
    return { rig, camera, run };
  };

  it('moves the idle camera only when drift is on', () => {
    expect(rigWith(true).run()).toBeGreaterThan(0.01);
    expect(rigWith(false).run()).toBeLessThan(0.0001);
  });

  it('stops once someone turns the view', () => {
    const { rig, camera, run } = rigWith(true);
    rig.addOrbit(0.3, 0);
    run();
    for (let i = 0; i < 100; i++) rig.update(0.05);
    const settled = camera.position.clone();
    run();
    expect(camera.position.distanceTo(settled)).toBeLessThan(0.001);
  });

  it('can ignore a shot side margin so the model sits in the middle', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 60);
    const rig = new CameraRig(camera);
    rig.centred = true;
    const pts = [new THREE.Vector3(-1, -0.5, 0), new THREE.Vector3(1, 0.5, 0)];
    rig.shot({ target: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), pts, margin: { l: 0.52, r: 0.08 } }, 0);
    rig.update(0);
    camera.updateMatrixWorld();
    const left = pts[0].clone().project(camera).x;
    expect(left).toBeLessThan(-0.5);
  });
});

describe('home hero', () => {
  const setup = async () => {
    document.body.innerHTML = `<div id="before"></div><div id="stage"></div>
      <div id="landing"><main id="panel"><div id="homeStageSlot"></div></main></div>`;
    const hosted = vi.fn();
    watchStageHost(hosted);
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const panel = document.getElementById('panel')!;
    const landing = document.getElementById('landing')!;
    const parent = () => document.getElementById('stage')!.parentElement!.id;
    return { panel, landing, parent, tick, hosted };
  };

  it('moves the 3D canvas into the hero while home is showing', async () => {
    const { panel, parent, tick, hosted } = await setup();
    panel.classList.add('is-home');
    await tick();
    expect(parent()).toBe('homeStageSlot');
    expect(hosted).toHaveBeenLastCalledWith(true);
  });

  it.each(['done', 'is-map-mode'])('gives the canvas back full screen when the portal is %s', async (cls) => {
    const { panel, landing, parent, tick, hosted } = await setup();
    panel.classList.add('is-home');
    await tick();
    landing.classList.add(cls);
    await tick();
    expect(parent()).not.toBe('homeStageSlot');
    expect(document.getElementById('before')!.nextElementSibling!.id).toBe('stage');
    expect(hosted).toHaveBeenLastCalledWith(false);
  });
});

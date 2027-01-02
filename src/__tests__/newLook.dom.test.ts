// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MathsStage } from '../chapters/maths/vectors-transforms/stage';
import { CameraRig } from '../core/cameraRig';
import { glowAllowed } from '../kit/glow';
import { tuneForDarkStage } from '../kit/darkStage';
import { ensureStudioEnvironment, setStageAccent } from '../kit/stageStudio';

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
});

describe('pale surfaces made for a white page', () => {
  const tune = (params: THREE.MeshStandardMaterialParameters) => {
    const mat = new THREE.MeshStandardMaterial(params);
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), mat));
    tuneForDarkStage(root);
    return { mat, root, l: mat.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l };
  };

  it('darkens white and pale grey surfaces so they do not glare', () => {
    expect(tune({ color: '#f8fafc' }).l).toBeLessThan(0.55);
    expect(tune({ color: '#cbd5e1' }).l).toBeLessThan(0.55);
  });

  it('takes large pale surfaces, such as floors, further down', () => {
    const mat = new THREE.MeshStandardMaterial({ color: '#f1f5f9' });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 2), mat));
    tuneForDarkStage(root);
    expect(mat.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l).toBeLessThan(0.3);
  });

  it('darkens very light tints too', () => {
    expect(tune({ color: '#bae6fd' }).l).toBeLessThan(0.55);
  });

  it('leaves coloured surfaces alone', () => {
    expect('#' + tune({ color: '#f59e0b' }).mat.color.getHexString()).toBe('#f59e0b');
  });

  it('thins pale glass, once only', () => {
    const { mat, root } = tune({ color: '#f1f5f9', transparent: true, opacity: 0.4 });
    tuneForDarkStage(root);
    expect(mat.opacity).toBeCloseTo(0.16);
  });
});

// A lit surface with no normals shades to NaN, which the glow blur spreads into a black block.
describe('vectors lab', () => {
  it('gives the shaded square a lighting direction', () => {
    const stage = new MathsStage({ add() {} } as unknown as THREE.Object3D, new THREE.Scene(), {} as THREE.WebGLRenderer) as any;
    expect(stage.areaMesh.geometry.getAttribute('normal')?.getZ(0)).toBe(1);
  });
});

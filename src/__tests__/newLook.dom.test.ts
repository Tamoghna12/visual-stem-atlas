// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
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

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** Bloom costs several full-screen passes, so phones and narrow windows go without it. */
export const glowAllowed = (width: number): boolean => width > 768;

export function createGlow(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  // Half-float keeps bright values for the bloom; multisampling keeps edges smooth.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  // strength, radius, threshold: only emissive and very bright surfaces glow
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.35, 0.95);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return {
    render: () => composer.render(),
    setSize(width: number, height: number) {
      // Decided by the window, not the canvas: the home hero is narrow on a wide screen.
      bloom.enabled = glowAllowed(window.innerWidth);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
    },
  };
}

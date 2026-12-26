import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const sharedEnvTextures = new WeakSet<THREE.Texture>();

export interface StudioOptions {
  background?: string;
  fogDensity?: number;
  ringRadii?: number[];
}

export function ensureStudioEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  opts: StudioOptions = {},
): THREE.Group {
  let envTex = envCache.get(renderer);
  if (!envTex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    envCache.set(renderer, envTex);
    sharedEnvTextures.add(envTex);
  }
  scene.environment = envTex;

  const bg = opts.background ?? '#ebf2f5';
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.FogExp2(bg, opts.fogDensity ?? 0.055);

  const studioGroup = new THREE.Group();
  studioGroup.name = 'StudioLightsAndFloor';

  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0e8', 1.15);
  studioGroup.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fffaf0', 1.85);
  keyLight.position.set(4.5, 6.5, 5.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -5;
  keyLight.shadow.camera.right = 5;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0004;
  studioGroup.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#a5f3fc', 0.9);
  rimLight.position.set(-5.0, 2.5, -3.5);
  studioGroup.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.ShadowMaterial({ opacity: 0.11 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.82;
  floor.receiveShadow = true;
  studioGroup.add(floor);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#94aebc',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  for (const r of opts.ringRadii ?? [1.4, 2.6, 3.9]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.012, 96), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.815;
    studioGroup.add(ring);
  }

  return studioGroup;
}

function disposeMaterialAndTextures(mat: THREE.Material): void {
  for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
    if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
      const tex = val as THREE.Texture;
      if (!sharedEnvTextures.has(tex)) {
        tex.dispose();
      }
    }
  }
  mat.dispose();
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const light = obj as THREE.Light & { shadow?: { map?: THREE.WebGLRenderTarget | null } };
    if (light.isLight && light.shadow?.map) {
      light.shadow.map.dispose();
      light.shadow.map = null;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) {
      mat.forEach(disposeMaterialAndTextures);
    } else if (mat) {
      disposeMaterialAndTextures(mat);
    }
  });
}

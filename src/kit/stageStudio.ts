import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const sharedEnvTextures = new WeakSet<THREE.Texture>();

export interface StudioOptions {
  fogDensity?: number;
}

// The renderer tone-maps the whole frame, which darkens these on screen to a warm near-black,
// matching the pages around the canvas.
const STAGE_BG_CENTRE = '#26272a';
export const STAGE_BG_EDGE = '#1e1f22';

/** Radial navy backdrop, built from raw pixels so it also works without a 2D canvas. */
function makeBackdrop(): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const inner = rgb(STAGE_BG_CENTRE);
  const outer = rgb(STAGE_BG_EDGE);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = Math.min(1, Math.hypot(x / (size - 1) - 0.5, y / (size - 1) - 0.55) / 0.65);
      const k = t * t * (3 - 2 * t);
      data.set([0, 1, 2].map((c) => Math.round(inner[c] + (outer[c] - inner[c]) * k)), (y * size + x) * 4);
      data[(y * size + x) * 4 + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

let backdrop: THREE.DataTexture | undefined;

/** Tint the light behind the model with the current subject's colour. */
export function setStageAccent(scene: THREE.Scene, color: string): void {
  (scene.getObjectByName('SubjectRim') as THREE.DirectionalLight | undefined)?.color.set(color);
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

  // One texture for the whole session: labs come and go, the backdrop stays.
  scene.background = backdrop ??= makeBackdrop();
  scene.fog = new THREE.FogExp2('#222326', opts.fogDensity ?? 0.05);

  const studioGroup = new THREE.Group();
  studioGroup.name = 'StudioLightsAndFloor';

  const hemi = new THREE.HemisphereLight('#e8f4ff', '#1b3550', 1.0);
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

  const rimLight = new THREE.DirectionalLight('#38bdf8', 1.6);
  rimLight.name = 'SubjectRim';
  rimLight.position.set(-5.0, 2.5, -3.5);
  studioGroup.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.ShadowMaterial({ opacity: 0.22 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.82;
  floor.receiveShadow = true;
  studioGroup.add(floor);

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

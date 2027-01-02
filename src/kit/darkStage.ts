import * as THREE from 'three';

const tuned = new WeakSet<THREE.Material>();
const hsl = { h: 0, s: 0, l: 0 };

const size = new THREE.Vector3();

function isLarge(mesh: THREE.Mesh): boolean {
  mesh.geometry.computeBoundingBox();
  mesh.geometry.boundingBox!.getSize(size).multiply(mesh.scale);
  const [a, b] = [size.x, size.y, size.z].sort((x, y) => y - x);
  return a * b > 2;
}

/**
 * The labs' floors, frames and glass were coloured for a white page and glare on navy.
 * Pale, near-neutral surfaces are taken down to slate; coloured ones keep their colour.
 */
export function tuneForDarkStage(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const held = (obj as THREE.Mesh).material;
    for (const mat of Array.isArray(held) ? held : [held]) {
      const m = mat as THREE.MeshStandardMaterial | undefined;
      if (!m?.isMeshStandardMaterial || tuned.has(m)) continue;
      tuned.add(m);
      m.color.getHSL(hsl, THREE.SRGBColorSpace);
      if (hsl.l < 0.6 || (hsl.s > 0.45 && hsl.l < 0.75)) continue;
      // A floor or wall fills much of the frame, so it has to sit further back than a small part.
      const k = isLarge(obj as THREE.Mesh) ? 0.25 : 0.5;
      m.color.setHSL(hsl.h, Math.min(hsl.s, 0.3), hsl.l * k, THREE.SRGBColorSpace);
      m.envMapIntensity = 0.5;
      if (m.transparent) m.opacity *= 0.4;
    }
  });
}

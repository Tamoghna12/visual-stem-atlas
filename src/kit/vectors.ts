import * as THREE from 'three';

export class VectorArrow3D {
  public readonly group = new THREE.Group();
  private shaft: THREE.Mesh;
  private head: THREE.Mesh;
  private mat: THREE.MeshPhysicalMaterial;

  constructor(colorHex: string, radius = 0.026) {
    this.mat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.8,
    });

    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 14), this.mat);
    this.shaft.castShadow = true;

    this.head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.5, 0.14, 18), this.mat);
    this.head.castShadow = true;

    this.group.add(this.shaft, this.head);
    this.setVector(new THREE.Vector3(1, 0, 0));
  }

  public setVector(vec: THREE.Vector3, origin = new THREE.Vector3(0, 0, 0)): void {
    const len = vec.length();
    this.group.position.copy(origin);
    if (len < 0.001) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    const headLen = Math.min(0.16, len * 0.35);
    const shaftLen = Math.max(0.001, len - headLen);

    this.shaft.scale.set(1, shaftLen, 1);
    this.shaft.position.set(0, shaftLen * 0.5, 0);

    this.head.scale.set(1, headLen / 0.14, 1);
    this.head.position.set(0, shaftLen + headLen * 0.5, 0);

    const dir = vec.clone().normalize();
    this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
}

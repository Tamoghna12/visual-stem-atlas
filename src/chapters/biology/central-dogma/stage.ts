import * as THREE from 'three';
import { ensureStudioEnvironment } from '../../../kit/stageStudio';

export class CellularStage {
  public readonly root = new THREE.Group();
  private particles: THREE.Points;
  private poreRing: THREE.Mesh;
  private basePositions: Float32Array;
  private time = 0;

  constructor(parent: THREE.Object3D, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.root.name = 'CellularStage';

    const studio = ensureStudioEnvironment(scene, renderer);
    this.root.add(studio);

    // Architectural Translucent Nuclear Envelope Membrane Arc (separates Nucleus left -> Cytoplasm right)
    const membraneGeo = new THREE.CylinderGeometry(2.6, 2.6, 3.6, 64, 1, true, -Math.PI * 0.28, Math.PI * 0.56);
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      roughness: 0.34,
      metalness: 0.02,
      transmission: 0.65,
      thickness: 0.2,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const membrane = new THREE.Mesh(membraneGeo, membraneMat);
    membrane.position.set(-2.95, 0.25, 0);
    this.root.add(membrane);

    // Nuclear Pore Complex Ring
    this.poreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.045, 24, 48),
      new THREE.MeshPhysicalMaterial({
        color: '#0e7490',
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.82,
      }),
    );
    this.poreRing.rotation.y = Math.PI / 2;
    this.poreRing.position.set(-0.36, 0.05, 0);
    this.root.add(this.poreRing);

    const subMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.25,
      clearcoat: 0.6,
      transparent: true,
      opacity: 0.75,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), subMat);
      bead.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
      this.poreRing.add(bead);
    }

    // Floating Cytoplasmic Bokeh Particles
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = (Math.random() - 0.35) * 5.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
    }
    this.basePositions = new Float32Array(positions);

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pMat = new THREE.PointsMaterial({
      color: '#64748b',
      size: 0.045,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.particles = new THREE.Points(pGeo, pMat);
    this.root.add(this.particles);

    parent.add(this.root);
  }

  public getStageBounds(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-1.9, -0.7, -0.6),
      new THREE.Vector3(1.9, 1.15, 0.6),
    ];
  }

  public update(dt: number): void {
    this.time += dt;
    this.poreRing.rotation.z = Math.sin(this.time * 0.4) * 0.12;

    const attr = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const phase = i * 0.17;
      arr[i] = this.basePositions[i] + Math.sin(this.time * 0.32 + phase) * 0.08;
      arr[i + 1] = this.basePositions[i + 1] + Math.cos(this.time * 0.27 + phase) * 0.09;
    }
    attr.needsUpdate = true;
  }
}

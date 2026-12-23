import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { QUANTUM_GUIDE } from './curriculum';
import { QUANTUM_EPISODES, QUANTUM_PLAYLISTS, type QuantumActors } from './episodes';
import { QuantumStage } from './stage';

export const quantumChapter: ChapterModule<QuantumActors> = {
  id: 'quantum-duality',
  subject: 'physics',
  title: 'Quantum Wave-Particle Duality',
  subtitle: 'Double-slit interference, which-path complementarity, Heisenberg wavepackets, and quantum tunneling.',
  playlists: QUANTUM_PLAYLISTS,
  episodes: QUANTUM_EPISODES,
  guide: QUANTUM_GUIDE,
  legend: [
    { label: 'ψ₁ Wave', color: '#6366f1' },
    { label: 'ψ₂ Wave', color: '#0ea5e9' },
    { label: 'Screen Hits', color: '#38bdf8' },
    { label: 'Barrier', color: '#f59e0b' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'QuantumChapterRoot';
    scene.add(root);

    const stage = new QuantumStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Electrons Fired',
        min: 5,
        max: 100,
        step: 5,
        value: 70,
        unit: '%',
        prompt: 'Try it live: build up double-slit fringes dot by dot',
        onChange: (v) => stage.setAccumulation(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('double-slit');
        stage.setDetector(false);
        stage.setAccumulation(0.7);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.04, 0),
            dir: new THREE.Vector3(0.45, 0.34, 0.83),
            pts: stage.getBounds(),
            margin: { l: 0.52, r: 0.08, t: 0.14, b: 0.2 },
            pad: 1.12,
          },
          immediate ? 0 : 0.9,
        );
      },
      update(dt: number) {
        stage.update(dt);
      },
      dispose() {
        scene.remove(root);
        disposeObject3D(root);
      },
    };
  },
};

export default quantumChapter;

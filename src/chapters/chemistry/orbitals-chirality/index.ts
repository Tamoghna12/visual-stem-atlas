import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ORBITALS_GUIDE } from './curriculum';
import { ORBITALS_EPISODES, ORBITALS_PLAYLISTS, type OrbitalsActors } from './episodes';
import { OrbitalsStage } from './stage';

export const orbitalsChapter: ChapterModule<OrbitalsActors> = {
  id: 'orbitals-chirality',
  subject: 'chemistry',
  title: 'Molecular Orbitals & Chirality',
  subtitle: 'Constructive σ/π bonding vs. antibonding nodal planes, R/S enantiomers, and chiral 3-point receptor locks.',
  playlists: ORBITALS_PLAYLISTS,
  episodes: ORBITALS_EPISODES,
  guide: ORBITALS_GUIDE,
  legend: [
    { label: '+ Phase (σ)', color: '#14b8a6' },
    { label: '− Phase (σ*)', color: '#ef4444' },
    { label: 'Substituents', color: '#f59e0b' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'OrbitalsChapterRoot';
    scene.add(root);

    const stage = new OrbitalsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Orbital Phase',
        min: 0,
        max: 100,
        step: 2,
        value: 20,
        unit: '%',
        prompt: 'Try it live: flip phase from σ bonding to σ* node',
        onChange: (v) => stage.setPhaseMix(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('sigma');
        stage.setPhaseMix(0.2);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.04, 0),
            dir: new THREE.Vector3(0.08, 0.16, 0.98),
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

export default orbitalsChapter;

import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { CHEM_GUIDE } from './curriculum';
import { CHEM_EPISODES, CHEM_PLAYLISTS, type ChemActors } from './episodes';
import { ChemistryStage } from './stage';

export const chemistryChapter: ChapterModule<ChemActors> = {
  id: 'bonding-orbitals',
  subject: 'chemistry',
  title: 'Chemical Bonding & Polarity',
  subtitle: 'Valence shells, covalent sharing vs. ionic transfer, electronegativity and molecular dipoles.',
  playlists: CHEM_PLAYLISTS,
  episodes: CHEM_EPISODES,
  guide: CHEM_GUIDE,
  legend: [
    { label: 'Na / δ⁺', color: '#f59e0b' },
    { label: 'Cl', color: '#14b8a6' },
    { label: 'O (δ⁻)', color: '#ef4444' },
    { label: 'e⁻', color: '#0ea5e9' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'ChemistryChapterRoot';
    scene.add(root);

    const stage = new ChemistryStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Oxygen Pull (ΔEN)',
        min: 0,
        max: 100,
        step: 2,
        value: 85,
        unit: '%',
        prompt: 'Try it live: tune water’s δ⁻ / δ⁺ dipole cloud',
        onChange: (v) => stage.setParam(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('polarity');
        stage.setParam(0.85);
        rig.shot(
          {
            target: new THREE.Vector3(-0.95, 0.1, 0),
            dir: new THREE.Vector3(0.08, 0.16, 0.98),
            pts: stage.getBounds(),
            margin: { l: 0.54, r: 0.08, t: 0.14, b: 0.2 },
            pad: 1.15,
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

export default chemistryChapter;

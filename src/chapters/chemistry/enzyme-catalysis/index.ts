import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ENZYME_GUIDE } from './curriculum';
import { ENZYME_EPISODES, ENZYME_PLAYLISTS, type EnzymeActors } from './episodes';
import { EnzymeStage } from './stage';

export const enzymeChapter: ChapterModule<EnzymeActors> = {
  id: 'enzyme-catalysis',
  subject: 'chemistry',
  title: 'Enzyme Catalysis & Transition States',
  subtitle: 'Lowered activation energy hills, induced-fit jaws, Michaelis-Menten saturation, and competitive inhibition.',
  playlists: ENZYME_PLAYLISTS,
  episodes: ENZYME_EPISODES,
  guide: ENZYME_GUIDE,
  legend: [
    { label: 'Enzyme', color: '#f59e0b' },
    { label: 'Substrate', color: '#14b8a6' },
    { label: 'Inhibitor', color: '#ef4444' },
    { label: 'Catalyzed Eₐ', color: '#10b981' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'EnzymeChapterRoot';
    scene.add(root);

    const stage = new EnzymeStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Substrate Docking',
        min: 0,
        max: 100,
        step: 2,
        value: 55,
        unit: '%',
        prompt: 'Try it live: dock & cleave the substrate inside the enzyme',
        onChange: (v) => stage.setDock(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setHillsVisible(true);
        stage.setBarrierDrop(0.8);
        stage.setInhibitor(0);
        stage.setDock(0.55);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.06, -0.1),
            dir: new THREE.Vector3(0.12, 0.16, 0.98),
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

export default enzymeChapter;

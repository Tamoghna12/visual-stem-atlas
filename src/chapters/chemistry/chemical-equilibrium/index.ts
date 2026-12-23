import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { EQUILIBRIUM_GUIDE } from './curriculum';
import { EQUILIBRIUM_EPISODES, EQUILIBRIUM_PLAYLISTS, type EquilibriumActors } from './episodes';
import { ChemicalEquilibriumStage } from './stage';

export const chemicalEquilibriumChapter: ChapterModule<EquilibriumActors> = {
  id: 'chemical-equilibrium',
  subject: 'chemistry',
  title: 'Chemical Equilibrium & Le Chatelier’s Principle',
  subtitle: 'Dynamic forward/reverse rates, piston pressure shifts, Gibbs Q-vs-K valleys, and the Haber-Bosch ammonia trade-off.',
  playlists: EQUILIBRIUM_PLAYLISTS,
  episodes: EQUILIBRIUM_EPISODES,
  guide: EQUILIBRIUM_GUIDE,
  legend: [
    { label: 'Reactants [A] / N₂ + H₂', color: '#38bdf8' },
    { label: 'Products [B] / NH₃', color: '#f59e0b' },
    { label: 'Equilibrium (Q = K)', color: '#10b981' },
    { label: 'Exothermic Heat / Reverse', color: '#f43f5e' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'ChemicalEquilibriumChapterRoot';
    scene.add(root);

    const stage = new ChemicalEquilibriumStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Piston Pressure',
        min: 10,
        max: 300,
        step: 10,
        value: 190,
        unit: ' atm',
        prompt: 'Try it live: squeeze 4 moles of gas into 2 moles of ammonia',
        onChange: (v) => stage.setPressure(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('le-chatelier');
        stage.setPressure(190);
        stage.setReactantBoost(0.2);
        rig.shot(
          {
            target: new THREE.Vector3(-0.3, 0.05, 0),
            dir: new THREE.Vector3(0.2, 0.22, 0.95),
            pts: stage.getBounds(),
            margin: { l: 0.48, r: 0.08, t: 0.14, b: 0.2 },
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

export default chemicalEquilibriumChapter;

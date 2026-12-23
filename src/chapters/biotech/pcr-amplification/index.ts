import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { PCR_GUIDE } from './curriculum';
import { PCR_EPISODES, PCR_PLAYLISTS, type PcrActors } from './episodes';
import { PcrStage } from './stage';

export const pcrChapter: ChapterModule<PcrActors> = {
  id: 'pcr-amplification',
  subject: 'biotech',
  title: 'PCR & DNA Amplification',
  subtitle: 'Thermal cycling (95°C → 55°C → 72°C), primers, Taq polymerase and exponential 2ⁿ copying.',
  playlists: PCR_PLAYLISTS,
  episodes: PCR_EPISODES,
  guide: PCR_GUIDE,
  legend: [
    { label: 'Template', color: '#6366f1' },
    { label: 'Primers', color: '#f59e0b' },
    { label: 'Taq Pol', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'PcrChapterRoot';
    scene.add(root);

    const stage = new PcrStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Thermal Block',
        min: 25,
        max: 98,
        step: 1,
        value: 95,
        unit: '°C',
        prompt: 'Try it live: cool to 55°C or boil to 95°C',
        onChange: (v) => stage.setTemperature(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.showCopies(0);
        stage.setTemperature(95);
        stage.setPrimersBound(true);
        rig.shot(
          {
            target: new THREE.Vector3(-0.95, 0.08, 0),
            dir: new THREE.Vector3(0.08, 0.2, 0.97),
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

export default pcrChapter;

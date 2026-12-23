import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { EM_GUIDE } from './curriculum';
import { EM_EPISODES, EM_PLAYLISTS, type EmActors } from './episodes';
import { EmStage } from './stage';

export const emChapter: ChapterModule<EmActors> = {
  id: 'em-induction',
  subject: 'physics',
  title: 'Electromagnetic Induction & Fields',
  subtitle: 'Magnetic flux tilt, Faraday’s coil generator, Lenz’s Law pushback, and orthogonal E ⊥ B light waves.',
  playlists: EM_PLAYLISTS,
  episodes: EM_EPISODES,
  guide: EM_GUIDE,
  legend: [
    { label: 'B-Field', color: '#0ea5e9' },
    { label: 'Coil / Flux', color: '#f59e0b' },
    { label: 'E-Field', color: '#6366f1' },
    { label: 'B-Wave', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'EmChapterRoot';
    scene.add(root);

    const stage = new EmStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Loop Tilt (θ)',
        min: 0,
        max: 90,
        step: 2,
        value: 25,
        unit: '°',
        prompt: 'Try it live: tilt the golden coil across magnetic flux',
        onChange: (v) => stage.setTiltDeg(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('flux');
        stage.setTiltDeg(25);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.06, 0),
            dir: new THREE.Vector3(0.32, 0.3, 0.9),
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

export default emChapter;

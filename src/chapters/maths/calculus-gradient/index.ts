import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { CALCULUS_GUIDE } from './curriculum';
import { CALCULUS_EPISODES, CALCULUS_PLAYLISTS, type CalculusActors } from './episodes';
import { CalculusStage } from './stage';

export const calculusChapter: ChapterModule<CalculusActors> = {
  id: 'calculus-gradient',
  subject: 'maths',
  title: 'Calculus: Derivatives, Integrals & Gradient Descent',
  subtitle: 'Instantaneous tangent slopes, Riemann area convergence, the Fundamental Theorem, and 3D AI gradient descent.',
  playlists: CALCULUS_PLAYLISTS,
  episodes: CALCULUS_EPISODES,
  guide: CALCULUS_GUIDE,
  legend: [
    { label: 'Curve / 3D Loss Bowl', color: '#ef4444' },
    { label: 'Riemann Slices / Tangent', color: '#38bdf8' },
    { label: 'Minimum / Peak Area', color: '#10b981' },
    { label: 'Secant / Gradient Trail', color: '#f59e0b' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'CalculusChapterRoot';
    scene.add(root);

    const stage = new CalculusStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Learning Rate (α)',
        min: 0.04,
        max: 2.15,
        step: 0.05,
        value: 0.65,
        unit: '',
        prompt: 'Try it live: tune learning rate α on a 3D AI loss landscape',
        onChange: (v) => stage.setLearningRate(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('gradient');
        stage.setLearningRate(0.65);
        rig.shot(
          {
            target: new THREE.Vector3(-0.3, -0.1, 0),
            dir: new THREE.Vector3(0.28, 0.56, 0.78),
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

export default calculusChapter;

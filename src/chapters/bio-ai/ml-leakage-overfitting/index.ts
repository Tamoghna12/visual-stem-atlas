import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ML_LEAKAGE_GUIDE } from './curriculum';
import {
  ML_LEAKAGE_EPISODES,
  ML_LEAKAGE_PLAYLISTS,
  type MlLeakageActors,
} from './episodes';
import { MlLeakageStage } from './stage';

export const mlLeakageChapter: ChapterModule<MlLeakageActors> = {
  id: 'ml-leakage-overfitting',
  subject: 'bio-ai',
  title: 'Splits, Leakage & The p ≫ n Curse',
  subtitle: 'Donor vs. cell leakage, protein homology clustering, p ≫ n overfitting regularization, and batch shortcut learning.',
  playlists: ML_LEAKAGE_PLAYLISTS,
  episodes: ML_LEAKAGE_EPISODES,
  guide: ML_LEAKAGE_GUIDE,
  legend: [
    { label: 'Training Set', color: '#0284c7' },
    { label: 'Clean Holdout / Generalization', color: '#10b981' },
    { label: 'Leaked Test / Overfit', color: '#f59e0b' },
    { label: 'Leakage Mirage / Shortcut', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'MlLeakageChapterRoot';
    scene.add(root);

    const stage = new MlLeakageStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Sequence-Identity Cutoff',
        min: 30,
        max: 95,
        step: 5,
        value: 90,
        unit: '%',
        prompt: 'Try it live: lower sequence-identity clustering from 95% to 30% to eliminate homology leakage',
        onChange: (v) => stage.setHomologyCutoff(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('homology');
        stage.setHomologyCutoff(90);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.05, 0),
            dir: new THREE.Vector3(0.2, 0.3, 0.93),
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

export default mlLeakageChapter;

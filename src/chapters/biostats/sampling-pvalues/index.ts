import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { SAMPLING_PVALUES_GUIDE } from './curriculum';
import {
  SAMPLING_PVALUES_EPISODES,
  SAMPLING_PVALUES_PLAYLISTS,
  type SamplingPValuesActors,
} from './episodes';
import { SamplingPValuesStage } from './stage';

export const samplingPValuesChapter: ChapterModule<SamplingPValuesActors> = {
  id: 'sampling-pvalues',
  subject: 'biostats',
  title: 'Sampling, Uncertainty & p-Values',
  subtitle: 'Central Limit Theorem, p-values vs. p-hacking, SD vs. SEM error bars, and statistical power / Winner’s Curse.',
  playlists: SAMPLING_PVALUES_PLAYLISTS,
  episodes: SAMPLING_PVALUES_EPISODES,
  guide: SAMPLING_PVALUES_GUIDE,
  legend: [
    { label: 'Sampling Means / SEM', color: '#8b5cf6' },
    { label: 'Power / Converged (≥80%)', color: '#10b981' },
    { label: 'Biological SD / Type II (β)', color: '#f59e0b' },
    { label: 'Type I Error (α) / FPR', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'SamplingPValuesChapterRoot';
    scene.add(root);

    const stage = new SamplingPValuesStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Sample Size (n)',
        min: 2,
        max: 40,
        step: 1,
        value: 8,
        unit: ' cells',
        prompt: 'Try it live: grow sample size n and watch skewed cells form a bell curve',
        onChange: (v) => stage.setSampleN(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('clt');
        stage.setSampleN(8);
        rig.shot(
          {
            target: new THREE.Vector3(-0.3, -0.05, 0),
            dir: new THREE.Vector3(0.24, 0.34, 0.91),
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

export default samplingPValuesChapter;

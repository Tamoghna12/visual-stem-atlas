import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { HIGH_DIM_GUIDE } from './curriculum';
import {
  HIGH_DIM_EPISODES,
  HIGH_DIM_PLAYLISTS,
  type HighDimActors,
} from './episodes';
import { HighDimStage } from './stage';

export const highDimChapter: ChapterModule<HighDimActors> = {
  id: 'high-dim-fdr-pca',
  subject: 'biostats',
  title: 'Multiple Testing, FDR, PCA & Bayes',
  subtitle: 'Multiple-testing walls, 3D Volcano FDR plots, PCA cloud rotation with Z-scoring, and Bayesian base-rate neglect.',
  playlists: HIGH_DIM_PLAYLISTS,
  episodes: HIGH_DIM_EPISODES,
  guide: HIGH_DIM_GUIDE,
  legend: [
    { label: 'FDR Plane / PC2', color: '#8b5cf6' },
    { label: 'True Hit / PC1 / High PPV', color: '#10b981' },
    { label: 'Fold-Change / Single Cells', color: '#0ea5e9' },
    { label: 'False Positive / Unscaled', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'HighDimChapterRoot';
    scene.add(root);

    const stage = new HighDimStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'FDR Cutoff (q)',
        min: 0.005,
        max: 0.25,
        step: 0.005,
        value: 0.05,
        unit: '',
        prompt: 'Try it live: slide the FDR q-value plane on a 3D RNA-seq Volcano plot',
        onChange: (v) => stage.setVolcanoParams(v, 0.8),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('volcano');
        stage.setVolcanoParams(0.05, 0.8);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.02, 0),
            dir: new THREE.Vector3(0.22, 0.24, 0.94),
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

export default highDimChapter;

import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { LINEAR_MODELS_GUIDE } from './curriculum';
import {
  LINEAR_MODELS_EPISODES,
  LINEAR_MODELS_PLAYLISTS,
  type LinearModelsActors,
} from './episodes';
import { LinearModelsStage } from './stage';

export const linearModelsChapter: ChapterModule<LinearModelsActors> = {
  id: 'linear-models-design',
  subject: 'biostats',
  title: 'Linear Models, ANOVA & Experimental Design',
  subtitle: 'OLS residual springs, ANOVA F-ratios, pseudoreplication & mixed-effects models, and Simpson’s Paradox.',
  playlists: LINEAR_MODELS_PLAYLISTS,
  episodes: LINEAR_MODELS_EPISODES,
  guide: LINEAR_MODELS_GUIDE,
  legend: [
    { label: 'Control / Within-Group Noise', color: '#64748b' },
    { label: 'Treated / Cell Clusters', color: '#0ea5e9' },
    { label: 'Valid / Mixed-Effects Fit', color: '#10b981' },
    { label: 'High Error / Pseudoreplication', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'LinearModelsChapterRoot';
    scene.add(root);

    const stage = new LinearModelsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Mouse Variation (ICC)',
        min: 0.05,
        max: 0.85,
        step: 0.05,
        value: 0.55,
        unit: '',
        prompt: 'Try it live: raise mouse-to-mouse variation (ICC) and watch pseudoreplication inflate false positives',
        onChange: (v) => stage.setMixedParams(v, 0),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('mixed');
        stage.setMixedParams(0.55, 0);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.0, 0),
            dir: new THREE.Vector3(0.22, 0.28, 0.93),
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

export default linearModelsChapter;

import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { SURVIVAL_CAUSAL_GUIDE } from './curriculum';
import {
  SURVIVAL_CAUSAL_EPISODES,
  SURVIVAL_CAUSAL_PLAYLISTS,
  type SurvivalCausalActors,
} from './episodes';
import { SurvivalCausalStage } from './stage';

export const survivalCausalChapter: ChapterModule<SurvivalCausalActors> = {
  id: 'survival-causal-bio',
  subject: 'biostats',
  title: 'Survival Analysis, GLMs & Causal DAGs',
  subtitle: 'Kaplan–Meier right-censoring, logistic GLM sigmoids, bootstrap resampling, and causal DAG collider bias.',
  playlists: SURVIVAL_CAUSAL_PLAYLISTS,
  episodes: SURVIVAL_CAUSAL_EPISODES,
  guide: SURVIVAL_CAUSAL_GUIDE,
  legend: [
    { label: 'Control / Non-Responder', color: '#64748b' },
    { label: 'Unbiased KM / Sigmoid / Outcome', color: '#10b981' },
    { label: 'Censored / Unstable Boot', color: '#f59e0b' },
    { label: 'Bias / Spurious Path', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'SurvivalCausalChapterRoot';
    scene.add(root);

    const stage = new SurvivalCausalStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Logit Slope (β₁)',
        min: 0.5,
        max: 4.0,
        step: 0.1,
        value: 2.2,
        unit: '',
        prompt: 'Try it live: steepen the logistic sigmoid slope β₁ on binary responder data',
        onChange: (v) => stage.setLogisticParams(v, 1),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('logistic');
        stage.setLogisticParams(2.2, 1);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.02, 0),
            dir: new THREE.Vector3(0.18, 0.2, 0.96),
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

export default survivalCausalChapter;

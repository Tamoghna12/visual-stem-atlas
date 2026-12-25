import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ML_METRICS_GUIDE } from './curriculum';
import {
  ML_METRICS_EPISODES,
  ML_METRICS_PLAYLISTS,
  type MlMetricsActors,
} from './episodes';
import { MlMetricsStage } from './stage';

export const mlMetricsChapter: ChapterModule<MlMetricsActors> = {
  id: 'ml-metrics-calibration',
  subject: 'bio-ai',
  title: 'Metrics, Imbalance & Calibration',
  subtitle: 'Rare-event AUROC vs. AUPRC, asymmetric lab-cost thresholds, softmax temperature calibration, and Bayes label-noise ceilings.',
  playlists: ML_METRICS_PLAYLISTS,
  episodes: ML_METRICS_EPISODES,
  guide: ML_METRICS_GUIDE,
  legend: [
    { label: 'True Positive / Optimal / Calibrated', color: '#10b981' },
    { label: 'AUROC / Uncalibrated Acc', color: '#0ea5e9' },
    { label: 'False Negative / Train Memorization', color: '#f59e0b' },
    { label: 'False Positive / Overconfidence Gap', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'MlMetricsChapterRoot';
    scene.add(root);

    const stage = new MlMetricsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Disease Prevalence',
        min: 1,
        max: 50,
        step: 1,
        value: 40,
        unit: '%',
        prompt: 'Try it live: slide prevalence down toward rare disease levels and watch AUPRC collapse while AUROC stays frozen',
        onChange: (v) => stage.setPrevalence(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('auroc');
        stage.setPrevalence(40);
        stage.setSeparation(2.5);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.0, 0),
            dir: new THREE.Vector3(0.18, 0.28, 0.94),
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

export default mlMetricsChapter;

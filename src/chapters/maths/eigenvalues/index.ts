import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { EIGENVALUES_GUIDE } from './curriculum';
import { EIGENVALUES_EPISODES, EIGENVALUES_PLAYLISTS, type EigenActors } from './episodes';
import { EigenStage } from './stage';
import { createMatrixFreePlay } from './freePlay';

export const eigenvaluesChapter: ChapterModule<EigenActors> = {
  id: 'eigenvalues',
  subject: 'maths',
  title: 'Eigenvalues & Eigenvectors',
  subtitle: 'Find directions that stay on their own span line (Av = λv), matrix powers, and complex rotations.',
  playlists: EIGENVALUES_PLAYLISTS,
  episodes: EIGENVALUES_EPISODES,
  guide: EIGENVALUES_GUIDE,
  legend: [
    { label: 'Input v', color: '#f59e0b' },
    { label: 'Output Av', color: '#ef4444' },
    { label: 'Eigen-Lock', color: '#10b981' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'EigenChapterRoot';
    scene.add(root);

    const stage = new EigenStage(root, scene, renderer);

    return {
      actors: { stage },
      freePlay: createMatrixFreePlay(stage),
      landingControl: {
        label: 'Vector Angle (θ)',
        min: 0,
        max: 180,
        step: 1,
        value: 45,
        unit: '°',
        prompt: 'Try it live: sweep θ to catch the green eigen-lock',
        onChange: (v) => stage.setThetaDeg(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMatrix(1.5, 0.5, 0.5, 1.5);
        stage.setPowerN(1);
        stage.setMorph(1);
        stage.setEigenAxesVisible(true);
        stage.setThetaDeg(45);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.05, 0),
            dir: new THREE.Vector3(0.08, 0.72, 0.69),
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

export default eigenvaluesChapter;

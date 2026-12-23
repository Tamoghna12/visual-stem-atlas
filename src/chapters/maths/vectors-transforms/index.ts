import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { MATHS_GUIDE } from './curriculum';
import { MATHS_EPISODES, MATHS_PLAYLISTS, type MathsActors } from './episodes';
import { MathsStage } from './stage';

export const mathsChapter: ChapterModule<MathsActors> = {
  id: 'vectors-transforms',
  subject: 'maths',
  title: 'Vectors & Linear Transforms',
  subtitle: 'Basis vectors (î, ĵ), 2×2 matrix transformations, shear, rotation and determinant area.',
  playlists: MATHS_PLAYLISTS,
  episodes: MATHS_EPISODES,
  guide: MATHS_GUIDE,
  legend: [
    { label: 'î basis', color: '#ef4444' },
    { label: 'ĵ basis', color: '#14b8a6' },
    { label: 'Vector v', color: '#f59e0b' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'MathsChapterRoot';
    scene.add(root);

    const stage = new MathsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Matrix Shear (ĵx)',
        min: -1.0,
        max: 1.0,
        step: 0.05,
        value: -0.35,
        prompt: 'Try it live: warp 2D space & watch the grid shear',
        onChange: (v) => stage.setMatrix(1.15, 0.25, v, 1.0),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMatrix(1.15, 0.25, -0.35, 1.0);
        stage.setVectorCoords(1, 1, true);
        rig.shot(
          {
            target: new THREE.Vector3(-0.95, 0.25, 0),
            dir: new THREE.Vector3(0.06, 0.14, 0.99),
            pts: stage.getBounds(),
            margin: { l: 0.54, r: 0.08, t: 0.14, b: 0.2 },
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

export default mathsChapter;

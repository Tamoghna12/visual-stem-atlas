import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { EPIGENETICS_GUIDE } from './curriculum';
import { EPIGENETICS_EPISODES, EPIGENETICS_PLAYLISTS, type EpigeneticsActors } from './episodes';
import { EpigeneticsStage } from './stage';

export const epigeneticsChapter: ChapterModule<EpigeneticsActors> = {
  id: 'epigenetics',
  subject: 'biology',
  title: 'Epigenetics & Gene Circuits',
  subtitle: 'Histone acetylation, DNA methylation silencing, bistable toggle switches, and 3-gene repressilator clocks.',
  playlists: EPIGENETICS_PLAYLISTS,
  episodes: EPIGENETICS_EPISODES,
  guide: EPIGENETICS_GUIDE,
  legend: [
    { label: 'Acetyl (ON)', color: '#10b981' },
    { label: 'Methyl (OFF)', color: '#ef4444' },
    { label: 'Histones', color: '#f59e0b' },
    { label: 'DNA / Circuit', color: '#14b8a6' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'EpigeneticsChapterRoot';
    scene.add(root);

    const stage = new EpigeneticsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Acetylation',
        min: 0,
        max: 100,
        step: 2,
        value: 60,
        unit: '%',
        prompt: 'Try it live: loosen or pack chromatin spools',
        onChange: (v) => stage.setOpenness(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('chromatin');
        stage.setMethylation(0);
        stage.setOpenness(0.6);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.05, 0),
            dir: new THREE.Vector3(0.08, 0.2, 0.97),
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

export default epigeneticsChapter;

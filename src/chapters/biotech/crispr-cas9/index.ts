import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { CRISPR_GUIDE } from './curriculum';
import { CRISPR_EPISODES, CRISPR_PLAYLISTS, type CrisprActors } from './episodes';
import { CrisprStage } from './stage';

export const crisprChapter: ChapterModule<CrisprActors> = {
  id: 'crispr-cas9',
  subject: 'biotech',
  title: 'CRISPR-Cas9 Gene Editing',
  subtitle: 'PAM scanning (5′-NGG-3′), sgRNA R-loop pairing, HNH/RuvC cleavage, and NHEJ vs. HDR repair.',
  playlists: CRISPR_PLAYLISTS,
  episodes: CRISPR_EPISODES,
  guide: CRISPR_GUIDE,
  legend: [
    { label: 'PAM 5′-NGG-3′', color: '#f59e0b' },
    { label: 'sgRNA', color: '#14b8a6' },
    { label: 'HNH Cut', color: '#ef4444' },
    { label: 'RuvC Cut', color: '#8b5cf6' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'CrisprChapterRoot';
    scene.add(root);

    const stage = new CrisprStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'R-Loop / Cut',
        min: 0,
        max: 100,
        step: 2,
        value: 45,
        unit: '%',
        prompt: 'Try it live: pair the guide RNA and cut the DNA',
        onChange: (v) => {
          const t = v / 100;
          stage.setScanPosition(0.2 + Math.min(1, t * 1.4) * 0.41);
          stage.setRLoop(Math.min(1, t * 1.5));
          stage.setCut(t > 0.55 ? (t - 0.55) / 0.45 : 0);
        },
      },
      showLandingPreview(rig, immediate = false) {
        stage.reset();
        stage.setScanPosition(0.61);
        stage.setRLoop(0.75);
        stage.setCut(0.25);
        rig.shot(
          {
            target: new THREE.Vector3(-0.95, 0.12, 0),
            dir: new THREE.Vector3(0.08, 0.22, 0.97),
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

export default crisprChapter;

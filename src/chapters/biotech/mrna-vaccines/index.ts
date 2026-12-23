import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { MRNA_GUIDE } from './curriculum';
import { MRNA_EPISODES, MRNA_PLAYLISTS, type MrnaActors } from './episodes';
import { MrnaStage } from './stage';

export const mrnaChapter: ChapterModule<MrnaActors> = {
  id: 'mrna-vaccines',
  subject: 'biotech',
  title: 'mRNA Vaccines & Lipid Nanoparticles',
  subtitle: 'Stabilized m¹Ψ RNA, ~80 nm LNP shells, pH 5.5 endosomal escape, and antibody immune memory.',
  playlists: MRNA_PLAYLISTS,
  episodes: MRNA_EPISODES,
  guide: MRNA_GUIDE,
  legend: [
    { label: 'mRNA (m¹Ψ)', color: '#14b8a6' },
    { label: '5′ Cap', color: '#f59e0b' },
    { label: 'Ionizable Lipid', color: '#0ea5e9' },
    { label: 'Antibodies', color: '#10b981' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'MrnaChapterRoot';
    scene.add(root);

    const stage = new MrnaStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Endosome pH',
        min: 5.0,
        max: 7.4,
        step: 0.1,
        value: 6.4,
        prompt: 'Try it live: lower pH to 5.5 to release mRNA',
        onChange: (v) => stage.setPH(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setImmunity(0);
        stage.setShield(1);
        stage.setShellOpen(0.25);
        stage.setPH(6.4);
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

export default mrnaChapter;

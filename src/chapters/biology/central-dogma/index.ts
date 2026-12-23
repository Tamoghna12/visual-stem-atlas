import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { BASE_COLORS } from './biology';
import { CENTRAL_DOGMA_GUIDE } from './curriculum';
import { CENTRAL_DOGMA_EPISODES, CENTRAL_DOGMA_PLAYLISTS, type CentralDogmaActors } from './episodes';
import { DnaHelixActor, MrnaStrandActor, RibosomeAndProteinActor } from './molecules';
import { CellularStage } from './stage';

export const centralDogmaChapter: ChapterModule<CentralDogmaActors> = {
  id: 'central-dogma',
  subject: 'biology',
  title: 'From DNA to Protein',
  subtitle: 'The central dogma of molecular biology as six interactive 3D episodes.',
  playlists: CENTRAL_DOGMA_PLAYLISTS,
  episodes: CENTRAL_DOGMA_EPISODES,
  guide: CENTRAL_DOGMA_GUIDE,
  legend: [
    { label: 'A', color: BASE_COLORS.A },
    { label: 'T', color: BASE_COLORS.T },
    { label: 'U', color: BASE_COLORS.U },
    { label: 'C', color: BASE_COLORS.C },
    { label: 'G', color: BASE_COLORS.G },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'CentralDogmaChapterRoot';
    scene.add(root);

    const stage = new CellularStage(root, scene, renderer);
    const helix = new DnaHelixActor(root);
    const mrna = new MrnaStrandActor(root);
    const ribo = new RibosomeAndProteinActor(root);

    return {
      actors: { stage, helix, mrna, ribo },
      landingControl: {
        label: 'Unzip DNA Helix',
        min: 0,
        max: 100,
        step: 2,
        value: 0,
        unit: '%',
        prompt: 'Try it live: drag to unzip the 3D base pairs',
        onChange: (v) => helix.setUnzip(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        mrna.show(false);
        ribo.showRibosome(false);
        ribo.showProtein(false);
        helix.showPolymerase(false);
        helix.setSequence(['A', 'T', 'C', 'G', 'A', 'C', 'G', 'T'], ['T', 'A', 'G', 'C', 'T', 'G', 'C', 'A']);
        helix.setUnzip(0);
        helix.setTwist(0.54, true);
        helix.show(true);
        rig.shot(
          {
            target: () =>
              window.innerWidth <= 900
                ? new THREE.Vector3(-0.62, 0.12, 0)
                : new THREE.Vector3(-1.42, 0.14, 0),
            dir: new THREE.Vector3(0.12, 0.12, 0.985),
            pts: [...helix.getBounds(), new THREE.Vector3(0.02, 0.05, 0)],
            margin: () => {
              if (window.innerWidth <= 600) return { l: 0.12, r: 0.12, t: 0.08, b: 0.62 };
              if (window.innerWidth <= 900) return { l: 0.1, r: 0.1, t: 0.08, b: 0.5 };
              return { l: 0.56, r: 0.08, t: 0.12, b: 0.2 };
            },
            pad: 1.14,
          },
          immediate ? 0 : 0.9,
        );
      },
      update(dt: number) {
        stage.update(dt);
        helix.update(dt);
        mrna.update(dt);
        ribo.update(dt);
      },
      dispose() {
        scene.remove(root);
        disposeObject3D(root);
      },
    };
  },
};

export default centralDogmaChapter;

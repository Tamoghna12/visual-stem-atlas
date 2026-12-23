import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { DNA_SEQUENCING_GUIDE } from './curriculum';
import { DNA_SEQUENCING_EPISODES, DNA_SEQUENCING_PLAYLISTS, type SequencingActors } from './episodes';
import { DnaSequencingStage } from './stage';

export const dnaSequencingChapter: ChapterModule<SequencingActors> = {
  id: 'dna-sequencing',
  subject: 'biotech',
  title: 'DNA Sequencing & Gel Electrophoresis',
  subtitle: 'Agarose gel sieving, logarithmic DNA ladders, Sanger ddNTP chain termination, and Illumina parallel sequencing.',
  playlists: DNA_SEQUENCING_PLAYLISTS,
  episodes: DNA_SEQUENCING_EPISODES,
  guide: DNA_SEQUENCING_GUIDE,
  legend: [
    { label: 'DNA Ladder / Laser', color: '#38bdf8' },
    { label: 'Sample A / Adenine (A)', color: '#10b981' },
    { label: 'Sample B / Guanine (G)', color: '#f59e0b' },
    { label: 'Anode (+) / Thymine (T)', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'DnaSequencingChapterRoot';
    scene.add(root);

    const stage = new DnaSequencingStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Gel Run Progress',
        min: 10,
        max: 100,
        step: 5,
        value: 68,
        unit: '%',
        prompt: 'Try it live: migrate DNA fragments by size across the agarose gel',
        onChange: (v) => stage.setRunProgress(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('gel');
        stage.setVoltage(110);
        stage.setRunProgress(0.68);
        rig.shot(
          {
            target: new THREE.Vector3(-0.35, 0.04, 0),
            dir: new THREE.Vector3(0.06, 0.14, 0.99),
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

export default dnaSequencingChapter;

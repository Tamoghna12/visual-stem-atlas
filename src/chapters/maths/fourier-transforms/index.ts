import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { FOURIER_GUIDE } from './curriculum';
import { FOURIER_EPISODES, FOURIER_PLAYLISTS, type FourierActors } from './episodes';
import { FourierStage } from './stage';

export const fourierChapter: ChapterModule<FourierActors> = {
  id: 'fourier-transforms',
  subject: 'maths',
  title: 'Fourier Transforms & Signal Waves',
  subtitle: 'Polar winding resonance, odd harmonic square waves, frequency spectra, and low-pass noise filtering.',
  playlists: FOURIER_PLAYLISTS,
  episodes: FOURIER_EPISODES,
  guide: FOURIER_GUIDE,
  legend: [
    { label: 'Wound Signal', color: '#6366f1' },
    { label: 'Resonance Peak', color: '#10b981' },
    { label: 'Signal / Sum', color: '#14b8a6' },
    { label: 'Noise / Cutoff', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'FourierChapterRoot';
    scene.add(root);

    const stage = new FourierStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Winding Freq',
        min: 0.5,
        max: 3.5,
        step: 0.05,
        value: 2.0,
        unit: ' Hz',
        prompt: 'Try it live: sweep winding speed to hit 2.0 Hz resonance',
        onChange: (v) => stage.setWindFreq(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('winding');
        stage.setWindFreq(2.0);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.06, 0),
            dir: new THREE.Vector3(0.06, 0.14, 0.99),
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

export default fourierChapter;

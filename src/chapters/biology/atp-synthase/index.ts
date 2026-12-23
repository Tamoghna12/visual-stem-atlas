import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ATP_SYNTHASE_GUIDE } from './curriculum';
import { ATP_SYNTHASE_EPISODES, ATP_SYNTHASE_PLAYLISTS, type AtpActors } from './episodes';
import { AtpSynthaseStage } from './stage';

export const atpSynthaseChapter: ChapterModule<AtpActors> = {
  id: 'atp-synthase',
  subject: 'biology',
  title: 'ATP Synthase & Cellular Respiration',
  subtitle: 'Electron transport to O₂, the 180 mV proton dam, the 9,000 RPM F₀F₁ rotary motor, and brown-fat heat uncouplers.',
  playlists: ATP_SYNTHASE_PLAYLISTS,
  episodes: ATP_SYNTHASE_EPISODES,
  guide: ATP_SYNTHASE_GUIDE,
  legend: [
    { label: 'ETC Complexes (I–IV)', color: '#6366f1' },
    { label: 'H⁺ Proton Gradient', color: '#38bdf8' },
    { label: 'F₀F₁ Rotary Motor / ATP', color: '#f59e0b' },
    { label: 'O₂ / UCP1 Leak', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'AtpSynthaseChapterRoot';
    scene.add(root);

    const stage = new AtpSynthaseStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'H⁺ Proton Drive',
        min: 0,
        max: 100,
        step: 5,
        value: 85,
        unit: '%',
        prompt: 'Try it live: spin the F₀F₁ rotary ATP turbine with protons',
        onChange: (v) => stage.setProtonGradient(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('gradient');
        stage.setElectronFlow(0.9);
        stage.setProtonGradient(0.85);
        stage.setUncoupler(0);
        rig.shot(
          {
            target: new THREE.Vector3(-0.35, -0.05, 0),
            dir: new THREE.Vector3(0.08, 0.18, 0.98),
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

export default atpSynthaseChapter;

import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { ACTION_POTENTIAL_GUIDE } from './curriculum';
import { ACTION_POTENTIAL_EPISODES, ACTION_POTENTIAL_PLAYLISTS, type NeuronActors } from './episodes';
import { NeuronStage } from './stage';
import { createNeuronFreePlay } from './freePlay';

export const actionPotentialChapter: ChapterModule<NeuronActors> = {
  id: 'action-potentials',
  subject: 'biology',
  title: 'Action Potentials & Neurons',
  subtitle: 'Na⁺/K⁺ resting battery (−70 mV), threshold spikes (+35 mV), repolarization, and myelinated saltatory leaps.',
  playlists: ACTION_POTENTIAL_PLAYLISTS,
  episodes: ACTION_POTENTIAL_EPISODES,
  guide: ACTION_POTENTIAL_GUIDE,
  legend: [
    { label: 'Na⁺/K⁺ Pump', color: '#14b8a6' },
    { label: 'Na⁺ Channel', color: '#f59e0b' },
    { label: 'K⁺ Channel', color: '#6366f1' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'NeuronChapterRoot';
    scene.add(root);

    const stage = new NeuronStage(root, scene, renderer);

    return {
      actors: { stage },
      freePlay: createNeuronFreePlay(stage),
      landingControl: {
        label: 'Spike Phase',
        min: 0,
        max: 100,
        step: 2,
        value: 35,
        unit: '%',
        prompt: 'Try it live: fire the neuron spike across −55 mV',
        onChange: (v) => stage.setPhase(v / 100),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('membrane');
        stage.setPhase(0.35);
        rig.shot(
          {
            target: new THREE.Vector3(-0.7, 0.04, 0),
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

export default actionPotentialChapter;

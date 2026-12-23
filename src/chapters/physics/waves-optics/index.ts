import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { PHYSICS_GUIDE } from './curriculum';
import { PHYSICS_EPISODES, PHYSICS_PLAYLISTS, type PhysicsActors } from './episodes';
import { WavesStage } from './stage';

export const physicsChapter: ChapterModule<PhysicsActors> = {
  id: 'waves-optics',
  subject: 'physics',
  title: 'Waves, Superposition & Light',
  subtitle: 'Transverse & longitudinal oscillations, phase shift interference, and Snell’s Law refraction.',
  playlists: PHYSICS_PLAYLISTS,
  episodes: PHYSICS_EPISODES,
  guide: PHYSICS_GUIDE,
  legend: [
    { label: 'Medium', color: '#6366f1' },
    { label: 'Marker', color: '#f59e0b' },
    { label: 'Light Ray', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'PhysicsChapterRoot';
    scene.add(root);

    const stage = new WavesStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Anti-Wave Phase (Δφ)',
        min: 0,
        max: 180,
        step: 5,
        value: 30,
        unit: '°',
        prompt: 'Try it live: slide to 180° to erase the wave',
        onChange: (v) => {
          stage.setMode('superposition');
          stage.phase = (v * Math.PI) / 180;
        },
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('superposition');
        stage.amplitude = 0.28;
        stage.frequency = 1.6;
        stage.phase = (30 * Math.PI) / 180;
        rig.shot(
          {
            target: new THREE.Vector3(-0.95, 0.14, 0),
            dir: new THREE.Vector3(0.08, 0.16, 0.98),
            pts: stage.getBounds(),
            margin: { l: 0.54, r: 0.08, t: 0.14, b: 0.2 },
            pad: 1.15,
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

export default physicsChapter;

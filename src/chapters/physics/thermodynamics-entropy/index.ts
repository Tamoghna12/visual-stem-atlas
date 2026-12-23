import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { THERMO_GUIDE } from './curriculum';
import { THERMO_EPISODES, THERMO_PLAYLISTS, type ThermoActors } from './episodes';
import { ThermodynamicsStage } from './stage';

export const thermodynamicsChapter: ChapterModule<ThermoActors> = {
  id: 'thermodynamics-entropy',
  subject: 'physics',
  title: 'Thermodynamics, Heat Engines & Entropy',
  subtitle: 'Boltzmann microstate entropy, PV mechanical work loops, the Carnot efficiency ceiling, and 400% COP heat pumps.',
  playlists: THERMO_PLAYLISTS,
  episodes: THERMO_EPISODES,
  guide: THERMO_GUIDE,
  legend: [
    { label: 'Hot Reservoir / Heat Q_h', color: '#ef4444' },
    { label: 'Cold Sink / Q_c', color: '#0ea5e9' },
    { label: 'Mechanical Work / Flywheel', color: '#f59e0b' },
    { label: 'Gas Microstates / Entropy', color: '#6366f1' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'ThermodynamicsChapterRoot';
    scene.add(root);

    const stage = new ThermodynamicsStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'Hot Reservoir T_h',
        min: 350,
        max: 1200,
        step: 50,
        value: 800,
        unit: ' K',
        prompt: 'Try it live: widen the Carnot temperature gap to accelerate the turbine',
        onChange: (v) => stage.setCarnotTemps(v, 300),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('carnot');
        stage.setCarnotTemps(800, 300);
        rig.shot(
          {
            target: new THREE.Vector3(-0.3, 0, 0),
            dir: new THREE.Vector3(0.16, 0.18, 0.97),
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

export default thermodynamicsChapter;

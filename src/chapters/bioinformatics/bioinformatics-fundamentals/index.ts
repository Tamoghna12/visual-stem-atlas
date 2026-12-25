import * as THREE from 'three';
import { disposeObject3D } from '../../../kit/stageStudio';
import type { ChapterModule } from '../../types';
import { BIOINFO_FUNDAMENTALS_GUIDE } from './curriculum';
import {
  BIOINFO_FUNDAMENTALS_EPISODES,
  BIOINFO_FUNDAMENTALS_PLAYLISTS,
  type BioinfoActors,
} from './episodes';
import { BioinfoStage } from './stage';

export const bioinfoFundamentalsChapter: ChapterModule<BioinfoActors> = {
  id: 'bioinformatics-fundamentals',
  subject: 'bioinformatics',
  title: 'Bioinformatics Fundamentals',
  subtitle: 'SAM/BAM bitwise flags & MAPQ, Hi-C filtering order, PacBio HiFi vs. Illumina N50 assemblies, and 0-/1-based AGP coordinates.',
  playlists: BIOINFO_FUNDAMENTALS_PLAYLISTS,
  episodes: BIOINFO_FUNDAMENTALS_EPISODES,
  guide: BIOINFO_FUNDAMENTALS_GUIDE,
  legend: [
    { label: 'High-Confidence / Valid', color: '#10b981' },
    { label: 'Retained / Reference', color: '#0ea5e9' },
    { label: 'Multi-Mapper / Warning', color: '#f59e0b' },
    { label: 'Secondary / Error / Repeat', color: '#ef4444' },
  ],
  mount(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const root = new THREE.Group();
    root.name = 'BioinfoFundamentalsChapterRoot';
    scene.add(root);

    const stage = new BioinfoStage(root, scene, renderer);

    return {
      actors: { stage },
      landingControl: {
        label: 'MAPQ Threshold',
        min: 0,
        max: 60,
        step: 5,
        value: 0,
        prompt: 'Try it live: raise MAPQ toward 30 to watch ambiguous multi-mappers fade while confident pairs stay lit',
        onChange: (v) => stage.setMapq(v),
      },
      showLandingPreview(rig, immediate = false) {
        stage.setMode('sam-mapq');
        stage.setMapq(0);
        stage.setFilterMode(0);
        rig.shot(
          {
            target: new THREE.Vector3(-0.2, 0.0, 0),
            dir: new THREE.Vector3(0.18, 0.28, 0.94),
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

export default bioinfoFundamentalsChapter;

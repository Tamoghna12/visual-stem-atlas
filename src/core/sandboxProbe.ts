import * as THREE from 'three';
import type {
  ChapterEpisode,
  DirectorHelpers,
  ExperimentSpec,
  ExperimentZoneResult,
} from '../chapters/types';
import type { CameraRig, ShotDefinition } from './cameraRig';
import type { SliderSpec } from '../kit/controls';
import type { PlotConfig } from '../kit/graphOverlay';
import type { Label3DSpec } from '../kit/labels3d';
import { CancelledError } from './runner';

export interface ProbedSandboxLab {
  episodeId: string;
  episodeTitle: string;
  title?: string;
  instruction?: string;
  sliders: SliderSpec[];
  evaluate?: (values: Record<string, number>) => ExperimentZoneResult;
  graph?: PlotConfig;
  labels?: Label3DSpec[];
  shot?: ShotDefinition;
}

/**
 * Fast-forwards an episode's `run()` function to configure the 3D stage into that
 * episode's interactive state and capture ALL of its sliders and physics evaluator,
 * cleanly stopping at `c.experiment()` (or `c.sandboxSliders()`).
 */
export async function probeEpisodeLab<TActors>(
  ep: ChapterEpisode<TActors>,
  actors: TActors,
  rig: CameraRig,
): Promise<ProbedSandboxLab> {
  const captured: ProbedSandboxLab = {
    episodeId: ep.id,
    episodeTitle: ep.title,
    sliders: [],
  };

  let stopped = false;
  const halt = () => {
    stopped = true;
    throw new CancelledError();
  };

  const silentAudio = {
    keyStrike: () => {},
    chime: () => {},
    wrong: () => {},
    snip: () => {},
    enable: () => {},
    toggle: () => {},
  } as any;

  const helpers: DirectorHelpers = {
    audio: silentAudio,
    V3: (x, y, z) => new THREE.Vector3(x, y, z),
    caption: async () => {
      if (stopped) halt();
    },
    wait: async () => {
      if (stopped) halt();
    },
    shot: (def: ShotDefinition) => {
      captured.shot = def;
      rig.shot(def, 0);
    },
    hint: () => {},
    choose: async (options) => options[0]?.key ?? '',
    predict: async () => true,
    waitForKey: async (expected) => expected,
    runQuiz: async () => {},
    experiment: (spec: ExperimentSpec) => {
      captured.title = spec.title;
      captured.instruction = spec.instruction;
      captured.sliders = spec.sliders;
      captured.evaluate = spec.evaluate;
      halt();
      return Promise.reject(new CancelledError());
    },
    transferChallenge: async () => ({ firstTry: true }),
    offerNext: () => {},
    showSliders: (specs) => {
      if (captured.sliders.length === 0) captured.sliders = specs;
    },
    hideSliders: () => {},
    sandboxSliders: (specs, hintText) => {
      if (captured.sliders.length === 0) {
        captured.sliders = specs;
        captured.instruction = hintText;
      }
    },
    showGraph: (cfg) => {
      captured.graph = cfg;
    },
    hideGraph: () => {
      captured.graph = undefined;
    },
    showLabels: (specs) => {
      captured.labels = specs;
    },
    hideLabels: () => {
      captured.labels = undefined;
    },
  };

  try {
    await ep.run(Object.assign({}, actors, helpers));
  } catch (err) {
    if (!(err instanceof CancelledError)) {
      // Non-cancellation error in probe should not crash the UI
      console.warn(`[sandboxProbe] ${ep.id}:`, err);
    }
  }

  return captured;
}

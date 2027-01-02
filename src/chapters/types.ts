import type { FreePlay } from '../sim/freePlay';
import type * as THREE from 'three';
import type { ProceduralAudio } from '../core/audio';
import type { CameraRig, ShotDefinition } from '../core/cameraRig';
import type { SliderSpec } from '../kit/controls';
import type { PlotConfig } from '../kit/graphOverlay';
import type { Label3DSpec } from '../kit/labels3d';

export type SubjectId =
  | 'maths'
  | 'physics'
  | 'biology'
  | 'chemistry'
  | 'biotech'
  | 'bioinformatics'
  | 'biostats'
  | 'bio-ai';
export type DifficultyLevel = 'Fundamental' | 'Intermediate' | 'Advanced';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  color: string;
  tagline: string;
}

export interface ChoiceOption {
  key: string;
  label: string;
  color?: string;
  mono?: boolean;
  whyWrong?: string;
}

export interface QuizQuestion {
  prompt: string;
  options: ChoiceOption[];
  answerKey: string;
  why: string;
}

export interface LegendItem {
  label: string;
  color: string;
}

export interface ExperimentZoneResult {
  status: 'fail' | 'pass';
  zoneId: string;
  headline: string;
  detail: string;
}

export interface ExperimentSpec {
  title?: string;
  instruction?: string;
  sliders: SliderSpec[];
  evaluate: (values: Record<string, number>) => ExperimentZoneResult;
  requireFailureExploration?: boolean;
  commitLabel?: string;
}

export interface ExperimentOutcome {
  finalValues: Record<string, number>;
  failureStatesTested: string[];
}

export interface TransferChallengeSpec {
  scenario: string;
  prompt: string;
  options: ChoiceOption[];
  answerKey: string;
  explanation: string;
  closingFact?: string;
}

export interface DirectorHelpers {
  audio: ProceduralAudio;
  V3: (x: number, y: number, z: number) => THREE.Vector3;
  caption: (text: string, stepIndex?: number, totalSteps?: number) => Promise<void>;
  wait: (seconds: number) => Promise<void>;
  shot: (def: ShotDefinition, dur?: number) => void;
  hint: (html: string | null) => void;
  choose: (options: ChoiceOption[]) => Promise<string>;
  predict: (
    prompt: string,
    options: ChoiceOption[],
    expectedKey: string,
    revealRight: string,
    revealTwist: string,
  ) => Promise<boolean>;
  waitForKey: (
    expected: string,
    allowed: Array<{ key: string; label: string; color?: string }>,
    hintText: string,
  ) => Promise<string>;
  runQuiz: (questions: QuizQuestion[], closingFact: string) => Promise<void>;
  experiment: (spec: ExperimentSpec) => Promise<ExperimentOutcome>;
  transferChallenge: (spec: TransferChallengeSpec) => Promise<{ firstTry: boolean }>;
  offerNext: (label?: string) => void;
  showSliders: (specs: SliderSpec[]) => void;
  hideSliders: () => void;
  sandboxSliders: (specs: SliderSpec[], hintText?: string) => void;
  showGraph: (cfg: PlotConfig) => void;
  hideGraph: () => void;
  showLabels: (specs: Label3DSpec[]) => void;
  hideLabels: () => void;
}

export interface ChapterEpisode<TActors = unknown> {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  playlistId: string;
  playlistTitle: string;
  artCode?: string;
  run: (ctx: DirectorHelpers & TActors) => Promise<void>;
}

export interface ChapterPlaylist {
  id: string;
  code: string;
  title: string;
  color: string;
  episodeIds: string[];
}

export interface EpisodeGuide {
  episodeId: string;
  minutes: number;
  objectives: string[];
  terms: string[];
}

export interface ChapterGuide {
  audience: string;
  totalMinutes: number;
  prerequisites: string;
  standards: string;
  requirements: string;
  episodes: EpisodeGuide[];
  glossary: Array<{ term: string; def: string }>;
  classroomUse: Array<{ when: string; what: string }>;
  misconceptions: Array<{ myth: string; fact: string }>;
  simplifications: string[];
}

export interface LandingControlSpec {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  prompt: string;
  onChange: (value: number) => void;
}

export interface MountedChapter<TActors = unknown> {
  actors: TActors;
  landingControl?: LandingControlSpec;
  freePlay?: FreePlay;
  showLandingPreview: (rig: CameraRig, immediate?: boolean) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export interface ChapterModule<TActors = unknown> {
  id: string;
  subject: SubjectId;
  title: string;
  subtitle: string;
  playlists: ChapterPlaylist[];
  episodes: Array<ChapterEpisode<TActors>>;
  guide: ChapterGuide;
  legend: LegendItem[];
  mount: (scene: THREE.Scene, renderer: THREE.WebGLRenderer) => MountedChapter<TActors>;
}

export interface ChapterCatalogEntry {
  id: string;
  subject: SubjectId;
  title: string;
  subtitle: string;
  level: DifficultyLevel;
  minutes: number;
  episodeCount: number;
  status: 'live' | 'planned';
  phaseLabel?: string;
  tags: string[];
  artPreview: string;
  load?: () => Promise<ChapterModule<any>>;
}

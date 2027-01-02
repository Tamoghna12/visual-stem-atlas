import type * as THREE from 'three';

export interface FreePlayHandle {
  params(): Record<string, number>;
  dispose(): void;
}

/** A free-play simulator a chapter can offer beside its guided episodes in the sandbox. */
/** How the camera should frame the simulator; `down` is the world direction that points down the screen. */
export interface FreePlayView {
  dir: [number, number, number];
  down: [number, number, number];
  halfWidth: number;
  halfHeight: number;
}

export interface FreePlay {
  view?: FreePlayView;
  mount(
    panel: HTMLElement,
    opts: { initial?: Record<string, number>; canvas?: HTMLCanvasElement; camera?: THREE.Camera },
  ): FreePlayHandle;
}

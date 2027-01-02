import type * as THREE from 'three';

export interface FreePlayHandle {
  params(): Record<string, number>;
  dispose(): void;
}

/** A free-play simulator a chapter can offer beside its guided episodes in the sandbox. */
export interface FreePlay {
  mount(
    panel: HTMLElement,
    opts: { initial?: Record<string, number>; canvas?: HTMLCanvasElement; camera?: THREE.Camera },
  ): FreePlayHandle;
}

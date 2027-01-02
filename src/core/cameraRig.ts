import * as THREE from 'three';

export interface ShotMargin {
  l?: number;
  r?: number;
  t?: number;
  b?: number;
}

export interface ShotDefinition {
  target: THREE.Vector3 | (() => THREE.Vector3);
  dir: THREE.Vector3;
  pts: THREE.Vector3[] | (() => THREE.Vector3[]);
  margin?: ShotMargin | (() => ShotMargin);
  pad?: number;
}

interface ResolvedShot {
  target: THREE.Vector3;
  dir: THREE.Vector3;
  dist: number;
}

/** Quintic smootherstep: zero first & second derivatives at endpoints */
const smootherstep = (t: number): number => t * t * t * (10 + t * (-15 + 6 * t));

const _proj = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _side = new THREE.Vector3();

export class CameraRig {
  public readonly cam: THREE.PerspectiveCamera;
  private cur: ResolvedShot;
  private from: ResolvedShot | null = null;
  private to: ResolvedShot | null = null;
  private t = 1;
  private dur = 1.25;
  private shotDef: ShotDefinition | null = null;
  private sway = new THREE.Vector2(0, 0);
  private swayTo = new THREE.Vector2(0, 0);
  private orbitYaw = 0;
  private orbitPitch = 0;
  private orbitYawTo = 0;
  private orbitPitchTo = 0;
  private zoomScale = 1;
  private zoomScaleTo = 1;
  private insetLeft = 0;
  private insetRight = 0;
  private insetBottom = 0;
  private insetBottomTo = 0;
  /** Slow idle sway of the view, until someone turns or zooms it themselves. */
  public drift = false;
  /** Ignore a shot's side margins, for stages where nothing sits beside the model. */
  public centred = false;
  /** Fraction of the width to move the picture left, to clear a panel on the right. */
  public shiftX = 0;
  private idle = 0;
  private appliedShift = 0;
  public onOrbitChange?: (isModified: boolean) => void;

  constructor(camera: THREE.PerspectiveCamera) {
    this.cam = camera;
    this.cur = {
      target: new THREE.Vector3(0, 0.22, 0),
      dir: new THREE.Vector3(0, 0.48, 0.88).normalize(),
      dist: 2.8,
    };
  }

  /** 28-iteration binary search for the exact distance framing all points inside margins */
  private solve(
    target: THREE.Vector3,
    dir: THREE.Vector3,
    pts: THREE.Vector3[],
    margin: Required<ShotMargin>,
  ): number {
    const cam = this.cam;
    const normDir = dir.clone().normalize();
    let lo = 0.4;
    let hi = 18;

    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) * 0.5;
      cam.position.copy(target).addScaledVector(normDir, mid);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();

      let fits = true;
      for (const p of pts) {
        _proj.copy(p).project(cam);
        if (
          _proj.z > 1 ||
          _proj.x < -1 + margin.l ||
          _proj.x > 1 - margin.r ||
          _proj.y < -1 + margin.b ||
          _proj.y > 1 - margin.t
        ) {
          fits = false;
          break;
        }
      }
      if (fits) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  private applyCameraViewOffset(bottomFrac: number, shiftX = this.shiftX): void {
    const shift = Math.max(0, bottomFrac - 0.08) * 0.52;
    if (shift < 0.005 && !shiftX) {
      this.cam.clearViewOffset();
      return;
    }
    const vh = 1000;
    const vw = Math.max(300, Math.round(vh * this.cam.aspect));
    const offsetY = Math.round(vh * shift);
    this.cam.setViewOffset(vw, vh, Math.round(vw * shiftX), offsetY, vw, vh);
  }

  private resolve(def: ShotDefinition): ResolvedShot {
    const target = typeof def.target === 'function' ? def.target().clone() : def.target.clone();
    const pts = typeof def.pts === 'function' ? def.pts() : def.pts;
    const rawMargin = typeof def.margin === 'function' ? def.margin() : def.margin;
    const isPortrait = this.cam.aspect < 0.8;
    const isNarrow = this.cam.aspect < 1.1;
    const baseL = this.centred ? 0.08 : rawMargin?.l ?? (isPortrait ? 0.08 : 0.1);
    const baseR = this.centred ? 0.08 : rawMargin?.r ?? (isPortrait ? 0.08 : 0.1);
    const effectiveL = isPortrait ? 0 : this.insetLeft;
    const effectiveR = isPortrait ? 0 : this.insetRight;

    // Reserve actual bottom HUD dock fraction (NDC spans [-1, +1] = height 2.0)
    const activeBottomFrac = this.insetBottomTo;
    this.applyCameraViewOffset(activeBottomFrac, 0);
    const ndcBottomMin = activeBottomFrac > 0.02 ? Math.min(1.16, activeBottomFrac * 2 + 0.08) : 0;

    const margin: Required<ShotMargin> = {
      l: Math.min(0.62, baseL + effectiveL),
      r: Math.min(0.62, baseR + effectiveR),
      t: Math.max(rawMargin?.t ?? (isPortrait ? 0.16 : isNarrow ? 0.16 : 0.18), activeBottomFrac > 0.02 ? 0.2 : 0.14),
      b: Math.max(
        ndcBottomMin,
        isPortrait
          ? Math.max(0.42, rawMargin?.b ?? 0.44)
          : rawMargin?.b ?? (isNarrow ? 0.34 : 0.24),
      ),
    };
    const dir = def.dir.clone().normalize();
    const dist = this.solve(target, dir, pts, margin) * (def.pad ?? 1.04);
    // Restore live smoothed view offset so transitions glide smoothly
    this.applyCameraViewOffset(this.insetBottom);
    return { target, dir, dist };
  }

  public shot(def: ShotDefinition, dur = 1.25): void {
    this.shotDef = def;
    const resolved = this.resolve(def);
    this.from = {
      target: this.cur.target.clone(),
      dir: this.cur.dir.clone(),
      dist: this.cur.dist,
    };
    this.to = resolved;
    this.t = dur <= 0 ? 1 : 0;
    this.dur = Math.max(0.01, dur);
    this.resetOrbit();
    if (dur <= 0) {
      this.cur.target.copy(resolved.target);
      this.cur.dir.copy(resolved.dir);
      this.cur.dist = resolved.dist;
    }
  }

  public refit(dur = 0): void {
    if (!this.shotDef) return;
    const resolved = this.resolve(this.shotDef);
    if (this.t < 1) {
      this.to = resolved;
    } else if (dur > 0) {
      this.shot(this.shotDef, dur);
    } else {
      this.cur.target.copy(resolved.target);
      this.cur.dir.copy(resolved.dir);
      this.cur.dist = resolved.dist;
      this.to = resolved;
    }
  }

  public setViewportInset(inset: { left?: number; right?: number; bottom?: number }): void {
    const nextL = inset.left !== undefined ? Math.max(0, Math.min(0.45, inset.left)) : this.insetLeft;
    const nextR = inset.right !== undefined ? Math.max(0, Math.min(0.45, inset.right)) : this.insetRight;
    const nextB = inset.bottom !== undefined ? Math.max(0, Math.min(0.52, inset.bottom)) : this.insetBottomTo;
    if (
      Math.abs(nextL - this.insetLeft) < 0.004 &&
      Math.abs(nextR - this.insetRight) < 0.004 &&
      Math.abs(nextB - this.insetBottomTo) < 0.008
    ) {
      return;
    }
    this.insetLeft = nextL;
    this.insetRight = nextR;
    this.insetBottomTo = nextB;
    if (nextB === 0) {
      this.insetBottom = 0;
      this.cam.clearViewOffset();
    }
    this.refit(0.32);
  }

  public setPointer(nx: number, ny: number): void {
    this.swayTo.set(nx, ny);
  }

  public addOrbit(dYaw: number, dPitch: number): void {
    this.orbitYawTo += dYaw;
    this.orbitPitchTo = Math.max(-0.85, Math.min(0.85, this.orbitPitchTo + dPitch));
    this.onOrbitChange?.(true);
  }

  public addZoom(delta: number): void {
    this.zoomScaleTo = Math.max(0.45, Math.min(2.2, this.zoomScaleTo * (1 + delta)));
    this.onOrbitChange?.(true);
  }

  public resetOrbit(): void {
    this.orbitYawTo = 0;
    this.orbitPitchTo = 0;
    this.zoomScaleTo = 1;
    this.onOrbitChange?.(false);
  }

  public update(dt: number): void {
    if (this.shiftX !== this.appliedShift) {
      this.appliedShift = this.shiftX;
      this.applyCameraViewOffset(this.insetBottom);
    }
    if (this.t < 1 && this.to && this.from) {
      this.t = Math.min(1, this.t + dt / this.dur);
      const k = smootherstep(this.t);
      this.cur.target.lerpVectors(this.from.target, this.to.target, k);
      this.cur.dir.lerpVectors(this.from.dir, this.to.dir, k).normalize();
      this.cur.dist = this.from.dist + (this.to.dist - this.from.dist) * k;
    }

    // Damped mouse parallax sway + user orbit/zoom + smooth bottom HUD clearance
    const damp = 1 - Math.exp(-dt * 6);
    this.sway.lerp(this.swayTo, 1 - Math.exp(-dt * 3.5));
    this.orbitYaw += (this.orbitYawTo - this.orbitYaw) * damp;
    this.orbitPitch += (this.orbitPitchTo - this.orbitPitch) * damp;
    this.zoomScale += (this.zoomScaleTo - this.zoomScale) * damp;
    if (Math.abs(this.insetBottomTo - this.insetBottom) > 0.001) {
      this.insetBottom += (this.insetBottomTo - this.insetBottom) * Math.min(1, dt * 7);
      this.applyCameraViewOffset(this.insetBottom);
    }

    const viewDir = this.cur.dir.clone();
    const untouched = this.orbitYawTo === 0 && this.orbitPitchTo === 0 && this.zoomScaleTo === 1;
    if (this.drift && untouched) this.idle += dt;
    const driftYaw = this.drift && untouched ? Math.sin(this.idle * 0.25) * 0.06 : 0;
    viewDir.applyAxisAngle(_up, -this.sway.x * 0.035 + this.orbitYaw + driftYaw);
    _side.crossVectors(_up, viewDir).normalize();
    viewDir.applyAxisAngle(_side, this.sway.y * 0.02 + this.orbitPitch);

    this.cam.position.copy(this.cur.target).addScaledVector(viewDir, this.cur.dist * this.zoomScale);
    this.cam.lookAt(this.cur.target);
  }
}

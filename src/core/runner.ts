export class CancelledError extends Error {
  constructor() {
    super('Sheet cancelled');
    this.name = 'CancelledError';
  }
}

export class SheetRunner {
  private token = 0;
  public paused = false;
  public autoplay = false;
  private frameHooks: Array<(dt: number, elapsed: number) => void> = [];
  private elapsed = 0;
  private waitResolvers = new Set<() => void>();
  private abortHooks = new Set<() => void>();
  public onPauseChange?: (paused: boolean) => void;
  public onAutoplayChange?: (autoplay: boolean) => void;
  public onWaitingChange?: (waiting: boolean) => void;

  public nextToken(): number {
    this.token += 1;
    this.frameHooks = [];
    this.waitResolvers.clear();
    const hooks = [...this.abortHooks];
    this.abortHooks.clear();
    for (const abort of hooks) {
      try {
        abort();
      } catch {
        // Ignore cleanup errors on cancellation
      }
    }
    this.paused = false;
    this.onPauseChange?.(false);
    this.onWaitingChange?.(false);
    return this.token;
  }

  /** Register a cleanup/reject hook that fires automatically if the sheet is cancelled */
  public registerAbort(tok: number, fn: () => void): () => void {
    if (tok !== this.token) {
      fn();
      return () => {};
    }
    this.abortHooks.add(fn);
    return () => {
      this.abortHooks.delete(fn);
    };
  }

  public skipWait(): void {
    for (const r of this.waitResolvers) r();
    this.waitResolvers.clear();
    this.onWaitingChange?.(false);
  }

  public isStale(tok: number): boolean {
    return tok !== this.token;
  }

  public togglePause(): void {
    this.paused = !this.paused;
    this.onPauseChange?.(this.paused);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.onPauseChange?.(this.paused);
  }

  public toggleAutoplay(): boolean {
    this.autoplay = !this.autoplay;
    this.onAutoplayChange?.(this.autoplay);
    return this.autoplay;
  }

  public setAutoplay(enabled: boolean): void {
    this.autoplay = enabled;
    this.onAutoplayChange?.(this.autoplay);
  }

  public addFrameHook(tok: number, fn: (dt: number, elapsed: number) => void): void {
    if (tok !== this.token) return;
    this.frameHooks.push(fn);
  }

  public tick(dt: number): void {
    if (this.paused) return;
    this.elapsed += dt;
    for (const fn of this.frameHooks) {
      fn(dt, this.elapsed);
    }
  }

  /** Pausable, cancellable, skippable delay in seconds. When autoplay is false, waits until student clicks Next or turns autoplay on. */
  public wait(tok: number, seconds: number): Promise<void> {
    return new Promise((resolve, reject) => {
      let rem = seconds;
      let last = performance.now();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.waitResolvers.delete(finish);
        if (this.waitResolvers.size === 0) {
          this.onWaitingChange?.(false);
        }
        resolve();
      };
      this.waitResolvers.add(finish);
      this.onWaitingChange?.(true);
      const step = (now: number) => {
        if (done) return;
        if (tok !== this.token) {
          this.waitResolvers.delete(finish);
          if (this.waitResolvers.size === 0) {
            this.onWaitingChange?.(false);
          }
          reject(new CancelledError());
          return;
        }
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (!this.paused && this.autoplay) {
          rem -= dt;
        }
        if (rem <= 0) {
          finish();
        } else {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    });
  }
}

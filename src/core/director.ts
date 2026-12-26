import * as THREE from 'three';
import type {
  ChoiceOption,
  DirectorHelpers,
  ExperimentOutcome,
  ExperimentSpec,
  ExperimentZoneResult,
  QuizQuestion,
  TransferChallengeSpec,
} from '../chapters/types';
import type { ProceduralAudio } from './audio';
import type { CameraRig, ShotDefinition } from './cameraRig';
import type { SliderSpec } from '../kit/controls';
import type { PlotConfig } from '../kit/graphOverlay';
import type { Label3DSpec } from '../kit/labels3d';
import { escapeHtml } from './html';
import { CancelledError, type SheetRunner } from './runner';

export interface ExperimentDockBinding {
  sliders: SliderSpec[];
  commitLabel: string;
  onEvaluate: (values: Record<string, number>) => ExperimentZoneResult;
  onCommit: (values: Record<string, number>, zone: ExperimentZoneResult) => void;
}

export interface DirectorHudBridge {
  setCaption(text: string, stepIndex?: number, totalSteps?: number, instant?: boolean): Promise<void>;
  setHint(html: string | null): void;
  showChoices(options: ChoiceOption[], onPick: (key: string, btn: HTMLButtonElement) => void): void;
  hideChoices(): void;
  shakeCaption(): void;
  showOffer(label: string): void;
  showSliders(specs: SliderSpec[]): void;
  hideSliders(): void;
  sandboxSliders(specs: SliderSpec[], hintText?: string): void;
  showExperimentDock(binding: ExperimentDockBinding): void;
  hideExperimentDock(): void;
  showGraph(cfg: PlotConfig): void;
  hideGraph(): void;
  showLabels(specs: Label3DSpec[]): void;
  hideLabels(): void;
}

export interface DirectorContext {
  tok: number;
  chapterId: string;
  episodeId: string;
  targetStep: number;
  variantSeed?: string;
  runner: SheetRunner;
  audio: ProceduralAudio;
  rig: CameraRig;
  hud: DirectorHudBridge;
  setActiveKeyHandler: (fn: ((key: string) => void) | null) => void;
  onStepChange: (stepIndex: number) => void;
  onRecordFailureState: (zoneId: string) => void;
  onRecordCheckResult: (firstTry: boolean) => void;
  onQuizComplete: (firstTry: number, total: number) => void;
  onEpisodeComplete: (offerLabel: string) => void;
}

/** Deterministic Fisher-Yates shuffle seeded by a string so tests and sessions are predictable */
export function shuffleOptions(options: ChoiceOption[], seedStr: string): ChoiceOption[] {
  const arr = [...options];
  if (arr.length <= 1) return arr;
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const nextRand = () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createDirectorHelpers(ctx: DirectorContext): DirectorHelpers {
  const { tok, runner, audio, rig, hud } = ctx;
  let fastForward = ctx.targetStep > 0;
  let quizSeedCounter = 0;

  const ensureAlive = () => {
    if (runner.isStale(tok)) throw new CancelledError();
  };

  const helpers: DirectorHelpers = {
    audio,
    V3: (x, y, z) => new THREE.Vector3(x, y, z),

    caption: async (text, stepIndex, totalSteps = 5) => {
      ensureAlive();
      if (typeof stepIndex === 'number') {
        ctx.onStepChange(stepIndex);
        if (stepIndex >= ctx.targetStep) fastForward = false;
      }
      await hud.setCaption(text, stepIndex, totalSteps, fastForward);
      ensureAlive();
    },

    wait: (seconds) => (fastForward ? Promise.resolve() : runner.wait(tok, seconds)),

    shot: (def: ShotDefinition, dur = 1.35) => {
      if (runner.isStale(tok)) return;
      rig.shot(def, fastForward ? 0 : dur);
    },

    hint: (html) => {
      if (runner.isStale(tok)) return;
      hud.setHint(html);
    },

    choose: (options: ChoiceOption[]) =>
      new Promise<string>((resolve, reject) => {
        if (runner.isStale(tok)) {
          reject(new CancelledError());
          return;
        }
        if (fastForward) {
          resolve(options[0]?.key ?? '');
          return;
        }
        const unsub = runner.registerAbort(tok, () => {
          hud.hideChoices();
          reject(new CancelledError());
        });
        hud.showChoices(options, (key) => {
          if (runner.isStale(tok)) return;
          unsub();
          hud.hideChoices();
          resolve(key);
        });
      }),

    predict: async (prompt, options, expectedKey, revealRight, revealTwist) => {
      ensureAlive();
      if (fastForward) return true;

      const displayOptions = ctx.variantSeed
        ? shuffleOptions(options, `${ctx.chapterId}/${ctx.episodeId}/predict/${ctx.variantSeed}`)
        : options;

      await hud.setCaption(prompt);
      hud.setHint('Make a quick prediction — no penalty for guessing!');

      const picked = await new Promise<string>((resolve, reject) => {
        if (runner.isStale(tok)) {
          reject(new CancelledError());
          return;
        }
        let timer: ReturnType<typeof setTimeout> | null = null;
        const unsub = runner.registerAbort(tok, () => {
          if (timer) clearTimeout(timer);
          hud.hideChoices();
          reject(new CancelledError());
        });
        hud.showChoices(displayOptions, (key, btn) => {
          if (runner.isStale(tok)) return;
          unsub();
          const ok = key === expectedKey;
          btn.classList.add(ok ? 'right' : 'wrong');
          audio.keyStrike('C');
          timer = setTimeout(() => {
            if (runner.isStale(tok)) return;
            hud.hideChoices();
            resolve(key);
          }, 340);
        });
      });

      hud.setHint(null);
      const right = picked === expectedKey;
      await hud.setCaption(right ? revealRight : revealTwist);
      await runner.wait(tok, 1.6);
      return right;
    },

    waitForKey: (expected, allowed, hintText) =>
      new Promise<string>((resolve, reject) => {
        if (runner.isStale(tok)) {
          reject(new CancelledError());
          return;
        }
        if (fastForward) {
          resolve(expected);
          return;
        }
        const opts: ChoiceOption[] = allowed.map((b) => ({
          key: b.key,
          label: b.label,
          color: b.color,
          mono: true,
        }));

        const unsub = runner.registerAbort(tok, () => {
          ctx.setActiveKeyHandler(null);
          hud.hideChoices();
          reject(new CancelledError());
        });

        const handle = (picked: string) => {
          if (runner.isStale(tok)) return;
          if (!allowed.some((a) => a.key === picked)) return;
          audio.keyStrike(picked as 'A' | 'T' | 'U' | 'C' | 'G');
          if (picked === expected) {
            unsub();
            ctx.setActiveKeyHandler(null);
            hud.hideChoices();
            resolve(picked);
          } else {
            audio.wrong();
            hud.shakeCaption();
            void hud.setCaption(hintText, 3, 5);
          }
        };

        ctx.setActiveKeyHandler(handle);
        hud.showChoices(opts, (key) => handle(key));
      }),

    experiment: (spec: ExperimentSpec) =>
      new Promise<ExperimentOutcome>((resolve, reject) => {
        if (runner.isStale(tok)) {
          reject(new CancelledError());
          return;
        }
        const defaults: Record<string, number> = {};
        for (const s of spec.sliders) defaults[s.id] = s.value;

        if (fastForward) {
          resolve({ finalValues: defaults, failureStatesTested: [] });
          return;
        }

        const failureZones = new Set<string>();
        const unsub = runner.registerAbort(tok, () => {
          hud.hideExperimentDock();
          reject(new CancelledError());
        });

        if (spec.instruction) {
          void hud.setCaption(spec.title ? `${spec.title} — ${spec.instruction}` : spec.instruction);
        } else if (spec.title) {
          void hud.setCaption(spec.title);
        }

        hud.showExperimentDock({
          sliders: spec.sliders,
          commitLabel: spec.commitLabel ?? 'Test & Lock In',
          onEvaluate: (values) => {
            const res = spec.evaluate(values);
            if (res.status === 'fail') {
              if (!failureZones.has(res.zoneId)) {
                failureZones.add(res.zoneId);
                ctx.onRecordFailureState(res.zoneId);
              }
            }
            return res;
          },
          onCommit: (values, zone) => {
            if (runner.isStale(tok)) return;
            if (zone.status === 'fail') {
              if (!failureZones.has(zone.zoneId)) {
                failureZones.add(zone.zoneId);
                ctx.onRecordFailureState(zone.zoneId);
              }
              audio.wrong();
              hud.shakeCaption();
              hud.setHint(`<strong>${escapeHtml(zone.headline)}:</strong> ${escapeHtml(zone.detail)}`);
              return;
            }
            if (spec.requireFailureExploration && failureZones.size === 0) {
              audio.keyStrike('G');
              hud.setHint(
                'This works — try dragging into a failing zone once first to see how the mechanism breaks, then lock in!',
              );
              return;
            }
            unsub();
            audio.chime();
            hud.setHint(null);
            hud.hideExperimentDock();
            resolve({
              finalValues: { ...values },
              failureStatesTested: [...failureZones],
            });
          },
        });
      }),

    transferChallenge: async (spec: TransferChallengeSpec) => {
      ensureAlive();
      if (fastForward) return { firstTry: true };

      const seed = `${ctx.chapterId}/${ctx.episodeId}/transfer/${++quizSeedCounter}${ctx.variantSeed ? `/${ctx.variantSeed}` : ''}`;
      const shuffled = shuffleOptions(spec.options, seed);

      await hud.setCaption(`${spec.scenario} — ${spec.prompt}`, 4, 5);
      let hadWrong = false;

      await new Promise<void>((resolve, reject) => {
        if (runner.isStale(tok)) {
          reject(new CancelledError());
          return;
        }
        let timer: ReturnType<typeof setTimeout> | null = null;
        const unsub = runner.registerAbort(tok, () => {
          if (timer) clearTimeout(timer);
          hud.hideChoices();
          reject(new CancelledError());
        });

        hud.showChoices(shuffled, (pickedKey, btn) => {
          if (runner.isStale(tok)) return;
          if (pickedKey === spec.answerKey) {
            unsub();
            btn.classList.add('right');
            hud.setHint(null);
            audio.chime();
            timer = setTimeout(() => {
              if (runner.isStale(tok)) return;
              hud.hideChoices();
              resolve();
            }, 420);
          } else {
            hadWrong = true;
            btn.classList.add('wrong');
            const opt = spec.options.find((o) => o.key === pickedKey);
            hud.setHint(opt?.whyWrong ?? 'Not quite — think through the physical mechanism and try again.');
            audio.wrong();
            hud.shakeCaption();
          }
        });
      });

      const firstTry = !hadWrong;
      ctx.onRecordCheckResult(firstTry);
      ctx.onQuizComplete(firstTry ? 1 : 0, 1);

      await hud.setCaption(spec.explanation, 4, 5);
      await runner.wait(tok, 2.0);
      if (spec.closingFact) {
        await hud.setCaption(spec.closingFact, 4, 5);
        await runner.wait(tok, 1.5);
      }
      return { firstTry };
    },

    runQuiz: async (questions: QuizQuestion[], closingFact: string) => {
      ensureAlive();
      if (fastForward) return;
      let firstTryCount = 0;

      for (const q of questions) {
        ensureAlive();
        const seed = `${ctx.chapterId}/${ctx.episodeId}/q/${++quizSeedCounter}`;
        const shuffled = shuffleOptions(q.options, seed);

        await helpers.caption(q.prompt, 4, 5);
        let hadWrong = false;

        await new Promise<void>((resolve, reject) => {
          if (runner.isStale(tok)) {
            reject(new CancelledError());
            return;
          }
          let timer: ReturnType<typeof setTimeout> | null = null;
          const unsub = runner.registerAbort(tok, () => {
            if (timer) clearTimeout(timer);
            hud.hideChoices();
            reject(new CancelledError());
          });

          hud.showChoices(shuffled, (pickedKey, btn) => {
            if (runner.isStale(tok)) return;
            if (pickedKey === q.answerKey) {
              if (!hadWrong) firstTryCount += 1;
              unsub();
              btn.classList.add('right');
              hud.setHint(null);
              audio.chime();
              timer = setTimeout(() => {
                if (runner.isStale(tok)) return;
                hud.hideChoices();
                resolve();
              }, 420);
            } else {
              hadWrong = true;
              btn.classList.add('wrong');
              const opt = q.options.find((o) => o.key === pickedKey);
              hud.setHint(opt?.whyWrong ?? 'Not quite — check the 3D scene and try another option.');
              audio.wrong();
              hud.shakeCaption();
            }
          });
        });

        ctx.onRecordCheckResult(!hadWrong);
        await helpers.caption(q.why, 4, 5);
        await helpers.wait(1.9);
      }

      ctx.onQuizComplete(firstTryCount, questions.length);
      await helpers.caption(closingFact, 4, 5);
      await helpers.wait(1.4);
    },

    offerNext: (label = 'Next Episode →') => {
      if (runner.isStale(tok)) return;
      ctx.onEpisodeComplete(label);
    },

    showSliders: (specs) => {
      if (runner.isStale(tok)) return;
      hud.showSliders(specs);
    },

    hideSliders: () => {
      if (runner.isStale(tok)) return;
      hud.hideSliders();
    },

    sandboxSliders: (specs, hintText) => {
      if (runner.isStale(tok)) return;
      hud.sandboxSliders(specs, hintText);
    },

    showGraph: (cfg) => {
      if (runner.isStale(tok)) return;
      hud.showGraph(cfg);
    },

    hideGraph: () => {
      if (runner.isStale(tok)) return;
      hud.hideGraph();
    },

    showLabels: (specs) => {
      if (runner.isStale(tok)) return;
      hud.showLabels(specs);
    },

    hideLabels: () => {
      if (runner.isStale(tok)) return;
      hud.hideLabels();
    },
  };

  return helpers;
}

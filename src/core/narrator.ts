export interface TranscriptEntry {
  id: number;
  text: string;
  stepIndex?: number;
  totalSteps?: number;
  timestamp: string;
}

const SPEED_PRESETS = [0.9, 1.0, 1.25] as const;

/**
 * Synced Web Speech API narration + live episode transcript logger.
 * Off by default so narration only plays when the learner enables Voice.
 * Gracefully degrades to transcript-only mode in environments without speechSynthesis.
 */
export class NarrationController {
  public enabled = false;
  public rateIndex = 1; // 1.0x default
  public entries: TranscriptEntry[] = [];
  public activeIndex = -1;
  private nextId = 1;
  private onUpdate?: () => void;

  constructor(onUpdate?: () => void) {
    this.onUpdate = onUpdate;
  }

  public get supported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  public get rate(): number {
    return SPEED_PRESETS[this.rateIndex];
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stop();
    } else if (this.activeIndex >= 0 && this.entries[this.activeIndex]) {
      this.speakText(this.entries[this.activeIndex].text);
    }
    this.onUpdate?.();
    return this.enabled;
  }

  public cycleRate(): number {
    this.rateIndex = (this.rateIndex + 1) % SPEED_PRESETS.length;
    if (this.enabled && this.activeIndex >= 0 && this.entries[this.activeIndex]) {
      this.speakText(this.entries[this.activeIndex].text);
    }
    this.onUpdate?.();
    return this.rate;
  }

  public clear(): void {
    this.stop();
    this.entries = [];
    this.activeIndex = -1;
    this.onUpdate?.();
  }

  public recordAndSpeak(text: string, stepIndex?: number, totalSteps?: number): void {
    const clean = text.trim();
    if (!clean) return;

    const last = this.entries[this.entries.length - 1];
    if (!last || last.text !== clean) {
      const now = new Date();
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      this.entries.push({
        id: this.nextId++,
        text: clean,
        stepIndex,
        totalSteps,
        timestamp: `${mm}:${ss}`,
      });
      this.activeIndex = this.entries.length - 1;
    } else {
      this.activeIndex = this.entries.length - 1;
    }

    if (this.enabled) {
      this.speakText(clean);
    }
    this.onUpdate?.();
  }

  public replayEntry(index: number): void {
    const entry = this.entries[index];
    if (!entry) return;
    this.activeIndex = index;
    if (!this.enabled) {
      this.enabled = true;
    }
    this.speakText(entry.text);
    this.onUpdate?.();
  }

  public stop(): void {
    if (this.supported) {
      window.speechSynthesis.cancel();
    }
  }

  public exportPlainText(episodeTitle: string): string {
    const header = `${episodeTitle} — Live Transcript\n${'='.repeat(Math.max(24, episodeTitle.length + 18))}\n\n`;
    const body = this.entries
      .map((e, i) => {
        const tag = typeof e.stepIndex === 'number' ? `[Step ${e.stepIndex + 1}${e.totalSteps ? `/${e.totalSteps}` : ''}] ` : '';
        return `${i + 1}. (${e.timestamp}) ${tag}${e.text}`;
      })
      .join('\n\n');
    return header + body;
  }

  private speakText(text: string): void {
    if (!this.supported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = this.rate;
    utter.pitch = 1.0;

    // Prefer a natural English voice if available
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const preferred =
      voices.find((v) => /en[-_](US|GB)/i.test(v.lang) && /natural|neural|google|aria|samantha/i.test(v.name)) ||
      voices.find((v) => /en[-_](US|GB)/i.test(v.lang));
    if (preferred) utter.voice = preferred;

    window.speechSynthesis.speak(utter);
  }
}
